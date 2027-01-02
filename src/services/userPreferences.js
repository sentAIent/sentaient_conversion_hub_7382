import { getOrCreateAbAssignment, resolveExperimentPageTint } from './abExperiments';
import { WIDGET_TINT_STORAGE_KEY, loadWidgetTints } from './widgetTint';

export const USER_PREFS_STORAGE_KEY = 'sentaient_user_prefs_v1';
const USER_PREFS_DEFAULTS_VERSION = 3;
export const PAGE_TINT_SESSION_STORAGE_KEY = 'sentaient_page_tint_session_v2';
export const ACCOUNT_TINT_STORAGE_PREFIX = 'sentaient_account_tint_v2:';
export const PAGE_TINT_EXPLICIT_STORAGE_KEY = 'sentaient_page_tint_explicit_v2';
const PAGE_TINT_SCHEMA_VERSION = 2;
export const USER_PREFS_EVENT = 'sentaient:user-prefs-changed';
export const PAGE_TINT_EVENT = 'sentaient:page-tint-changed';

export const VALID_PAGE_TINT_MODES = new Set(['ambient', 'color', 'soft-light']);
export const VALID_TINT_AUTO_DISENGAGE_MODES = new Set(['ask', 'auto', 'keep']);

export const PAGE_TINT_SWATCHES = [
  '#60A9FF',
  '#A855F7',
  '#D8B4FE',
  '#00E5FF',
  '#10B981',
  '#FF5E1A',
  '#FB7185',
  '#FFD700',
];

export const RAINBOW_SWATCH_BG =
  'conic-gradient(from 0deg, #ff3b30, #ff9500, #ffcc00, #34c759, #00c7be, #007aff, #af52de, #ff2d55, #ff3b30)';

export const DEFAULT_PAGE_TINT = Object.freeze({
  enabled: false,
  color: '#60A9FF',
  rainbow: true,
  intensity: 1.0,
  mode: 'color',
  version: PAGE_TINT_SCHEMA_VERSION,
});

export const VALID_CURSOR_SHAPES = new Set([
  'default',
  'sun',
  'sun2',
  'crosshair',
  'moon',
  'heart',
  'lotus',
  'mindwave',
]);

export const DEFAULT_CURSOR_PREFS = Object.freeze({
  shape: 'sun2',
  color: '#60A9FF',
  secondaryColor: '#D8B4FE',
  opacity: 1.0,
  hoverEffect: true,
  explicit: false,
});

export const HUB_BACKGROUND_MODES = ['vortex', 'nebula', 'prism', 'warp', 'plasma', 'void'];
export const VALID_HUB_BACKGROUND_MODES = new Set(HUB_BACKGROUND_MODES);

export const HUB_BG_AUTO_MIN_SECONDS = 2;
export const HUB_BG_AUTO_MAX_SECONDS = 60;
export const HUB_BG_AUTO_DEFAULT_SECONDS = 8;
export const HUB_BG_AUTO_PRESETS = [4, 8, 15, 30];

function sanitizeHubBgAutoSeconds(raw) {
  const num = Number(raw);
  return Number.isFinite(num)
    ? Math.max(HUB_BG_AUTO_MIN_SECONDS, Math.min(HUB_BG_AUTO_MAX_SECONDS, Math.round(num)))
    : HUB_BG_AUTO_DEFAULT_SECONDS;
}

function resolveHubBackgroundMode(rawMode, rawLegacyBool) {
  if (VALID_HUB_BACKGROUND_MODES.has(rawMode)) {
    return rawMode;
  }
  if (rawLegacyBool === false) {
    return 'void';
  }
  return 'warp';
}

export const DEFAULT_USER_PREFS = Object.freeze({
  defaultsVersion: USER_PREFS_DEFAULTS_VERSION,
  graphicsQuality: 'auto',
  reducedMotion: false,
  enableCommandPalette: true,
  ambientAudioEnabled: true,
  masterVolume: 80,
  feedbackPromptsEnabled: true,
  telemetryEnabled: true,
  ringRotationDirection: 'paused',
  hubBackgroundMode: 'warp',
  hubBackgroundVortex: true,
  hubBackgroundAutoScroll: true,
  hubBackgroundAutoSeconds: HUB_BG_AUTO_DEFAULT_SECONDS,
  tintAutoDisengage: 'ask',
  cursor: DEFAULT_CURSOR_PREFS,
  pageTint: DEFAULT_PAGE_TINT,
});

const VALID_GRAPHICS = new Set(['auto', 'ultra', 'balanced', 'performance']);
export const VALID_RING_ROTATION_DIRECTIONS = new Set(['cw', 'ccw', 'paused']);

function sanitizeHexColor(raw, fallback) {
  const str = typeof raw === 'string' ? raw.trim() : '';
  return /^#[0-9a-fA-F]{6}$/.test(str) ? str.toUpperCase() : fallback;
}

export function sanitizePageTintPrefs(raw) {
  if (!raw || typeof raw !== 'object' || raw.version !== PAGE_TINT_SCHEMA_VERSION) {
    return {
      ...DEFAULT_PAGE_TINT,
      enabled: Boolean(raw && typeof raw === 'object' ? raw.enabled : false),
    };
  }
  const src = raw;
  const rawIntensity = Number(src.intensity);
  const intensity = Number.isFinite(rawIntensity)
    ? Math.max(0.05, Math.min(1.0, Math.round(rawIntensity * 100) / 100))
    : DEFAULT_PAGE_TINT.intensity;
  const mode = VALID_PAGE_TINT_MODES.has(src.mode) ? src.mode : DEFAULT_PAGE_TINT.mode;
  const out = {
    enabled: Boolean(src.enabled),
    color: sanitizeHexColor(src.color, DEFAULT_PAGE_TINT.color),
    rainbow: Boolean(src.rainbow),
    intensity,
    mode,
    version: PAGE_TINT_SCHEMA_VERSION,
  };
  if (src.userExplicit === true) {
    out.userExplicit = true;
  }
  const rawUpdatedAt = Number(src.updatedAt);
  if (Number.isFinite(rawUpdatedAt) && rawUpdatedAt > 0) {
    out.updatedAt = rawUpdatedAt;
  }
  return out;
}

export function loadExplicitPageTintOverride() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(PAGE_TINT_EXPLICIT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.userExplicit !== true) {
      return null;
    }
    return sanitizePageTintPrefs(parsed);
  } catch {
    return null;
  }
}

export function saveExplicitPageTintOverride(tint) {
  const next = sanitizePageTintPrefs({
    ...(tint || {}),
    userExplicit: true,
    updatedAt: Number(tint?.updatedAt) > 0 ? Number(tint.updatedAt) : Date.now(),
  });
  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.setItem(PAGE_TINT_EXPLICIT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota restrictions
    }
  }
  return next;
}

export function resolveAccountTintKey(currentUser, passport) {
  if (currentUser?.uid) {
    return `uid:${String(currentUser.uid).trim()}`;
  }
  const userEmail = String(currentUser?.email || '').trim().toLowerCase();
  if (userEmail) {
    return `email:${userEmail}`;
  }
  if (passport?.isAuthenticated && passport?.user?.email) {
    return `email:${String(passport.user.email).trim().toLowerCase()}`;
  }
  return null;
}

export function getExperimentDefaultUserPrefs() {
  const ab = getOrCreateAbAssignment();
  return {
    ...DEFAULT_USER_PREFS,
    ringRotationDirection: ab.ringRotation,
    hubBackgroundMode: ab.backgroundMode,
    hubBackgroundVortex: ab.backgroundMode !== 'void',
    hubBackgroundAutoScroll: ab.backgroundAutoScroll,
    cursor: { ...DEFAULT_CURSOR_PREFS },
    pageTint: resolveExperimentPageTint(ab, PAGE_TINT_SCHEMA_VERSION),
  };
}

export function loadSessionPageTint() {
  const expTint = () => resolveExperimentPageTint(getOrCreateAbAssignment(), PAGE_TINT_SCHEMA_VERSION);
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return expTint();
  }
  try {
    const raw = window.sessionStorage.getItem(PAGE_TINT_SESSION_STORAGE_KEY);
    return raw ? sanitizePageTintPrefs(JSON.parse(raw)) : expTint();
  } catch {
    return expTint();
  }
}

export function saveSessionPageTint(patch = {}) {
  const current = loadSessionPageTint();
  const next = sanitizePageTintPrefs({
    ...current,
    ...patch,
    userExplicit: true,
    updatedAt: Date.now(),
  });
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage?.setItem(PAGE_TINT_SESSION_STORAGE_KEY, JSON.stringify(next));
      saveExplicitPageTintOverride(next);
      if (typeof document !== 'undefined' && document.documentElement?.dataset) {
        document.documentElement.dataset.pageTintEnabled = next.enabled ? 'true' : 'false';
        document.documentElement.dataset.pageTintColor = next.color;
      }
      if (window.__sentaientPrefs && typeof window.__sentaientPrefs === 'object') {
        window.__sentaientPrefs = { ...window.__sentaientPrefs, pageTint: next };
      }
      window.dispatchEvent(new CustomEvent(PAGE_TINT_EVENT, { detail: { tint: next, scope: 'session' } }));
    } catch {
      // ignore storage quota restrictions
    }
  }
  return next;
}

export function loadAccountPageTint(accountKey) {
  if (!accountKey || typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(`${ACCOUNT_TINT_STORAGE_PREFIX}${accountKey}`);
    return raw ? sanitizePageTintPrefs(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveAccountPageTint(accountKey, patch = {}) {
  const existing = loadAccountPageTint(accountKey) || loadUserPreferences().pageTint || DEFAULT_PAGE_TINT;
  const next = sanitizePageTintPrefs({
    ...existing,
    ...patch,
    userExplicit: true,
    updatedAt: Date.now(),
  });
  if (typeof window !== 'undefined') {
    try {
      if (accountKey) {
        window.localStorage?.setItem(`${ACCOUNT_TINT_STORAGE_PREFIX}${accountKey}`, JSON.stringify(next));
      }
      saveExplicitPageTintOverride(next);
      saveUserPreferences({ pageTint: next });
      if (typeof document !== 'undefined' && document.documentElement?.dataset) {
        document.documentElement.dataset.pageTintEnabled = next.enabled ? 'true' : 'false';
        document.documentElement.dataset.pageTintColor = next.color;
      }
      if (window.__sentaientPrefs && typeof window.__sentaientPrefs === 'object') {
        window.__sentaientPrefs = { ...window.__sentaientPrefs, pageTint: next };
      }
      window.dispatchEvent(
        new CustomEvent(PAGE_TINT_EVENT, { detail: { tint: next, scope: 'account', accountKey } })
      );
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export function sanitizeCursorPrefs(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const rawOpacity = Number(src.opacity);
  const opacity = Number.isFinite(rawOpacity)
    ? Math.max(0.2, Math.min(1.0, Math.round(rawOpacity * 20) / 20))
    : DEFAULT_CURSOR_PREFS.opacity;
  const explicit = Boolean(src.explicit);
  let shape = VALID_CURSOR_SHAPES.has(src.shape) ? src.shape : DEFAULT_CURSOR_PREFS.shape;
  if (shape === 'default' && !explicit) {
    shape = DEFAULT_CURSOR_PREFS.shape;
  }
  return {
    shape,
    color: sanitizeHexColor(src.color, DEFAULT_CURSOR_PREFS.color),
    secondaryColor: sanitizeHexColor(src.secondaryColor, DEFAULT_CURSOR_PREFS.secondaryColor),
    opacity,
    hoverEffect: src.hoverEffect !== false,
    explicit,
  };
}

export function applyUserPreferencesToDocument(prefs) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  try {
    const bgMode = resolveHubBackgroundMode(prefs.hubBackgroundMode, prefs.hubBackgroundVortex);
    document.documentElement.dataset.reducedMotion = prefs.reducedMotion ? 'true' : 'false';
    document.documentElement.dataset.graphicsQuality = prefs.graphicsQuality || 'auto';
    document.documentElement.dataset.ringRotationDirection = prefs.ringRotationDirection || 'paused';
    document.documentElement.dataset.hubBackgroundMode = bgMode;
    document.documentElement.dataset.hubBackgroundVortex = bgMode === 'void' ? 'false' : 'true';
    document.documentElement.dataset.cursorShape = prefs.cursor?.shape || 'sun2';
    document.documentElement.dataset.pageTintColor = prefs.pageTint?.color || DEFAULT_PAGE_TINT.color;
    document.documentElement.dataset.pageTintEnabled = prefs.pageTint?.enabled ? 'true' : 'false';
    document.documentElement.dataset.tintAutoDisengage = prefs.tintAutoDisengage || 'ask';
    window.__sentaientPrefs = { ...prefs, hubBackgroundMode: bgMode, hubBackgroundVortex: bgMode !== 'void' };
  } catch {
    // ignore DOM write restrictions
  }
}

export function loadUserPreferences() {
  const expDefaults = getExperimentDefaultUserPrefs();
  if (typeof window === 'undefined') {
    return expDefaults;
  }
  try {
    const raw = window.localStorage.getItem(USER_PREFS_STORAGE_KEY);
    if (!raw) return expDefaults;
    const parsed = JSON.parse(raw);
    const graphicsQuality = VALID_GRAPHICS.has(parsed?.graphicsQuality)
      ? parsed.graphicsQuality
      : expDefaults.graphicsQuality;
    const isCurrentDefaults = parsed?.defaultsVersion === USER_PREFS_DEFAULTS_VERSION;
    const ringRotationDirection = isCurrentDefaults && VALID_RING_ROTATION_DIRECTIONS.has(parsed?.ringRotationDirection)
      ? parsed.ringRotationDirection
      : expDefaults.ringRotationDirection;
    const rawVolume = Number(parsed?.masterVolume);
    const masterVolume = Number.isFinite(rawVolume)
      ? Math.max(0, Math.min(100, Math.round(rawVolume)))
      : expDefaults.masterVolume;

    const hubBackgroundMode = isCurrentDefaults
      ? resolveHubBackgroundMode(parsed?.hubBackgroundMode, parsed?.hubBackgroundVortex)
      : expDefaults.hubBackgroundMode;
    const hubBackgroundAutoScroll = isCurrentDefaults
      ? (typeof parsed?.hubBackgroundAutoScroll === 'boolean'
          ? parsed.hubBackgroundAutoScroll
          : expDefaults.hubBackgroundAutoScroll)
      : expDefaults.hubBackgroundAutoScroll;
    const pageTint = isCurrentDefaults && parsed?.pageTint
      ? sanitizePageTintPrefs(parsed.pageTint)
      : expDefaults.pageTint;
    const tintAutoDisengage = VALID_TINT_AUTO_DISENGAGE_MODES.has(parsed?.tintAutoDisengage)
      ? parsed.tintAutoDisengage
      : 'ask';

    return {
      defaultsVersion: USER_PREFS_DEFAULTS_VERSION,
      graphicsQuality,
      reducedMotion: Boolean(parsed?.reducedMotion),
      enableCommandPalette: parsed?.enableCommandPalette !== false,
      ambientAudioEnabled: parsed?.ambientAudioEnabled !== false,
      masterVolume,
      feedbackPromptsEnabled: parsed?.feedbackPromptsEnabled !== false,
      telemetryEnabled: parsed?.telemetryEnabled !== false,
      ringRotationDirection,
      hubBackgroundMode,
      hubBackgroundVortex: hubBackgroundMode !== 'void',
      hubBackgroundAutoScroll,
      hubBackgroundAutoSeconds: sanitizeHubBgAutoSeconds(parsed?.hubBackgroundAutoSeconds),
      tintAutoDisengage,
      cursor: sanitizeCursorPrefs(parsed?.cursor),
      pageTint,
    };
  } catch {
    return expDefaults;
  }
}

export function saveUserPreferences(patch = {}) {
  const current = loadUserPreferences();
  const next = {
    ...current,
    ...patch,
    cursor: sanitizeCursorPrefs(
      patch?.cursor ? { ...current.cursor, ...patch.cursor } : current.cursor
    ),
    pageTint: sanitizePageTintPrefs(
      patch?.pageTint ? { ...current.pageTint, ...patch.pageTint } : current.pageTint
    ),
  };
  if (!VALID_GRAPHICS.has(next.graphicsQuality)) {
    next.graphicsQuality = DEFAULT_USER_PREFS.graphicsQuality;
  }
  if (!VALID_RING_ROTATION_DIRECTIONS.has(next.ringRotationDirection)) {
    next.ringRotationDirection = DEFAULT_USER_PREFS.ringRotationDirection;
  }
  if (!VALID_TINT_AUTO_DISENGAGE_MODES.has(next.tintAutoDisengage)) {
    next.tintAutoDisengage = DEFAULT_USER_PREFS.tintAutoDisengage;
  }
  let nextBgMode;
  if (VALID_HUB_BACKGROUND_MODES.has(patch?.hubBackgroundMode)) {
    nextBgMode = patch.hubBackgroundMode;
  } else if (typeof patch?.hubBackgroundVortex === 'boolean') {
    nextBgMode = patch.hubBackgroundVortex
      ? current.hubBackgroundMode === 'void'
        ? 'warp'
        : current.hubBackgroundMode
      : 'void';
  } else {
    nextBgMode = resolveHubBackgroundMode(next.hubBackgroundMode, next.hubBackgroundVortex);
  }
  next.defaultsVersion = USER_PREFS_DEFAULTS_VERSION;
  next.hubBackgroundMode = nextBgMode;
  next.hubBackgroundVortex = nextBgMode !== 'void';
  next.hubBackgroundAutoScroll = Boolean(next.hubBackgroundAutoScroll);
  next.hubBackgroundAutoSeconds = sanitizeHubBgAutoSeconds(next.hubBackgroundAutoSeconds);
  const vol = Number(next.masterVolume);
  next.masterVolume = Number.isFinite(vol) ? Math.max(0, Math.min(100, Math.round(vol))) : 80;

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(USER_PREFS_STORAGE_KEY, JSON.stringify(next));
      applyUserPreferencesToDocument(next);
      window.dispatchEvent(
        new CustomEvent(USER_PREFS_EVENT, {
          detail: { ...next, _changedKeys: Object.keys(patch || {}) },
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export function resetUserPreferences() {
  return saveUserPreferences(getExperimentDefaultUserPrefs());
}

export function getLocalStorageSummary() {
  const emptyBuckets = {
    passport: { keys: 0, kb: 0 },
    maya: { keys: 0, kb: 0 },
    analytics: { keys: 0, kb: 0 },
    preferences: { keys: 0, kb: 0 },
    other: { keys: 0, kb: 0 },
  };
  if (typeof window === 'undefined' || !window.localStorage) {
    return { totalKeys: 0, totalKB: 0, buckets: emptyBuckets };
  }

  let totalBytes = 0;
  const rawBytes = { passport: 0, maya: 0, analytics: 0, preferences: 0, other: 0 };

  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (!k) continue;
      const v = window.localStorage.getItem(k) || '';
      const bytes = (k.length + v.length) * 2;
      totalBytes += bytes;

      let bucket = 'other';
      if (k.startsWith('sentaient_passport')) bucket = 'passport';
      else if (k.startsWith('sentaient_maya') || k.startsWith('maya_')) bucket = 'maya';
      else if (k.startsWith('sentaient_analytics') || k.startsWith('sentaient_feedback')) bucket = 'analytics';
      else if (k === USER_PREFS_STORAGE_KEY || k === 'sentient_tour_seconds' || k.startsWith(ACCOUNT_TINT_STORAGE_PREFIX) || k === WIDGET_TINT_STORAGE_KEY) bucket = 'preferences';

      emptyBuckets[bucket].keys += 1;
      rawBytes[bucket] += bytes;
    }
  } catch {
    // ignore storage access issues
  }

  for (const key of Object.keys(emptyBuckets)) {
    emptyBuckets[key].kb = Number((rawBytes[key] / 1024).toFixed(1));
  }

  return {
    totalKeys: window.localStorage.length,
    totalKB: Number((totalBytes / 1024).toFixed(1)),
    buckets: emptyBuckets,
  };
}

export function exportUserDataBundle() {
  if (typeof window === 'undefined') return null;
  const parseSafe = (key) => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return window.localStorage.getItem(key);
    }
  };

  const bundle = {
    exportedAt: new Date().toISOString(),
    app: 'sentAIent Ecosystem',
    preferences: loadUserPreferences(),
    widgetTints: loadWidgetTints(),
    tourSeconds: parseSafe('sentient_tour_seconds'),
    passport: parseSafe('sentaient_passport_v1'),
    maya: {
      theme: parseSafe('sentaient_maya_theme_v1'),
      modality: parseSafe('sentaient_maya_modality_v1'),
      avatar: parseSafe('sentaient_maya_avatar_v1'),
      memories: parseSafe('sentaient_maya_memories_v1'),
      knowledgeBase: parseSafe('sentaient_maya_kb_v1'),
      pronunciations: parseSafe('sentaient_maya_pronunciations_v1'),
    },
  };

  try {
    const json = JSON.stringify(bundle, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sentaient-my-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // ignore download trigger restrictions
  }
  return bundle;
}

export function clearAnalyticsLocalData() {
  if (typeof window === 'undefined' || !window.localStorage) return 0;
  let removed = 0;
  try {
    const toDelete = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && (k.startsWith('sentaient_analytics') || k.startsWith('sentaient_feedback'))) {
        toDelete.push(k);
      }
    }
    for (const k of toDelete) {
      window.localStorage.removeItem(k);
      removed += 1;
    }
  } catch {
    // ignore
  }
  return removed;
}

export async function nukeAllLocalData() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage?.clear();
  } catch {
    // ignore
  }
  try {
    window.sessionStorage?.clear();
  } catch {
    // ignore
  }
  try {
    if (window.indexedDB && typeof window.indexedDB.databases === 'function') {
      const databases = await window.indexedDB.databases();
      for (const db of databases) {
        if (db?.name) {
          window.indexedDB.deleteDatabase(db.name);
        }
      }
    } else if (window.indexedDB) {
      window.indexedDB.deleteDatabase('LocalRAGDB');
    }
  } catch {
    // ignore
  }
  window.location.reload();
}
