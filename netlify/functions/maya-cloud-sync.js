/**
 * Netlify Serverless Function: Authenticated Cross-Origin Maya Cloud Sync
 * GET  /api/maya-cloud-sync  -> Pull encrypted/scoped user state for verified Bearer auth.uid
 * POST /api/maya-cloud-sync  -> Persist updated conversations, memories, personality, clipVault, autopilotQueue
 */

const {
  checkDistributedRateLimit,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
  verifyBearerAuth,
} = require('./_security');

const ALLOWED_SYNC_KEYS = new Set([
  'conversations',
  'memories',
  'personality',
  'pronunciations',
  'clipVault',
  'autopilotQueue',
  'smartPlaylists',
]);

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    '';
  return { url, key, enabled: Boolean(url && key) };
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, {
    allowPublicEmbeds: true,
    methods: 'GET, POST, OPTIONS',
  });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'GET' && event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ ok: false, error: 'Method Not Allowed' }) };
  }

  const auth = await verifyBearerAuth(event);
  if (!auth.authenticated || !auth.uid) {
    return {
      statusCode: 401,
      headers,
      body: JSON.stringify({ ok: false, error: 'Valid Bearer user authentication required for cloud sync.' }),
    };
  }

  const clientIp = getClientIp(event);
  const rl = await checkDistributedRateLimit(`maya-sync:${auth.uid}:${clientIp}`, {
    maxRequests: 60,
    windowMs: 60_000,
    tier: auth.isAdmin ? 'Admin' : 'Pro Stack',
  });
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ ok: false, error: 'Sync rate limit exceeded.' }),
    };
  }

  const cfg = getSupabaseConfig();
  if (!cfg.enabled) {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        synced: false,
        mode: 'local_only',
        uid: auth.uid,
        state: {},
      }),
    };
  }

  // Strictly scope all database lookups/writes by verified auth.uid (ignore any client-sent userId)
  const scopedUid = encodeURIComponent(String(auth.uid));

  if (event.httpMethod === 'GET') {
    try {
      const res = await fetch(
        `${cfg.url}/rest/v1/maya_user_sync_state?user_id=eq.${scopedUid}&select=state,updated_at&limit=1`,
        {
          headers: {
            apikey: cfg.key,
            Authorization: `Bearer ${cfg.key}`,
          },
        }
      );
      if (!res.ok) {
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({ ok: true, synced: false, mode: 'local_only', state: {} }),
        };
      }
      const rows = await res.json();
      const row = Array.isArray(rows) ? rows[0] : null;
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          ok: true,
          synced: true,
          uid: auth.uid,
          updatedAt: row?.updated_at || null,
          state: row?.state && typeof row.state === 'object' ? row.state : {},
        }),
      };
    } catch {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ ok: true, synced: false, mode: 'local_only', state: {} }),
      };
    }
  }

  const parsed = parseJsonBody(event, 750_000);
  if (!parsed.ok) {
    return { statusCode: parsed.statusCode, headers, body: JSON.stringify({ ok: false, error: parsed.error }) };
  }

  const incoming = parsed.data?.state && typeof parsed.data.state === 'object' ? parsed.data.state : parsed.data;
  const cleanState = {};
  for (const key of ALLOWED_SYNC_KEYS) {
    if (incoming && incoming[key] !== undefined) {
      cleanState[key] = incoming[key];
    }
  }

  try {
    const upsertRes = await fetch(`${cfg.url}/rest/v1/maya_user_sync_state?on_conflict=user_id`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify({
        user_id: String(auth.uid),
        email: auth.email || null,
        state: cleanState,
        updated_at: new Date().toISOString(),
      }),
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        synced: upsertRes.ok,
        uid: auth.uid,
        keysUpdated: Object.keys(cleanState),
      }),
    };
  } catch {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: true, synced: false, mode: 'local_only' }),
    };
  }
};
