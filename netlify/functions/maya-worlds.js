/**
 * Maya Worlds Serverless API
 * Persists user-created Worlds & psychologically tuned Avatar People.
 * Security: uses shared _security.js middleware with positional arguments for
 * checkRateLimit(key, max, windowMs) and parseJsonBody(event, maxBytes).
 */

const {
  assertSafeIdentifier,
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  getSupabaseServiceConfig,
  parseJsonBody,
  sanitizePromptInput,
  verifyBearerAuth,
} = require('./_security');

const MAX_USERS = 1000;
const MAX_WORLDS_PER_USER = 40;
const MAX_PEOPLE_PER_WORLD = 50;
const worldsByUser = new Map();

function sanitizeUserId(raw) {
  const cleaned = String(raw || 'local_default').trim().slice(0, 80);
  if (!cleaned) return 'local_default';
  const check = assertSafeIdentifier(cleaned);
  if (check === true || check?.valid) return cleaned;
  return cleaned.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64) || 'local_default';
}

function sanitizeWorlds(rawWorlds) {
  if (!Array.isArray(rawWorlds)) return [];
  return rawWorlds
    .filter((w) => w && typeof w === 'object' && w.id && w.name)
    .slice(0, MAX_WORLDS_PER_USER)
    .map((w) => ({
      id: sanitizeUserId(w.id),
      name: sanitizePromptInput(String(w.name), 100),
      category: sanitizePromptInput(String(w.category || 'custom'), 40),
      emoji: String(w.emoji || '🌍').slice(0, 8),
      description: sanitizePromptInput(String(w.description || ''), 400),
      settingTone: sanitizePromptInput(String(w.settingTone || ''), 160),
      updatedAt: new Date().toISOString(),
      people: Array.isArray(w.people)
        ? w.people
            .filter((p) => p && typeof p === 'object' && p.id && p.name)
            .slice(0, MAX_PEOPLE_PER_WORLD)
            .map((p) => ({
              ...p,
              id: sanitizeUserId(p.id),
              name: sanitizePromptInput(String(p.name), 80),
              roleTitle: sanitizePromptInput(String(p.roleTitle || ''), 100),
              companyName: sanitizePromptInput(String(p.companyName || ''), 100),
              department: sanitizePromptInput(String(p.department || ''), 80),
              customSyllabus: sanitizePromptInput(String(p.customSyllabus || ''), 1200),
              greeting: sanitizePromptInput(String(p.greeting || ''), 320),
            }))
        : [],
    }));
}

async function readFromSupabase(userId) {
  const cfg = getSupabaseServiceConfig();
  if (!cfg.enabled || typeof fetch !== 'function') return null;
  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/maya_worlds?user_id=eq.${encodeURIComponent(userId)}&select=user_id,payload,updated_at&limit=1`,
      {
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
        },
      }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    if (Array.isArray(rows) && rows[0]?.payload) return rows[0].payload;
  } catch {}
  return null;
}

async function writeToSupabase(userId, payload) {
  const cfg = getSupabaseServiceConfig();
  if (!cfg.enabled || typeof fetch !== 'function') return false;
  try {
    const res = await fetch(`${cfg.url}/rest/v1/maya_worlds?on_conflict=user_id`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        user_id: userId,
        payload,
        updated_at: payload.updatedAt,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

exports.handler = async (event) => {
  const headers = {
    ...getSecurityHeaders(event),
    'Content-Type': 'application/json',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const clientIp = getClientIp(event);
  const rl = checkRateLimit(`maya-worlds:${clientIp}`, 60, 60_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers,
      body: JSON.stringify({ ok: false, error: 'Too many requests. Please slow down.' }),
    };
  }

  const authResult = await verifyBearerAuth(event);
  const hasAuthProviders = Boolean(
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    process.env.FIREBASE_WEB_API_KEY ||
    process.env.VITE_FIREBASE_API_KEY
  );
  if (hasAuthProviders && !authResult.authenticated) {
    return {
      statusCode: 401,
      headers,
      body: JSON.stringify({ ok: false, error: 'Authentication required for Maya Worlds sync.' }),
    };
  }

  if (event.httpMethod === 'GET') {
    const rawUser = authResult.userId || event.queryStringParameters?.userId || 'local_default';
    const userId = sanitizeUserId(rawUser);
    const remote = await readFromSupabase(userId);
    const stored = remote || worldsByUser.get(userId) || { worlds: [], activeWorldId: null, updatedAt: null };
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: true, userId, ...stored }),
    };
  }

  if (event.httpMethod === 'POST') {
    const parsed = parseJsonBody(event, 250_000);
    if (!parsed.ok) {
      return {
        statusCode: parsed.statusCode || 400,
        headers,
        body: JSON.stringify({ ok: false, error: parsed.error || 'Invalid JSON body.' }),
      };
    }

    const body = parsed.data || {};
    const rawUser = authResult.userId || body.userId || 'local_default';
    const userId = sanitizeUserId(rawUser);
    const worlds = sanitizeWorlds(body.worlds);
    const payload = {
      worlds,
      activeWorldId: body.activeWorldId ? sanitizeUserId(body.activeWorldId) : worlds[0]?.id || null,
      updatedAt: new Date().toISOString(),
    };

    if (!worldsByUser.has(userId) && worldsByUser.size >= MAX_USERS) {
      const oldest = worldsByUser.keys().next().value;
      if (oldest !== undefined) worldsByUser.delete(oldest);
    }
    worldsByUser.set(userId, payload);
    const persistedRemote = await writeToSupabase(userId, payload);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: true, userId, persistedRemote, ...payload }),
    };
  }

  return {
    statusCode: 405,
    headers,
    body: JSON.stringify({ ok: false, error: 'Method not allowed' }),
  };
};
