import fs from 'fs';
import path from 'path';
import { UploadPost } from 'upload-post';
import { createClient } from '@supabase/supabase-js';
import { PUBLISHER_ROOT, REPO_ROOT, loadPublisherEnv } from './env.mjs';
import {
  DEFAULT_LEDGER_PATH,
  loadPublishLedgerSynced,
  savePublishLedgerSynced,
  saveRemoteJsonState,
  makeDedupeKey,
} from './library-publisher.mjs';
import { loadScheduleConfigSynced } from './schedule-config.mjs';
import { filterTargetsBySafeCeilings } from './platform-rate-limits.mjs';
import { generatePlannerSnapshot, writePlannerSnapshot } from './proactive-planner.mjs';

export const DEFAULT_EVAL_CALIBRATION_PATH = path.join(PUBLISHER_ROOT, 'data', 'eval-calibration.json');
export const DEFAULT_PUBLIC_EVAL_REPORT_PATH = path.join(REPO_ROOT, 'public', 'data', 'autopilot-eval-report.json');

function clampMultiplier(val, min = 0.25, max = 4.0) {
  if (!Number.isFinite(val) || val <= 0) return 1.0;
  return Math.round(Math.max(min, Math.min(max, val)) * 100) / 100;
}

/**
 * Fetches live post/media metrics directly from Meta Graph API (Instagram & Facebook)
 * using META_PAGE_ACCESS_TOKEN. Gracefully handles expired 24h stories and
 * unsupported insight combinations without failing the eval run.
 */
export async function fetchDirectMetaMetricsForEntry(entry, env = process.env, fetchImpl = fetch) {
  const token = String(env.META_PAGE_ACCESS_TOKEN || '').trim();
  if (!token) return null;
  const links = Array.isArray(entry?.liveUrls) ? entry.liveUrls : [];
  const metaLinks = links.filter(
    (l) => l && l.postId && (l.platform === 'instagram' || l.platform === 'facebook')
  );
  if (!metaLinks.length) return null;

  let views = 0;
  let impressions = 0;
  let reach = 0;
  let likes = 0;
  let comments = 0;
  let shares = 0;
  let saves = 0;
  let matchedCount = 0;
  const byPlatform = {};

  for (const link of metaLinks) {
    const plat = link.platform;
    const pid = String(link.postId).trim();
    if (!pid || /^ci\d+_|^demo_|^dry_/i.test(pid)) continue;
    if (!byPlatform[plat]) {
      byPlatform[plat] = { views: 0, impressions: 0, reach: 0, likes: 0, comments: 0, shares: 0, saves: 0, count: 0 };
    }
    const bucket = byPlatform[plat];
    let hit = false;

    if (plat === 'instagram') {
      try {
        const fieldsRes = await fetchImpl(
          `https://graph.facebook.com/v22.0/${encodeURIComponent(pid)}?fields=like_count,comments_count,permalink,media_type&access_token=${encodeURIComponent(token)}`
        );
        if (fieldsRes.ok) {
          const data = await fieldsRes.json().catch(() => ({}));
          const lc = Number(data.like_count || 0);
          const cc = Number(data.comments_count || 0);
          likes += lc;
          comments += cc;
          bucket.likes += lc;
          bucket.comments += cc;
          hit = true;
        }
      } catch {
        // Non-fatal
      }
      try {
        const insRes = await fetchImpl(
          `https://graph.facebook.com/v22.0/${encodeURIComponent(pid)}/insights?metric=views,reach,saved,shares&access_token=${encodeURIComponent(token)}`
        );
        if (insRes.ok) {
          const ins = await insRes.json().catch(() => ({}));
          for (const item of ins.data || []) {
            const val = Number(item?.values?.[0]?.value ?? item?.total_value?.value ?? 0);
            if (!Number.isFinite(val)) continue;
            if (item.name === 'views') {
              views += val;
              impressions += val;
              bucket.views += val;
              bucket.impressions += val;
            } else if (item.name === 'reach') {
              reach += val;
              bucket.reach += val;
            } else if (item.name === 'saved') {
              saves += val;
              bucket.saves += val;
            } else if (item.name === 'shares') {
              shares += val;
              bucket.shares += val;
            }
            hit = true;
          }
        }
      } catch {
        // Expired story or unsupported metric
      }
    } else if (plat === 'facebook') {
      try {
        const fbRes = await fetchImpl(
          `https://graph.facebook.com/v22.0/${encodeURIComponent(pid)}?fields=likes.summary(true),comments.summary(true),shares&access_token=${encodeURIComponent(token)}`
        );
        if (fbRes.ok) {
          const fb = await fbRes.json().catch(() => ({}));
          const lc = Number(fb?.likes?.summary?.total_count || 0);
          const cc = Number(fb?.comments?.summary?.total_count || 0);
          const sc = Number(fb?.shares?.count || 0);
          likes += lc;
          comments += cc;
          shares += sc;
          bucket.likes += lc;
          bucket.comments += cc;
          bucket.shares += sc;
          hit = true;
        }
      } catch {
        // Non-fatal
      }
      try {
        const insRes = await fetchImpl(
          `https://graph.facebook.com/v22.0/${encodeURIComponent(pid)}/insights?metric=post_impressions,post_impressions_unique,post_engaged_users&access_token=${encodeURIComponent(token)}`
        );
        if (insRes.ok) {
          const ins = await insRes.json().catch(() => ({}));
          for (const item of ins.data || []) {
            const val = Number(item?.values?.[0]?.value ?? 0);
            if (!Number.isFinite(val)) continue;
            if (item.name === 'post_impressions') {
              impressions += val;
              views += val;
              bucket.impressions += val;
              bucket.views += val;
            } else if (item.name === 'post_impressions_unique') {
              reach += val;
              bucket.reach += val;
            }
            hit = true;
          }
        }
      } catch {
        // Non-fatal
      }
    }

    if (hit) {
      bucket.count += 1;
      matchedCount += 1;
    }
  }

  if (matchedCount === 0) return null;
  const engagements = likes + comments + shares + saves;
  const denom = Math.max(reach, impressions, views);
  const engagementRate = denom > 0 ? Math.round((engagements / denom) * 10000) / 100 : 0;

  return {
    views,
    impressions,
    reach,
    likes,
    comments,
    shares,
    saves,
    engagements,
    engagementRate,
    source: 'direct_meta_graph',
    syncedAt: new Date().toISOString(),
    byPlatform,
  };
}

/**
 * Syncs observed post analytics back onto matching `autopilot_content` rows in Supabase.
 */
export async function syncAnalyticsToSupabaseContent(entries = [], env = process.env, fetchImpl = fetch) {
  const sbUrl = String(
    env.AUTOPILOT_LIBRARY_SUPABASE_URL ||
      env.NEXT_PUBLIC_SUPABASE_URL ||
      env.SUPABASE_URL ||
      env.VITE_SUPABASE_URL ||
      'https://iutmwkcfbxtdxbsfnnio.supabase.co'
  )
    .trim()
    .replace(/\/+$/, '');
  const sbKey = String(
    env.AUTOPILOT_LIBRARY_SUPABASE_KEY ||
      env.SUPABASE_SECRET_KEY ||
      env.SUPABASE_SERVICE_ROLE_KEY ||
      ''
  ).trim();
  if (!sbUrl || !sbKey || /dummy\.supabase\.co/i.test(sbUrl)) {
    return { updated: 0, skipped: entries.length };
  }

  const headers = {
    apikey: sbKey,
    Authorization: `Bearer ${sbKey}`,
    'Content-Type': 'application/json',
    Prefer: 'return=minimal',
  };
  let updated = 0;

  for (const entry of entries) {
    const act = entry?.actualMetrics;
    const id = entry?.libraryId && !String(entry.libraryId).startsWith('fresh_') ? entry.libraryId : entry?.runId;
    if (!act || !id) continue;

    const projViews = Number(entry?.projectedPerformance?.views || 1500);
    const actualViews = Number(act.views || act.impressions || 0);
    const variancePercent = projViews > 0 ? Math.round(((actualViews - projViews) / projViews) * 1000) / 10 : 0;
    const calStatus = actualViews === 0 ? 'awaiting_impressions' : variancePercent >= 10 ? 'outperforming' : variancePercent <= -20 ? 'underperforming' : 'on_target';

    try {
      const res = await fetchImpl(`${sbUrl}/rest/v1/autopilot_content?id=eq.${encodeURIComponent(String(id))}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          views: Number(act.views || 0),
          impressions: Number(act.impressions || 0),
          shares: Number(act.shares || 0),
          engagement_rate: Number(act.engagementRate || 0),
          projected_views: projViews,
          actual_views: actualViews,
          variance_percent: variancePercent,
          calibration_status: calStatus,
          learning_takeaway:
            calStatus === 'outperforming'
              ? `Exceeded projection by ${variancePercent}% (${actualViews} views, ${act.engagementRate}% eng). Scale this angle & archetype.`
              : calStatus === 'underperforming'
              ? `Trailed projection (${actualViews}/${projViews} views). Tighten hook under 8 words and swap backdrop.`
              : `Synced live Meta insights (${actualViews} views, ${act.engagements} engagements).`,
        }),
      });
      if (res.ok) updated += 1;
    } catch {
      // Non-fatal per-row sync
    }
  }
  return { updated, total: entries.length };
}

/**
 * Compares observed social performance against baseline projections to calibrate
 * future forecast multipliers per brand, platform, and archetype.
 */
export function calibrateProjections({
  publishedEntries = [],
  analyticsPosts = [],
  conversions = [],
} = {}) {
  const brandStats = {};
  const platformStats = {};
  const archetypeStats = {};
  let totalProjectedViews = 0;
  let totalActualViews = 0;
  let totalProjectedEng = 0;
  let totalActualEng = 0;
  let observedSamples = 0;

  const totals = {
    views: 0,
    impressions: 0,
    reach: 0,
    likes: 0,
    comments: 0,
    shares: 0,
    saves: 0,
    engagements: 0,
    avgEngagementRate: 0,
  };

  for (const entry of publishedEntries) {
    const bKey = entry.brandId || 'sentaient';
    if (!brandStats[bKey]) {
      brandStats[bKey] = {
        brandId: bKey,
        brandName: entry.brandName || bKey,
        publishedCount: 0,
        liveUrlCount: 0,
        projectedViewsSum: 0,
        actualViewsSum: 0,
        projectedEngSum: 0,
        actualEngSum: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        saves: 0,
        engagements: 0,
        reach: 0,
        avgLibraryScore: 0,
        scoreSum: 0,
      };
    }

    const bs = brandStats[bKey];
    bs.publishedCount += 1;
    bs.liveUrlCount += Array.isArray(entry.liveUrls) ? entry.liveUrls.length : 0;
    bs.scoreSum += Number(entry.libraryScore || 85);
    bs.avgLibraryScore = Math.round((bs.scoreSum / bs.publishedCount) * 10) / 10;

    const projViews = Number(entry.projectedPerformance?.views || 1500);
    const projEng = Number(entry.projectedPerformance?.engagementRate || 3.5);
    bs.projectedViewsSum += projViews;
    bs.projectedEngSum += projEng;

    const aKey = entry.visualArchetype || entry.postFormat || 'editorial_poster';
    if (!archetypeStats[aKey]) {
      archetypeStats[aKey] = {
        archetype: aKey,
        publishedCount: 0,
        qaScoreSum: 0,
        views: 0,
        engagements: 0,
        engRateSum: 0,
        observedCount: 0,
      };
    }
    const ar = archetypeStats[aKey];
    ar.publishedCount += 1;
    ar.qaScoreSum += Number(entry.qaScore ?? entry.libraryScore ?? 90);

    const act = entry.actualMetrics;
    if (act && typeof act.views === 'number') {
      observedSamples += 1;
      bs.actualViewsSum += act.views;
      bs.likes += Number(act.likes || 0);
      bs.comments += Number(act.comments || 0);
      bs.shares += Number(act.shares || 0);
      bs.saves += Number(act.saves || 0);
      bs.engagements += Number(act.engagements || 0);
      bs.reach += Number(act.reach || 0);

      totals.views += Number(act.views || 0);
      totals.impressions += Number(act.impressions || act.views || 0);
      totals.reach += Number(act.reach || 0);
      totals.likes += Number(act.likes || 0);
      totals.comments += Number(act.comments || 0);
      totals.shares += Number(act.shares || 0);
      totals.saves += Number(act.saves || 0);
      totals.engagements += Number(act.engagements || 0);

      ar.views += Number(act.views || 0);
      ar.engagements += Number(act.engagements || 0);
      ar.observedCount += 1;

      totalProjectedViews += projViews;
      totalActualViews += act.views;
      if (typeof act.engagementRate === 'number') {
        bs.actualEngSum += act.engagementRate;
        ar.engRateSum += act.engagementRate;
        totalProjectedEng += projEng;
        totalActualEng += act.engagementRate;
      }

      for (const [pk, pm] of Object.entries(act.byPlatform || {})) {
        if (!platformStats[pk]) {
          platformStats[pk] = { platform: pk, attempts: 0, completed: 0, failed: 0, views: 0, reach: 0, engagements: 0 };
        }
        platformStats[pk].views += Number(pm.views || 0);
        platformStats[pk].reach += Number(pm.reach || 0);
        platformStats[pk].engagements += Number(pm.likes || 0) + Number(pm.comments || 0) + Number(pm.shares || 0) + Number(pm.saves || 0);
      }
    }

    for (const p of entry.platforms || []) {
      const pk = String(p).toLowerCase();
      if (!platformStats[pk]) {
        platformStats[pk] = { platform: pk, attempts: 0, completed: 0, failed: 0, views: 0, reach: 0, engagements: 0 };
      }
      platformStats[pk].attempts += 1;
    }

    for (const link of entry.liveUrls || []) {
      const pk = String(link.platform || '').toLowerCase();
      if (!platformStats[pk]) {
        platformStats[pk] = { platform: pk, attempts: 1, completed: 0, failed: 0, views: 0, reach: 0, engagements: 0 };
      }
      platformStats[pk].completed += 1;
    }
  }

  for (const post of analyticsPosts || []) {
    const pk = String(post.platform || '').toLowerCase();
    const views = Number(post.views || post.impressions || 0);
    const engagements = Number(post.likes || 0) + Number(post.comments || 0) + Number(post.shares || 0);
    if (pk) {
      if (!platformStats[pk]) {
        platformStats[pk] = { platform: pk, attempts: 0, completed: 0, failed: 0, views: 0, reach: 0, engagements: 0 };
      }
      platformStats[pk].views += views;
      platformStats[pk].engagements += engagements;
      totals.views += views;
      totals.engagements += engagements;
    }
  }

  const denom = Math.max(totals.reach, totals.impressions, totals.views);
  totals.avgEngagementRate = denom > 0 ? Math.round((totals.engagements / denom) * 10000) / 100 : 0;

  const globalViewsMultiplier =
    observedSamples > 0 && totalProjectedViews > 0
      ? clampMultiplier(totalActualViews / totalProjectedViews)
      : 1.0;
  const globalEngagementMultiplier =
    observedSamples > 0 && totalProjectedEng > 0
      ? clampMultiplier(totalActualEng / totalProjectedEng)
      : 1.0;

  const brandCalibration = {};
  for (const [bKey, bs] of Object.entries(brandStats)) {
    const vMult =
      bs.actualViewsSum > 0 && bs.projectedViewsSum > 0
        ? clampMultiplier(bs.actualViewsSum / bs.projectedViewsSum)
        : globalViewsMultiplier;
    const eMult =
      bs.actualEngSum > 0 && bs.projectedEngSum > 0
        ? clampMultiplier(bs.actualEngSum / bs.projectedEngSum)
        : globalEngagementMultiplier;
    brandCalibration[bKey] = {
      brandName: bs.brandName,
      publishedCount: bs.publishedCount,
      liveUrlCount: bs.liveUrlCount,
      avgLibraryScore: bs.avgLibraryScore,
      viewsMultiplier: vMult,
      engagementMultiplier: eMult,
      confidence: bs.actualViewsSum > 0 ? (bs.publishedCount >= 5 ? 'high' : 'medium') : 'baseline',
    };
  }

  const brandLeaderboard = Object.values(brandStats)
    .map((bs) => ({
      brandId: bs.brandId,
      brandName: bs.brandName,
      publishedCount: bs.publishedCount,
      liveUrlCount: bs.liveUrlCount,
      avgLibraryScore: bs.avgLibraryScore,
      views: bs.actualViewsSum,
      reach: bs.reach,
      engagements: bs.engagements,
      likes: bs.likes,
      comments: bs.comments,
      shares: bs.shares,
      saves: bs.saves,
    }))
    .sort((a, b) => b.views - a.views || b.engagements - a.engagements || b.publishedCount - a.publishedCount);

  const archetypePerformance = Object.values(archetypeStats)
    .map((ar) => ({
      archetype: ar.archetype,
      publishedCount: ar.publishedCount,
      avgQaScore: Math.round((ar.qaScoreSum / Math.max(1, ar.publishedCount)) * 10) / 10,
      views: ar.views,
      engagements: ar.engagements,
      avgEngagementRate: ar.observedCount > 0 ? Math.round((ar.engRateSum / ar.observedCount) * 100) / 100 : 0,
    }))
    .sort((a, b) => b.views - a.views || b.avgQaScore - a.avgQaScore);

  const topPerformingPosts = [...publishedEntries]
    .sort((a, b) => {
      const av = Number(a.actualMetrics?.views || 0);
      const bv = Number(b.actualMetrics?.views || 0);
      if (bv !== av) return bv - av;
      const ae = Number(a.actualMetrics?.engagements || 0);
      const be = Number(b.actualMetrics?.engagements || 0);
      if (be !== ae) return be - ae;
      return Number(b.libraryScore || 0) - Number(a.libraryScore || 0);
    })
    .slice(0, 10)
    .map((e) => ({
      runId: e.runId,
      libraryId: e.libraryId,
      brandId: e.brandId,
      brandName: e.brandName,
      title: e.title,
      visualArchetype: e.visualArchetype || null,
      libraryScore: e.libraryScore || 90,
      status: e.status,
      publishedAt: e.publishedAt,
      views: Number(e.actualMetrics?.views || 0),
      reach: Number(e.actualMetrics?.reach || 0),
      engagements: Number(e.actualMetrics?.engagements || 0),
      engagementRate: Number(e.actualMetrics?.engagementRate || 0),
      liveUrls: e.liveUrls || [],
    }));

  const promptModifiers = [];
  if (globalViewsMultiplier < 0.8) {
    promptModifiers.push('Tighten first-line hook under 9 words and lead with concrete problem contrast.');
  }
  if (globalEngagementMultiplier > 1.2) {
    promptModifiers.push('Current hooks outperform projection — scale top winning angle across peer brands.');
  }
  if (observedSamples === 0) {
    promptModifiers.push('Awaiting initial 24h impression window on newly published posts to shift multipliers from baseline.');
  }
  promptModifiers.push('Preserve verified-only product CTAs without generic "free signup" promises.');
  promptModifiers.push('Keep Facebook post titles <= 240 bytes so native links and hooks never truncate.');

  const platformSummary = Object.values(platformStats).sort((a, b) => b.completed - a.completed || b.views - a.views);

  return {
    observedSamples,
    totalPublishedTracked: publishedEntries.length,
    totalConversions: conversions.length,
    globalViewsMultiplier,
    globalEngagementMultiplier,
    totals,
    brandCalibration,
    brandLeaderboard,
    archetypePerformance,
    topPerformingPosts,
    platformSummary,
    improvementDirectives: promptModifiers,
  };
}

function collectLedgerAndLogsEntries(ledger) {
  const map = new Map();
  const seenReqKey = new Set();

  for (const e of ledger?.entries || []) {
    if (!e?.requestIds?.length && e?.status === 'failed') continue;
    map.set(e.runId, e);
    for (const rId of e.requestIds || []) seenReqKey.add(rId);
  }

  const logsDir = path.join(PUBLISHER_ROOT, 'logs');
  if (fs.existsSync(logsDir)) {
    const files = fs.readdirSync(logsDir).filter((f) => f.startsWith('run_') && f.endsWith('.json'));
    for (const f of files) {
      try {
        const rec = JSON.parse(fs.readFileSync(path.join(logsDir, f), 'utf-8'));
        if (rec.dryRun) continue;
        const reqIds = (rec.publishResult?.results || []).map((r) => r?.response?.request_id).filter(Boolean);
        if (!reqIds.length) continue;
        if (reqIds.some((rId) => seenReqKey.has(rId))) continue;
        for (const rId of reqIds) seenReqKey.add(rId);
        if (!map.has(rec.id)) {
          map.set(rec.id, {
            runId: rec.id,
            libraryId: rec.id,
            dedupeKey: makeDedupeKey(rec.brandId || 'sentaient', rec.copy?.hook || ''),
            brandId: rec.brandId,
            brandName: rec.brandName,
            title: rec.copy?.hook,
            libraryScore: rec.score || 90,
            libraryGrade: 'S',
            status: rec.publishResult?.overallStatus,
            platforms: rec.publishResult?.platformsAttempted || [],
            requestIds: reqIds,
            liveUrls: [],
            publishedAt: rec.timestamp,
            evaluatedAt: null,
            actualMetrics: null,
          });
        }
      } catch {
        // Ignore malformed logs
      }
    }
  }
  return Array.from(map.values());
}

async function main() {
  loadPublisherEnv();
  const ledger = await loadPublishLedgerSynced();
  const scheduleCfg = await loadScheduleConfigSynced().catch(() => ({}));
  const entries = collectLedgerAndLogsEntries(ledger);
  const apiKey = process.env.UPLOAD_POST_API_KEY;
  const profileUser = process.env.UPLOAD_POST_USER || 'sentaient';

  let analyticsPosts = [];
  let metaSyncedCount = 0;

  // Direct Meta Graph API analytics ingestion (Instagram + Facebook)
  if (process.env.META_PAGE_ACCESS_TOKEN) {
    const recentEntries = entries
      .filter((e) => !e.dryRun && (e.status === 'published' || e.status === 'partial'))
      .slice(-25);
    for (const entry of recentEntries) {
      const metrics = await fetchDirectMetaMetricsForEntry(entry, process.env);
      if (metrics) {
        entry.actualMetrics = metrics;
        entry.evaluatedAt = metrics.syncedAt;
        metaSyncedCount += 1;
        const lEntry = ledger.entries.find((x) => x.runId === entry.runId);
        if (lEntry) {
          lEntry.actualMetrics = metrics;
          lEntry.evaluatedAt = metrics.syncedAt;
        }
      }
    }
    console.log(`[PerformanceEval] Synced direct Meta Graph insights for ${metaSyncedCount}/${recentEntries.length} posts.`);
  }

  if (apiKey) {
    const client = new UploadPost(apiKey);
    const entriesToPoll = entries
      .filter((e) => Array.isArray(e.requestIds) && e.requestIds.length > 0)
      .slice(-10);

    for (const entry of entriesToPoll) {
      const urlMap = new Map((entry.liveUrls || []).map((u) => [u.platform, u]));
      for (const reqId of entry.requestIds) {
        try {
          const st = await client.getStatus(reqId);
          for (const sub of st?.results || []) {
            const p = String(sub.platform || '').toLowerCase();
            if (sub.success && (sub.url || sub.post_url)) {
              urlMap.set(p, {
                platform: p,
                url: sub.url || sub.post_url,
                postId: sub.post_id || sub.platform_post_id || null,
                status: sub.status || 'completed',
              });
            }
          }
          entry.evaluatedAt = new Date().toISOString();
        } catch {
          // Non-fatal rate/network backoff
        }
      }
      entry.liveUrls = Array.from(urlMap.values());
    }

    try {
      const cached = await client.getCachedPostAnalytics(profileUser, { limit: 30 }).catch(() => null);
      analyticsPosts = Array.isArray(cached?.posts) ? cached.posts : Array.isArray(cached?.data) ? cached.data : [];
    } catch {
      analyticsPosts = [];
    }

    for (const lEntry of ledger.entries) {
      const updated = entries.find((x) => x.runId === lEntry.runId);
      if (updated) {
        lEntry.liveUrls = updated.liveUrls;
        lEntry.evaluatedAt = updated.evaluatedAt;
      }
    }
  }

  if (metaSyncedCount > 0 || apiKey) {
    await savePublishLedgerSynced(ledger);
    const dbStats = await syncAnalyticsToSupabaseContent(entries, process.env);
    console.log(`[PerformanceEval] Synced analytics columns to Supabase autopilot_content: ${dbStats.updated} updated.`);
  }

  let conversions = [];
  const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://iutmwkcfbxtdxbsfnnio.supabase.co';
  const sbKey =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY;
  if (sbUrl && sbKey && !sbUrl.includes('dummy.supabase.co')) {
    try {
      const sb = createClient(sbUrl, sbKey);
      const { data } = await sb
        .from('analytics_events')
        .select('payload,created_at')
        .eq('event_type', 'signup_conversion')
        .limit(200);
      if (Array.isArray(data)) conversions = data;
    } catch {
      // Optional table
    }
  }

  const calibration = calibrateProjections({
    publishedEntries: entries,
    analyticsPosts,
    conversions,
  });

  const rateLimitSnapshot = filterTargetsBySafeCeilings({
    platforms: scheduleCfg.platforms || ['instagram', 'facebook', 'linkedin', 'telegram'],
    brandId: 'sentaient',
    instagramTargets: ['17841467094169108', '17841466889608731'],
    instagramPlacements: scheduleCfg.platformRules?.instagramPlacements || ['post', 'story'],
    ledgerEntries: ledger.entries || [],
    limits: scheduleCfg.platformSafeLimits || {},
    now: new Date(),
  });

  const report = {
    generatedAt: new Date().toISOString(),
    profileUser,
    metaSyncedCount,
    ...calibration,
    rateLimitSnapshot: {
      allowedPlatforms: rateLimitSnapshot.allowedPlatforms,
      blockedPlatforms: rateLimitSnapshot.blockedPlatforms,
      usage: rateLimitSnapshot.usage,
      limits: rateLimitSnapshot.limits,
    },
    recentPublishedPosts: entries.slice(-20).map((e) => ({
      runId: e.runId,
      libraryId: e.libraryId,
      brandId: e.brandId,
      brandName: e.brandName,
      title: e.title,
      visualArchetype: e.visualArchetype || null,
      libraryScore: e.libraryScore,
      status: e.status,
      publishedAt: e.publishedAt,
      actualMetrics: e.actualMetrics || null,
      liveUrls: e.liveUrls || [],
    })),
  };

  fs.mkdirSync(path.dirname(DEFAULT_EVAL_CALIBRATION_PATH), { recursive: true });
  fs.writeFileSync(DEFAULT_EVAL_CALIBRATION_PATH, JSON.stringify(report, null, 2), 'utf-8');
  fs.mkdirSync(path.dirname(DEFAULT_PUBLIC_EVAL_REPORT_PATH), { recursive: true });
  fs.writeFileSync(DEFAULT_PUBLIC_EVAL_REPORT_PATH, JSON.stringify(report, null, 2), 'utf-8');
  await saveRemoteJsonState('autopilot-eval-report.json', report);

  try {
    const snap = await generatePlannerSnapshot({ includeSupabase: false });
    writePlannerSnapshot(snap);
  } catch {
    // Non-fatal
  }

  console.log('\n=== AUTOPILOT PERFORMANCE EVAL & PROJECTION CALIBRATION ===');
  console.log(JSON.stringify(report, null, 2));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error('[PerformanceEval] Fatal error:', err?.message || err);
    process.exit(1);
  });
}
