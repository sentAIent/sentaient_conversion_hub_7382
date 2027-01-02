import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '../data');
const DEFAULT_PROFILES_FILE = path.join(DATA_DIR, 'alert_profiles.json');

const PROFILE_ID_REGEX = /^(sphx|uid)_[a-zA-Z0-9_-]{6,128}$/;

let customStorePath = null;
let writeQueue = Promise.resolve();

export function setProfileStorePath(filePath) {
  customStorePath = filePath || null;
}

function getStorePath() {
  return customStorePath || DEFAULT_PROFILES_FILE;
}

export function hashSyncToken(token) {
  return crypto.createHash('sha256').update(String(token || '')).digest('hex');
}

export function verifySyncToken(storedHash, candidateToken) {
  if (!storedHash || !candidateToken || typeof storedHash !== 'string' || typeof candidateToken !== 'string') {
    return false;
  }
  const candidateHash = hashSyncToken(candidateToken);
  const a = Buffer.from(storedHash, 'hex');
  const b = Buffer.from(candidateHash, 'hex');
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function validateProfileId(id) {
  return typeof id === 'string' && PROFILE_ID_REGEX.test(id.trim());
}

export function getLocalDateIsoForTimezone(timezone = 'UTC', date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {}
  return date.toISOString().slice(0, 10);
}

export function sanitizeHomeLocation(loc, fallback = { lat: 39.8283, lon: -98.5795, zoom: 4.2 }) {
  if (!loc || typeof loc !== 'object') return fallback;
  const lat = Number(loc.lat);
  const lon = Number(loc.lon ?? loc.lng);
  const zoom = Number(loc.zoom ?? fallback.zoom ?? 4.2);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return fallback;
  }
  return {
    lat,
    lon,
    zoom: Number.isFinite(zoom) ? zoom : 4.2,
  };
}

export function pruneMonitorState(monitorState = {}, timezone = 'UTC', now = Date.now()) {
  const prevCooldown = monitorState?.cooldownMap && typeof monitorState.cooldownMap === 'object' ? monitorState.cooldownMap : {};
  const nextCooldown = {};
  for (const [k, ts] of Object.entries(prevCooldown)) {
    const n = Number(ts);
    if (Number.isFinite(n) && now - n <= 24 * 60 * 60 * 1000) {
      nextCooldown[k] = n;
    }
  }

  const todayIso = getLocalDateIsoForTimezone(timezone, new Date(now));
  const prevSun = monitorState?.sunMilestonesSent && typeof monitorState.sunMilestonesSent === 'object' ? monitorState.sunMilestonesSent : {};
  const nextSun = {};
  for (const [k, ts] of Object.entries(prevSun)) {
    if (k.startsWith(todayIso)) {
      nextSun[k] = ts;
    }
  }

  const recent = Array.isArray(monitorState?.recentBackgroundAlerts)
    ? monitorState.recentBackgroundAlerts.slice(0, 50)
    : [];

  const prevBaselines =
    monitorState?.gaugeBaselines && typeof monitorState.gaugeBaselines === 'object'
      ? monitorState.gaugeBaselines
      : {};
  const nextBaselines = {};
  for (const [k, v] of Object.entries(prevBaselines).slice(0, 40)) {
    if (v && typeof v === 'object') nextBaselines[k] = v;
  }

  const seenWeatherModIds = Array.isArray(monitorState?.seenWeatherModIds)
    ? monitorState.seenWeatherModIds.filter((x) => typeof x === 'string' && x).slice(-200)
    : [];

  const lastTapWaterCheckedAt =
    Number.isFinite(Number(monitorState?.lastTapWaterCheckedAt)) && Number(monitorState.lastTapWaterCheckedAt) > 0
      ? Number(monitorState.lastTapWaterCheckedAt)
      : null;

  return {
    cooldownMap: nextCooldown,
    sunMilestonesSent: nextSun,
    gaugeBaselines: nextBaselines,
    seenWeatherModIds,
    lastTapWaterCheckedAt,
    lastEvaluatedAt: monitorState?.lastEvaluatedAt || null,
    lastSummary: monitorState?.lastSummary || null,
    recentBackgroundAlerts: recent,
  };
}

export function sanitizeProfileResponse(profile) {
  if (!profile || typeof profile !== 'object') return null;
  const { tokenHash, ...rest } = profile;
  return {
    ...rest,
    monitorState: {
      lastEvaluatedAt: profile.monitorState?.lastEvaluatedAt || null,
      lastSummary: profile.monitorState?.lastSummary || null,
      recentBackgroundAlerts: Array.isArray(profile.monitorState?.recentBackgroundAlerts)
        ? profile.monitorState.recentBackgroundAlerts.slice(0, 50)
        : [],
    },
  };
}

async function readStore() {
  const filePath = getStorePath();
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.profiles && typeof parsed.profiles === 'object') {
      return parsed;
    }
  } catch {}
  return { profiles: {} };
}

async function writeStore(store) {
  const filePath = getStorePath();
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tempFile = `${filePath}.tmp.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`;
  await fs.writeFile(tempFile, JSON.stringify(store, null, 2), 'utf8');
  await fs.rename(tempFile, filePath);
}

function enqueueWrite(task) {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => {});
  return next;
}

export async function getProfile(profileId, syncToken) {
  if (!validateProfileId(profileId)) {
    return { ok: false, status: 400, error: 'Invalid profileId format.' };
  }
  const store = await readStore();
  const existing = store.profiles[profileId];
  if (!existing) {
    return { ok: false, status: 404, error: 'Alert profile not found.' };
  }
  if (!verifySyncToken(existing.tokenHash, syncToken)) {
    return { ok: false, status: 401, error: 'Invalid sync token for this profile.' };
  }
  return { ok: true, profile: sanitizeProfileResponse(existing), storageBackend: 'sphinx-core' };
}

export async function getFullProfileForMonitor(profileId, syncToken) {
  if (!validateProfileId(profileId)) {
    return { ok: false, status: 400, error: 'Invalid profileId format.' };
  }
  const store = await readStore();
  const existing = store.profiles[profileId];
  if (!existing) {
    return { ok: false, status: 404, error: 'Alert profile not found.' };
  }
  if (!verifySyncToken(existing.tokenHash, syncToken)) {
    return { ok: false, status: 401, error: 'Invalid sync token for this profile.' };
  }
  return { ok: true, profile: existing };
}

export async function upsertProfile({
  profileId,
  syncToken,
  uid = null,
  prefs,
  homeLocation,
  timezone = 'UTC',
  backgroundMonitoringEnabled,
}) {
  if (!validateProfileId(profileId)) {
    return { ok: false, status: 400, error: 'Invalid profileId format.' };
  }
  if (!syncToken || typeof syncToken !== 'string' || syncToken.trim().length < 16) {
    return { ok: false, status: 400, error: 'syncToken (min 16 chars) is required.' };
  }

  return enqueueWrite(async () => {
    const store = await readStore();
    const existing = store.profiles[profileId];
    if (existing && !verifySyncToken(existing.tokenHash, syncToken)) {
      return { ok: false, status: 401, error: 'Invalid sync token for existing profile.' };
    }

    const nowIso = new Date().toISOString();
    const tz = typeof timezone === 'string' && timezone.trim() ? timezone.trim().slice(0, 64) : existing?.timezone || 'UTC';
    const nextHome = sanitizeHomeLocation(homeLocation, existing?.homeLocation);
    const nextBgEnabled =
      typeof backgroundMonitoringEnabled === 'boolean'
        ? backgroundMonitoringEnabled
        : Boolean(existing?.backgroundMonitoringEnabled);

    const record = {
      profileId,
      tokenHash: existing?.tokenHash || hashSyncToken(syncToken),
      uid: uid || existing?.uid || null,
      backgroundMonitoringEnabled: nextBgEnabled,
      homeLocation: nextHome,
      timezone: tz,
      prefs: prefs && typeof prefs === 'object' ? prefs : existing?.prefs || {},
      monitorState: pruneMonitorState(existing?.monitorState, tz),
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    store.profiles[profileId] = record;
    await writeStore(store);

    return {
      ok: true,
      profileId: record.profileId,
      updatedAt: record.updatedAt,
      backgroundMonitoringEnabled: record.backgroundMonitoringEnabled,
      storageBackend: 'sphinx-core',
      profile: sanitizeProfileResponse(record),
    };
  });
}

export async function deleteProfile(profileId, syncToken) {
  if (!validateProfileId(profileId)) {
    return { ok: false, status: 400, error: 'Invalid profileId format.' };
  }
  return enqueueWrite(async () => {
    const store = await readStore();
    const existing = store.profiles[profileId];
    if (!existing) {
      return { ok: true, deleted: false, storageBackend: 'sphinx-core' };
    }
    if (!verifySyncToken(existing.tokenHash, syncToken)) {
      return { ok: false, status: 401, error: 'Invalid sync token for this profile.' };
    }
    delete store.profiles[profileId];
    await writeStore(store);
    return { ok: true, deleted: true, profileId, storageBackend: 'sphinx-core' };
  });
}

export async function listActiveMonitorProfiles() {
  const store = await readStore();
  return Object.values(store.profiles).filter(
    (p) => p && p.backgroundMonitoringEnabled === true && p.prefs?.enabled !== false
  );
}

export async function saveMonitorState(profileId, monitorState) {
  if (!validateProfileId(profileId)) return false;
  return enqueueWrite(async () => {
    const store = await readStore();
    const existing = store.profiles[profileId];
    if (!existing) return false;
    existing.monitorState = pruneMonitorState(monitorState, existing.timezone || 'UTC');
    store.profiles[profileId] = existing;
    await writeStore(store);
    return true;
  });
}

export async function getProfileStoreStats() {
  const store = await readStore();
  const all = Object.values(store.profiles);
  const active = all.filter((p) => p?.backgroundMonitoringEnabled === true);
  return {
    totalProfiles: all.length,
    activeProfiles: active.length,
  };
}
