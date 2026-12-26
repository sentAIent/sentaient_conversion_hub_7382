import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { PUBLISHER_ROOT, REPO_ROOT, loadPublisherEnv } from './env.mjs';
import { loadBrandCatalog } from './rotation.mjs';
import { MAYA_AVATAR_ROSTER, MAYA_CONTENT_FORMATS, selectMayaAvatarForBrand } from './maya-avatars.mjs';
import { computePerformanceWeights } from './optimizer.mjs';
import { fetchLiveTrends, selectTrendForBrand } from './trends.mjs';

export const DEFAULT_PLANNER_SNAPSHOT_PATH = path.join(
  REPO_ROOT,
  'public',
  'data',
  'autopilot-planner-snapshot.json'
);
export const DEFAULT_ACTIVE_PLAN_PATH = path.join(PUBLISHER_ROOT, 'data', 'active-plan.json');

function toDateKey(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toIsoWeekKey(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function toMonthKey(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function extractPublishedLinks(publishResult) {
  const links = [];
  const results = Array.isArray(publishResult?.results) ? publishResult.results : [];
  for (const res of results) {
    const platforms = Array.isArray(res?.platforms) ? res.platforms : [];
    const postUrl = res?.response?.post_url || res?.response?.url || res?.post_url || res?.url || null;
    const requestId = res?.response?.request_id || res?.request_id || null;
    const subResults = Array.isArray(res?.response?.results) ? res.response.results : [];
    for (const sub of subResults) {
      if (sub?.url || sub?.post_url) {
        links.push({
          platform: sub.platform || platforms[0] || 'social',
          url: sub.url || sub.post_url,
          requestId,
        });
      }
    }
    if (postUrl) {
      links.push({ platform: platforms[0] || 'social', url: postUrl, requestId });
    } else if (requestId) {
      links.push({ platform: platforms.join(',') || 'social', url: null, requestId });
    }
  }
  return links;
}

export function normalizeRunRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const ts = new Date(raw.timestamp || Date.now());
  if (Number.isNaN(ts.getTime())) return null;

  const platforms = Array.isArray(raw.publishResult?.platformsAttempted)
    ? raw.publishResult.platformsAttempted
    : typeof raw.platform === 'string'
    ? raw.platform.split(',').map((s) => s.trim()).filter(Boolean)
    : [];

  return {
    id: raw.id || `ap_${raw.brandId || 'run'}_${ts.getTime()}`,
    timestamp: ts.toISOString(),
    dayKey: toDateKey(ts),
    weekKey: toIsoWeekKey(ts),
    monthKey: toMonthKey(ts),
    dryRun: Boolean(raw.dryRun),
    brandId: String(raw.brandId || 'sentaient').toLowerCase(),
    brandName: raw.brandName || raw.brandId || 'SentAIent',
    formatId: raw.formatId || raw.media?.formatId || 'vertical_avatar_reel',
    formatLabel: raw.formatLabel || raw.formatId || 'Maya Avatar 9:16 Reel',
    avatarId: raw.avatarId || null,
    avatarName: raw.avatarName || null,
    angleId: raw.angle || raw.angleId || 'web_launch_no_wait',
    lang: raw.lang || 'en',
    score: Number(raw.score || raw.overall_score || 80),
    hook: raw.copy?.hook || raw.title || 'SentAIent Web Spotlight',
    overallStatus: raw.publishResult?.overallStatus || raw.status || (raw.dryRun ? 'dry_run' : 'unknown'),
    platforms,
    publishedLinks: extractPublishedLinks(raw.publishResult),
    mayaHandoffUrl: raw.copy?.mayaHandoffUrl || null,
    websiteUrl: raw.websiteUrl || 'https://sentaient.com',
  };
}

export function loadHistoricalRuns({ logsDir = path.join(PUBLISHER_ROOT, 'logs'), extraRuns = [] } = {}) {
  const byId = new Map();

  if (fs.existsSync(logsDir)) {
    const files = fs
      .readdirSync(logsDir)
      .filter((f) => f.startsWith('run_') && f.endsWith('.json'))
      .sort();

    for (const file of files) {
      try {
        const parsed = JSON.parse(fs.readFileSync(path.join(logsDir, file), 'utf-8'));
        const norm = normalizeRunRecord(parsed);
        if (norm) byId.set(norm.id, norm);
      } catch {
        // Skip malformed run logs
      }
    }
  }

  for (const extra of extraRuns) {
    const norm = normalizeRunRecord(extra);
    if (norm && !byId.has(norm.id)) byId.set(norm.id, norm);
  }

  return Array.from(byId.values()).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

function sortedBreakdown(countMap, labelLookup = {}) {
  return Object.entries(countMap)
    .map(([id, data]) => ({
      id,
      label: labelLookup[id] || id,
      count: data.count,
      liveCount: data.liveCount,
      avgScore: data.count > 0 ? Math.round((data.scoreSum / data.count) * 10) / 10 : 0,
    }))
    .sort((a, b) => b.liveCount - a.liveCount || b.count - a.count || b.avgScore - a.avgScore);
}

/**
 * Summarizes historical Autopilot runs across any trailing window (e.g., 7 days or 30 days)
 * and builds an executive focus summary showing what received attention vs what was missed.
 */
export function buildTrailingSummary(runs, windowDays, brands = [], now = new Date()) {
  const cutoffMs = now.getTime() - Math.max(1, windowDays) * 86400000;
  const scoped = (runs || []).filter((r) => new Date(r.timestamp).getTime() >= cutoffMs);

  const brandNames = Object.fromEntries((brands || []).map((b) => [b.id, b.name]));
  const formatNames = Object.fromEntries(MAYA_CONTENT_FORMATS.map((f) => [f.id, f.label]));

  const brandMap = {};
  const formatMap = {};
  const platformMap = {};
  let livePublished = 0;
  let partialPublished = 0;
  let dryRuns = 0;
  let scoreSum = 0;

  for (const run of scoped) {
    const isLive = !run.dryRun && run.overallStatus === 'published';
    const isPartial = !run.dryRun && run.overallStatus === 'partial';
    if (isLive) livePublished += 1;
    else if (isPartial) partialPublished += 1;
    if (run.dryRun) dryRuns += 1;
    scoreSum += Number(run.score || 80);

    for (const [targetMap, key] of [
      [brandMap, run.brandId],
      [formatMap, run.formatId],
    ]) {
      if (!key) continue;
      if (!targetMap[key]) targetMap[key] = { count: 0, liveCount: 0, scoreSum: 0 };
      targetMap[key].count += 1;
      if (isLive || isPartial) targetMap[key].liveCount += 1;
      targetMap[key].scoreSum += Number(run.score || 80);
    }

    for (const p of run.platforms || []) {
      const k = String(p).toLowerCase();
      if (!platformMap[k]) platformMap[k] = { count: 0, liveCount: 0, scoreSum: 0 };
      platformMap[k].count += 1;
      if (isLive || isPartial) platformMap[k].liveCount += 1;
      platformMap[k].scoreSum += Number(run.score || 80);
    }
  }

  const brandBreakdown = sortedBreakdown(brandMap, brandNames);
  const formatBreakdown = sortedBreakdown(formatMap, formatNames);
  const platformBreakdown = sortedBreakdown(platformMap);

  const coveredBrandIds = new Set(brandBreakdown.filter((b) => b.count > 0).map((b) => b.id));
  const underCoveredBrands = (brands || [])
    .filter((b) => !coveredBrandIds.has(b.id) || (brandMap[b.id]?.liveCount || 0) === 0)
    .map((b) => ({
      id: b.id,
      name: b.name,
      category: b.category,
      weight: b.weight || 1,
      recentRuns: brandMap[b.id]?.count || 0,
      liveRuns: brandMap[b.id]?.liveCount || 0,
    }));

  const topBrand = brandBreakdown[0] || null;
  const topFormat = formatBreakdown[0] || null;
  const avgScore = scoped.length > 0 ? Math.round((scoreSum / scoped.length) * 10) / 10 : 0;

  let focusSummary;
  if (scoped.length === 0) {
    focusSummary = `No Autopilot runs recorded in the last ${windowDays} days. Ready to launch high-priority web app spotlights.`;
  } else {
    const underText =
      underCoveredBrands.length > 0
        ? `Under-covered apps needing spotlight: ${underCoveredBrands
            .slice(0, 3)
            .map((b) => b.name)
            .join(', ')}.`
        : 'All 7 SentAIent apps had active coverage.';
    focusSummary = `${scoped.length} total runs (${livePublished} live, ${partialPublished} partial, ${dryRuns} dry-run) averaging ${avgScore}/100. Top focus: ${
      topBrand?.label || 'SentAIent'
    } via ${topFormat?.label || 'Maya Avatar Reel'}. ${underText}`;
  }

  return {
    windowDays,
    totalRuns: scoped.length,
    livePublished,
    partialPublished,
    dryRuns,
    avgScore,
    brandBreakdown,
    formatBreakdown,
    platformBreakdown,
    underCoveredBrands,
    topBrand,
    topFormat,
    focusSummary,
  };
}

function summarizeBucket(key, label, items, brandNames, formatNames) {
  const brandCounts = {};
  const formatCounts = {};
  const platformSet = new Set();
  let liveCount = 0;
  let scoreSum = 0;

  for (const item of items) {
    if (!item.dryRun && (item.overallStatus === 'published' || item.overallStatus === 'partial')) {
      liveCount += 1;
    }
    scoreSum += Number(item.score || 80);
    brandCounts[item.brandId] = (brandCounts[item.brandId] || 0) + 1;
    formatCounts[item.formatId] = (formatCounts[item.formatId] || 0) + 1;
    for (const p of item.platforms || []) platformSet.add(p);
  }

  const topBrandId = Object.entries(brandCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const topFormatId = Object.entries(formatCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const topBrandName = topBrandId ? brandNames[topBrandId] || topBrandId : 'None';
  const topFormatName = topFormatId ? formatNames[topFormatId] || topFormatId : 'None';

  return {
    key,
    label,
    count: items.length,
    liveCount,
    avgScore: items.length > 0 ? Math.round((scoreSum / items.length) * 10) / 10 : 0,
    brands: Object.entries(brandCounts).map(([id, count]) => ({ id, name: brandNames[id] || id, count })),
    formats: Object.entries(formatCounts).map(([id, count]) => ({ id, name: formatNames[id] || id, count })),
    platforms: Array.from(platformSet),
    topFocusSummary: `${items.length} run${items.length === 1 ? '' : 's'} (${liveCount} live) led by ${topBrandName} (${topFormatName}).`,
    runs: items,
  };
}

/**
 * Indexes all historical Autopilot runs into Day, Week, and Month buckets
 * so users can inspect summarized historical focus at any calendar granularity.
 */
export function buildHistoricalCalendar(runs = [], brands = []) {
  const brandNames = Object.fromEntries((brands || []).map((b) => [b.id, b.name]));
  const formatNames = Object.fromEntries(MAYA_CONTENT_FORMATS.map((f) => [f.id, f.label]));

  const dayGroups = new Map();
  const weekGroups = new Map();
  const monthGroups = new Map();

  for (const run of runs) {
    if (!dayGroups.has(run.dayKey)) dayGroups.set(run.dayKey, []);
    dayGroups.get(run.dayKey).push(run);

    if (!weekGroups.has(run.weekKey)) weekGroups.set(run.weekKey, []);
    weekGroups.get(run.weekKey).push(run);

    if (!monthGroups.has(run.monthKey)) monthGroups.set(run.monthKey, []);
    monthGroups.get(run.monthKey).push(run);
  }

  const byDay = {};
  for (const [k, items] of dayGroups.entries()) {
    byDay[k] = summarizeBucket(k, k, items, brandNames, formatNames);
  }

  const byWeek = {};
  for (const [k, items] of weekGroups.entries()) {
    byWeek[k] = summarizeBucket(k, `Week ${k}`, items, brandNames, formatNames);
  }

  const byMonth = {};
  for (const [k, items] of monthGroups.entries()) {
    byMonth[k] = summarizeBucket(k, k, items, brandNames, formatNames);
  }

  return { byDay, byWeek, byMonth };
}

function buildSuggestedHook(brand, format, angle, trendTitle = null) {
  if (trendTitle) {
    return `${brand.name}: ${trendTitle.slice(0, 34)} in your browser`;
  }
  switch (format.id) {
    case 'four_voice_council':
      return `4 AI Voices Debate ${brand.name} Live on Web`;
    case 'morning_podcast_briefing':
      return `Morning Briefing: Inside ${brand.name} on Web`;
    case 'square_carousel_kit':
      return `3 Ways ${brand.name} Works Without App Stores`;
    case 'landscape_spokesperson':
      return `${brand.name} Live Demo: Zero Install Required`;
    case 'ugc_creator_short':
      return `I Tried ${brand.name} in Safari — No Download`;
    default:
      return angle?.id === 'problem_solution_hook'
        ? `Skip App Store Delays With ${brand.name}`
        : `Use ${brand.name} Live on Web Today`;
  }
}

/**
 * Ranks pre-determined highest-potential content candidates across all 7 SentAIent
 * web apps and 6 Maya formats so users immediately see what to create & publish next.
 */
export function rankHighestPotentialOptions({
  catalog,
  runs = [],
  trailing7d = null,
  trailing30d = null,
  optimizationHints = null,
  trendFeed = null,
  limit = 10,
} = {}) {
  const brands = catalog?.brands || [];
  const angles = catalog?.angles || [];
  const t7 = trailing7d || buildTrailingSummary(runs, 7, brands);
  const t30 = trailing30d || buildTrailingSummary(runs, 30, brands);

  const count7dBrand = Object.fromEntries(t7.brandBreakdown.map((b) => [b.id, b.liveCount || 0]));
  const count30dBrand = Object.fromEntries(t30.brandBreakdown.map((b) => [b.id, b.liveCount || 0]));
  const count7dFormat = Object.fromEntries(t7.formatBreakdown.map((f) => [f.id, f.liveCount || 0]));

  const formatPool = MAYA_CONTENT_FORMATS.filter((f) =>
    ['vertical_avatar_reel', 'four_voice_council', 'morning_podcast_briefing', 'square_carousel_kit', 'ugc_creator_short', 'landscape_spokesperson'].includes(f.id)
  );

  const candidates = [];

  for (let bIdx = 0; bIdx < brands.length; bIdx += 1) {
    const brand = brands[bIdx];
    const recentBrandRuns = count7dBrand[brand.id] || 0;
    const monthBrandRuns = count30dBrand[brand.id] || 0;
    const trendMatch = trendFeed ? selectTrendForBrand(brand, trendFeed) : null;

    // Pick top 2 highest-contrast formats per brand so we surface diverse options cleanly
    const prioritizedFormats = [...formatPool].sort(
      (a, b) => (count7dFormat[a.id] || 0) - (count7dFormat[b.id] || 0)
    );

    const topFormats = prioritizedFormats.slice(0, 2);
    for (let fIdx = 0; fIdx < topFormats.length; fIdx += 1) {
      const format = topFormats[fIdx];
      const avatar = selectMayaAvatarForBrand(brand.id, { slotIndex: bIdx });
      const angle = angles[(bIdx + formatPool.indexOf(format)) % Math.max(1, angles.length)] || {
        id: 'web_launch_no_wait',
        label: 'Live on Web Now',
      };

      let score = 62 - fIdx * 2;
      const reasons = [];

      if (Number(brand.weight || 1) >= 2) {
        score += 11;
        reasons.push('2x flagship ecosystem priority');
      }
      if (recentBrandRuns === 0) {
        score += 14;
        reasons.push('Zero live posts in trailing 7d');
      } else if (recentBrandRuns === 1) {
        score += 6;
        reasons.push('Light coverage in trailing 7d');
      }
      if (monthBrandRuns === 0) {
        score += 6;
        reasons.push('Untapped over trailing 30d');
      }
      if ((count7dFormat[format.id] || 0) === 0) {
        score += 7;
        reasons.push(`Fresh format gap (${format.label})`);
      }
      if (format.id === 'four_voice_council' || format.id === 'morning_podcast_briefing') {
        score += 4;
        reasons.push('Multi-aspect 16:9 + 9:16 3D lip-sync');
      }

      const brandOpt = optimizationHints?.brands?.[brand.id];
      const fmtOpt = optimizationHints?.formats?.[format.id];
      if ((brandOpt?.conversions || 0) > 0 || (fmtOpt?.conversions || 0) > 0) {
        score += 6;
        reasons.push('Strong conversion attribution signal');
      }
      if (trendMatch) {
        score += 5;
        reasons.push(`Matches live trend: "${trendMatch.title.slice(0, 42)}"`);
      }

      const platforms =
        format.id === 'square_carousel_kit'
          ? ['instagram', 'facebook', 'linkedin', 'youtube']
          : format.id === 'landscape_spokesperson' ||
            format.id === 'four_voice_council' ||
            format.id === 'morning_podcast_briefing'
          ? ['youtube', 'linkedin', 'facebook', 'instagram']
          : ['instagram', 'facebook', 'youtube', 'linkedin'];

      candidates.push({
        id: `${brand.id}__${format.id}`,
        brandId: brand.id,
        brandName: brand.name,
        brandCategory: brand.category,
        accentHex: brand.accentHex || '#00D4FF',
        formatId: format.id,
        formatLabel: format.label,
        avatarId: avatar.id,
        avatarName: avatar.shortName,
        angleId: angle.id,
        angleLabel: angle.label,
        suggestedHook: buildSuggestedHook(brand, format, angle, trendMatch?.title || null),
        platforms,
        potentialScore: Math.min(99, Math.round(score)),
        reasons: reasons.slice(0, 3),
        trendTitle: trendMatch?.title || null,
        webUrl: brand.webUrl,
      });
    }
  }

  return candidates
    .sort((a, b) => b.potentialScore - a.potentialScore || a.brandId.localeCompare(b.brandId))
    .slice(0, Math.max(1, limit));
}

/**
 * Expands top highest-potential options into a concrete Day (1d / 4 slots),
 * Week (7d / 14 slots), Month (30d / 30 slots), or Custom (1..60d) schedule.
 */
export function buildHorizonPlan({
  recommendations = [],
  horizon = 'week',
  customDays = null,
  startDate = new Date(),
} = {}) {
  const pool = recommendations.length > 0 ? recommendations : [];
  const normalizedHorizon = ['day', 'week', 'month', 'custom'].includes(horizon) ? horizon : 'week';

  const daysCount =
    normalizedHorizon === 'day'
      ? 1
      : normalizedHorizon === 'week'
      ? 7
      : normalizedHorizon === 'month'
      ? 30
      : Math.max(1, Math.min(60, Number(customDays) || 14));

  const slotsPerDay = normalizedHorizon === 'day' ? 4 : normalizedHorizon === 'week' ? 2 : 1;
  const timesByCount =
    slotsPerDay === 4
      ? ['09:00', '12:30', '16:00', '19:30']
      : slotsPerDay === 2
      ? ['09:30', '16:30']
      : ['10:00'];

  const slots = [];
  if (pool.length === 0) {
    return { horizon: normalizedHorizon, daysCount, slotsPerDay, slots };
  }

  let cursorIdx = 0;
  for (let d = 0; d < daysCount; d += 1) {
    const slotDate = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate() + d));
    const dateKey = toDateKey(slotDate);
    for (let s = 0; s < slotsPerDay; s += 1) {
      const option = pool[cursorIdx % pool.length];
      slots.push({
        slotNumber: slots.length + 1,
        date: dateKey,
        timeUtc: timesByCount[s] || '10:00',
        optionId: option.id,
        brandId: option.brandId,
        brandName: option.brandName,
        formatId: option.formatId,
        formatLabel: option.formatLabel,
        avatarId: option.avatarId,
        avatarName: option.avatarName,
        angleId: option.angleId,
        suggestedHook: option.suggestedHook,
        platforms: option.platforms,
        potentialScore: option.potentialScore,
        status: 'planned',
      });
      cursorIdx += 1;
    }
  }

  return {
    horizon: normalizedHorizon,
    daysCount,
    slotsPerDay,
    totalSlots: slots.length,
    slots,
  };
}

/**
 * Generates the complete Autopilot Planner & Historical Calendar snapshot
 * powering /autopilot/planner and proactive Email / SMS / Mobile notifications.
 */
export async function generatePlannerSnapshot({
  logsDir = path.join(PUBLISHER_ROOT, 'logs'),
  now = new Date(),
  includeTrends = false,
  includeSupabase = false,
  latestCheckin = null,
} = {}) {
  loadPublisherEnv();
  const catalog = loadBrandCatalog();

  let extraRuns = [];
  if (includeSupabase) {
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const sbKey =
      process.env.SUPABASE_SECRET_KEY ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY;
    if (sbUrl && sbKey) {
      try {
        const sb = createClient(sbUrl, sbKey);
        const { data } = await sb
          .from('autopilot_content')
          .select('details')
          .order('created_at', { ascending: false })
          .limit(200);
        if (Array.isArray(data)) {
          extraRuns = data.map((row) => row?.details).filter(Boolean);
        }
      } catch {
        // Offline or Supabase unreachable
      }
    }
  }

  const runs = loadHistoricalRuns({ logsDir, extraRuns });
  const trailing7d = buildTrailingSummary(runs, 7, catalog.brands, now);
  const trailing30d = buildTrailingSummary(runs, 30, catalog.brands, now);
  const calendar = buildHistoricalCalendar(runs, catalog.brands);
  const optimizationHints = await computePerformanceWeights({ logsDir }).catch(() => null);
  const trendFeed = includeTrends ? await fetchLiveTrends().catch(() => null) : null;

  const recommendations = rankHighestPotentialOptions({
    catalog,
    runs,
    trailing7d,
    trailing30d,
    optimizationHints,
    trendFeed,
    limit: 10,
  });

  const presetPlans = {
    day: buildHorizonPlan({ recommendations, horizon: 'day', startDate: now }),
    week: buildHorizonPlan({ recommendations, horizon: 'week', startDate: now }),
    month: buildHorizonPlan({ recommendations, horizon: 'month', startDate: now }),
  };

  return {
    generatedAt: now.toISOString(),
    totalHistoricalRuns: runs.length,
    latestCheckin,
    trailing7d,
    trailing30d,
    calendar,
    recommendations,
    presetPlans,
    brands: catalog.brands.map((b) => ({
      id: b.id,
      name: b.name,
      category: b.category,
      accentHex: b.accentHex,
      weight: b.weight || 1,
      webUrl: b.webUrl,
    })),
    formats: MAYA_CONTENT_FORMATS.map((f) => ({
      id: f.id,
      label: f.label,
      badge: f.badge,
      aspectRatios: f.aspectRatios,
    })),
  };
}

export function writePlannerSnapshot(snapshot, outPath = DEFAULT_PLANNER_SNAPSHOT_PATH) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(snapshot, null, 2), 'utf-8');
  return outPath;
}

/**
 * Reads an active approved plan (if saved under autopilot/publisher/data/active-plan.json)
 * and returns the next uncompleted slot for today or earlier when running in `auto` mode.
 */
export function loadActivePlanNextSlot(activePlanPath = DEFAULT_ACTIVE_PLAN_PATH, now = new Date()) {
  if (!fs.existsSync(activePlanPath)) return null;
  try {
    const plan = JSON.parse(fs.readFileSync(activePlanPath, 'utf-8'));
    const slots = Array.isArray(plan?.slots) ? plan.slots : [];
    const todayKey = toDateKey(now);
    const nextSlot = slots.find((s) => s.status === 'planned' && (!s.date || s.date <= todayKey));
    return nextSlot || null;
  } catch {
    return null;
  }
}
