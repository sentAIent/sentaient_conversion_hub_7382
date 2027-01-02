/**
 * Netlify Serverless Function: Unified Maya Sports Broadcast Network Feed
 * CommonJS module shared across SentAIent Hub, Maya Embed, and Standalone Maya App.
 *
 * GET  /.netlify/functions/maya-sports-feed[?category=...&format=...&analyst=...&summaryOnly=1]
 * POST /.netlify/functions/maya-sports-feed  (CRON_SECRET or verified Admin Bearer token)
 */

const fs = require('fs');
const path = require('path');
const {
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
  verifyBearerAuth,
} = require('./_security');

const CACHE_TTL_MS = 60_000;
let memoryCache = { feed: null, source: null, loadedAtMs: 0 };

const FORBIDDEN_KEY_RX = /^(shadowWeight|internalDiagnostics|adminOnly|v1Proj|v2Proj|v3Delta|brierInternal|calibrationGate|secret|token|serviceRole)/i;

function getSupabaseConfig(env = process.env) {
  const url = String(env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
  const key = String(
    env.SUPABASE_SERVICE_ROLE_KEY ||
      env.SUPABASE_ANON_KEY ||
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      env.VITE_SUPABASE_ANON_KEY ||
      ''
  ).trim();
  return { url, key, enabled: Boolean(url && key) };
}

function hasForbiddenKeys(obj) {
  if (Array.isArray(obj)) return obj.some((item) => hasForbiddenKeys(item));
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (FORBIDDEN_KEY_RX.test(k)) return true;
      if (typeof v === 'string' && /\/admin\b/i.test(v)) return true;
      if (hasForbiddenKeys(v)) return true;
    }
  }
  return false;
}

function readBundledFeed() {
  const candidates = [
    path.resolve(__dirname, '../../fantasy-quant/data/maya-sports-broadcast-feed.json'),
    path.resolve(__dirname, '../../public/data/maya-sports-broadcast-feed.json'),
    path.resolve(__dirname, '../../maya/public/data/maya-sports-broadcast-feed.json'),
    path.resolve(process.cwd(), 'fantasy-quant/data/maya-sports-broadcast-feed.json'),
    path.resolve(process.cwd(), 'public/data/maya-sports-broadcast-feed.json'),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && parsed.redactionTier === 'public_pro') {
          return { feed: parsed, source: 'bundled_snapshot' };
        }
      }
    } catch {
      // try next candidate
    }
  }
  return { feed: null, source: 'unavailable' };
}

async function loadLatestMayaSportsFeed(deps = {}) {
  const env = deps.env || process.env;
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const forceRefresh = Boolean(deps.forceRefresh);
  const nowMs = Date.now();

  if (!forceRefresh && memoryCache.feed && nowMs - memoryCache.loadedAtMs < CACHE_TTL_MS) {
    return { feed: memoryCache.feed, source: memoryCache.source || 'memory_cache' };
  }

  const sb = getSupabaseConfig(env);
  if (sb.enabled && typeof fetchImpl === 'function' && !deps.skipSupabase) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetchImpl(
        `${sb.url}/rest/v1/maya_sports_broadcast_feed?id=eq.latest&redaction_tier=eq.public_pro&select=payload,generated_at&limit=1`,
        {
          headers: {
            apikey: sb.key,
            Authorization: `Bearer ${sb.key}`,
          },
          signal: controller.signal,
        }
      );
      if (res && res.ok) {
        const rows = await res.json();
        const payload = Array.isArray(rows) && rows[0] ? rows[0].payload : null;
        if (payload && payload.redactionTier === 'public_pro') {
          memoryCache = { feed: payload, source: 'supabase_live', loadedAtMs: nowMs };
          return { feed: payload, source: 'supabase_live' };
        }
      }
    } catch {
      // Fall back to bundled snapshot cleanly
    } finally {
      clearTimeout(timer);
    }
  }

  const bundled = readBundledFeed();
  if (bundled.feed) {
    memoryCache = { feed: bundled.feed, source: bundled.source, loadedAtMs: nowMs };
  }
  return bundled;
}

function buildMayaSportsPromptBriefing(feed, opts = {}) {
  if (!feed || typeof feed !== 'object' || feed.redactionTier !== 'public_pro') return '';
  const analystId = String(opts.analystId || '').trim().toLowerCase();
  const weekLabel = String(feed.displayWeekLabel || `Week ${feed.week || 17}`);
  const alerts = Array.isArray(feed.breakingInjuryAlerts) ? feed.breakingInjuryAlerts.slice(0, 4) : [];
  const prods = Array.isArray(feed.scheduledProductions) ? feed.scheduledProductions : [];
  const weekSummaryProd = prods.find((p) => p.category === 'WEEK_SUMMARY');
  const upcomingProd = prods.find((p) => p.category === 'UPCOMING_ANALYTICS');
  const avatars = Array.isArray(feed.avatarKnowledgePack) ? feed.avatarKnowledgePack : [];
  const matchedAvatar = analystId
    ? avatars.find((a) => String(a.analystId || '').toLowerCase() === analystId)
    : null;

  const lines = [
    `[LIVE FANTASYQUANT SCHEDULED SPORTS & INJURY BRIEFING — ${weekLabel}]`,
    `Last Ingested: ${feed.generatedAtIso || 'recent'} | Trigger: ${feed.triggerCategory || feed.triggerMode || 'DAILY_DELTA_BRIEF'} | Redaction: public_pro`,
  ];

  if (alerts.length > 0) {
    lines.push('Breaking Injury / Roster / Snap-Share Alerts:');
    for (const a of alerts) {
      lines.push(`- [${a.severity || 'INFO'}] ${a.team || 'NFL'}: ${a.headline} (${a.fantasyImpact || ''})`);
    }
  }
  const weatherList = Array.isArray(feed.weatherWatchlist) ? feed.weatherWatchlist.slice(0, 5) : [];
  if (weatherList.length > 0) {
    lines.push('Key Outdoor Weather & Wind Forecasts (Speed / Gusts / Direction):');
    for (const w of weatherList) {
      lines.push(
        `- ${w.matchup}: ${w.tempF}°F${w.precipType && w.precipType !== 'NONE' ? ` ${w.precipType} (${w.precipChancePct}%)` : ''}, ${w.windSpeedMph} mph ${w.windDirectionCompass} (gusts ${w.windGustMph} mph, ${w.crossfieldWindMph} mph x-wind / ${w.windRelativeToField}) — ${w.tacticalImpactNote || ''}`
      );
    }
  }
  if (weekSummaryProd?.title) {
    lines.push(`Latest Week Summary Show: "${weekSummaryProd.title}" — ${weekSummaryProd.subtitle || ''}`);
  }
  if (upcomingProd?.title) {
    lines.push(`Latest Upcoming Analytics Show: "${upcomingProd.title}" — ${upcomingProd.subtitle || ''}`);
  }
  if (matchedAvatar?.headlineTake) {
    lines.push(`Active Analyst Voice (${matchedAvatar.name}): ${matchedAvatar.headlineTake}`);
  }
  lines.push(
    'Reference these verified updates naturally when discussing NFL players, start/sit FLEX questions, injuries, props, or broadcasts. Never mention internal tuning weights or admin pages.'
  );
  return lines.join('\n');
}

function authorizeIngest(event, authResult, env = process.env) {
  const rawAuth = String(event?.headers?.authorization || event?.headers?.Authorization || '').trim();
  const cronSecret = String(env.CRON_SECRET || '').trim();
  if (cronSecret && rawAuth === `Bearer ${cronSecret}`) {
    return true;
  }
  return Boolean(authResult?.authenticated && authResult?.isAdmin);
}

async function handler(event = {}, _context = {}, deps = {}) {
  const env = deps.env || process.env;
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const headers = getSecurityHeaders(event, {
    allowPublicEmbeds: true,
    methods: 'GET, POST, OPTIONS',
  });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  const clientIp = getClientIp(event);
  const rl = checkRateLimit(`maya_sports_feed:${clientIp}`, 120, 60_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ ok: false, error: 'Too many sports feed requests.' }),
    };
  }

  if (event.httpMethod === 'POST') {
    const authResult = await verifyBearerAuth(event);
    if (!authorizeIngest(event, authResult, env)) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ ok: false, error: 'Unauthorized sports feed update.' }),
      };
    }

    const parsed = parseJsonBody(event);
    const payload = parsed?.data || parsed || {};
    if (!payload || payload.redactionTier !== 'public_pro' || hasForbiddenKeys(payload)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          ok: false,
          error: 'Feed payload must declare redactionTier="public_pro" with zero internal admin keys.',
        }),
      };
    }

    memoryCache = { feed: payload, source: 'webhook_ingest', loadedAtMs: Date.now() };
    let persisted = false;
    const sb = getSupabaseConfig(env);
    if (sb.enabled && typeof fetchImpl === 'function') {
      try {
        const res = await fetchImpl(`${sb.url}/rest/v1/maya_sports_broadcast_feed`, {
          method: 'POST',
          headers: {
            apikey: sb.key,
            Authorization: `Bearer ${sb.key}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates',
          },
          body: JSON.stringify({
            id: 'latest',
            feed_id: String(payload.feedId || `feed-${Date.now()}`),
            season: Number(payload.season || 2026),
            week: Number(payload.week || 17),
            trigger_mode: String(payload.triggerMode || 'webhook_ingest'),
            trigger_category: String(payload.triggerCategory || 'DAILY_DELTA_BRIEF'),
            redaction_tier: 'public_pro',
            generated_at: String(payload.generatedAtIso || new Date().toISOString()),
            payload,
            updated_at: new Date().toISOString(),
          }),
        });
        persisted = Boolean(res?.ok);
      } catch {
        persisted = false;
      }
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        updated: true,
        persisted,
        feedId: payload.feedId || null,
      }),
    };
  }

  // GET — serve filtered public_pro feed
  const qs = event.queryStringParameters || {};
  const category = String(qs.category || '').trim().toUpperCase();
  const format = String(qs.format || '').trim().toUpperCase();
  const analyst = String(qs.analyst || '').trim().toLowerCase();
  const summaryOnly = qs.summaryOnly === '1' || qs.summaryOnly === 'true';

  const { feed, source } = await loadLatestMayaSportsFeed({
    env,
    fetchImpl,
    skipSupabase: Boolean(deps.skipSupabase),
    forceRefresh: qs.refresh === '1',
  });

  if (!feed) {
    return {
      statusCode: 503,
      headers,
      body: JSON.stringify({
        ok: false,
        source,
        error: 'Scheduled Maya Sports Broadcast feed is not yet generated.',
      }),
    };
  }

  const allProductions = Array.isArray(feed.scheduledProductions) ? feed.scheduledProductions : [];
  const filteredProductions = allProductions.filter((p) => {
    if (category && String(p.category || '').toUpperCase() !== category) return false;
    if (format && String(p.format || '').toUpperCase() !== format) return false;
    return true;
  });

  const allAvatars = Array.isArray(feed.avatarKnowledgePack) ? feed.avatarKnowledgePack : [];
  const filteredAvatars = analyst
    ? allAvatars.filter((a) => String(a.analystId || '').toLowerCase() === analyst)
    : allAvatars;

  const responsePayload = summaryOnly
    ? {
        ok: true,
        source,
        redactionTier: 'public_pro',
        feedId: feed.feedId,
        generatedAtIso: feed.generatedAtIso,
        triggerMode: feed.triggerMode,
        triggerCategory: feed.triggerCategory,
        season: feed.season,
        week: feed.week,
        displayWeekLabel: feed.displayWeekLabel,
        summaryLine: feed.summaryLine,
        scheduleMatrix: feed.scheduleMatrix,
        breakingInjuryAlerts: feed.breakingInjuryAlerts,
        weatherWatchlist: Array.isArray(feed.weatherWatchlist) ? feed.weatherWatchlist : [],
        avatarsCount: allAvatars.length,
        productionsCount: allProductions.length,
        episodeSummaries: filteredProductions.map((p) => ({
          productionId: p.productionId,
          category: p.category,
          categoryLabel: p.categoryLabel,
          format: p.format,
          title: p.title,
          subtitle: p.subtitle,
          generatedAtIso: p.generatedAtIso,
        })),
      }
    : {
        ok: true,
        source,
        redactionTier: 'public_pro',
        feedId: feed.feedId,
        generatedAtIso: feed.generatedAtIso,
        triggerMode: feed.triggerMode,
        triggerCategory: feed.triggerCategory,
        season: feed.season,
        week: feed.week,
        displayWeekLabel: feed.displayWeekLabel,
        summaryLine: feed.summaryLine,
        scheduleMatrix: feed.scheduleMatrix,
        breakingInjuryAlerts: feed.breakingInjuryAlerts,
        weatherWatchlist: Array.isArray(feed.weatherWatchlist) ? feed.weatherWatchlist : [],
        avatarKnowledgePack: filteredAvatars,
        scheduledProductions: filteredProductions,
      };

  return {
    statusCode: 200,
    headers: {
      ...headers,
      'Cache-Control': 'public, max-age=60',
    },
    body: JSON.stringify(responsePayload),
  };
}

module.exports = {
  handler,
  loadLatestMayaSportsFeed,
  buildMayaSportsPromptBriefing,
};
