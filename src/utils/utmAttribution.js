/**
 * End-to-end UTM & Maya attribution persistence (30-day TTL in localStorage + sessionStorage)
 * and lightweight conversion event logging into /.netlify/functions/analytics-ingest.
 */
export const UTM_STORAGE_KEY = 'sentaient_utm_attribution_v1';
export const LEGACY_UTM_SESSION_KEY = 'sentaient_utm_attribution';
export const UTM_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const UTM_FIELDS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'brand',
  'mayaApp',
  'mayaAvatar',
  'mayaTopic',
  'from',
];

function safeReadJson(storage, key) {
  try {
    if (!storage) return null;
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function safeWriteJson(storage, key, value) {
  try {
    if (!storage) return;
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing restrictions
  }
}

function isFresh(record, nowMs = Date.now()) {
  if (!record || typeof record !== 'object') return false;
  if (!record.capturedAt) return true;
  const ts = Date.parse(record.capturedAt);
  if (!Number.isFinite(ts)) return true;
  return nowMs - ts <= UTM_TTL_MS;
}

export function getStoredUtmAttribution(options = {}) {
  const nowMs = options.nowMs ?? Date.now();
  const ls = options.localStorage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  const ss = options.sessionStorage ?? (typeof window !== 'undefined' ? window.sessionStorage : null);

  const persisted = safeReadJson(ls, UTM_STORAGE_KEY);
  const session = safeReadJson(ss, LEGACY_UTM_SESSION_KEY);

  const merged = {};
  if (isFresh(persisted, nowMs)) Object.assign(merged, persisted);
  if (isFresh(session, nowMs)) Object.assign(merged, session);
  return merged;
}

export function captureUtmAttribution(search = '', pathname = '/', options = {}) {
  const nowMs = options.nowMs ?? Date.now();
  const ls = options.localStorage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  const ss = options.sessionStorage ?? (typeof window !== 'undefined' ? window.sessionStorage : null);

  const params = new URLSearchParams(search || '');
  const captured = {};
  let hasAny = false;

  for (const key of UTM_FIELDS) {
    const val = params.get(key);
    if (val) {
      captured[key] = String(val).slice(0, 200);
      hasAny = true;
    }
  }

  if (!hasAny) return null;

  const existing = getStoredUtmAttribution({ nowMs, localStorage: ls, sessionStorage: ss });
  const next = {
    ...existing,
    ...captured,
    landingPath: pathname || existing.landingPath || '/',
    capturedAt: new Date(nowMs).toISOString(),
  };

  safeWriteJson(ss, LEGACY_UTM_SESSION_KEY, next);
  safeWriteJson(ls, UTM_STORAGE_KEY, next);
  return next;
}

export function buildCheckoutAttributionMetadata(extra = {}, options = {}) {
  const stored = getStoredUtmAttribution(options);
  const keys = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_content',
    'utm_term',
    'landingPath',
    'brand',
  ];
  const out = {};
  for (const k of keys) {
    if (stored[k]) {
      out[k] = String(stored[k]).slice(0, 200);
    }
  }
  if (extra && typeof extra === 'object') {
    for (const [k, v] of Object.entries(extra)) {
      if (v !== undefined && v !== null && v !== '') {
        out[k] = String(v).slice(0, 200);
      }
    }
  }
  return out;
}

export function trackConversionEvent(type, payload = {}) {
  try {
    if (typeof fetch !== 'function') return;
    const attrib = getStoredUtmAttribution();
    const body = {
      type,
      payload: {
        ...attrib,
        ...payload,
        path: payload.path || (typeof window !== 'undefined' ? window.location.pathname : '/'),
        appName: payload.appName || payload.brand || attrib.brand || attrib.utm_campaign || attrib.mayaApp || 'sentaient',
      },
    };
    fetch('/.netlify/functions/analytics-ingest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => {});
  } catch {
    // Non-blocking telemetry
  }
}
