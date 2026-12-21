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
} from './library-publisher.mjs';
import { generatePlannerSnapshot, writePlannerSnapshot } from './proactive-planner.mjs';

export const DEFAULT_EVAL_CALIBRATION_PATH = path.join(PUBLISHER_ROOT, 'data', 'eval-calibration.json');
export const DEFAULT_PUBLIC_EVAL_REPORT_PATH = path.join(REPO_ROOT, 'public', 'data', 'autopilot-eval-report.json');

function clampMultiplier(val, min = 0.25, max = 4.0) {
  if (!Number.isFinite(val) || val <= 0) return 1.0;
  return Math.round(Math.max(min, Math.min(max, val)) * 100) / 100;
}

/**
 * Compares observed social performance against baseline projections to calibrate
 * future forecast multipliers per brand and platform and generate improvement directives.
 */
export function calibrateProjections({
  publishedEntries = [],
  analyticsPosts = [],
  conversions = [],
} = {}) {
  const brandStats = {};
  const platformStats = {};
  let totalProjectedViews = 0;
  let totalActualViews = 0;
  let totalProjectedEng = 0;
  let totalActualEng = 0;
  let observedSamples = 0;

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

    const act = entry.actualMetrics;
    if (act && typeof act.views === 'number') {
      observedSamples += 1;
      bs.actualViewsSum += act.views;
      totalProjectedViews += projViews;
      totalActualViews += act.views;
      if (typeof act.engagementRate === 'number') {
        bs.actualEngSum += act.engagementRate;
        totalProjectedEng += projEng;
        totalActualEng += act.engagementRate;
      }
    }

    for (const p of entry.platforms || []) {
      const pk = String(p).toLowerCase();
      if (!platformStats[pk]) {
        platformStats[pk] = { platform: pk, attempts: 0, completed: 0, failed: 0, views: 0, engagements: 0 };
      }
      platformStats[pk].attempts += 1;
    }

    for (const link of entry.liveUrls || []) {
      const pk = String(link.platform || '').toLowerCase();
      if (!platformStats[pk]) {
        platformStats[pk] = { platform: pk, attempts: 1, completed: 0, failed: 0, views: 0, engagements: 0 };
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
        platformStats[pk] = { platform: pk, attempts: 0, completed: 0, failed: 0, views: 0, engagements: 0 };
      }
      platformStats[pk].views += views;
      platformStats[pk].engagements += engagements;
    }
  }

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
    brandCalibration,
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
            dedupeKey: `${rec.brandId}::${String(rec.copy?.hook || '').toLowerCase()}`,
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
  const entries = collectLedgerAndLogsEntries(ledger);
  const apiKey = process.env.UPLOAD_POST_API_KEY;
  const profileUser = process.env.UPLOAD_POST_USER || 'sentaient';

  let analyticsPosts = [];
  if (apiKey) {
    const client = new UploadPost(apiKey);
    // Sync latest status / live post URLs for recent request_ids (limit to most recent 10 requests to respect rate limits)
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

    // Save any newly discovered liveUrls back to ledger entries
    for (const lEntry of ledger.entries) {
      const updated = entries.find((x) => x.runId === lEntry.runId);
      if (updated) {
        lEntry.liveUrls = updated.liveUrls;
        lEntry.evaluatedAt = updated.evaluatedAt;
      }
    }
    await savePublishLedgerSynced(ledger);
  }

  let conversions = [];
  const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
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

  const report = {
    generatedAt: new Date().toISOString(),
    profileUser,
    ...calibration,
    recentPublishedPosts: entries.slice(-15).map((e) => ({
      runId: e.runId,
      brandName: e.brandName,
      title: e.title,
      libraryScore: e.libraryScore,
      status: e.status,
      publishedAt: e.publishedAt,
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
