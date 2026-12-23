import { useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';

export const SENTAIENT_INTERNAL_BRAND_IDS = new Set([
  'sentaient',
  'sphinx',
  'contangoquant',
  'contango',
  'liquid',
  'pyramid',
  'autopilot',
  'maya',
  'matrix',
  'lightspeed',
  'legaleagle',
  'legal',
  'mindwave',
  'elevate',
  'icebreaker',
  'interstellar',
  'fantasyquant',
  'fantasy',
]);

const INTERNAL_BRAND_PATTERN =
  /sentaient|autopilot|contango|fantasyquant|legaleagle|lightspeed|interstellar|icebreaker|mindwave|elevate|pyramid|sphinx|liquid|maya|matrix/i;

const DEMO_REVIEW_EMAILS = new Set(['review-demo@sentaient.com']);

export const CLIENT_BRAND_PROFILES_KEY = 'sentaient_autopilot_brand_profiles_v1';
export const CLIENT_LIBRARY_KEY = 'sentaient_autopilot_client_library_v1';
export const CLIENT_PLANS_KEY = 'sentaient_autopilot_client_plans_v1';

export function normalizeBrandKey(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function isAutopilotAdmin(currentUser) {
  if (!currentUser) return false;
  const cleanEmail = String(currentUser.email || '').trim().toLowerCase();
  if (DEMO_REVIEW_EMAILS.has(cleanEmail) || currentUser.previewOnly === true) {
    return false;
  }
  return Boolean(
    currentUser.isAdmin === true ||
      cleanEmail.endsWith('@sentaient.com') ||
      cleanEmail.endsWith('@sentaient.ai')
  );
}

export function isInternalSentaientBrand(brandOrId) {
  if (!brandOrId) return true; // Fail closed

  if (typeof brandOrId === 'string') {
    const key = normalizeBrandKey(brandOrId);
    if (!key) return true;
    return SENTAIENT_INTERNAL_BRAND_IDS.has(key) || INTERNAL_BRAND_PATTERN.test(key);
  }

  if (typeof brandOrId === 'object') {
    const idKey = normalizeBrandKey(brandOrId.id || brandOrId.brandId || brandOrId.brand_id || '');
    const nameKey = normalizeBrandKey(brandOrId.name || brandOrId.brandName || brandOrId.brand_name || '');

    // Always block spoofing an internal SentAIent brand by passing clientType: 'client'
    if (
      (idKey && (SENTAIENT_INTERNAL_BRAND_IDS.has(idKey) || INTERNAL_BRAND_PATTERN.test(idKey))) ||
      (nameKey && (SENTAIENT_INTERNAL_BRAND_IDS.has(nameKey) || INTERNAL_BRAND_PATTERN.test(nameKey)))
    ) {
      return true;
    }

    if (brandOrId.clientType && brandOrId.clientType !== 'client') {
      return true;
    }

    if (brandOrId.clientType === 'client' && (idKey || nameKey)) {
      return false;
    }

    return true;
  }

  return true;
}

export function canManageBrand(currentUser, brandOrId) {
  if (isAutopilotAdmin(currentUser)) return true;
  if (!brandOrId) return false;
  return !isInternalSentaientBrand(brandOrId);
}

export function useAutopilotAccess() {
  const { currentUser } = useAuth();
  const isAdmin = useMemo(() => isAutopilotAdmin(currentUser), [currentUser]);
  return useMemo(
    () => ({
      currentUser,
      isAdmin,
      canControlSentaient: isAdmin,
      isInternalBrand: isInternalSentaientBrand,
      canManageBrand: (brandOrId) => canManageBrand(currentUser, brandOrId),
    }),
    [currentUser, isAdmin]
  );
}

function safeReadJson(key, fallback) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadClientBrandProfiles() {
  const stored = safeReadJson(CLIENT_BRAND_PROFILES_KEY, {});
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {};
  const filtered = {};
  for (const [key, bp] of Object.entries(stored)) {
    if (!bp || typeof bp !== 'object') continue;
    if (isInternalSentaientBrand({ ...bp, id: bp.id || key })) continue;
    filtered[key] = { ...bp, id: bp.id || key, clientType: 'client' };
  }
  return filtered;
}

export function saveClientBrandProfileLocal(profile) {
  if (!profile || typeof profile !== 'object') {
    return { ok: false, error: 'Brand profile is required.' };
  }
  const rawName = String(profile.name || '').trim();
  const slug = String(profile.id || rawName)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  if (!slug || !rawName) {
    return { ok: false, error: 'Brand name and valid ID are required.' };
  }
  if (isInternalSentaientBrand(slug) || isInternalSentaientBrand(rawName)) {
    return {
      ok: false,
      adminRequired: true,
      error: 'That name is reserved for SentAIent internal brands. Please choose your own brand name.',
    };
  }

  const sanitized = {
    ...profile,
    id: slug,
    name: rawName,
    clientType: 'client',
    socialAccounts: {
      ...(profile.socialAccounts || {}),
      alsoPostToDefault: false,
    },
    updatedAt: new Date().toISOString(),
  };

  const existing = loadClientBrandProfiles();
  safeWriteJson(CLIENT_BRAND_PROFILES_KEY, { ...existing, [slug]: sanitized });
  return { ok: true, profile: sanitized };
}

export function loadClientLibraryItems(brandId = null) {
  const all = safeReadJson(CLIENT_LIBRARY_KEY, []);
  const list = Array.isArray(all) ? all : [];
  if (!brandId) return list;
  const target = normalizeBrandKey(brandId);
  return list.filter((item) => normalizeBrandKey(item?.brandId || item?.brandName) === target);
}

export function addClientLibraryItem(item) {
  if (!item || typeof item !== 'object') {
    return { ok: false, error: 'Library item is required.' };
  }
  const brandId = String(item.brandId || item.brandName || '').trim();
  if (!brandId || isInternalSentaientBrand(brandId)) {
    return {
      ok: false,
      adminRequired: true,
      error: 'Create or select your own brand to add items to your personal content library.',
    };
  }
  const existing = loadClientLibraryItems();
  const entry = {
    id: item.id || `clib_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    brandId,
    brandName: String(item.brandName || brandId).trim(),
    title: String(item.title || 'Untitled Asset').trim().slice(0, 140),
    caption: String(item.caption || '').trim().slice(0, 2000),
    platform: String(item.platform || 'instagram').trim().toLowerCase(),
    assetType: String(item.assetType || 'post').trim(),
    assetUrl: String(item.assetUrl || '').trim(),
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...existing.filter((x) => x.id !== entry.id)].slice(0, 200);
  safeWriteJson(CLIENT_LIBRARY_KEY, next);
  return { ok: true, item: entry, items: next };
}

export function deleteClientLibraryItem(id) {
  const existing = loadClientLibraryItems();
  const next = existing.filter((x) => x.id !== id);
  safeWriteJson(CLIENT_LIBRARY_KEY, next);
  return next;
}

export function loadClientPlans() {
  const plans = safeReadJson(CLIENT_PLANS_KEY, []);
  return Array.isArray(plans) ? plans : [];
}

export function saveClientPlanLocal(plan) {
  const existing = loadClientPlans();
  const entry = {
    ...plan,
    id: plan?.id || `cplan_${Date.now().toString(36)}`,
    workspaceScope: 'client',
    updated_at: new Date().toISOString(),
  };
  const next = [entry, ...existing.filter((p) => p.id !== entry.id)].slice(0, 20);
  safeWriteJson(CLIENT_PLANS_KEY, next);
  return entry;
}
