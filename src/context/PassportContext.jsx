import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import analytics from '../services/ComprehensiveAnalytics';

const STORAGE_KEY = 'sentaient_passport_v1';

const DEFAULT_PASSPORT = {
  isAuthenticated: false,
  user: null,
  tier: 'Explorer',
  credits: 250,
  unlockedStacks: [],
  recentActivity: [],
  token: null,
};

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

export function PassportProvider({ children }) {
  const [passport, setPassport] = useState(loadStoredPassport);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(passport));
    } catch (_) {
      // Ignore storage quota errors
    }
  }, [passport]);

  const signInPassport = useCallback(({ email, name = '' }) => {
    const cleanEmail = String(email || '').trim();
    if (!cleanEmail) return;
    const displayName = name.trim() || cleanEmail.split('@')[0];
    const token = `sp_${btoa(cleanEmail).replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)}`;
    analytics.enrichFirmographics({ email: cleanEmail });
    analytics.trackIntent('passport_activated', { domain: cleanEmail.split('@')[1] || '' });
    setPassport((prev) => ({
      ...prev,
      isAuthenticated: true,
      user: { email: cleanEmail, name: displayName },
      tier: prev.unlockedStacks.length > 0 ? 'Pro Stack' : 'Passport Member',
      credits: Math.max(prev.credits, 500),
      token,
      recentActivity: [
        { label: `Passport activated for ${displayName}`, ts: Date.now() },
        ...prev.recentActivity.slice(0, 9),
      ],
    }));
  }, []);

  const signOutPassport = useCallback(() => {
    setPassport((prev) => ({
      ...prev,
      isAuthenticated: false,
      user: null,
      token: null,
      tier: 'Explorer',
    }));
  }, []);

  const setPassportTier = useCallback((nextTier) => {
    const allowed = new Set(['Explorer', 'Passport Member', 'Pro Stack', 'Institutional', 'Admin']);
    const cleanTier = allowed.has(nextTier) ? nextTier : 'Explorer';
    setPassport((prev) => ({
      ...prev,
      tier: cleanTier,
      recentActivity: [
        { label: `Switched tier to ${cleanTier}`, ts: Date.now() },
        ...prev.recentActivity.slice(0, 9),
      ],
    }));
  }, []);

  const isInstitutionalOrAdmin = ['institutional', 'admin', 'enterprise'].includes(
    String(passport?.tier || '').toLowerCase()
  );

  const spendCredits = useCallback((amount, reason) => {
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
  }, []);

  const activateStack = useCallback((stackId, stackName) => {
    setPassport((prev) => {
      const nextStacks = prev.unlockedStacks.includes(stackId)
        ? prev.unlockedStacks
        : [...prev.unlockedStacks, stackId];
      return {
        ...prev,
        tier: 'Pro Stack',
        credits: prev.credits + 1000,
        unlockedStacks: nextStacks,
        recentActivity: [
          { label: `Provisioned ${stackName} (+1,000 cr)`, ts: Date.now() },
          ...prev.recentActivity.slice(0, 9),
        ],
      };
    });
  }, []);

  const getAppLaunchUrl = useCallback(
    (appUrl) => {
      if (!appUrl) return null;
      if (!passport.isAuthenticated || !passport.token) return appUrl;
      const sep = appUrl.includes('?') ? '&' : '?';
      return `${appUrl}${sep}passport_token=${encodeURIComponent(passport.token)}`;
    },
    [passport.isAuthenticated, passport.token]
  );

  return (
    <PassportContext.Provider
      value={{
        passport,
        signInPassport,
        signOutPassport,
        setPassportTier,
        isInstitutionalOrAdmin,
        spendCredits,
        activateStack,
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
      signInPassport: () => {},
      signOutPassport: () => {},
      setPassportTier: () => {},
      isInstitutionalOrAdmin: false,
      spendCredits: () => true,
      activateStack: () => {},
      getAppLaunchUrl: (url) => url,
    };
  }
  return ctx;
}
