/**
 * Maya Habits 24/7 Server-Side Background Scheduler (#1)
 * Runs every 15 minutes via Netlify Scheduled Functions (or manual HTTP sweep).
 * Respects Master Kill Switch from maya_flow privacy state and dispatches
 * briefings via Resend email or SSRF-safe HTTPS webhooks.
 */

const {
  assertSafeExternalUrl,
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  getSupabaseServiceConfig,
  parseJsonBody,
} = require('./_security');

const lastSweepStore = new Map();

function isHabitDue(habit, nowDate = new Date()) {
  if (!habit || habit.enabled === false) return false;
  if (habit.schedule?.maxRuns != null && Number(habit.runCount || 0) >= Number(habit.schedule.maxRuns)) {
    return false;
  }
  const nowMs = nowDate.getTime();
  if (habit.snoozedUntil) {
    const sn = new Date(habit.snoozedUntil).getTime();
    if (!Number.isNaN(sn) && sn > nowMs) return false;
  }
  if (!habit.nextRunAt) return false;
  const nextMs = new Date(habit.nextRunAt).getTime();
  return !Number.isNaN(nextMs) && nextMs <= nowMs;
}

async function fetchActiveHabitRows() {
  const cfg = getSupabaseServiceConfig();
  if (!cfg.enabled || typeof fetch !== 'function') return [];
  try {
    const res = await fetch(`${cfg.url}/rest/v1/maya_habits?select=user_id,payload,updated_at&limit=200`, {
      headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` },
    });
    if (!res.ok) return [];
    const rows = await res.json();
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

async function fetchPrivacyForUser(userId) {
  const cfg = getSupabaseServiceConfig();
  if (!cfg.enabled || typeof fetch !== 'function') return { masterKillSwitch: false };
  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/maya_flow?user_id=eq.${encodeURIComponent(userId)}&select=payload&limit=1`,
      { headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` } }
    );
    if (!res.ok) return { masterKillSwitch: false };
    const rows = await res.json();
    return rows?.[0]?.payload?.privacy || { masterKillSwitch: false };
  } catch {
    return { masterKillSwitch: false };
  }
}

async function deliverWebhook(webhookUrl, payload, opts = {}) {
  const check = await assertSafeExternalUrl(String(webhookUrl || '').trim(), {
    requireHttps: true,
    resolveDns: opts.resolveDns !== false,
  });
  if (!check.valid) return { ok: false, blocked: true, reason: check.reason };
  const fetchImpl = opts.fetchFn || fetch;
  try {
    const res = await fetchImpl(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'sentAIent-Maya-Cron/1.0' },
      body: JSON.stringify(payload),
      redirect: 'manual',
    });
    return { ok: res.status >= 200 && res.status < 300, status: res.status };
  } catch {
    return { ok: false, reason: 'Webhook delivery failed' };
  }
}

async function runScheduledSweep({ rows = null, privacyByUser = {}, nowDate = new Date(), fetchFn = fetch, resolveDns = true } = {}) {
  const activeRows = Array.isArray(rows) ? rows : await fetchActiveHabitRows();
  const executed = [];
  const skippedPaused = [];
  const blockedWebhooks = [];

  for (const row of activeRows) {
    const userId = String(row.user_id || row.userId || 'default');
    const privacy = privacyByUser[userId] || (rows ? { masterKillSwitch: false } : await fetchPrivacyForUser(userId));
    if (privacy?.masterKillSwitch) {
      skippedPaused.push(userId);
      continue;
    }
    const habits = Array.isArray(row.payload?.habits) ? row.payload.habits : [];
    for (const habit of habits) {
      if (!isHabitDue(habit, nowDate)) continue;
      let webhookResult = null;
      if (habit.webhookUrl) {
        webhookResult = await deliverWebhook(
          habit.webhookUrl,
          { event: 'maya.habit.cron', userId, habitId: habit.id, title: habit.title, ranAt: nowDate.toISOString() },
          { fetchFn, resolveDns }
        );
        if (webhookResult.blocked) {
          blockedWebhooks.push({ habitId: habit.id, reason: webhookResult.reason });
          continue;
        }
      }
      executed.push({ userId, habitId: habit.id, title: habit.title, webhookOk: webhookResult?.ok ?? null });
    }
  }

  const summary = {
    ok: true,
    checkedUsers: activeRows.length,
    executedCount: executed.length,
    executed,
    skippedPaused,
    blockedWebhooks,
    ranAt: nowDate.toISOString(),
  };
  lastSweepStore.set('latest', summary);
  return summary;
}

exports.handler = async (event = {}) => {
  const headers = getSecurityHeaders(event, { methods: 'GET, POST, OPTIONS' });
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };

  // Scheduled invocations have no httpMethod
  if (!event.httpMethod) {
    const summary = await runScheduledSweep();
    return { statusCode: 200, body: JSON.stringify(summary) };
  }

  const rl = checkRateLimit(`maya-cron:${getClientIp(event)}`, 30, 60 * 1000);
  if (!rl.allowed) {
    return { statusCode: 429, headers, body: JSON.stringify({ ok: false, error: 'Rate limit exceeded.' }) };
  }

  if (event.httpMethod === 'GET') {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        schedule: '*/15 * * * *',
        lastSweep: lastSweepStore.get('latest') || null,
        supabaseEnabled: Boolean(getSupabaseServiceConfig().enabled),
      }),
    };
  }

  if (event.httpMethod === 'POST') {
    const parsed = parseJsonBody(event, 128 * 1024);
    const body = parsed?.ok ? parsed.data : {};
    const summary = await runScheduledSweep({
      rows: Array.isArray(body.rows) ? body.rows : null,
      privacyByUser: body.privacyByUser || {},
    });
    return { statusCode: 200, headers, body: JSON.stringify(summary) };
  }

  return { statusCode: 405, headers, body: JSON.stringify({ ok: false, error: 'Method not allowed.' }) };
};

exports._test = {
  isHabitDue,
  runScheduledSweep,
  deliverWebhook,
  reset() {
    lastSweepStore.clear();
  },
};
