/**
 * Hard-Enforced Per-Platform & Per-Account Safe Ceiling Engine (Anti-Ban Guardrails).
 *
 * Prevents automated publishing from ever exceeding safe organic/anti-spam ceilings
 * or official API rate limits on LinkedIn, Facebook, shared central Instagram accounts
 * (@sentaient.ai & @sentaient.sai), individual brand Instagram accounts, X, TikTok,
 * YouTube, Bluesky, and Telegram.
 *
 * IMPORTANT: `absoluteHardMax` bounds CANNOT be overridden by user config or CLI flags.
 */

export const DEFAULT_CENTRAL_IG_IDS = [
  '17841467094169108', // @sentaient.ai
  '17841466889608731', // @sentaient.sai
];

export const HARD_PLATFORM_CEILINGS = {
  linkedin: {
    maxPer24h: 2,
    absoluteHardMax: 3,
    minCooldownMinutes: 360, // 6h gap between posts on personal LinkedIn
    sameBrandCooldownHours: 48, // Never pitch the same app on LinkedIn twice within 48h
  },
  facebook: {
    maxPer24h: 6,
    absoluteHardMax: 10,
    minCooldownMinutes: 120, // 2h gap on the single SentAIent Page
    sameBrandCooldownHours: 12,
  },
  instagramCentral: {
    maxFeedPer24h: 4,
    maxStoriesPer24h: 8,
    maxReelsPer24h: 2,
    maxTotalPer24h: 12,
    absoluteHardMaxTotal: 20, // Well under Meta's 100/24h hard API limit
    minFeedCooldownMinutes: 180,
  },
  instagramPerAccount: {
    maxFeedPer24h: 2,
    maxStoriesPer24h: 4,
    maxReelsPer24h: 1,
    maxTotalPer24h: 6,
    absoluteHardMaxTotal: 10,
    minFeedCooldownMinutes: 240,
  },
  x: {
    maxPer24h: 10,
    absoluteHardMax: 15, // Free tier hard cap is 17/24h
    minCooldownMinutes: 90,
  },
  tiktok: {
    maxPer24h: 3,
    absoluteHardMax: 6,
    minCooldownMinutes: 240,
  },
  youtube: {
    maxPer24h: 3,
    absoluteHardMax: 5, // Daily quota allows ~6 uploads
    minCooldownMinutes: 360,
  },
  bluesky: {
    maxPer24h: 12,
    absoluteHardMax: 20,
    minCooldownMinutes: 60,
  },
  telegram: {
    maxPer24h: 24,
    absoluteHardMax: 48,
    minCooldownMinutes: 30,
  },
};

function clampInt(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function normBrand(id) {
  return String(id || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Normalizes user-supplied `platformSafeLimits`, strictly clamping every cap
 * at or below its immutable `absoluteHardMax` / `absoluteHardMaxTotal`.
 */
export function normalizePlatformSafeLimits(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const H = HARD_PLATFORM_CEILINGS;

  const li = src.linkedin || {};
  const fb = src.facebook || {};
  const igC = src.instagramCentral || {};
  const igA = src.instagramPerAccount || {};
  const x = src.x || {};
  const tt = src.tiktok || {};
  const yt = src.youtube || {};
  const bs = src.bluesky || {};
  const tg = src.telegram || {};

  const igCentralMaxTotal = clampInt(igC.maxTotalPer24h, 1, H.instagramCentral.absoluteHardMaxTotal, H.instagramCentral.maxTotalPer24h);
  const igPerAccMaxTotal = clampInt(igA.maxTotalPer24h, 1, H.instagramPerAccount.absoluteHardMaxTotal, H.instagramPerAccount.maxTotalPer24h);

  return {
    linkedin: {
      maxPer24h: clampInt(li.maxPer24h, 0, H.linkedin.absoluteHardMax, H.linkedin.maxPer24h),
      absoluteHardMax: H.linkedin.absoluteHardMax,
      minCooldownMinutes: clampInt(li.minCooldownMinutes, 60, 1440, H.linkedin.minCooldownMinutes),
      sameBrandCooldownHours: clampInt(li.sameBrandCooldownHours, 12, 168, H.linkedin.sameBrandCooldownHours),
    },
    facebook: {
      maxPer24h: clampInt(fb.maxPer24h, 0, H.facebook.absoluteHardMax, H.facebook.maxPer24h),
      absoluteHardMax: H.facebook.absoluteHardMax,
      minCooldownMinutes: clampInt(fb.minCooldownMinutes, 30, 720, H.facebook.minCooldownMinutes),
      sameBrandCooldownHours: clampInt(fb.sameBrandCooldownHours, 4, 72, H.facebook.sameBrandCooldownHours),
    },
    instagramCentral: {
      maxFeedPer24h: clampInt(igC.maxFeedPer24h, 0, igCentralMaxTotal, H.instagramCentral.maxFeedPer24h),
      maxStoriesPer24h: clampInt(igC.maxStoriesPer24h, 0, igCentralMaxTotal, H.instagramCentral.maxStoriesPer24h),
      maxReelsPer24h: clampInt(igC.maxReelsPer24h, 0, igCentralMaxTotal, H.instagramCentral.maxReelsPer24h),
      maxTotalPer24h: igCentralMaxTotal,
      absoluteHardMaxTotal: H.instagramCentral.absoluteHardMaxTotal,
      minFeedCooldownMinutes: clampInt(igC.minFeedCooldownMinutes, 60, 720, H.instagramCentral.minFeedCooldownMinutes),
    },
    instagramPerAccount: {
      maxFeedPer24h: clampInt(igA.maxFeedPer24h, 0, igPerAccMaxTotal, H.instagramPerAccount.maxFeedPer24h),
      maxStoriesPer24h: clampInt(igA.maxStoriesPer24h, 0, igPerAccMaxTotal, H.instagramPerAccount.maxStoriesPer24h),
      maxReelsPer24h: clampInt(igA.maxReelsPer24h, 0, igPerAccMaxTotal, H.instagramPerAccount.maxReelsPer24h),
      maxTotalPer24h: igPerAccMaxTotal,
      absoluteHardMaxTotal: H.instagramPerAccount.absoluteHardMaxTotal,
      minFeedCooldownMinutes: clampInt(igA.minFeedCooldownMinutes, 60, 720, H.instagramPerAccount.minFeedCooldownMinutes),
    },
    x: {
      maxPer24h: clampInt(x.maxPer24h, 0, H.x.absoluteHardMax, H.x.maxPer24h),
      absoluteHardMax: H.x.absoluteHardMax,
      minCooldownMinutes: clampInt(x.minCooldownMinutes, 30, 720, H.x.minCooldownMinutes),
    },
    tiktok: {
      maxPer24h: clampInt(tt.maxPer24h, 0, H.tiktok.absoluteHardMax, H.tiktok.maxPer24h),
      absoluteHardMax: H.tiktok.absoluteHardMax,
      minCooldownMinutes: clampInt(tt.minCooldownMinutes, 60, 1440, H.tiktok.minCooldownMinutes),
    },
    youtube: {
      maxPer24h: clampInt(yt.maxPer24h, 0, H.youtube.absoluteHardMax, H.youtube.maxPer24h),
      absoluteHardMax: H.youtube.absoluteHardMax,
      minCooldownMinutes: clampInt(yt.minCooldownMinutes, 60, 1440, H.youtube.minCooldownMinutes),
    },
    bluesky: {
      maxPer24h: clampInt(bs.maxPer24h, 0, H.bluesky.absoluteHardMax, H.bluesky.maxPer24h),
      absoluteHardMax: H.bluesky.absoluteHardMax,
      minCooldownMinutes: clampInt(bs.minCooldownMinutes, 15, 720, H.bluesky.minCooldownMinutes),
    },
    telegram: {
      maxPer24h: clampInt(tg.maxPer24h, 0, H.telegram.absoluteHardMax, H.telegram.maxPer24h),
      absoluteHardMax: H.telegram.absoluteHardMax,
      minCooldownMinutes: clampInt(tg.minCooldownMinutes, 5, 240, H.telegram.minCooldownMinutes),
    },
  };
}

/**
 * Computes exact rolling 24h usage per platform & per individual Instagram account ID
 * (plus 48h/72h brand-level timestamps for same-brand anti-repeat cooldowns).
 */
export function computePlatformUsage24h({
  ledgerEntries = [],
  now = new Date(),
  centralIgIds = DEFAULT_CENTRAL_IG_IDS,
} = {}) {
  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  const cutoff24h = nowMs - 24 * 3600 * 1000;
  const centralSet = new Set((centralIgIds || []).map((id) => String(id).trim()).filter(Boolean));

  const platforms = {};
  const ensurePlat = (p) => {
    if (!platforms[p]) {
      platforms[p] = { count24h: 0, lastAtMs: 0, lastByBrandMs: {} };
    }
    return platforms[p];
  };

  const instagramAccounts = {};
  const ensureIg = (accId) => {
    const key = String(accId || 'default').trim();
    if (!instagramAccounts[key]) {
      instagramAccounts[key] = {
        accountId: key,
        isCentral: centralSet.has(key),
        post24h: 0,
        story24h: 0,
        reel24h: 0,
        total24h: 0,
        lastFeedAtMs: 0,
        lastAnyAtMs: 0,
      };
    }
    return instagramAccounts[key];
  };

  for (const entry of ledgerEntries || []) {
    if (!entry || entry.dryRun) continue;
    if (entry.status !== 'published' && entry.status !== 'partial') continue;
    const tsMs = new Date(entry.publishedAt || 0).getTime();
    if (!Number.isFinite(tsMs) || tsMs <= 0) continue;

    const brandKey = normBrand(entry.brandId || entry.brandName);
    const liveUrls = Array.isArray(entry.liveUrls) ? entry.liveUrls : [];
    const seenNonIgInEntry = new Set();

    for (const u of liveUrls) {
      const plat = String(u?.platform || '').trim().toLowerCase();
      if (!plat) continue;

      if (plat === 'instagram') {
        const accId = String(u?.accountId || '').trim();
        if (!accId) continue;
        const ig = ensureIg(accId);
        if (tsMs > ig.lastAnyAtMs) ig.lastAnyAtMs = tsMs;
        const placement = String(u?.placement || 'post').trim().toLowerCase();
        if (placement === 'post' && tsMs > ig.lastFeedAtMs) ig.lastFeedAtMs = tsMs;
        if (tsMs >= cutoff24h) {
          ig.total24h += 1;
          if (placement === 'story') ig.story24h += 1;
          else if (placement === 'reel') ig.reel24h += 1;
          else ig.post24h += 1;
        }
        const pStat = ensurePlat('instagram');
        if (tsMs > pStat.lastAtMs) pStat.lastAtMs = tsMs;
        if (brandKey && tsMs > (pStat.lastByBrandMs[brandKey] || 0)) {
          pStat.lastByBrandMs[brandKey] = tsMs;
        }
      } else {
        const pStat = ensurePlat(plat);
        if (tsMs > pStat.lastAtMs) pStat.lastAtMs = tsMs;
        if (brandKey && tsMs > (pStat.lastByBrandMs[brandKey] || 0)) {
          pStat.lastByBrandMs[brandKey] = tsMs;
        }
        if (tsMs >= cutoff24h && !seenNonIgInEntry.has(plat)) {
          seenNonIgInEntry.add(plat);
          pStat.count24h += 1;
        }
      }
    }

    // Legacy fallback: if telegram was attempted & run published without a telegram entry in liveUrls
    // (older ledger runs omitted telegram when postUrl was null), count it defensively for telegram cooldown.
    if (
      Array.isArray(entry.platforms) &&
      entry.platforms.map((p) => String(p).toLowerCase()).includes('telegram') &&
      !seenNonIgInEntry.has('telegram')
    ) {
      const tg = ensurePlat('telegram');
      if (tsMs > tg.lastAtMs) tg.lastAtMs = tsMs;
      if (tsMs >= cutoff24h) tg.count24h += 1;
    }
  }

  return { platforms, instagramAccounts, nowMs };
}

/**
 * Evaluates EVERY requested platform & individual Instagram account/placement against
 * the non-bypassable hard safe ceilings.
 *
 * Returns:
 *   {
 *     allowedPlatforms,
 *     blockedPlatforms: [{ platform, reason }],
 *     allowedInstagramAccountPlacements: { [accountId]: ['post', 'story', ...] },
 *     blockedInstagramAccounts: [{ accountId, isCentral, reason }],
 *     usage,
 *     limits,
 *   }
 */
export function filterTargetsBySafeCeilings({
  platforms = [],
  brandId = 'sentaient',
  instagramTargets = [],
  instagramPlacements = ['post', 'story'],
  ledgerEntries = [],
  limits = {},
  now = new Date(),
  centralIgIds = DEFAULT_CENTRAL_IG_IDS,
} = {}) {
  const normLimits = normalizePlatformSafeLimits(limits);
  const usage = computePlatformUsage24h({ ledgerEntries, now, centralIgIds });
  const nowMs = usage.nowMs;
  const brandKey = normBrand(brandId);
  const centralSet = new Set((centralIgIds || []).map((id) => String(id).trim()).filter(Boolean));

  const allowedPlatforms = [];
  const blockedPlatforms = [];
  const allowedInstagramAccountPlacements = {};
  const blockedInstagramAccounts = [];

  const uniquePlatforms = Array.from(
    new Set((platforms || []).map((p) => String(p || '').trim().toLowerCase()).filter(Boolean))
  );

  for (const plat of uniquePlatforms) {
    if (plat === 'instagram') {
      const uniqueIgTargets = Array.from(
        new Set((instagramTargets || []).map((id) => String(id || '').trim()).filter(Boolean))
      );
      const targetPlacements = Array.from(
        new Set((instagramPlacements || ['post', 'story']).map((pl) => String(pl || '').trim().toLowerCase()).filter(Boolean))
      );

      for (const accId of uniqueIgTargets) {
        const isCentral = centralSet.has(accId);
        const cap = isCentral ? normLimits.instagramCentral : normLimits.instagramPerAccount;
        const stat = usage.instagramAccounts[accId] || {
          post24h: 0,
          story24h: 0,
          reel24h: 0,
          total24h: 0,
          lastFeedAtMs: 0,
          lastAnyAtMs: 0,
        };

        if (stat.total24h >= cap.maxTotalPer24h) {
          blockedInstagramAccounts.push({
            accountId: accId,
            isCentral,
            reason: `IG ${isCentral ? 'central' : 'brand'} ${accId.slice(-4)}: 24h total ceiling reached (${stat.total24h}/${cap.maxTotalPer24h})`,
          });
          continue;
        }

        const remainingTotal = cap.maxTotalPer24h - stat.total24h;
        const accAllowed = [];
        const skippedReasons = [];

        for (const pl of targetPlacements) {
          if (accAllowed.length >= remainingTotal) {
            skippedReasons.push(`${pl}: total cap remaining=0`);
            continue;
          }
          if (pl === 'post') {
            const elapsedMin = stat.lastFeedAtMs > 0 ? (nowMs - stat.lastFeedAtMs) / 60000 : Infinity;
            if (stat.post24h >= cap.maxFeedPer24h) {
              skippedReasons.push(`post: ${stat.post24h}/${cap.maxFeedPer24h} in 24h`);
            } else if (elapsedMin < cap.minFeedCooldownMinutes) {
              skippedReasons.push(`post: cooldown ${Math.round(elapsedMin)}m < ${cap.minFeedCooldownMinutes}m`);
            } else {
              accAllowed.push('post');
            }
          } else if (pl === 'story') {
            if (stat.story24h >= cap.maxStoriesPer24h) {
              skippedReasons.push(`story: ${stat.story24h}/${cap.maxStoriesPer24h} in 24h`);
            } else {
              accAllowed.push('story');
            }
          } else if (pl === 'reel') {
            if (stat.reel24h >= cap.maxReelsPer24h) {
              skippedReasons.push(`reel: ${stat.reel24h}/${cap.maxReelsPer24h} in 24h`);
            } else {
              accAllowed.push('reel');
            }
          }
        }

        if (accAllowed.length > 0) {
          allowedInstagramAccountPlacements[accId] = accAllowed;
          if (skippedReasons.length > 0) {
            blockedInstagramAccounts.push({
              accountId: accId,
              isCentral,
              reason: `IG ${isCentral ? 'central' : 'brand'} ${accId.slice(-4)} partial skip (${skippedReasons.join(', ')})`,
            });
          }
        } else {
          blockedInstagramAccounts.push({
            accountId: accId,
            isCentral,
            reason: `IG ${isCentral ? 'central' : 'brand'} ${accId.slice(-4)} blocked (${skippedReasons.join(', ')})`,
          });
        }
      }

      if (uniqueIgTargets.length === 0 || Object.keys(allowedInstagramAccountPlacements).length > 0) {
        allowedPlatforms.push('instagram');
      } else {
        blockedPlatforms.push({
          platform: 'instagram',
          reason: `All ${uniqueIgTargets.length} target Instagram account(s) reached their 24h safe ceiling/cooldown.`,
        });
      }
      continue;
    }

    const cap = normLimits[plat];
    if (!cap) {
      allowedPlatforms.push(plat);
      continue;
    }
    const stat = usage.platforms[plat] || { count24h: 0, lastAtMs: 0, lastByBrandMs: {} };
    const elapsedMin = stat.lastAtMs > 0 ? (nowMs - stat.lastAtMs) / 60000 : Infinity;
    const sameBrandLastMs = brandKey ? (stat.lastByBrandMs[brandKey] || 0) : 0;
    const sameBrandElapsedHrs = sameBrandLastMs > 0 ? (nowMs - sameBrandLastMs) / 3600000 : Infinity;

    if (stat.count24h >= cap.maxPer24h) {
      blockedPlatforms.push({
        platform: plat,
        reason: `${plat}: 24h safe ceiling reached (${stat.count24h}/${cap.maxPer24h})`,
      });
    } else if (elapsedMin < cap.minCooldownMinutes) {
      blockedPlatforms.push({
        platform: plat,
        reason: `${plat}: cooldown active (${Math.round(elapsedMin)}m elapsed < ${cap.minCooldownMinutes}m min gap)`,
      });
    } else if (cap.sameBrandCooldownHours && sameBrandElapsedHrs < cap.sameBrandCooldownHours) {
      blockedPlatforms.push({
        platform: plat,
        reason: `${plat}: same-brand cooldown (${brandId} posted ${sameBrandElapsedHrs.toFixed(1)}h ago < ${cap.sameBrandCooldownHours}h min gap)`,
      });
    } else {
      allowedPlatforms.push(plat);
    }
  }

  return {
    allowedPlatforms,
    blockedPlatforms,
    allowedInstagramAccountPlacements,
    blockedInstagramAccounts,
    usage,
    limits: normLimits,
  };
}
