const DEFAULT_REPO = 'sentAIent/sentaient_conversion_hub_7382';
const DEFAULT_WORKFLOW = 'autopilot-library-eval.yml';
const DEFAULT_SUPABASE_URL = 'https://iutmwkcfbxtdxbsfnnio.supabase.co';
const DEFAULT_SCHEDULE_CONFIG = {
  enabled: true,
  timezone: 'America/Los_Angeles',
  daytimeWindow: {
    enabled: true,
    startHour: 5,
    startMinute: 0,
    endHour: 23,
    endMinute: 0,
    intervalMinutes: 30,
  },
  overnightSlots: ['02:00'],
  activeDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
};

const WEEKDAY_MAP = {
  sun: 'sun',
  mon: 'mon',
  tue: 'tue',
  wed: 'wed',
  thu: 'thu',
  fri: 'fri',
  sat: 'sat',
};

function getLocalTimeParts(now, timeZone = 'America/Los_Angeles') {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(now);
  const map = {};
  for (const p of parts) map[p.type] = p.value;
  const hour = Number(map.hour) % 24;
  const minute = Number(map.minute) || 0;
  const weekday = WEEKDAY_MAP[String(map.weekday || '').toLowerCase().slice(0, 3)] || 'mon';
  return {
    weekday,
    hour,
    minute,
    minuteOfDay: hour * 60 + minute,
    hhmm: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  };
}

function parseSlotMinutes(slotStr) {
  const m = String(slotStr || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

/**
 * Pure schedule check matching AutoPilot's live Settings window so the 30-min
 * Netlify Scheduled Function only dispatches GitHub Actions when a slot is active.
 */
function shouldDispatchNow({ now = new Date(), scheduleConfig = DEFAULT_SCHEDULE_CONFIG } = {}) {
  const cfg = scheduleConfig && typeof scheduleConfig === 'object' ? scheduleConfig : DEFAULT_SCHEDULE_CONFIG;
  if (cfg.enabled === false) {
    return { dispatch: false, reason: 'schedule_disabled' };
  }
  if (cfg.pausedUntil) {
    const pauseUntil = new Date(cfg.pausedUntil);
    if (!Number.isNaN(pauseUntil.getTime()) && pauseUntil.getTime() > now.getTime()) {
      return { dispatch: false, reason: 'schedule_paused' };
    }
  }

  const tz = cfg.timezone || 'America/Los_Angeles';
  const local = getLocalTimeParts(now, tz);
  const activeDays = Array.isArray(cfg.activeDays) ? cfg.activeDays : null;
  if (activeDays && activeDays.length > 0 && !activeDays.includes(local.weekday)) {
    return { dispatch: false, reason: `inactive_day:${local.weekday}`, localTime: local.hhmm };
  }

  const dw = cfg.daytimeWindow || DEFAULT_SCHEDULE_CONFIG.daytimeWindow;
  if (dw.enabled !== false) {
    const startMin = Number(dw.startHour ?? 5) * 60 + Number(dw.startMinute ?? 0);
    const endMin = Number(dw.endHour ?? 23) * 60 + Number(dw.endMinute ?? 0);
    if (local.minuteOfDay >= startMin && local.minuteOfDay <= endMin) {
      return { dispatch: true, reason: 'daytime_window', localTime: local.hhmm };
    }
  }

  const overnightSlots = Array.isArray(cfg.overnightSlots) ? cfg.overnightSlots : DEFAULT_SCHEDULE_CONFIG.overnightSlots;
  for (const slot of overnightSlots) {
    const slotMin = parseSlotMinutes(slot);
    if (slotMin === null) continue;
    const rawDiff = Math.abs(local.minuteOfDay - slotMin);
    const wrappedDiff = Math.min(rawDiff, 1440 - rawDiff);
    if (wrappedDiff <= 20) {
      return { dispatch: true, reason: `overnight_slot:${slot}`, localTime: local.hhmm };
    }
  }

  return { dispatch: false, reason: 'outside_schedule_window', localTime: local.hhmm };
}

async function loadLiveScheduleConfig(env = process.env, fetchImpl = globalThis.fetch) {
  const sbUrl = String(
    env.AUTOPILOT_LIBRARY_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL
  ).replace(/\/+$/, '');
  const sbKey = String(
    env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.AUTOPILOT_LIBRARY_SUPABASE_KEY || ''
  ).trim();
  if (!sbKey || typeof fetchImpl !== 'function') return DEFAULT_SCHEDULE_CONFIG;

  try {
    const res = await fetchImpl(`${sbUrl}/storage/v1/object/autopilot-secrets/schedule-config.json`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    });
    if (!res?.ok) return DEFAULT_SCHEDULE_CONFIG;
    const parsed = await res.json().catch(() => null);
    return parsed && typeof parsed === 'object' ? { ...DEFAULT_SCHEDULE_CONFIG, ...parsed } : DEFAULT_SCHEDULE_CONFIG;
  } catch {
    return DEFAULT_SCHEDULE_CONFIG;
  }
}

async function handler(event = {}, _context = {}, deps = {}) {
  const env = deps.env || process.env;
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const now = deps.now || new Date();

  const token = String(
    env.GITHUB_ACTIONS_DISPATCH_TOKEN || env.GH_WORKFLOW_TOKEN || env.GITHUB_TOKEN || ''
  ).trim();
  if (!token) {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ok: true,
        skipped: true,
        reason: 'missing_github_dispatch_token',
      }),
    };
  }

  const scheduleConfig = deps.scheduleConfig || (await loadLiveScheduleConfig(env, fetchImpl));
  const decision = shouldDispatchNow({ now, scheduleConfig });
  if (!decision.dispatch) {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, skipped: true, ...decision }),
    };
  }

  const repo = String(env.AUTOPILOT_GH_REPO || DEFAULT_REPO).trim();
  const workflow = String(env.AUTOPILOT_GH_WORKFLOW || DEFAULT_WORKFLOW).trim();
  const ref = String(env.AUTOPILOT_GH_REF || 'main').trim();
  const dispatchUrl = `https://api.github.com/repos/${repo}/actions/workflows/${workflow}/dispatches`;

  try {
    const res = await fetchImpl(dispatchUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
        'User-Agent': 'sentaient-autopilot-scheduler',
      },
      body: JSON.stringify({
        ref,
        inputs: { mode: 'scheduled_drip' },
      }),
    });

    if (!res?.ok) {
      const errText = await res?.text?.().catch(() => '');
      return {
        statusCode: 502,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ok: false,
          status: res?.status || 0,
          error: String(errText || `GitHub dispatch HTTP ${res?.status || 0}`).slice(0, 300),
          ...decision,
        }),
      };
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ok: true,
        dispatched: true,
        workflow,
        ref,
        mode: 'scheduled_drip',
        ...decision,
      }),
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ok: false,
        error: err?.message || String(err),
        ...decision,
      }),
    };
  }
}

module.exports = {
  handler,
  shouldDispatchNow,
};
