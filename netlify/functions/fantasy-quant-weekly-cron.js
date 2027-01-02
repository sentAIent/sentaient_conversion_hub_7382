const DEFAULT_REPO = 'sentAIent/sentaient_conversion_hub_7382';
const DEFAULT_WORKFLOW = 'fantasy-quant-weekly-autopilot.yml';

const WEEKDAY_MAP = {
  sun: 'sun',
  mon: 'mon',
  tue: 'tue',
  wed: 'wed',
  thu: 'thu',
  fri: 'fri',
  sat: 'sat',
};

function getEasternTimeParts(now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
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

/**
 * Pure schedule resolver (America/New_York ET) for the 30-minute Netlify Scheduled Function.
 * Returns { dispatch, mode, reason, localTime, weekday }.
 */
function resolveFantasyQuantDispatchWindow(now = new Date()) {
  const et = getEasternTimeParts(now instanceof Date ? now : new Date(now));
  const m = et.minuteOfDay;
  const day = et.weekday;

  // Mon 06:00–06:29 ET -> post_game_sunday
  if (day === 'mon' && m >= 360 && m <= 389) {
    return { dispatch: true, mode: 'post_game_sunday', reason: 'mon_post_sunday_grading', localTime: et.hhmm, weekday: day };
  }
  // Tue 00:30–00:59 ET -> post_game_mnf_final (Mon night post-MNF settlement)
  if (day === 'tue' && m >= 30 && m <= 59) {
    return { dispatch: true, mode: 'post_game_mnf_final', reason: 'tue_overnight_mnf_settlement', localTime: et.hhmm, weekday: day };
  }
  // Tue 07:00–07:29 ET -> post_game_mnf_final (morning final sweep & diagnostics)
  if (day === 'tue' && m >= 420 && m <= 449) {
    return { dispatch: true, mode: 'post_game_mnf_final', reason: 'tue_morning_final_sweep', localTime: et.hhmm, weekday: day };
  }
  // Tue 10:00–10:29 ET -> upcoming_week_formulate
  if (day === 'tue' && m >= 600 && m <= 629) {
    return { dispatch: true, mode: 'upcoming_week_formulate', reason: 'tue_upcoming_week_formulate', localTime: et.hhmm, weekday: day };
  }

  // Wed–Mon 10:00–10:29 ET & 16:30–16:59 ET -> daily_delta_refresh
  if (day !== 'tue') {
    if ((m >= 600 && m <= 629) || (m >= 990 && m <= 1019)) {
      return { dispatch: true, mode: 'daily_delta_refresh', reason: 'daily_delta_window', localTime: et.hhmm, weekday: day };
    }
  }

  // Pre-kickoff T-90m / T-30m windows
  // Sun: 11:30–11:59, 12:30–12:59, 14:30–14:59, 15:30–15:59, 18:30–18:59, 19:30–19:59 ET
  if (day === 'sun') {
    const sunStarts = [690, 750, 870, 930, 1110, 1170];
    if (sunStarts.some((s) => m >= s && m <= s + 29)) {
      return { dispatch: true, mode: 'pre_kickoff_refresh', reason: 'sun_pre_kickoff_window', localTime: et.hhmm, weekday: day };
    }
  }
  // Thu / Sat / Mon: 18:30–18:59, 19:30–19:59 ET
  if (day === 'thu' || day === 'sat' || day === 'mon') {
    if ((m >= 1110 && m <= 1139) || (m >= 1170 && m <= 1199)) {
      return { dispatch: true, mode: 'pre_kickoff_refresh', reason: `${day}_pre_kickoff_window`, localTime: et.hhmm, weekday: day };
    }
  }

  return { dispatch: false, mode: null, reason: 'outside_schedule_window', localTime: et.hhmm, weekday: day };
}

async function pingOptionalAppCron(env, fetchImpl, mode) {
  const cronSecret = String(env.CRON_SECRET || '').trim();
  const appUrl = String(env.FANTASY_QUANT_APP_URL || 'https://fantasyquant.com').replace(/\/+$/, '');
  if (!cronSecret || typeof fetchImpl !== 'function') {
    return { attempted: false, ok: false, reason: 'missing_cron_secret' };
  }
  const mappedMode =
    mode === 'post_game_sunday' || mode === 'post_game_mnf_final'
      ? 'post_game'
      : mode === 'upcoming_week_formulate'
        ? 'formulate'
        : mode === 'pre_kickoff_refresh'
          ? 'pre_kickoff'
          : 'full';
  try {
    const res = await fetchImpl(`${appUrl}/api/cron/weekly-autopilot`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cronSecret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ mode: mappedMode, liveSync: true, includeBroadcasts: true }),
    });
    let feedRefresh = null;
    if (mode === 'pre_kickoff_refresh') {
      try {
        const feedRes = await fetchImpl(`${appUrl}/api/maya/sports-network/feed`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cronSecret}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ triggerMode: 'pre_kickoff_refresh' }),
        });
        feedRefresh = { attempted: true, ok: Boolean(feedRes?.ok), status: feedRes?.status || 0 };
      } catch (feedErr) {
        feedRefresh = { attempted: true, ok: false, error: feedErr?.message || String(feedErr) };
      }
    }
    return { attempted: true, ok: Boolean(res?.ok), status: res?.status || 0, feedRefresh };
  } catch (err) {
    return { attempted: true, ok: false, error: err?.message || String(err) };
  }
}

async function handler(_event = {}, _context = {}, deps = {}) {
  const env = deps.env || process.env;
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const now = deps.now || new Date();

  const decision = resolveFantasyQuantDispatchWindow(now);
  if (!decision.dispatch) {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, skipped: true, ...decision }),
    };
  }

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
        ...decision,
      }),
    };
  }

  const repo = String(env.AUTOPILOT_GH_REPO || DEFAULT_REPO).trim();
  const workflow = String(env.FANTASY_QUANT_GH_WORKFLOW || DEFAULT_WORKFLOW).trim();
  const ref = String(env.FANTASY_QUANT_GH_REF || env.AUTOPILOT_GH_REF || 'main').trim();
  const dispatchUrl = `https://api.github.com/repos/${repo}/actions/workflows/${workflow}/dispatches`;

  try {
    const res = await fetchImpl(dispatchUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
        'User-Agent': 'sentaient-fantasy-quant-scheduler',
      },
      body: JSON.stringify({
        ref,
        inputs: { mode: decision.mode },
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

    const appCron = await pingOptionalAppCron(env, fetchImpl, decision.mode);
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ok: true,
        dispatched: true,
        workflow,
        ref,
        appCron,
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
  resolveFantasyQuantDispatchWindow,
};
