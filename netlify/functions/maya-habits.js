/**
 * Maya Habits Serverless API
 * Handles cloud sync, execution receipt logging, and SSRF-safe external
 * HTTPS webhook dispatch for scheduled Maya Habits.
 *
 * Security: uses shared _security.js middleware (CORS, OWASP headers,
 * rate limiting, identifier validation, SSRF protection via assertSafeExternalUrl).
 */

const {
  assertSafeExternalUrl,
  assertSafeIdentifier,
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  getSupabaseServiceConfig,
  parseJsonBody,
} = require('./_security');

const MAX_USERS = 1000;
const MAX_HABITS_PER_USER = 120;
const MAX_HISTORY_PER_USER = 80;
const stateByUser = new Map();

function sanitizeUserId(raw) {
  const cleaned = String(raw || 'local_default').trim().slice(0, 80);
  if (!cleaned) return 'local_default';
  const check = assertSafeIdentifier(cleaned);
  if (check === true || check?.valid) return cleaned;
  return cleaned.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64) || 'local_default';
}

function mergeHabits(existingList = [], incomingList = []) {
  const map = new Map();
  for (const raw of [...(Array.isArray(existingList) ? existingList : []), ...(Array.isArray(incomingList) ? incomingList : [])]) {
    if (!raw || typeof raw !== 'object' || !raw.id) continue;
    const id = String(raw.id).slice(0, 80);
    const prev = map.get(id);
    if (!prev) {
      map.set(id, { ...raw, id });
    } else {
      const pTs = new Date(prev.updatedAt || 0).getTime();
      const nTs = new Date(raw.updatedAt || 0).getTime();
      if (nTs >= pTs) {
        map.set(id, { ...prev, ...raw, id });
      }
    }
  }
  return Array.from(map.values())
    .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime())
    .slice(0, MAX_HABITS_PER_USER);
}

function mergeHistory(existingList = [], incomingList = []) {
  const map = new Map();
  for (const raw of [...(Array.isArray(existingList) ? existingList : []), ...(Array.isArray(incomingList) ? incomingList : [])]) {
    if (!raw || typeof raw !== 'object' || !raw.id) continue;
    const id = String(raw.id).slice(0, 80);
    if (!map.has(id)) map.set(id, { ...raw, id });
  }
  return Array.from(map.values())
    .sort((a, b) => new Date(b.ranAt || 0).getTime() - new Date(a.ranAt || 0).getTime())
    .slice(0, MAX_HISTORY_PER_USER);
}

function enforceUserCap() {
  while (stateByUser.size >= MAX_USERS) {
    const oldestKey = stateByUser.keys().next().value;
    if (oldestKey === undefined) break;
    stateByUser.delete(oldestKey);
  }
}

async function readUserFromSupabase(userId) {
  const cfg = getSupabaseServiceConfig();
  if (!cfg.enabled || typeof fetch !== 'function') return null;
  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/maya_habits?user_id=eq.${encodeURIComponent(userId)}&select=user_id,payload,updated_at&limit=1`,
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

async function writeUserToSupabase(userId, payload) {
  const cfg = getSupabaseServiceConfig();
  if (!cfg.enabled || typeof fetch !== 'function') return false;
  try {
    const res = await fetch(`${cfg.url}/rest/v1/maya_habits?on_conflict=user_id`, {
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

async function getUserState(userId) {
  const remote = await readUserFromSupabase(userId);
  const local = stateByUser.get(userId) || { habits: [], runHistory: [], updatedAt: new Date().toISOString() };
  if (!remote) return local;
  return {
    habits: mergeHabits(local.habits, remote.habits),
    runHistory: mergeHistory(local.runHistory, remote.runHistory),
    updatedAt: remote.updatedAt || local.updatedAt,
  };
}

async function saveUserState(userId, nextState) {
  if (!stateByUser.has(userId)) enforceUserCap();
  const payload = {
    habits: mergeHabits([], nextState.habits),
    runHistory: mergeHistory([], nextState.runHistory),
    updatedAt: new Date().toISOString(),
  };
  stateByUser.set(userId, payload);
  await writeUserToSupabase(userId, payload);
  return payload;
}

async function dispatchHabitWebhook(webhookUrl, bodyPayload, opts = {}) {
  const url = String(webhookUrl || '').trim();
  if (!url) return { attempted: false, ok: false, skipped: true };

  const validation = await assertSafeExternalUrl(url, {
    requireHttps: true,
    resolveDns: opts.resolveDns !== false,
  });
  if (!validation.valid) {
    return { attempted: false, ok: false, blocked: true, reason: validation.reason };
  }

  const fetchImpl = opts.fetchFn || (typeof fetch === 'function' ? fetch : null);
  if (!fetchImpl) return { attempted: false, ok: false, reason: 'fetch unavailable' };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'sentAIent-Maya-Habits/1.0',
      },
      body: JSON.stringify(bodyPayload),
      redirect: 'manual',
      signal: controller.signal,
    });
    return {
      attempted: true,
      ok: res.status >= 200 && res.status < 300,
      status: res.status,
    };
  } catch (err) {
    return {
      attempted: true,
      ok: false,
      reason: err?.name === 'AbortError' ? 'Webhook timed out (4s)' : 'Webhook delivery failed',
    };
  } finally {
    clearTimeout(timer);
  }
}

function respond(statusCode, headers, body) {
  return {
    statusCode,
    headers: {
      ...headers,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  };
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'GET, POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const ip = getClientIp(event);
  const rate = checkRateLimit(`maya-habits:${ip}`, 90, 60 * 1000);
  if (rate && rate.allowed === false) {
    return respond(429, headers, { error: 'Rate limit exceeded. Please retry shortly.' });
  }

  if (event.httpMethod === 'GET') {
    const params = event.queryStringParameters || {};
    const action = String(params.action || 'list').toLowerCase();
    if (action !== 'list') {
      return respond(400, headers, { error: 'Unsupported GET action.' });
    }
    const userId = sanitizeUserId(params.userId);
    const data = await getUserState(userId);
    return respond(200, headers, {
      ok: true,
      userId,
      habits: data.habits,
      runHistory: data.runHistory,
      updatedAt: data.updatedAt,
    });
  }

  if (event.httpMethod !== 'POST') {
    return respond(405, headers, { error: 'Method not allowed.' });
  }

  const parsed = parseJsonBody(event, 512 * 1024);
  if (!parsed || !parsed.ok) {
    return respond(parsed?.statusCode || 400, headers, { error: parsed?.error || 'Invalid JSON body.' });
  }
  const body = parsed.data;
  const action = String(body.action || 'sync').toLowerCase();
  const userId = sanitizeUserId(body.userId);

  if (action === 'sync') {
    const existing = await getUserState(userId);
    const merged = await saveUserState(userId, {
      habits: mergeHabits(existing.habits, body.habits),
      runHistory: mergeHistory(existing.runHistory, body.runHistory),
    });
    return respond(200, headers, {
      ok: true,
      synced: true,
      userId,
      habits: merged.habits,
      runHistory: merged.runHistory,
      updatedAt: merged.updatedAt,
    });
  }

  if (action === 'log_run') {
    const existing = await getUserState(userId);
    const runEntry = body.runEntry && typeof body.runEntry === 'object'
      ? {
          id: String(body.runEntry.id || `run_${Date.now()}`).slice(0, 80),
          habitId: String(body.habitId || body.runEntry.habitId || '').slice(0, 80),
          habitTitle: String(body.habitTitle || body.runEntry.habitTitle || 'Habit').slice(0, 120),
          trigger: body.runEntry.trigger === 'scheduled' ? 'scheduled' : 'manual',
          status: body.runEntry.status === 'error' ? 'error' : 'success',
          summary: String(body.runEntry.summary || '').slice(0, 600),
          appsContacted: Array.isArray(body.runEntry.appsContacted) ? body.runEntry.appsContacted.slice(0, 12) : [],
          ranAt: String(body.runEntry.ranAt || new Date().toISOString()),
        }
      : {
          id: `run_${Date.now()}`,
          habitId: String(body.habitId || '').slice(0, 80),
          habitTitle: String(body.habitTitle || 'Habit').slice(0, 120),
          trigger: 'manual',
          status: 'success',
          summary: '',
          appsContacted: [],
          ranAt: new Date().toISOString(),
        };

    const nextHistory = mergeHistory(existing.runHistory, [runEntry]);
    await saveUserState(userId, { habits: existing.habits, runHistory: nextHistory });

    let webhook = { attempted: false, skipped: true };
    if (body.webhookUrl) {
      webhook = await dispatchHabitWebhook(
        body.webhookUrl,
        {
          event: 'maya.habit.executed',
          userId,
          habitId: runEntry.habitId,
          habitTitle: runEntry.habitTitle,
          trigger: runEntry.trigger,
          status: runEntry.status,
          summary: runEntry.summary,
          appsContacted: runEntry.appsContacted,
          ranAt: runEntry.ranAt,
        },
        { resolveDns: process.env.NODE_ENV !== 'test' }
      );
      if (webhook.blocked) {
        return respond(400, headers, {
          ok: false,
          logged: true,
          webhook,
          error: `Blocked unsafe webhook URL: ${webhook.reason}`,
        });
      }
    }

    return respond(200, headers, {
      ok: true,
      logged: true,
      runEntry,
      webhook,
    });
  }

  return respond(400, headers, { error: `Unsupported action: ${action}` });
};

exports._test = {
  stateByUser,
  dispatchHabitWebhook,
  mergeHabits,
  mergeHistory,
  reset() {
    stateByUser.clear();
  },
};
