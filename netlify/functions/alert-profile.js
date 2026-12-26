const crypto = require('crypto');
let admin = null;
try {
  admin = require('firebase-admin');
} catch {}

const PROFILE_ID_REGEX = /^(sphx|uid)_[a-zA-Z0-9_-]{6,128}$/;
const COLLECTION_NAME = 'sphinx_alert_profiles';

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Sync-Token, X-Internal-Key',
    },
    body: JSON.stringify(payload),
  };
}

function getFirebaseAdmin() {
  if (!admin) return null;
  if (!admin.apps.length) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

    if (projectId && clientEmail && privateKey) {
      admin.initializeApp({
        credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
      });
    } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      admin.initializeApp();
    } else {
      return null;
    }
  }
  return admin;
}

function getSupabaseConfig() {
  const url = String(process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceKey || url.includes('dummy') || url.includes('placeholder')) {
    return null;
  }
  return { url, serviceKey };
}

function hashSyncToken(token) {
  return crypto.createHash('sha256').update(String(token || '')).digest('hex');
}

function verifySyncToken(storedHash, candidateToken) {
  if (!storedHash || !candidateToken || typeof storedHash !== 'string' || typeof candidateToken !== 'string') {
    return false;
  }
  const candidateHash = hashSyncToken(candidateToken);
  const a = Buffer.from(storedHash, 'hex');
  const b = Buffer.from(candidateHash, 'hex');
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function validateProfileId(id) {
  return typeof id === 'string' && PROFILE_ID_REGEX.test(id.trim());
}

function getLocalDateIsoForTimezone(timezone = 'UTC', date = new Date()) {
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

function sanitizeHomeLocation(loc, fallback = { lat: 39.8283, lon: -98.5795, zoom: 4.2 }) {
  if (!loc || typeof loc !== 'object') return fallback;
  const lat = Number(loc.lat);
  const lon = Number(loc.lon ?? loc.lng);
  const zoom = Number(loc.zoom ?? fallback.zoom ?? 4.2);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return fallback;
  }
  return { lat, lon, zoom: Number.isFinite(zoom) ? zoom : 4.2 };
}

function pruneMonitorState(monitorState = {}, timezone = 'UTC', now = Date.now()) {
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

  return {
    cooldownMap: nextCooldown,
    sunMilestonesSent: nextSun,
    lastEvaluatedAt: monitorState?.lastEvaluatedAt || null,
    lastSummary: monitorState?.lastSummary || null,
    recentBackgroundAlerts: recent,
  };
}

function sanitizeProfileResponse(profile) {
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

async function resolveAuthContext(event, body, fbAdmin) {
  const authHeader = event.headers?.authorization || event.headers?.Authorization || '';
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ') && fbAdmin) {
    const idToken = authHeader.slice(7).trim();
    if (idToken) {
      const decoded = await fbAdmin.auth().verifyIdToken(idToken);
      return {
        mode: 'firebase',
        uid: decoded.uid,
        profileId: `uid_${decoded.uid}`,
        syncToken: event.headers?.['x-sync-token'] || event.headers?.['X-Sync-Token'] || body.syncToken || '',
      };
    }
  }

  const profileId = String(
    event.queryStringParameters?.profileId || body.profileId || ''
  ).trim();
  const syncToken = String(
    event.headers?.['x-sync-token'] || event.headers?.['X-Sync-Token'] || body.syncToken || ''
  ).trim();

  return { mode: 'token', uid: null, profileId, syncToken };
}

async function fetchSupabaseProfile(sb, profileId) {
  const res = await fetch(
    `${sb.url}/rest/v1/${COLLECTION_NAME}?profile_id=eq.${encodeURIComponent(profileId)}&select=*`,
    {
      headers: {
        apikey: sb.serviceKey,
        Authorization: `Bearer ${sb.serviceKey}`,
      },
    }
  );
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Supabase query failed (${res.status}): ${txt.slice(0, 180)}`);
  }
  const rows = await res.json();
  if (!Array.isArray(rows) || rows.length === 0) return null;
  const row = rows[0];
  return row.payload && typeof row.payload === 'object' ? row.payload : row;
}

async function upsertSupabaseProfile(sb, record) {
  const res = await fetch(`${sb.url}/rest/v1/${COLLECTION_NAME}`, {
    method: 'POST',
    headers: {
      apikey: sb.serviceKey,
      Authorization: `Bearer ${sb.serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify({
      profile_id: record.profileId,
      background_monitoring_enabled: record.backgroundMonitoringEnabled,
      updated_at: record.updatedAt,
      payload: record,
    }),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Supabase upsert failed (${res.status}): ${txt.slice(0, 180)}`);
  }
}

async function deleteSupabaseProfile(sb, profileId) {
  const res = await fetch(
    `${sb.url}/rest/v1/${COLLECTION_NAME}?profile_id=eq.${encodeURIComponent(profileId)}`,
    {
      method: 'DELETE',
      headers: {
        apikey: sb.serviceKey,
        Authorization: `Bearer ${sb.serviceKey}`,
      },
    }
  );
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Supabase delete failed (${res.status}): ${txt.slice(0, 180)}`);
  }
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return jsonResponse(204, {});
  }

  let body = {};
  if (event.body) {
    try {
      body = JSON.parse(event.body);
    } catch {
      return jsonResponse(400, { ok: false, error: 'Invalid JSON request body.' });
    }
  }

  const fbAdmin = getFirebaseAdmin();
  const sb = fbAdmin ? null : getSupabaseConfig();

  if (!fbAdmin && !sb) {
    return jsonResponse(503, {
      ok: false,
      unconfigured: true,
      storageBackend: 'none',
      error:
        'Cloud profile storage requires FIREBASE_PROJECT_ID/CLIENT_EMAIL/PRIVATE_KEY (or SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY) in Netlify env.',
    });
  }

  let authCtx;
  try {
    authCtx = await resolveAuthContext(event, body, fbAdmin);
  } catch (err) {
    return jsonResponse(401, { ok: false, error: err?.message || 'Unauthorized' });
  }

  const { mode, uid, profileId, syncToken } = authCtx;
  if (!validateProfileId(profileId)) {
    return jsonResponse(400, { ok: false, error: 'Valid profileId is required.' });
  }

  const authorizeExisting = (existing) => {
    if (!existing) return true;
    if (mode === 'firebase' && uid && existing.uid === uid) return true;
    return verifySyncToken(existing.tokenHash, syncToken);
  };

  try {
    if (fbAdmin) {
      const db = fbAdmin.firestore();
      const docRef = db.collection(COLLECTION_NAME).doc(profileId);
      const snap = await docRef.get();
      const existing = snap.exists ? snap.data() : null;

      if (event.httpMethod === 'GET') {
        if (!existing) {
          return jsonResponse(404, { ok: false, error: 'Alert profile not found.', storageBackend: 'firestore' });
        }
        if (!authorizeExisting(existing)) {
          return jsonResponse(401, { ok: false, error: 'Invalid sync token for this profile.' });
        }
        return jsonResponse(200, {
          ok: true,
          storageBackend: 'firestore',
          profile: sanitizeProfileResponse(existing),
        });
      }

      if (event.httpMethod === 'PUT' || event.httpMethod === 'POST') {
        if (!authorizeExisting(existing)) {
          return jsonResponse(401, { ok: false, error: 'Invalid sync token for existing profile.' });
        }
        if (mode !== 'firebase' && (!syncToken || syncToken.length < 16)) {
          return jsonResponse(400, { ok: false, error: 'syncToken (min 16 chars) is required.' });
        }
        const nowIso = new Date().toISOString();
        const tz =
          typeof body.timezone === 'string' && body.timezone.trim()
            ? body.timezone.trim().slice(0, 64)
            : existing?.timezone || 'UTC';
        const record = {
          profileId,
          tokenHash: existing?.tokenHash || (syncToken ? hashSyncToken(syncToken) : hashSyncToken(uid || profileId)),
          uid: uid || existing?.uid || null,
          backgroundMonitoringEnabled:
            typeof body.backgroundMonitoringEnabled === 'boolean'
              ? body.backgroundMonitoringEnabled
              : Boolean(existing?.backgroundMonitoringEnabled),
          homeLocation: sanitizeHomeLocation(body.homeLocation, existing?.homeLocation),
          timezone: tz,
          prefs: body.prefs && typeof body.prefs === 'object' ? body.prefs : existing?.prefs || {},
          monitorState: pruneMonitorState(existing?.monitorState, tz),
          createdAt: existing?.createdAt || nowIso,
          updatedAt: nowIso,
        };
        await docRef.set(record);
        return jsonResponse(200, {
          ok: true,
          profileId: record.profileId,
          updatedAt: record.updatedAt,
          backgroundMonitoringEnabled: record.backgroundMonitoringEnabled,
          storageBackend: 'firestore',
          profile: sanitizeProfileResponse(record),
        });
      }

      if (event.httpMethod === 'DELETE') {
        if (!existing) {
          return jsonResponse(200, { ok: true, deleted: false, storageBackend: 'firestore' });
        }
        if (!authorizeExisting(existing)) {
          return jsonResponse(401, { ok: false, error: 'Invalid sync token for this profile.' });
        }
        await docRef.delete();
        return jsonResponse(200, { ok: true, deleted: true, profileId, storageBackend: 'firestore' });
      }

      return jsonResponse(405, { ok: false, error: 'Method Not Allowed' });
    }

    // Supabase fallback
    const existing = await fetchSupabaseProfile(sb, profileId);

    if (event.httpMethod === 'GET') {
      if (!existing) {
        return jsonResponse(404, { ok: false, error: 'Alert profile not found.', storageBackend: 'supabase' });
      }
      if (!authorizeExisting(existing)) {
        return jsonResponse(401, { ok: false, error: 'Invalid sync token for this profile.' });
      }
      return jsonResponse(200, {
        ok: true,
        storageBackend: 'supabase',
        profile: sanitizeProfileResponse(existing),
      });
    }

    if (event.httpMethod === 'PUT' || event.httpMethod === 'POST') {
      if (!authorizeExisting(existing)) {
        return jsonResponse(401, { ok: false, error: 'Invalid sync token for existing profile.' });
      }
      if (!syncToken || syncToken.length < 16) {
        return jsonResponse(400, { ok: false, error: 'syncToken (min 16 chars) is required.' });
      }
      const nowIso = new Date().toISOString();
      const tz =
        typeof body.timezone === 'string' && body.timezone.trim()
          ? body.timezone.trim().slice(0, 64)
          : existing?.timezone || 'UTC';
      const record = {
        profileId,
        tokenHash: existing?.tokenHash || hashSyncToken(syncToken),
        uid: uid || existing?.uid || null,
        backgroundMonitoringEnabled:
          typeof body.backgroundMonitoringEnabled === 'boolean'
            ? body.backgroundMonitoringEnabled
            : Boolean(existing?.backgroundMonitoringEnabled),
        homeLocation: sanitizeHomeLocation(body.homeLocation, existing?.homeLocation),
        timezone: tz,
        prefs: body.prefs && typeof body.prefs === 'object' ? body.prefs : existing?.prefs || {},
        monitorState: pruneMonitorState(existing?.monitorState, tz),
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      await upsertSupabaseProfile(sb, record);
      return jsonResponse(200, {
        ok: true,
        profileId: record.profileId,
        updatedAt: record.updatedAt,
        backgroundMonitoringEnabled: record.backgroundMonitoringEnabled,
        storageBackend: 'supabase',
        profile: sanitizeProfileResponse(record),
      });
    }

    if (event.httpMethod === 'DELETE') {
      if (!existing) {
        return jsonResponse(200, { ok: true, deleted: false, storageBackend: 'supabase' });
      }
      if (!authorizeExisting(existing)) {
        return jsonResponse(401, { ok: false, error: 'Invalid sync token for this profile.' });
      }
      await deleteSupabaseProfile(sb, profileId);
      return jsonResponse(200, { ok: true, deleted: true, profileId, storageBackend: 'supabase' });
    }

    return jsonResponse(405, { ok: false, error: 'Method Not Allowed' });
  } catch (err) {
    return jsonResponse(500, {
      ok: false,
      error: err?.message || 'Cloud alert profile storage error.',
    });
  }
};

exports.getFirebaseAdmin = getFirebaseAdmin;
exports.getSupabaseConfig = getSupabaseConfig;
exports.verifySyncToken = verifySyncToken;
exports.validateProfileId = validateProfileId;
exports.pruneMonitorState = pruneMonitorState;
exports.sanitizeProfileResponse = sanitizeProfileResponse;
exports.COLLECTION_NAME = COLLECTION_NAME;
