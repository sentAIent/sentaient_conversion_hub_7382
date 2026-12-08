const USER_PREFS_STORAGE_KEY = 'sentaient_user_prefs_v1';
export const USER_PREFS_EVENT = 'sentaient:user-prefs-changed';

export const DEFAULT_USER_PREFS = Object.freeze({
  graphicsQuality: 'auto',
  reducedMotion: false,
  enableCommandPalette: true,
  ambientAudioEnabled: true,
  masterVolume: 80,
  feedbackPromptsEnabled: true,
  telemetryEnabled: true,
});

const VALID_GRAPHICS = new Set(['auto', 'ultra', 'balanced', 'performance']);

export function applyUserPreferencesToDocument(prefs) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  try {
    document.documentElement.dataset.reducedMotion = prefs.reducedMotion ? 'true' : 'false';
    document.documentElement.dataset.graphicsQuality = prefs.graphicsQuality || 'auto';
    window.__sentaientPrefs = { ...prefs };
  } catch {
    // ignore DOM write restrictions
  }
}

export function loadUserPreferences() {
  if (typeof window === 'undefined') return { ...DEFAULT_USER_PREFS };
  try {
    const raw = window.localStorage.getItem(USER_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_USER_PREFS };
    const parsed = JSON.parse(raw);
    const graphicsQuality = VALID_GRAPHICS.has(parsed?.graphicsQuality)
      ? parsed.graphicsQuality
      : DEFAULT_USER_PREFS.graphicsQuality;
    const rawVolume = Number(parsed?.masterVolume);
    const masterVolume = Number.isFinite(rawVolume)
      ? Math.max(0, Math.min(100, Math.round(rawVolume)))
      : DEFAULT_USER_PREFS.masterVolume;

    return {
      graphicsQuality,
      reducedMotion: Boolean(parsed?.reducedMotion),
      enableCommandPalette: parsed?.enableCommandPalette !== false,
      ambientAudioEnabled: parsed?.ambientAudioEnabled !== false,
      masterVolume,
      feedbackPromptsEnabled: parsed?.feedbackPromptsEnabled !== false,
      telemetryEnabled: parsed?.telemetryEnabled !== false,
    };
  } catch {
    return { ...DEFAULT_USER_PREFS };
  }
}

export function saveUserPreferences(patch = {}) {
  const current = loadUserPreferences();
  const next = {
    ...current,
    ...patch,
  };
  if (!VALID_GRAPHICS.has(next.graphicsQuality)) {
    next.graphicsQuality = DEFAULT_USER_PREFS.graphicsQuality;
  }
  const vol = Number(next.masterVolume);
  next.masterVolume = Number.isFinite(vol) ? Math.max(0, Math.min(100, Math.round(vol))) : 80;

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(USER_PREFS_STORAGE_KEY, JSON.stringify(next));
      applyUserPreferencesToDocument(next);
      window.dispatchEvent(new CustomEvent(USER_PREFS_EVENT, { detail: next }));
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export function resetUserPreferences() {
  return saveUserPreferences({ ...DEFAULT_USER_PREFS });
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
      else if (k === USER_PREFS_STORAGE_KEY || k === 'sentient_tour_seconds') bucket = 'preferences';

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
