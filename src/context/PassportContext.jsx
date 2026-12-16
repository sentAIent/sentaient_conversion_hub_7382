import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebase';
import analytics from '../services/ComprehensiveAnalytics';
import { pullCloudState } from '../services/mayaCloudSync';
import { getActiveBearerToken, getAuthHeaders } from '../utils/authToken';
import { notify } from '../utils/notify';

const STORAGE_KEY = 'sentaient_passport_v1';
const PENDING_REF_STORAGE_KEY = 'sentaient_pending_ref_v1';
const LOCAL_ADMIN_STORAGE_KEY = 'sentaient_local_admin_test_v1';

function isLocalhostHost() {
  if (typeof window === 'undefined') return false;
  const host = String(window.location?.hostname || '').toLowerCase();
  return host === 'localhost' || host === '127.0.0.1';
}

function isAuthorizedStaffEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return false;
  return clean.endsWith('@sentaient.com') || clean.endsWith('@sentaient.ai');
}

const DEFAULT_PASSPORT = {
  isAuthenticated: false,
  user: null,
  tier: 'Explorer',
  isAdmin: false,
  credits: 250,
  referralCode: null,
  referredByCode: null,
  referralStats: { totalReferrals: 0, creditsEarned: 0 },
  unlockedStacks: [],
  recentActivity: [],
  token: null,
};

const CLIP_STUDIO_ALLOWED_TIERS = new Set([
  'premium',
  'ultra',
  'pro',
  'pro stack',
  'enterprise',
  'institutional',
  'admin',
]);

const PHOTOREALISTIC_ALLOWED_TIERS = new Set([
  'premium',
  'ultra',
  'pro',
  'pro stack',
  'enterprise',
  'institutional',
  'admin',
]);

export function hasClipStudioAccess(passportObj, opts = {}) {
  const tier = String(passportObj?.tier || '').trim().toLowerCase();
  if (CLIP_STUDIO_ALLOWED_TIERS.has(tier)) return true;
  if (opts?.strictTier) return false;
  if (passportObj?.isAdmin === true) return true;
  if (isAuthorizedStaffEmail(passportObj?.user?.email)) return true;
  return false;
}

export function hasPhotorealisticAccess(passportObj, opts = {}) {
  const tier = String(passportObj?.tier || '').trim().toLowerCase();
  if (PHOTOREALISTIC_ALLOWED_TIERS.has(tier)) return true;
  if (opts?.strictTier) return false;
  if (passportObj?.isAdmin === true) return true;
  if (isAuthorizedStaffEmail(passportObj?.user?.email)) return true;
  return false;
}

const PassportContext = createContext(null);

function loadStoredPassport() {
  if (typeof window === 'undefined') return DEFAULT_PASSPORT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PASSPORT;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_PASSPORT, ...parsed };
  } catch (_) {
    return DEFAULT_PASSPORT;
  }
}

function loadPendingReferralCode() {
  if (typeof window === 'undefined') return '';
  try {
    return (window.localStorage.getItem(PENDING_REF_STORAGE_KEY) || '').trim().toUpperCase();
  } catch {
    return '';
  }
}

export function PassportProvider({ children }) {
  const [passport, setPassport] = useState(loadStoredPassport);
  const [pendingReferralCode, setPendingReferralCode] = useState(loadPendingReferralCode);
  const [isVerifiedAdmin, setIsVerifiedAdmin] = useState(false);
  const [localAdminMode, setLocalAdminMode] = useState(() => {
    if (!isLocalhostHost()) return false;
    try {
      return window.localStorage.getItem(LOCAL_ADMIN_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const isLocalhostOrigin = isLocalhostHost();
  const effectiveIsAdmin = isVerifiedAdmin || (isLocalhostOrigin && localAdminMode);

  const enableLocalAdminMode = useCallback((enabled = true) => {
    if (!isLocalhostHost()) return false;
    const next = Boolean(enabled);
    setLocalAdminMode(next);
    try {
      window.localStorage.setItem(LOCAL_ADMIN_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    if (next) {
      setPassport((prev) => ({
        ...prev,
        isAdmin: true,
        tier: prev?.tier && prev.tier !== 'Explorer' ? prev.tier : 'Admin',
      }));
    }
    return next;
  }, []);

  const applyServerPassport = useCallback((serverPassport) => {
    if (!serverPassport || typeof serverPassport !== 'object') return;
    setIsVerifiedAdmin(Boolean(serverPassport.isAdmin));
    setPassport((prev) => ({
      ...prev,
      ...serverPassport,
      isAuthenticated: true,
      token: prev.token && String(prev.token).startsWith('eyJ') ? prev.token : serverPassport.token || prev.token || null,
    }));
  }, []);

  const refreshPassport = useCallback(async () => {
    try {
      const token = await getActiveBearerToken();
      if (!token) return null;
      const res = await fetch('/api/passport', {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      if (data?.ok) {
        if (typeof data.isAdmin === 'boolean') setIsVerifiedAdmin(data.isAdmin);
        if (data.registered && data.passport) {
          applyServerPassport({ ...data.passport, token });
          return data.passport;
        }
      }
    } catch {
      // Non-blocking refresh
    }
    return null;
  }, [applyServerPassport]);

  // Capture & verify `?ref=` invite codes on landing
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search || '');
      const refRaw = params.get('ref');
      if (!refRaw) return;
      const cleanRef = refRaw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
      if (!cleanRef) return;
      window.localStorage.setItem(PENDING_REF_STORAGE_KEY, cleanRef);
      setPendingReferralCode(cleanRef);

      fetch(`/api/passport?ref=${encodeURIComponent(cleanRef)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((info) => {
          if (info?.ok && info.valid) {
            notify({
              title: 'Invite Code Verified (+500 CR)',
              message: `Invited by ${info.referrerLabel || cleanRef}. Activate your Universal Passport to claim +${info.bonusCredits || 500} bonus credits.`,
              tone: 'success',
              duration: 5500,
            });
          }
        })
        .catch(() => {});
    } catch {
      // ignore URL errors
    }
  }, []);

  // Hydrate authoritative Passport from Firebase Auth session when signed in
  useEffect(() => {
    if (!auth) return undefined;
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setIsVerifiedAdmin(false);
        return;
      }
      if (isAuthorizedStaffEmail(fbUser.email)) {
        setIsVerifiedAdmin(true);
      }
      const existing = await refreshPassport();
      if (!existing && fbUser.email) {
        try {
          const token = await fbUser.getIdToken();
          const refCode = loadPendingReferralCode();
          const res = await fetch('/api/passport', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              action: 'activate',
              email: fbUser.email,
              name: fbUser.displayName || '',
              referredByCode: refCode || undefined,
            }),
          });
          const data = await res.json().catch(() => null);
          if (res.ok && data?.passport) {
            applyServerPassport({ ...data.passport, token });
            if (data.referralCredited) {
              try {
                window.localStorage.removeItem(PENDING_REF_STORAGE_KEY);
              } catch {}
              setPendingReferralCode('');
              notify({
                title: 'Referral Bonus Credited!',
                message: '+500 CR awarded to you and your inviter.',
                tone: 'success',
              });
            }
          }
        } catch {
          // ignore silent hydrate error
        }
      }
    });
    return () => unsubscribe();
  }, [refreshPassport, applyServerPassport]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(passport));
    } catch (_) {
      // Ignore storage quota errors
    }
    if (passport?.isAuthenticated && passport?.token && String(passport.token).startsWith('eyJ')) {
      pullCloudState(passport.token).catch(() => {});
    }
  }, [passport]);

  const signInPassport = useCallback(async ({ email, name = '' }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return { ok: false, error: 'Valid email is required.' };
    const displayName = name.trim() || cleanEmail.split('@')[0];
    analytics.enrichFirmographics({ email: cleanEmail });
    analytics.trackIntent('passport_activated', { domain: cleanEmail.split('@')[1] || '' });

    const refCode = loadPendingReferralCode();
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/passport', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'activate',
          email: cleanEmail,
          name: displayName,
          referredByCode: refCode || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && data.passport) {
        const token = await getActiveBearerToken();
        applyServerPassport({ ...data.passport, ...(token ? { token } : {}) });
        if (data.referralCredited) {
          try {
            window.localStorage.removeItem(PENDING_REF_STORAGE_KEY);
          } catch {}
          setPendingReferralCode('');
        }
        return { ok: true, passport: data.passport, referralCredited: Boolean(data.referralCredited) };
      }
      if (data && data.code !== 'DB_UNCONFIGURED' && res.status >= 400 && res.status < 500) {
        return { ok: false, error: data.error || 'Passport activation failed.' };
      }
    } catch {
      // Network unreachable in standalone/offline mode
    }

    // Offline / DB-unconfigured fallback (never auto-grants Admin without verified token)
    const token = await getActiveBearerToken();
    setPassport((prev) => ({
      ...prev,
      isAuthenticated: true,
      user: { email: cleanEmail, name: displayName },
      tier: prev.unlockedStacks.length > 0 ? 'Pro Stack' : 'Passport Member',
      credits: Math.max(prev.credits, 500),
      ...(token ? { token } : {}),
      recentActivity: [
        { label: `Passport activated for ${displayName}`, ts: Date.now() },
        ...prev.recentActivity.slice(0, 9),
      ],
    }));
    return { ok: true, offlineFallback: true };
  }, [applyServerPassport]);

  const signOutPassport = useCallback(() => {
    setIsVerifiedAdmin(false);
    setLocalAdminMode(false);
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(LOCAL_ADMIN_STORAGE_KEY);
      }
    } catch {}
    setPassport({
      ...DEFAULT_PASSPORT,
    });
  }, []);

  const setPassportTier = useCallback(
    async (nextTier) => {
      if (!effectiveIsAdmin) {
        return {
          ok: false,
          error: 'Tier changes require verified @sentaient.com Admin login or Stripe subscription checkout.',
        };
      }
      try {
        const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
        const res = await fetch('/api/passport', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            action: 'set_tier',
            tier: nextTier,
            email: passport?.user?.email,
          }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.ok) {
          if (data.passport) applyServerPassport({ ...data.passport, isAdmin: true });
          return { ok: true, passport: data.passport };
        }
        if (!isLocalhostHost()) {
          return { ok: false, error: data?.error || 'Unable to update Passport tier.' };
        }
      } catch {
        if (!isLocalhostHost()) {
          return { ok: false, error: 'Network error updating tier.' };
        }
      }

      // Localhost QA / DB-unconfigured admin tier simulation fallback
      let updatedPassport = null;
      setPassport((prev) => {
        updatedPassport = {
          ...prev,
          tier: nextTier,
          isAdmin: true,
          recentActivity: [
            { label: `Admin tier switch (Local QA): ${nextTier}`, ts: Date.now() },
            ...(Array.isArray(prev.recentActivity) ? prev.recentActivity.slice(0, 9) : []),
          ],
        };
        return updatedPassport;
      });
      return { ok: true, localSimulation: true, passport: updatedPassport };
    },
    [effectiveIsAdmin, passport?.user?.email, applyServerPassport]
  );

  // When an Admin switches into a lower tier to test the UX, honor the selected simulated tier strictly
  const isInstitutionalOrAdmin = effectiveIsAdmin
    ? ['institutional', 'admin', 'enterprise'].includes(String(passport?.tier || '').toLowerCase())
    : isVerifiedAdmin ||
      ['institutional', 'admin', 'enterprise'].includes(String(passport?.tier || '').toLowerCase());
  const canUseClipStudio = hasClipStudioAccess(passport, { strictTier: effectiveIsAdmin });
  const canUsePhotorealistic = hasPhotorealisticAccess(passport, { strictTier: effectiveIsAdmin });

  const spendCredits = useCallback(
    async (amount, reason) => {
      if (passport.isAuthenticated && passport.user?.email) {
        try {
          const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
          const res = await fetch('/api/passport', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              action: 'spend',
              email: passport.user.email,
              amount,
              reason,
            }),
          });
          const data = await res.json().catch(() => null);
          if (res.ok && data?.ok && data.passport) {
            applyServerPassport(data.passport);
            return true;
          }
          if (res.status === 402 || res.status === 400) {
            return false;
          }
        } catch {
          // fall through to local update
        }
      }

      let success = false;
      setPassport((prev) => {
        if (prev.credits < amount) return prev;
        success = true;
        return {
          ...prev,
          credits: prev.credits - amount,
          recentActivity: [
            { label: `${reason} (-${amount} cr)`, ts: Date.now() },
            ...prev.recentActivity.slice(0, 9),
          ],
        };
      });
      return success;
    },
    [passport.isAuthenticated, passport.user?.email, applyServerPassport]
  );

  const redeemCoupon = useCallback(
    async (couponCode) => {
      if (!passport.isAuthenticated || !passport.user?.email) {
        return { ok: false, error: 'Activate your Universal Passport first to redeem credit coupons.' };
      }
      try {
        const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
        const res = await fetch('/api/passport', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            action: 'redeem_coupon',
            email: passport.user.email,
            couponCode,
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.ok) {
          return { ok: false, error: data?.error || 'Could not redeem coupon code.' };
        }
        if (data.passport) applyServerPassport(data.passport);
        return { ok: true, creditsAwarded: data.creditsAwarded, credits: data.credits };
      } catch {
        return { ok: false, error: 'Network error redeeming coupon.' };
      }
    },
    [passport.isAuthenticated, passport.user?.email, applyServerPassport]
  );

  const getAppLaunchUrl = useCallback(
    (appUrl) => {
      if (!appUrl) return null;
      if (!passport.isAuthenticated || !passport.token || !String(passport.token).startsWith('eyJ')) {
        return appUrl;
      }
      const sep = appUrl.includes('?') ? '&' : '?';
      return `${appUrl}${sep}passport_token=${encodeURIComponent(passport.token)}`;
    },
    [passport.isAuthenticated, passport.token]
  );

  return (
    <PassportContext.Provider
      value={{
        passport,
        pendingReferralCode,
        isVerifiedAdmin: effectiveIsAdmin,
        isLocalhostOrigin,
        localAdminMode,
        enableLocalAdminMode,
        signInPassport,
        signOutPassport,
        setPassportTier,
        refreshPassport,
        redeemCoupon,
        isInstitutionalOrAdmin,
        canUseClipStudio,
        canUsePhotorealistic,
        spendCredits,
        getAppLaunchUrl,
      }}
    >
      {children}
    </PassportContext.Provider>
  );
}

export function usePassport() {
  const ctx = useContext(PassportContext);
  if (!ctx) {
    return {
      passport: DEFAULT_PASSPORT,
      pendingReferralCode: '',
      isVerifiedAdmin: false,
      isLocalhostOrigin: false,
      localAdminMode: false,
      enableLocalAdminMode: () => false,
      signInPassport: async () => ({ ok: false }),
      signOutPassport: () => {},
      setPassportTier: async () => ({ ok: false }),
      refreshPassport: async () => null,
      redeemCoupon: async () => ({ ok: false }),
      isInstitutionalOrAdmin: false,
      canUseClipStudio: false,
      canUsePhotorealistic: false,
      spendCredits: async () => true,
      getAppLaunchUrl: (url) => url,
    };
  }
  return ctx;
}
