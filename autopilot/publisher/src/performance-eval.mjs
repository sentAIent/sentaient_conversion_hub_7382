import fs from 'fs';
import path from 'path';
import { UploadPost } from 'upload-post';
import { createClient } from '@supabase/supabase-js';
import { PUBLISHER_ROOT, REPO_ROOT, loadPublisherEnv } from './env.mjs';
import {
  DEFAULT_LEDGER_PATH,
  loadPublishLedgerSynced,
  loadRemoteJsonState,
  savePublishLedgerSynced,
  saveRemoteJsonState,
  makeDedupeKey,
} from './library-publisher.mjs';
import { loadScheduleConfigSynced } from './schedule-config.mjs';
import { filterTargetsBySafeCeilings } from './platform-rate-limits.mjs';
import { generatePlannerSnapshot, writePlannerSnapshot } from './proactive-planner.mjs';
import { computeDeepContentAnalytics, computeFunnelAttribution } from './deep-analytics.mjs';
import { loadBrandAccountsConfig } from './account-routing.mjs';
import { generatePricingRecommendations } from './pricing-advisor.mjs';

export const DEFAULT_TRIAL_REEL_WINNERS_PATH = path.join(PUBLISHER_ROOT, 'data', 'trial-reel-winners.json');
const LOCAL_CONVERSION_LOG_PATH = path.join(PUBLISHER_ROOT, 'logs', 'comment_conversion_log.json');
const PRICING_OFFERS_PATH = path.join(PUBLISHER_ROOT, 'config', 'pricing-offers.json');

export const DEFAULT_EVAL_CALIBRATION_PATH = path.join(PUBLISHER_ROOT, 'data', 'eval-calibration.json');
export const DEFAULT_PUBLIC_EVAL_REPORT_PATH = path.join(REPO_ROOT, 'public', 'data', 'autopilot-eval-report.json');

function clampMultiplier(val, min = 0.25, max = 4.0) {
  if (!Number.isFinite(val) || val <= 0) return 1.0;
  return Math.round(Math.max(min, Math.min(max, val)) * 100) / 100;
}

/**
 * Derives and caches a Facebook Page Access Token from a User Access Token
 * via GET /v22.0/{pageId}?fields=access_token (required by New Pages Experience /insights).
 */
export async function resolveFacebookPageAccessToken(pageId, userToken, cache = new Map(), fetchImpl = fetch) {
  const cleanPageId = String(pageId || '').trim();
  const cleanUserToken = String(userToken || '').trim();
  if (!cleanPageId || !cleanUserToken) return { token: cleanUserToken, derived: false };
  if (cache && cache.has(cleanPageId)) {
    return cache.get(cleanPageId);
  }
  try {
    const res = await fetchImpl(
      `https://graph.facebook.com/v22.0/${encodeURIComponent(cleanPageId)}?fields=access_token&access_token=${encodeURIComponent(cleanUserToken)}`
    );
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data?.access_token) {
        const result = { token: String(data.access_token).trim(), derived: true };
        if (cache) cache.set(cleanPageId, result);
        return result;
      }
    }
  } catch {
    // Fall back to user token cleanly
  }
  const fallback = { token: cleanUserToken, derived: false };
  if (cache) cache.set(cleanPageId, fallback);
  return fallback;
}

/**
 * Fetches live post/media metrics directly from Meta Graph API (Instagram & Facebook)
 * using META_PAGE_ACCESS_TOKEN. Derives Page Access Token for Facebook /insights and
 * gracefully handles missing IG scopes, expired 24h stories, and unsupported metrics.
 */
export async function fetchDirectMetaMetricsForEntry(entry, env = process.env, fetchImpl = fetch, options = {}) {
  const token = String(env.META_PAGE_ACCESS_TOKEN || '').trim();
  if (!token) return null;
  const pageTokenCache = options.pageTokenCache || new Map();
  const diagnostics = options.diagnostics || null;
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
  let replies = 0;
  let totalInteractions = 0;
  let clicks = 0;
  let matchedCount = 0;
  const byPlatform = {};
  const byMediaProduct = {};

  for (const link of metaLinks) {
    const plat = link.platform;
    const pid = String(link.postId).trim();
    if (!pid || /^ci\d+_|^demo_|^dry_/i.test(pid)) continue;
    if (!byPlatform[plat]) {
      byPlatform[plat] = {
        views: 0,
        impressions: 0,
        reach: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        saves: 0,
        replies: 0,
        clicks: 0,
        count: 0,
      };
    }
    const bucket = byPlatform[plat];
    let hit = false;

    if (plat === 'instagram') {
      let mediaType = 'IMAGE';
      let mediaProductType = String(link.placement || '').toUpperCase() === 'STORY'
        ? 'STORY'
        : String(link.placement || '').toUpperCase() === 'REEL'
        ? 'REELS'
        : 'FEED';

      try {
        const fieldsRes = await fetchImpl(
          `https://graph.facebook.com/v22.0/${encodeURIComponent(pid)}?fields=like_count,comments_count,permalink,media_type,media_product_type&access_token=${encodeURIComponent(token)}`
        );
        if (fieldsRes.ok) {
          const data = await fieldsRes.json().catch(() => ({}));
          if (data.media_type) mediaType = String(data.media_type).toUpperCase();
          if (data.media_product_type) mediaProductType = String(data.media_product_type).toUpperCase();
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

      const igMetricsList =
        mediaProductType === 'STORY'
          ? ['views', 'reach', 'replies']
          : mediaProductType === 'REELS'
          ? ['views', 'reach', 'saved', 'shares', 'total_interactions']
          : ['views', 'reach', 'saved', 'total_interactions'];

      const applyIgInsightItems = (items = []) => {
        for (const item of items) {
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
          } else if (item.name === 'replies') {
            replies += val;
            bucket.replies += val;
          } else if (item.name === 'total_interactions') {
            totalInteractions += val;
          }
          hit = true;
        }
      };

      try {
        const insRes = await fetchImpl(
          `https://graph.facebook.com/v22.0/${encodeURIComponent(pid)}/insights?metric=${igMetricsList.join(',')}&access_token=${encodeURIComponent(token)}`
        );
        if (insRes.ok) {
          const ins = await insRes.json().catch(() => ({}));
          applyIgInsightItems(ins.data || []);
        } else if (insRes.status === 400) {
          const errJson = await insRes.json().catch(() => ({}));
          const errCode = Number(errJson?.error?.code || 0);
          const errMsg = String(errJson?.error?.message || '');
          const isPermissionError = errCode === 10 || /does not have permission|missing permissions.*insight/i.test(errMsg);
          if (isPermissionError) {
            if (diagnostics) {
              diagnostics.missingIgInsightsPermission = true;
              diagnostics.igInsightsError = errMsg || 'Missing instagram_manage_insights permission';
            }
          } else {
            // Meta rejects the entire combined request if even one metric is unsupported for this media type.
            for (const singleMetric of igMetricsList) {
              try {
                const singleRes = await fetchImpl(
                  `https://graph.facebook.com/v22.0/${encodeURIComponent(pid)}/insights?metric=${singleMetric}&access_token=${encodeURIComponent(token)}`
                );
                if (singleRes.ok) {
                  const singleIns = await singleRes.json().catch(() => ({}));
                  applyIgInsightItems(singleIns.data || []);
                }
              } catch {
                // Skip unsupported metric cleanly
              }
            }
          }
        }
      } catch {
        // Expired story or unsupported metric
      }

      if (!byMediaProduct[mediaProductType]) {
        byMediaProduct[mediaProductType] = { count: 0, mediaType };
      }
      byMediaProduct[mediaProductType].count += 1;
    } else if (plat === 'facebook') {
      const fbPageId =
        String(link.pageId || '').trim() ||
        (pid.includes('_') ? pid.split('_')[0] : '') ||
        String(env.FACEBOOK_PAGE_ID || '').trim() ||
        '215095011697482';
      const resolvedPage = await resolveFacebookPageAccessToken(fbPageId, token, pageTokenCache, fetchImpl);
      const fbToken = resolvedPage.token || token;
      if (resolvedPage.derived && diagnostics) {
        diagnostics.fbPageTokenResolved = pageTokenCache.size;
      }

      try {
        const fbRes = await fetchImpl(
          `https://graph.facebook.com/v22.0/${encodeURIComponent(pid)}?fields=likes.summary(true),comments.summary(true),shares&access_token=${encodeURIComponent(fbToken)}`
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

      const fbMetricsList = ['post_media_view', 'post_clicks', 'post_reactions_by_type_total'];
      const applyFbInsightItems = (items = []) => {
        for (const item of items) {
          const rawVal = item?.values?.[0]?.value ?? item?.total_value?.value;
          if (item.name === 'post_reactions_by_type_total') {
            if (rawVal && typeof rawVal === 'object') {
              const rxTotal = Object.values(rawVal).reduce(
                (sum, n) => sum + (Number.isFinite(Number(n)) ? Number(n) : 0),
                0
              );
              if (rxTotal > 0 && bucket.likes === 0) {
                likes += rxTotal;
                bucket.likes += rxTotal;
              }
            }
            hit = true;
            continue;
          }
          const val = Number(rawVal ?? 0);
          if (!Number.isFinite(val)) continue;
          if (item.name === 'post_media_view' || item.name === 'post_impressions') {
            impressions += val;
            views += val;
            bucket.impressions += val;
            bucket.views += val;
          } else if (item.name === 'post_impressions_unique') {
            reach += val;
            bucket.reach += val;
          } else if (item.name === 'post_clicks') {
            clicks += val;
            bucket.clicks += val;
          }
          hit = true;
        }
      };

      try {
        const insRes = await fetchImpl(
          `https://graph.facebook.com/v22.0/${encodeURIComponent(pid)}/insights?metric=${fbMetricsList.join(',')}&access_token=${encodeURIComponent(fbToken)}`
        );
        if (insRes.ok) {
          const ins = await insRes.json().catch(() => ({}));
          applyFbInsightItems(ins.data || []);
        } else if (insRes.status === 400) {
          for (const singleMetric of ['post_media_view', 'post_clicks', 'post_reactions_by_type_total']) {
            try {
              const singleRes = await fetchImpl(
                `https://graph.facebook.com/v22.0/${encodeURIComponent(pid)}/insights?metric=${singleMetric}&access_token=${encodeURIComponent(fbToken)}`
              );
              if (singleRes.ok) {
                const singleIns = await singleRes.json().catch(() => ({}));
                applyFbInsightItems(singleIns.data || []);
              }
            } catch {
              // Skip unsupported FB metric cleanly
            }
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
  const computedInteractions = likes + comments + shares + saves + replies;
  const engagements = Math.max(computedInteractions, totalInteractions);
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
    replies,
    clicks,
    totalInteractions: engagements,
    engagements,
    engagementRate,
    source: 'direct_meta_graph_v22',
    syncedAt: new Date().toISOString(),
    byPlatform,
    byMediaProduct,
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
 * Fetches live LinkedIn Company Page share statistics & follower count
 * (single org default, or aggregated across multiple `options.orgUrns`)
 * so the LinkedIn row in `platformSummary` reflects real impressions/clicks/likes instead of 0.
 */
export async function fetchDirectLinkedInOrgMetrics(env = process.env, fetchImpl = fetch, options = {}) {
  const token = String(env.LINKEDIN_ORG_ACCESS_TOKEN || env.LINKEDIN_ACCESS_TOKEN || '').trim();
  if (!token || token.length < 8) return null;
  const requestedUrns = Array.isArray(options?.orgUrns)
    ? Array.from(new Set(options.orgUrns.map((u) => String(u || '').trim()).filter((u) => u.startsWith('urn:li:organization:'))))
    : [];
  const targetUrns = requestedUrns.length > 0
    ? requestedUrns
    : [String(env.LINKEDIN_ORG_URN || 'urn:li:organization:103042291').trim()];
  const overrideVer = String(env.LINKEDIN_API_VERSION || '').trim();
  const apiVersion = /^\d{6}$/.test(overrideVer)
    ? overrideVer
    : (() => {
        const d = new Date();
        d.setUTCDate(1);
        d.setUTCMonth(d.getUTCMonth() - 2);
        return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      })();

  const headers = {
    Authorization: `Bearer ${token}`,
    'LinkedIn-Version': apiVersion,
    'X-Restli-Protocol-Version': '2.0.0',
  };

  let followers = 0;
  let impressions = 0;
  let uniqueImpressions = 0;
  let clicks = 0;
  let likes = 0;
  let comments = 0;
  let shares = 0;
  let singleEngagementRate = 0;
  let ok = false;
  const byOrg = {};

  for (const orgUrn of targetUrns) {
    let orgFollowers = 0;
    let orgImpressions = 0;
    let orgUnique = 0;
    let orgClicks = 0;
    let orgLikes = 0;
    let orgComments = 0;
    let orgShares = 0;
    let orgEngRate = 0;
    let orgOk = false;

    try {
      const netRes = await fetchImpl(
        `https://api.linkedin.com/rest/networkSizes/${encodeURIComponent(orgUrn)}?edgeType=COMPANY_FOLLOWED_BY_MEMBER`,
        { headers }
      );
      if (netRes.ok) {
        const net = await netRes.json().catch(() => ({}));
        orgFollowers = Number(net?.firstDegreeSize || 0);
        orgOk = true;
      }
    } catch {
      // Non-fatal
    }

    try {
      const statsRes = await fetchImpl(
        `https://api.linkedin.com/rest/organizationalEntityShareStatistics?q=organizationalEntity&organizationalEntity=${encodeURIComponent(orgUrn)}`,
        { headers }
      );
      if (statsRes.ok) {
        const stats = await statsRes.json().catch(() => ({}));
        const total = stats?.elements?.[0]?.totalShareStatistics || {};
        orgImpressions = Number(total.impressionCount || 0);
        orgUnique = Number(total.uniqueImpressionsCount || 0);
        orgClicks = Number(total.clickCount || 0);
        orgLikes = Number(total.likeCount || 0);
        orgComments = Number(total.commentCount || 0);
        orgShares = Number(total.shareCount || 0);
        orgEngRate = Math.round(Number(total.engagement || 0) * 10000) / 100;
        orgOk = true;
      }
    } catch {
      // Non-fatal
    }

    if (orgOk) {
      ok = true;
      const orgEngagements = orgLikes + orgComments + orgShares + orgClicks;
      byOrg[orgUrn] = {
        followers: orgFollowers,
        impressions: orgImpressions,
        uniqueImpressions: orgUnique,
        clicks: orgClicks,
        likes: orgLikes,
        comments: orgComments,
        shares: orgShares,
        engagements: orgEngagements,
        engagementRate: orgEngRate || (orgImpressions > 0 ? Math.round((orgEngagements / orgImpressions) * 10000) / 100 : 0),
      };
      followers += orgFollowers;
      impressions += orgImpressions;
      uniqueImpressions += orgUnique;
      clicks += orgClicks;
      likes += orgLikes;
      comments += orgComments;
      shares += orgShares;
      if (targetUrns.length === 1) singleEngagementRate = orgEngRate;
    }
  }

  if (!ok) return null;
  const engagements = likes + comments + shares + clicks;
  const computedRate = impressions > 0 ? Math.round((engagements / impressions) * 10000) / 100 : 0;
  return {
    orgUrn: targetUrns[0],
    ...(requestedUrns.length > 0 ? { orgUrns: targetUrns, byOrg } : {}),
    followers,
    impressions,
    uniqueImpressions,
    clicks,
    likes,
    comments,
    shares,
    engagements,
    engagementRate: targetUrns.length === 1 ? (singleEngagementRate || computedRate) : computedRate,
    source: 'direct_linkedin_rest',
    syncedAt: new Date().toISOString(),
  };
}

export const CONVERSION_EVENT_TYPES = [
  'signup_conversion',
  'checkout_completed',
  'subscription_started',
  'purchase',
  'pricing_cta_click',
  'payment_succeeded',
];

function getPacificHour(isoString) {
  if (!isoString) return null;
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return null;
  try {
    const hourStr = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles',
      hour: '2-digit',
      hour12: false,
    }).format(dt);
    const parsed = parseInt(hourStr, 10);
    return Number.isFinite(parsed) ? parsed % 24 : null;
  } catch {
    return dt.getUTCHours();
  }
}

function formatHourPtLabel(hour) {
  if (!Number.isFinite(hour)) return '';
  const h = ((Math.round(hour) % 24) + 24) % 24;
  if (h === 0) return '12 AM PT';
  if (h === 12) return '12 PM PT';
  return h > 12 ? `${h - 12} PM PT` : `${h} AM PT`;
}

function parseUtmContentTokens(utmContent) {
  const raw = String(utmContent || '').trim();
  if (!raw) return { format: null, archetype: null, hookStyle: null };
  // Format generated by creative-director: `${postFormat}_${archetypeId}_${hookStyle}`
  const knownFormats = [
    'editorial_carousel',
    'editorial_poster',
    'editorial_motion_reel',
    'product_demo_reel',
    'data_stat_card',
    'visual_bento_showcase',
  ];
  const knownArchetypes = [
    'cinematic_action_poster',
    'game_hud_keyart',
    'editorial_magazine_cover',
    'editorial_ivory_magazine',
    'swiss_color_flood',
    'sculptural_data_poster',
    'split_editorial_diptych',
    'monolith_hardware_frame',
    'bold_manifesto_quote',
    'comparison_vs_card',
    'bento_feature_grid',
  ];
  const knownHooks = [
    'pattern_interrupt',
    'costly_mistake',
    'contrarian_truth',
    'before_after_proof',
    'curiosity_gap',
    'rapid_playbook',
  ];
  const format = knownFormats.find((f) => raw.includes(f)) || null;
  const archetype = knownArchetypes.find((a) => raw.includes(a)) || null;
  const hookStyle = knownHooks.find((h) => raw.includes(h)) || null;
  return { format, archetype, hookStyle };
}

export function summarizeConversions(conversions = []) {
  const byBrand = {};
  const byFormat = {};
  const byArchetype = {};
  const byHookStyle = {};
  const byHourPT = {};
  const byEventType = {};
  let totalRevenueCents = 0;
  let totalConversions = 0;

  const bump = (map, key, revenueCents) => {
    if (!key) return;
    if (!map[key]) map[key] = { count: 0, revenueCents: 0 };
    map[key].count += 1;
    map[key].revenueCents += revenueCents;
  };

  for (const row of conversions || []) {
    const payload = row?.payload && typeof row.payload === 'object' ? row.payload : {};
    const eventType = String(row?.event_type || payload.event_type || 'signup_conversion');
    const revenueCents = Number(
      payload.revenue_cents ??
        payload.amount_cents ??
        (Number.isFinite(Number(payload.amount_usd)) ? Math.round(Number(payload.amount_usd) * 100) : 0) ??
        0
    );
    const safeRev = Number.isFinite(revenueCents) && revenueCents > 0 ? revenueCents : 0;

    totalConversions += 1;
    totalRevenueCents += safeRev;
    bump(byEventType, eventType, safeRev);

    const brand = String(payload.brand || payload.brand_id || payload.utm_campaign || '').toLowerCase().trim() || null;
    const utmTokens = parseUtmContentTokens(payload.utm_content || payload.content || payload.attribution_angle);
    const format = payload.post_format || payload.format || utmTokens.format || null;
    const archetype = payload.visual_archetype || payload.archetype || utmTokens.archetype || null;
    const hookStyle = payload.hook_style || utmTokens.hookStyle || null;
    const hourPT = getPacificHour(row?.created_at || payload.timestamp);

    bump(byBrand, brand, safeRev);
    bump(byFormat, format, safeRev);
    bump(byArchetype, archetype, safeRev);
    bump(byHookStyle, hookStyle, safeRev);
    if (hourPT !== null) bump(byHourPT, String(hourPT), safeRev);
  }

  return {
    totalEvents: (conversions || []).length,
    totalConversions,
    totalRevenueCents,
    byBrand,
    byFormat,
    byArchetype,
    byHookStyle,
    byHourPT,
    byEventType,
  };
}

/**
 * Queries conversion events from BOTH the site Supabase project (where
 * analytics-ingest.js and stripe-webhook.js write analytics_events) and the
 * AutoPilot Supabase project, deduplicating across targets and tolerating
 * missing tables on either project.
 */
export async function fetchSupabaseConversionEvents({
  env = process.env,
  supabaseFactory = createClient,
} = {}) {
  const candidates = [];
  const addCandidate = (url, key) => {
    const cleanUrl = String(url || '').trim().replace(/\/+$/, '');
    const cleanKey = String(key || '').trim();
    if (!cleanUrl || !cleanKey || /dummy\.supabase\.co|your-project\.supabase\.co|example\.supabase\.co/i.test(cleanUrl)) {
      return;
    }
    if (candidates.some((c) => c.url === cleanUrl)) return;
    candidates.push({ url: cleanUrl, key: cleanKey });
  };

  // 1. Primary site Supabase (where stripe-webhook.js & analytics-ingest.js write analytics_events)
  addCandidate(
    env.SUPABASE_URL || env.VITE_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY || env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY
  );
  // 2. AutoPilot Supabase fallback / secondary
  addCandidate(
    env.AUTOPILOT_LIBRARY_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || 'https://iutmwkcfbxtdxbsfnnio.supabase.co',
    env.SUPABASE_SECRET_KEY ||
      env.SUPABASE_SERVICE_ROLE_KEY ||
      env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      env.SUPABASE_PUBLISHABLE_KEY ||
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      env.VITE_SUPABASE_ANON_KEY
  );

  const seen = new Set();
  const merged = [];
  for (const cfg of candidates) {
    try {
      const sb = supabaseFactory(cfg.url, cfg.key);
      const { data, error } = await sb
        .from('analytics_events')
        .select('event_type,payload,created_at')
        .in('event_type', CONVERSION_EVENT_TYPES)
        .order('created_at', { ascending: false })
        .limit(500);
      if (error || !Array.isArray(data)) continue;
      for (const row of data) {
        const sid = row?.payload?.stripeSessionId || row?.payload?.sessionId || '';
        const dedupeKey = `${row?.event_type || ''}|${row?.created_at || ''}|${sid}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);
        merged.push(row);
      }
    } catch {
      // Tolerate missing analytics_events table on one project
    }
  }
  return merged;
}

/**
 * Computes an autonomous UCB1 multi-armed bandit optimization policy over
 * formats, visual archetypes, hook frameworks, brands, platforms, and Pacific posting hours.
 */
export function computeAutonomousOptimizationPolicy({
  publishedEntries = [],
  conversions = [],
  platformSummary = [],
} = {}) {
  const convSummary = summarizeConversions(conversions);
  const allFormats = [
    'editorial_carousel',
    'editorial_poster',
    'editorial_motion_reel',
    'product_demo_reel',
    'data_stat_card',
    'visual_bento_showcase',
  ];
  const allArchetypes = [
    'cinematic_action_poster',
    'game_hud_keyart',
    'editorial_magazine_cover',
    'editorial_ivory_magazine',
    'swiss_color_flood',
    'sculptural_data_poster',
    'split_editorial_diptych',
    'monolith_hardware_frame',
    'bold_manifesto_quote',
    'comparison_vs_card',
    'bento_feature_grid',
  ];
  const allHookStyles = [
    'pattern_interrupt',
    'costly_mistake',
    'contrarian_truth',
    'before_after_proof',
    'curiosity_gap',
    'rapid_playbook',
  ];
  const allBrands = [
    'sentaient',
    'autopilot',
    'maya',
    'matrix',
    'elevate',
    'mindwave',
    'sphinx',
    'interstellar',
    'legaleagle',
    'icebreaker',
    'lightspeed',
    'liquid',
    'pyramid',
    'fantasyquant',
    'contangoquant',
  ];

  const makeArmMap = (seedKeys = []) => {
    const map = {};
    for (const k of seedKeys) {
      map[k] = {
        id: k,
        count: 0,
        observedCount: 0,
        views: 0,
        reach: 0,
        engagements: 0,
        engRateSum: 0,
        saves: 0,
        shares: 0,
        conversions: 0,
        revenueCents: 0,
      };
    }
    return map;
  };

  const formatMap = makeArmMap(allFormats);
  const archetypeMap = makeArmMap(allArchetypes);
  const hookMap = makeArmMap(allHookStyles);
  const brandMap = makeArmMap(allBrands);
  const hourMap = {};
  const trialStats = { trialCount: 0, trialViews: 0, standardCount: 0, standardViews: 0 };

  const recordArm = (map, key, entry, act) => {
    if (!key) return;
    if (!map[key]) {
      map[key] = {
        id: key,
        count: 0,
        observedCount: 0,
        views: 0,
        reach: 0,
        engagements: 0,
        engRateSum: 0,
        saves: 0,
        shares: 0,
        conversions: 0,
        revenueCents: 0,
      };
    }
    const arm = map[key];
    arm.count += 1;
    if (act && typeof act.views === 'number') {
      arm.observedCount += 1;
      arm.views += Number(act.views || 0);
      arm.reach += Number(act.reach || 0);
      arm.engagements += Number(act.engagements || 0);
      arm.engRateSum += Number(act.engagementRate || 0);
      arm.saves += Number(act.saves || 0);
      arm.shares += Number(act.shares || 0);
    }
  };

  for (const entry of publishedEntries || []) {
    if (entry?.dryRun) continue;
    const act = entry.actualMetrics;
    const formatKey = entry.postFormat || 'editorial_carousel';
    const archKey = entry.visualArchetype || 'editorial_magazine_cover';
    const hookKey = entry.hookStyle || 'pattern_interrupt';
    const brandKey = String(entry.brandId || 'sentaient').toLowerCase();
    const hourPT =
      Number.isFinite(Number(entry.publishHourPT))
        ? Number(entry.publishHourPT) % 24
        : getPacificHour(entry.publishedAt);

    recordArm(formatMap, formatKey, entry, act);
    recordArm(archetypeMap, archKey, entry, act);
    recordArm(hookMap, hookKey, entry, act);
    recordArm(brandMap, brandKey, entry, act);
    if (hourPT !== null) {
      recordArm(hourMap, String(hourPT), entry, act);
    }

    if (entry.isTrialReel === true) {
      trialStats.trialCount += 1;
      trialStats.trialViews += Number(act?.views || 0);
    } else if (entry.postFormat === 'editorial_motion_reel' || entry.postFormat === 'product_demo_reel') {
      trialStats.standardCount += 1;
      trialStats.standardViews += Number(act?.views || 0);
    }
  }

  const mergeConversionsIntoArms = (armMap, convMap) => {
    for (const [k, c] of Object.entries(convMap || {})) {
      if (!armMap[k]) {
        armMap[k] = {
          id: k,
          count: 0,
          observedCount: 0,
          views: 0,
          reach: 0,
          engagements: 0,
          engRateSum: 0,
          saves: 0,
          shares: 0,
          conversions: 0,
          revenueCents: 0,
        };
      }
      armMap[k].conversions += Number(c.count || 0);
      armMap[k].revenueCents += Number(c.revenueCents || 0);
    }
  };

  mergeConversionsIntoArms(formatMap, convSummary.byFormat);
  mergeConversionsIntoArms(archetypeMap, convSummary.byArchetype);
  mergeConversionsIntoArms(hookMap, convSummary.byHookStyle);
  mergeConversionsIntoArms(brandMap, convSummary.byBrand);
  mergeConversionsIntoArms(hourMap, convSummary.byHourPT);

  const finalizeUcbMap = (armMap) => {
    const arms = Object.values(armMap);
    const totalPulls = Math.max(1, arms.reduce((acc, a) => acc + a.count, 0));
    const maxViews = Math.max(1, ...arms.map((a) => (a.observedCount > 0 ? a.views / a.observedCount : 0)));
    const maxConv = Math.max(1, ...arms.map((a) => a.conversions));
    const scored = {};

    for (const arm of arms) {
      const avgViews = arm.observedCount > 0 ? Math.round(arm.views / arm.observedCount) : 0;
      const avgEngRate = arm.observedCount > 0 ? Math.round((arm.engRateSum / arm.observedCount) * 100) / 100 : 0;
      const normViews = avgViews / maxViews;
      const normEng = Math.min(1, avgEngRate / 8); // 8% eng rate = 1.0 ceiling
      const normConv = arm.conversions / maxConv;
      const avgSaveShareBoost =
        arm.observedCount > 0 ? Math.min(1, ((arm.saves + arm.shares) / arm.observedCount) / 10) : 0;
      const exploitScore = 0.35 * normViews + 0.3 * normEng + 0.25 * normConv + 0.1 * avgSaveShareBoost;
      // UCB1 exploration bonus favors under-tested formats/archetypes/hooks
      const exploreBonus = Math.sqrt((2 * Math.log(totalPulls + 2)) / (arm.count + 1));
      const ucbScore = Math.round((exploitScore + 0.45 * exploreBonus) * 1000) / 1000;

      scored[arm.id] = {
        ...arm,
        avgViews,
        avgEngRate,
        exploitScore: Math.round(exploitScore * 1000) / 1000,
        ucbScore,
        ucb: ucbScore,
      };
    }
    return scored;
  };

  const formats = finalizeUcbMap(formatMap);
  const archetypes = finalizeUcbMap(archetypeMap);
  const hookStyles = finalizeUcbMap(hookMap);
  const brands = finalizeUcbMap(brandMap);
  const hours = finalizeUcbMap(hourMap);

  const platforms = {};
  for (const ps of platformSummary || []) {
    const pk = String(ps.platform || '').toLowerCase();
    if (!pk) continue;
    const avgViews = ps.completed > 0 ? Math.round(Number(ps.views || 0) / ps.completed) : 0;
    const engRate =
      Number(ps.views || 0) > 0 ? Math.round((Number(ps.engagements || 0) / Number(ps.views || 1)) * 10000) / 100 : 0;
    platforms[pk] = {
      id: pk,
      completed: ps.completed || 0,
      views: ps.views || 0,
      engagements: ps.engagements || 0,
      avgViews,
      avgEngRate: engRate,
    };
  }

  const pickTop = (map) =>
    Object.values(map).sort(
      (a, b) =>
        b.conversions - a.conversions ||
        b.avgViews - a.avgViews ||
        b.ucbScore - a.ucbScore
    )[0] || null;

  const topFormat = pickTop(formats);
  const topArchetype = pickTop(archetypes);
  const topHookStyle = pickTop(hookStyles);
  const topBrand = pickTop(brands);

  const bestHoursPT = Object.values(hours)
    .map((h) => ({
      hourPT: Number(h.id),
      label: formatHourPtLabel(Number(h.id)),
      count: h.count,
      avgViews: h.avgViews,
      avgEngRate: h.avgEngRate,
      conversions: h.conversions,
      ucbScore: h.ucbScore,
    }))
    .sort((a, b) => b.conversions - a.conversions || b.avgViews - a.avgViews || b.ucbScore - a.ucbScore)
    .slice(0, 4);

  const trialAvgViews = trialStats.trialCount > 0 ? Math.round(trialStats.trialViews / trialStats.trialCount) : 0;
  const standardAvgViews =
    trialStats.standardCount > 0 ? Math.round(trialStats.standardViews / trialStats.standardCount) : 0;
  let recommendedTrialReelRatio = 60;
  if (trialStats.trialCount >= 3 && standardStatsHasSignal(trialStats)) {
    recommendedTrialReelRatio = trialAvgViews >= standardAvgViews * 1.1 ? 80 : trialAvgViews < standardAvgViews * 0.7 ? 40 : 60;
  }

  const autoPromptDirectives = [];
  if (topHookStyle?.id) {
    autoPromptDirectives.push(
      `Prioritize "${topHookStyle.id.replace(/_/g, ' ')}" hooks when exploiting winners (${topHookStyle.avgViews} avg views, ${topHookStyle.conversions} conv).`
    );
  }
  if (topFormat?.id) {
    autoPromptDirectives.push(
      `Lead high-intent campaigns with "${topFormat.id.replace(/_/g, ' ')}" format alongside every-4th-post exploration slots.`
    );
  }
  if (topArchetype?.id) {
    autoPromptDirectives.push(
      `Pair top visual archetype "${topArchetype.id.replace(/_/g, ' ')}" with strict light/dark polarity alternation.`
    );
  }
  if (bestHoursPT.length > 0) {
    autoPromptDirectives.push(
      `Peak Pacific posting windows: ${bestHoursPT.slice(0, 3).map((h) => h.label).join(', ')}.`
    );
  }
  if (convSummary.totalConversions > 0) {
    autoPromptDirectives.push(
      `Conversion loop active: ${convSummary.totalConversions} conversion/sales events tracked ($${(convSummary.totalRevenueCents / 100).toFixed(2)} revenue).`
    );
  } else {
    autoPromptDirectives.push(
      'Open every post with a curiosity/contrast hook under 9 words and attach UTM attribution for format/archetype/hook revenue tracking.'
    );
  }

  return {
    generatedAt: new Date().toISOString(),
    algorithm: 'ucb1_bandit_v1',
    exploreEveryNPosts: 4,
    topFormat,
    topArchetype,
    topHookStyle,
    topBrand,
    bestHoursPT,
    recommendedTrialReelRatio,
    trialReelsObserved: {
      trialCount: trialStats.trialCount,
      trialAvgViews,
      standardCount: trialStats.standardCount,
      standardAvgViews,
    },
    formats,
    archetypes,
    hookStyles,
    brands,
    platforms,
    autoPromptDirectives,
  };
}

function standardStatsHasSignal(trialStats) {
  return trialStats.standardCount >= 2 && (trialStats.trialViews > 0 || trialStats.standardViews > 0);
}

/**
 * Evaluates Instagram Trial Reels against standard Reel baselines,
 * flags winners to graduate to main feed with sequel blueprints,
 * and identifies underperformers ready to retire.
 */
export function evaluateTrialReels({ publishedEntries = [], now = new Date() } = {}) {
  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  const reels = (Array.isArray(publishedEntries) ? publishedEntries : []).filter((e) => {
    if (!e || e.dryRun) return false;
    const fmt = String(e.postFormat || e.contentAnatomy?.visuals?.postFormat || '').toLowerCase();
    return Boolean(e.isTrialReel) || fmt.includes('reel');
  });

  const standardObserved = reels.filter(
    (e) => !e.isTrialReel && e.actualMetrics && typeof e.actualMetrics.views === 'number'
  );
  const standardBaselineViews =
    standardObserved.length > 0
      ? Math.round(
          standardObserved.reduce((sum, e) => sum + Number(e.actualMetrics.views || 0), 0) /
            standardObserved.length
        )
      : 0;

  const winnerThresholdViews = Math.max(50, Math.round(standardBaselineViews * 1.25));
  const retireThresholdViews = Math.max(15, Math.round(standardBaselineViews * 0.5));

  const winners = [];
  const sequelBlueprints = [];
  const items = [];
  let testingCount = 0;
  let retiredCount = 0;

  for (const e of reels) {
    if (!e.isTrialReel) continue;
    const views = Number(e.actualMetrics?.views || 0);
    const hasMetrics = Boolean(e.actualMetrics && typeof e.actualMetrics.views === 'number');
    const engRate = Number(e.actualMetrics?.engagementRate || 0);
    const pubMs = e.publishedAt ? new Date(e.publishedAt).getTime() : NaN;
    const ageHours = Number.isFinite(pubMs) ? (nowMs - pubMs) / (60 * 60 * 1000) : 0;

    let classification = 'testing';
    if (hasMetrics && (views >= winnerThresholdViews || (views >= 25 && engRate >= 6))) {
      classification = 'winner_graduate';
      const winningTitle = String(e.coverHeadline || e.title || e.brandName || '').trim();
      const blueprint = {
        sourceRunId: e.runId,
        brandId: e.brandId,
        brandName: e.brandName || e.brandId,
        winningTitle,
        winningHookStyle: e.hookStyle || 'pattern_interrupt',
        winningArchetype: e.visualArchetype || 'editorial_poster',
        views,
        engagementRate: engRate,
        sequelAngle: `Part 2 follow-up expanding "${winningTitle.slice(0, 60)}" with a concrete proof point.`,
        recommendedAction: 'graduate_to_main_feed_and_produce_sequel',
      };
      winners.push(blueprint);
      sequelBlueprints.push(blueprint);
    } else if (hasMetrics && ageHours >= 48 && views < retireThresholdViews && engRate < 2) {
      classification = 'underperformer_retire';
      retiredCount += 1;
    } else {
      testingCount += 1;
    }

    items.push({
      runId: e.runId,
      brandId: e.brandId,
      title: e.coverHeadline || e.title || '',
      views,
      engagementRate: engRate,
      ageHours: Math.round(ageHours * 10) / 10,
      classification,
    });
  }

  return {
    evaluatedAt: new Date(nowMs).toISOString(),
    standardBaselineViews,
    totalTrialReels: items.length,
    winnersCount: winners.length,
    testingCount,
    retiredCount,
    winners,
    sequelBlueprints,
    items,
  };
}

/**
 * Compares observed social performance against baseline projections to calibrate
 * future forecast multipliers per brand, platform, and archetype.
 */
export function calibrateProjections({
  publishedEntries = [],
  analyticsPosts = [],
  conversions = [],
  commentEvents = [],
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
  const conversionsSummary = summarizeConversions(conversions);
  const autonomousOptimizationPolicy = computeAutonomousOptimizationPolicy({
    publishedEntries,
    conversions,
    platformSummary,
  });
  const deepAnalytics = computeDeepContentAnalytics({
    publishedEntries,
    conversions,
    commentEvents,
  });
  const funnelAttribution = deepAnalytics.funnelAttribution || computeFunnelAttribution({ commentEvents, conversions });

  return {
    observedSamples,
    totalPublishedTracked: publishedEntries.length,
    totalConversions: conversionsSummary.totalConversions,
    totalRevenueCents: conversionsSummary.totalRevenueCents,
    conversionsSummary,
    autonomousOptimizationPolicy,
    deepAnalytics,
    funnelAttribution,
    globalViewsMultiplier,
    globalEngagementMultiplier,
    totals,
    brandCalibration,
    brandLeaderboard,
    archetypePerformance,
    topPerformingPosts,
    platformSummary,
    improvementDirectives: [...promptModifiers, ...autonomousOptimizationPolicy.autoPromptDirectives.slice(0, 3)],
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
  const metaPageTokenCache = new Map();
  const metaDiagnostics = {
    missingIgInsightsPermission: false,
    igInsightsError: null,
    fbPageTokenResolved: 0,
  };

  // Direct Meta Graph API analytics ingestion (Instagram + Facebook)
  if (process.env.META_PAGE_ACCESS_TOKEN) {
    const recentEntries = entries
      .filter((e) => !e.dryRun && (e.status === 'published' || e.status === 'partial'))
      .slice(-25);
    for (const entry of recentEntries) {
      const metrics = await fetchDirectMetaMetricsForEntry(entry, process.env, fetch, {
        pageTokenCache: metaPageTokenCache,
        diagnostics: metaDiagnostics,
      });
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

  const conversions = await fetchSupabaseConversionEvents({ env: process.env });

  // Load comment-to-DM conversion events (local + Supabase Storage)
  let commentEvents = [];
  try {
    if (fs.existsSync(LOCAL_CONVERSION_LOG_PATH)) {
      const localEvents = JSON.parse(fs.readFileSync(LOCAL_CONVERSION_LOG_PATH, 'utf-8'));
      if (Array.isArray(localEvents)) commentEvents = localEvents;
    }
  } catch {
    commentEvents = [];
  }
  try {
    const remoteEvents = await loadRemoteJsonState('comment-conversion-log.json', process.env);
    if (Array.isArray(remoteEvents?.events)) {
      const byKey = new Map();
      for (const ev of [...commentEvents, ...remoteEvents.events]) {
        if (ev?.commentId) byKey.set(`${ev.platform || 'meta'}:${ev.commentId}`, ev);
      }
      commentEvents = Array.from(byKey.values());
    }
  } catch {
    // Non-fatal remote fallback
  }

  const calibration = calibrateProjections({
    publishedEntries: entries,
    analyticsPosts,
    conversions,
    commentEvents,
  });

  const trialReelEvaluation = evaluateTrialReels({ publishedEntries: entries });
  try {
    fs.mkdirSync(path.dirname(DEFAULT_TRIAL_REEL_WINNERS_PATH), { recursive: true });
    fs.writeFileSync(DEFAULT_TRIAL_REEL_WINNERS_PATH, JSON.stringify(trialReelEvaluation, null, 2), 'utf-8');
    await saveRemoteJsonState('trial-reel-winners.json', trialReelEvaluation);
  } catch {
    // Non-fatal persistence
  }

  let pricingOffers = [];
  try {
    if (fs.existsSync(PRICING_OFFERS_PATH)) {
      const parsedOffers = JSON.parse(fs.readFileSync(PRICING_OFFERS_PATH, 'utf-8'));
      pricingOffers = Array.isArray(parsedOffers?.offers)
        ? parsedOffers.offers
        : Array.isArray(parsedOffers)
        ? parsedOffers
        : [];
    }
  } catch {
    pricingOffers = [];
  }
  const pricingRecommendations = generatePricingRecommendations({
    evalReport: calibration,
    funnelAttribution: calibration.funnelAttribution,
    offers: pricingOffers,
  });

  // Fetch live LinkedIn Organization metrics across all configured Company Pages and merge into platformSummary
  const accountsCfg = loadBrandAccountsConfig();
  const configuredLiUrns = Array.from(
    new Set([
      ...(accountsCfg?.globalDefaults?.linkedinAuthorUrns || []),
      ...Object.values(accountsCfg?.brands || {}).flatMap((b) => b?.linkedinAuthorUrns || []),
    ].filter((u) => String(u || '').startsWith('urn:li:organization:')))
  );
  const linkedinOrgMetrics = await fetchDirectLinkedInOrgMetrics(process.env, fetch, {
    orgUrns: configuredLiUrns,
  }).catch(() => null);
  if (linkedinOrgMetrics && Array.isArray(calibration.platformSummary)) {
    const liRow = calibration.platformSummary.find((p) => p.platform === 'linkedin');
    if (liRow) {
      liRow.views = Math.max(Number(liRow.views || 0), linkedinOrgMetrics.impressions);
      liRow.reach = Math.max(Number(liRow.reach || 0), linkedinOrgMetrics.uniqueImpressions);
      liRow.engagements = Math.max(Number(liRow.engagements || 0), linkedinOrgMetrics.engagements);
      liRow.clicks = linkedinOrgMetrics.clicks;
      liRow.likes = linkedinOrgMetrics.likes;
      liRow.comments = linkedinOrgMetrics.comments;
      liRow.shares = linkedinOrgMetrics.shares;
      liRow.followers = linkedinOrgMetrics.followers;
      liRow.engagementRate = linkedinOrgMetrics.engagementRate;
    } else {
      calibration.platformSummary.push({
        platform: 'linkedin',
        attempts: 0,
        completed: 0,
        failed: 0,
        views: linkedinOrgMetrics.impressions,
        reach: linkedinOrgMetrics.uniqueImpressions,
        engagements: linkedinOrgMetrics.engagements,
        clicks: linkedinOrgMetrics.clicks,
        likes: linkedinOrgMetrics.likes,
        comments: linkedinOrgMetrics.comments,
        shares: linkedinOrgMetrics.shares,
        followers: linkedinOrgMetrics.followers,
        engagementRate: linkedinOrgMetrics.engagementRate,
      });
    }
    console.log(
      `[PerformanceEval] Synced LinkedIn Org metrics: ${linkedinOrgMetrics.followers} followers, ${linkedinOrgMetrics.impressions} impressions, ${linkedinOrgMetrics.uniqueImpressions} unique, ${linkedinOrgMetrics.clicks} clicks, ${linkedinOrgMetrics.likes} likes.`
    );
  }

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
    metaInsightsDiagnostics: metaDiagnostics,
    linkedinOrgMetrics,
    trialReelEvaluation,
    pricingRecommendations,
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
      postFormat: e.postFormat || null,
      hookStyle: e.hookStyle || null,
      carouselStyle: e.carouselStyle || null,
      storyLayout: e.storyLayout || null,
      isTrialReel: Boolean(e.isTrialReel),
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
