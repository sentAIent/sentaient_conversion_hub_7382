import { UploadPost } from 'upload-post';
import { fetchUploadPostProfiles } from './check-accounts.mjs';
import { detectDirectPublishers, publishViaDirectApis } from './direct-publishers.mjs';

export const VIDEO_PLATFORMS = [
  'tiktok',
  'instagram',
  'youtube',
  'facebook',
  'threads',
];

export const WIDESCREEN_VIDEO_PLATFORMS = ['youtube', 'linkedin', 'x', 'facebook'];
export const VERTICAL_VIDEO_PLATFORMS = ['tiktok', 'instagram', 'threads'];
export const CAROUSEL_PHOTO_PLATFORMS = [
  'instagram',
  'linkedin',
  'tiktok',
  'facebook',
  'x',
  'threads',
  'bluesky',
  'pinterest',
];

export const PHOTO_PLATFORMS = [
  'x',
  'linkedin',
  'bluesky',
  'pinterest',
  'mastodon',
  'google_business',
];

export const TEXT_PLATFORMS = ['reddit'];

export const DEFAULT_PREVIEW_PLATFORMS = [
  'tiktok',
  'instagram',
  'youtube',
  'x',
  'linkedin',
  'facebook',
  'threads',
  'reddit',
];

/**
 * Resolves which Upload-Post profile username and connected platforms should
 * receive the current campaign.
 */
export function resolveTargetProfile(profiles, { brandId, userOverride } = {}) {
  const brandEnvKey = `UPLOAD_POST_${String(brandId || '').toUpperCase().replace(/[^A-Z0-9]/g, '_')}_USER`;
  const preferredUser =
    userOverride ||
    process.env[brandEnvKey] ||
    process.env.UPLOAD_POST_USER ||
    null;

  if (preferredUser) {
    const matched = profiles.find((p) => p.username === preferredUser);
    return {
      username: preferredUser,
      connectedPlatforms: matched?.connectedPlatforms || [],
      profileFound: Boolean(matched),
    };
  }

  const withConnections = profiles.find((p) => (p.connectedPlatforms || []).length > 0);
  if (withConnections) {
    return {
      username: withConnections.username,
      connectedPlatforms: withConnections.connectedPlatforms,
      profileFound: true,
    };
  }

  if (profiles[0]) {
    return {
      username: profiles[0].username,
      connectedPlatforms: profiles[0].connectedPlatforms || [],
      profileFound: true,
    };
  }

  return {
    username: 'sentaient',
    connectedPlatforms: [],
    profileFound: false,
  };
}

function normalizePageToken(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Resolves the best Facebook Page ID or LinkedIn Organization URN for a brand
 * from Upload-Post's managed pages response, with optional env override.
 */
export function resolveBrandPageId(pages, brand, envOverride = null) {
  if (envOverride) {
    return String(envOverride).trim();
  }
  if (!Array.isArray(pages) || pages.length === 0) {
    return null;
  }

  const brandTargets = new Set([normalizePageToken(brand?.id), normalizePageToken(brand?.name)].filter(Boolean));
  const exactMatch = pages.find((p) => {
    const nameToken = normalizePageToken(p?.name);
    const vanityToken = normalizePageToken(p?.vanityName);
    return (nameToken && brandTargets.has(nameToken)) || (vanityToken && brandTargets.has(vanityToken));
  });
  if (exactMatch?.id) return exactMatch.id;

  const sentaientMatch = pages.find((p) => {
    const nameToken = normalizePageToken(p?.name);
    const vanityToken = normalizePageToken(p?.vanityName);
    return nameToken.includes('sentaient') || vanityToken.includes('sentaient');
  });
  if (sentaientMatch?.id) return sentaientMatch.id;

  return pages[0]?.id || null;
}

async function resolvePageTargets({ apiKey, username, connectedPlatforms, brand }) {
  const brandKey = String(brand?.id || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '_');
  const fbOverride =
    (brandKey ? process.env[`UPLOAD_POST_${brandKey}_FACEBOOK_PAGE_ID`] : null) ||
    process.env.UPLOAD_POST_FACEBOOK_PAGE_ID ||
    null;
  const liOverride =
    (brandKey ? process.env[`UPLOAD_POST_${brandKey}_LINKEDIN_PAGE_ID`] : null) ||
    process.env.UPLOAD_POST_LINKEDIN_PAGE_ID ||
    null;

  const hasFb = connectedPlatforms.some((p) => p.toLowerCase() === 'facebook');
  const hasLi = connectedPlatforms.some((p) => p.toLowerCase() === 'linkedin');

  let facebookPageId = fbOverride ? String(fbOverride).trim() : null;
  let targetLinkedinPageId = liOverride ? String(liOverride).trim() : null;

  if (!apiKey || (!hasFb && !hasLi) || ((facebookPageId || !hasFb) && (targetLinkedinPageId || !hasLi))) {
    return { facebookPageId, targetLinkedinPageId };
  }

  const client = new UploadPost(apiKey);
  if (hasFb && !facebookPageId) {
    const fbRes = await client.getFacebookPages(username).catch(() => ({ pages: [] }));
    facebookPageId = resolveBrandPageId(fbRes?.pages || [], brand, null);
  }
  if (hasLi && !targetLinkedinPageId) {
    const liRes = await client.getLinkedinPages(username).catch(() => ({ pages: [] }));
    targetLinkedinPageId = resolveBrandPageId(liRes?.pages || [], brand, null);
  }

  return { facebookPageId, targetLinkedinPageId };
}

function trimUtf8ToWordBoundary(text, maxBytes = 240) {
  const clean = String(text || '').trim();
  if (Buffer.byteLength(clean, 'utf8') <= maxBytes) return clean;
  let out = clean;
  while (Buffer.byteLength(out, 'utf8') > maxBytes - 1 && out.includes(' ')) {
    out = out.slice(0, out.lastIndexOf(' ')).trim();
  }
  while (Buffer.byteLength(out, 'utf8') > maxBytes - 1) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function buildVideoCall({
  mediaPath,
  platforms,
  profileUser,
  brand,
  copy,
  runId,
  suffix,
  isYouTubeShorts = true,
  facebookPageId = null,
  targetLinkedinPageId = null,
}) {
  const mayaLink = copy.mayaHandoffUrl ? ` • Talk to Maya live: ${copy.mayaHandoffUrl}` : '';
  const registerCtaComment = `Explore ${brand.name} live in your browser: ${copy.primaryWebUrl}${mayaLink}`;
  const safeFbTitle = trimUtf8ToWordBoundary(copy.shortPost || copy.videoCaption, 240);
  return {
    method: 'upload',
    mediaPath,
    platforms,
    options: {
      user: profileUser,
      platforms,
      title: copy.videoCaption,
      tiktokTitle: copy.videoCaption,
      instagramTitle: copy.videoCaption,
      instagramDescription: copy.videoCaption,
      facebookTitle: safeFbTitle,
      threadsTitle: copy.shortPost,
      xTitle: copy.xPost,
      linkedinTitle: copy.linkedinPost,
      linkedinDescription: copy.linkedinPost,
      ...(platforms.includes('facebook') && facebookPageId ? { facebookPageId } : {}),
      ...(platforms.includes('linkedin') && targetLinkedinPageId
        ? { targetLinkedinPageId, linkedinVisibility: 'PUBLIC' }
        : {}),
      youtubeTitle: isYouTubeShorts
        ? copy.youtubeTitle
        : String(copy.youtubeTitle || '').replace(/\s*#shorts\b/gi, '').trim(),
      youtubeDescription: copy.videoCaption,
      tiktokPrivacyLevel: 'PUBLIC_TO_EVERYONE',
      ...(platforms.includes('instagram') ? { instagramMediaType: 'REELS' } : {}),
      youtubePrivacyStatus: 'public',
      firstComment: registerCtaComment,
      asyncUpload: true,
      idempotencyKey: `${runId}_${suffix}`,
    },
  };
}

function buildPhotoCall({
  mediaPaths,
  platforms,
  profileUser,
  brand,
  copy,
  runId,
  suffix = 'photo',
  facebookPageId = null,
  targetLinkedinPageId = null,
}) {
  return {
    method: 'uploadPhotos',
    mediaPaths,
    platforms,
    options: {
      user: profileUser,
      platforms,
      title: copy.shortPost,
      xTitle: copy.xPost,
      linkedinTitle: copy.linkedinPost,
      linkedinDescription: copy.linkedinPost,
      ...(platforms.includes('facebook') && facebookPageId ? { facebookPageId } : {}),
      ...(platforms.includes('linkedin') && targetLinkedinPageId
        ? { targetLinkedinPageId, linkedinVisibility: 'PUBLIC' }
        : {}),
      blueskyTitle: copy.shortPost,
      pinterestTitle: copy.hook,
      pinterestDescription: copy.videoCaption,
      instagramTitle: copy.videoCaption,
      facebookTitle: trimUtf8ToWordBoundary(copy.shortPost || copy.videoCaption, 240),
      threadsTitle: copy.shortPost,
      altText: `${brand.name} — ${copy.hook}. ${brand.webUrl || 'https://sentaient.com'}`,
      asyncUpload: true,
      idempotencyKey: `${runId}_${suffix}`,
    },
  };
}

function buildTextCall({
  platforms,
  profileUser,
  brand,
  copy,
  runId,
  suffix = 'text',
  facebookPageId = null,
  targetLinkedinPageId = null,
}) {
  const hasReddit = platforms.includes('reddit');
  return {
    method: 'uploadText',
    platforms,
    options: {
      user: profileUser,
      platforms,
      title: hasReddit && platforms.length === 1 ? copy.redditPost || copy.shortPost : copy.shortPost,
      xTitle: copy.xPost,
      linkedinTitle: copy.linkedinPost,
      ...(platforms.includes('facebook') && facebookPageId ? { facebookPageId } : {}),
      ...(platforms.includes('linkedin') && targetLinkedinPageId
        ? { targetLinkedinPageId, linkedinVisibility: 'PUBLIC' }
        : {}),
      threadsTitle: copy.shortPost,
      blueskyTitle: copy.shortPost,
      ...(hasReddit
        ? {
            redditTitle: copy.redditTitle || `${brand.name}: ${copy.hook}`.slice(0, 120),
            redditText: copy.redditPost || copy.linkedinPost || copy.shortPost,
            ...(process.env.AUTOPILOT_REDDIT_SUBREDDIT
              ? { redditSubreddit: process.env.AUTOPILOT_REDDIT_SUBREDDIT }
              : {}),
          }
        : {}),
      linkUrl: copy.primaryWebUrl,
      linkedinLinkUrl: copy.primaryWebUrl,
      blueskyLinkUrl: copy.primaryWebUrl,
      idempotencyKey: `${runId}_${suffix}`,
    },
  };
}

/**
 * Builds deterministic Upload-Post SDK payloads separated by Maya content format
 * (carousels, 16:9 widescreen council/podcast/spokesperson, 9:16 vertical reels, and Reddit text).
 */
export function buildUploadPlan({
  profileUser,
  connectedPlatforms,
  brand,
  format,
  copy,
  media,
  requestedPlatforms,
  runId,
  facebookPageId = null,
  targetLinkedinPageId = null,
}) {
  const normalizedRequested = (requestedPlatforms || [])
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);

  const activePlatforms =
    normalizedRequested.length > 0
      ? connectedPlatforms.filter((p) => normalizedRequested.includes(p.toLowerCase()))
      : [...connectedPlatforms];

  const formatId = format?.id || media?.formatId || 'vertical_avatar_reel';
  const calls = [];
  const handled = new Set();

  // Always isolate Reddit into a clean text call so it gets rich Markdown + title
  const redditTargets = activePlatforms.filter((p) => p.toLowerCase() === 'reddit');
  for (const p of redditTargets) handled.add(p.toLowerCase());

  const remaining = activePlatforms.filter((p) => !handled.has(p.toLowerCase()));

  if (formatId === 'square_carousel_kit' && media?.carouselPaths?.length > 0) {
    const carouselTargets = remaining.filter((p) => CAROUSEL_PHOTO_PLATFORMS.includes(p.toLowerCase()));
    if (carouselTargets.length > 0) {
      calls.push(
        buildPhotoCall({
          mediaPaths: media.carouselPaths,
          platforms: carouselTargets,
          profileUser,
          brand,
          copy,
          runId,
          suffix: 'carousel',
          facebookPageId,
          targetLinkedinPageId,
        })
      );
      for (const p of carouselTargets) handled.add(p.toLowerCase());
    }

    const ytTarget = remaining.filter((p) => p.toLowerCase() === 'youtube');
    const squareOrVerticalVideo = media.squareVideoPath || media.videoPath;
    if (ytTarget.length > 0 && squareOrVerticalVideo) {
      calls.push(
        buildVideoCall({
          mediaPath: squareOrVerticalVideo,
          platforms: ytTarget,
          profileUser,
          brand,
          copy,
          runId,
          suffix: 'square_video',
          facebookPageId,
          targetLinkedinPageId,
        })
      );
      for (const p of ytTarget) handled.add(p.toLowerCase());
    }
  } else if (
    (formatId === 'landscape_spokesperson' ||
      formatId === 'four_voice_council' ||
      formatId === 'morning_podcast_briefing') &&
    media?.landscapeVideoPath
  ) {
    const wideTargets = remaining.filter((p) => WIDESCREEN_VIDEO_PLATFORMS.includes(p.toLowerCase()));
    if (wideTargets.length > 0) {
      calls.push(
        buildVideoCall({
          mediaPath: media.landscapeVideoPath,
          platforms: wideTargets,
          profileUser,
          brand,
          copy,
          runId,
          suffix: 'landscape_video',
          isYouTubeShorts: false,
          facebookPageId,
          targetLinkedinPageId,
        })
      );
      for (const p of wideTargets) handled.add(p.toLowerCase());
    }

    const vertTargets = remaining.filter(
      (p) => !handled.has(p.toLowerCase()) && VERTICAL_VIDEO_PLATFORMS.includes(p.toLowerCase())
    );
    if (vertTargets.length > 0 && media?.videoPath) {
      calls.push(
        buildVideoCall({
          mediaPath: media.videoPath,
          platforms: vertTargets,
          profileUser,
          brand,
          copy,
          runId,
          suffix: 'vertical_video',
          facebookPageId,
          targetLinkedinPageId,
        })
      );
      for (const p of vertTargets) handled.add(p.toLowerCase());
    }
  } else {
    const videoTargets = remaining.filter((p) => VIDEO_PLATFORMS.includes(p.toLowerCase()));
    if (videoTargets.length > 0 && media?.videoPath) {
      calls.push(
        buildVideoCall({
          mediaPath: media.videoPath,
          platforms: videoTargets,
          profileUser,
          brand,
          copy,
          runId,
          suffix: 'video',
          facebookPageId,
          targetLinkedinPageId,
        })
      );
      for (const p of videoTargets) handled.add(p.toLowerCase());
    }
  }

  // Remaining photo-capable platforms (e.g. Bluesky, Pinterest, Mastodon, X/LinkedIn in vertical mode)
  const unhanded = activePlatforms.filter((p) => !handled.has(p.toLowerCase()));
  const photoTargets = unhanded.filter(
    (p) =>
      PHOTO_PLATFORMS.includes(p.toLowerCase()) ||
      (!media?.videoPath && VIDEO_PLATFORMS.includes(p.toLowerCase()) && p.toLowerCase() !== 'youtube')
  );

  if (photoTargets.length > 0 && media?.cardPath) {
    calls.push(
      buildPhotoCall({
        mediaPaths: [media.cardPath],
        platforms: photoTargets,
        profileUser,
        brand,
        copy,
        runId,
        suffix: 'photo',
        facebookPageId,
        targetLinkedinPageId,
      })
    );
    for (const p of photoTargets) handled.add(p.toLowerCase());
  }

  if (redditTargets.length > 0) {
    calls.push(
      buildTextCall({
        platforms: redditTargets,
        profileUser,
        brand,
        copy,
        runId,
        suffix: 'reddit',
        facebookPageId,
        targetLinkedinPageId,
      })
    );
  }

  const remainingTextTargets = activePlatforms.filter((p) => !handled.has(p.toLowerCase()));
  if (remainingTextTargets.length > 0) {
    calls.push(
      buildTextCall({
        platforms: remainingTextTargets,
        profileUser,
        brand,
        copy,
        runId,
        suffix: 'text',
        facebookPageId,
        targetLinkedinPageId,
      })
    );
  }

  return {
    profileUser,
    formatId,
    activePlatforms,
    calls,
  };
}

/**
 * Clones a batched Upload-Post call for a single target platform, stripping
 * options scoped to other platforms and giving each retry its own idempotencyKey.
 */
export function narrowCallForSinglePlatform(call, platform) {
  const normalized = String(platform || '').trim().toLowerCase();
  const baseKey = call?.options?.idempotencyKey || 'ap_retry';
  const nextOptions = {
    ...(call?.options || {}),
    platforms: [normalized],
    idempotencyKey: `${baseKey}_${normalized}`,
  };

  if (normalized !== 'instagram') delete nextOptions.instagramMediaType;
  if (normalized !== 'facebook') delete nextOptions.facebookPageId;
  if (normalized !== 'linkedin') {
    delete nextOptions.targetLinkedinPageId;
    delete nextOptions.linkedinVisibility;
  }
  if (normalized !== 'tiktok') delete nextOptions.tiktokPrivacyLevel;

  return {
    ...call,
    platforms: [normalized],
    options: nextOptions,
  };
}

/**
 * Publishes a campaign using direct official platform APIs first ($0/mo, no Upload-Post quota),
 * automatically falling back to Upload-Post only for platforms lacking direct tokens or on failure.
 * Never returns simulated success when live publishing lacks credentials/accounts.
 */
export async function publishCampaign({
  brand,
  format = null,
  copy,
  media,
  dryRun = false,
  userOverride = null,
  platformsOverride = [],
  runId = `ap_${Date.now()}`,
  apiKey = process.env.UPLOAD_POST_API_KEY,
  preferDirect = true,
  allowUploadPostFallback = true,
  env = process.env,
}) {
  const publisherMode = String(env.AUTOPILOT_PUBLISHER_MODE || 'direct_first').trim().toLowerCase();
  const useDirect = Boolean(preferDirect && publisherMode !== 'upload_post_only');
  const useUploadPostFallback = Boolean(allowUploadPostFallback && publisherMode !== 'direct_only');

  const directStatus = detectDirectPublishers(env);
  const requestedList = (platformsOverride || []).map((p) => String(p || '').trim().toLowerCase()).filter(Boolean);
  const directCandidates = requestedList.length > 0
    ? requestedList.filter((p) => directStatus.statuses[p]?.ready)
    : directStatus.readyPlatforms;

  // Check if Upload-Post lookup is even needed (dry-run preview, or fallback platforms remain)
  let profilesData = { profiles: [] };
  let profileLookupError = null;
  let directOutcome = { attemptedPlatforms: [], succeededPlatforms: [], failedPlatforms: [], skippedPlatforms: [], results: [] };

  if (!dryRun && useDirect && directCandidates.length > 0) {
    directOutcome = await publishViaDirectApis({
      platforms: directCandidates,
      brand,
      format,
      copy,
      media,
      runId,
      env,
      dryRun: false,
    });
  }

  const directSucceededSet = new Set(directOutcome.succeededPlatforms);
  const remainingRequested = requestedList.length > 0
    ? requestedList.filter((p) => !directSucceededSet.has(p))
    : [];
  const needUploadPost = dryRun
    ? Boolean(apiKey && useUploadPostFallback)
    : Boolean(useUploadPostFallback && apiKey && (requestedList.length === 0 || remainingRequested.length > 0));

  if (needUploadPost) {
    try {
      profilesData = await fetchUploadPostProfiles(apiKey);
    } catch (err) {
      profileLookupError = err?.message || String(err);
    }
  }

  const target = resolveTargetProfile(profilesData.profiles || [], {
    brandId: brand.id,
    userOverride,
  });

  const activePreviewOrLivePlatforms =
    target.connectedPlatforms.length > 0 ? target.connectedPlatforms : DEFAULT_PREVIEW_PLATFORMS;
  const { facebookPageId, targetLinkedinPageId } =
    needUploadPost && apiKey && target.connectedPlatforms.length > 0
      ? await resolvePageTargets({
          apiKey,
          username: target.username,
          connectedPlatforms: target.connectedPlatforms,
          brand,
        })
      : { facebookPageId: null, targetLinkedinPageId: null };

  if (dryRun) {
    const directPlannedPlatforms = useDirect ? directCandidates : [];
    const fallbackPreviewPlatforms = useUploadPostFallback
      ? activePreviewOrLivePlatforms.filter((p) => !directPlannedPlatforms.includes(p))
      : [];
    const plan = buildUploadPlan({
      profileUser: target.username,
      connectedPlatforms: activePreviewOrLivePlatforms,
      brand,
      format,
      copy,
      media,
      requestedPlatforms: platformsOverride,
      runId,
      facebookPageId,
      targetLinkedinPageId,
    });

    return {
      overallStatus: 'dry_run',
      publishMode: publisherMode,
      formatId: plan.formatId,
      connectedAccountsReady: directStatus.readyPlatforms.length > 0 || target.connectedPlatforms.length > 0,
      directReadyPlatforms: directStatus.readyPlatforms,
      directPlannedPlatforms,
      uploadPostFallbackPlatforms: fallbackPreviewPlatforms,
      profileUser: target.username,
      profileFound: target.profileFound,
      facebookPageId,
      targetLinkedinPageId,
      profileLookupError,
      platformsAttempted: Array.from(new Set([...directPlannedPlatforms, ...plan.activePlatforms])),
      plannedCalls: plan.calls,
      note:
        directStatus.readyPlatforms.length > 0
          ? `Dry-run: direct APIs ready for [${directStatus.readyPlatforms.join(', ')}]; Upload-Post kept as fallback.`
          : target.connectedPlatforms.length > 0
          ? 'Dry-run only; no live posts sent.'
          : 'No direct API tokens or connected Upload-Post profiles found yet.',
    };
  }

  // Execute Upload-Post fallback ONLY for platforms not already published directly
  const fallbackTargets = useUploadPostFallback && apiKey && !profileLookupError && target.connectedPlatforms.length > 0
    ? (requestedList.length > 0
        ? remainingRequested.filter((p) => target.connectedPlatforms.map((c) => c.toLowerCase()).includes(p))
        : target.connectedPlatforms.filter((p) => !directSucceededSet.has(p.toLowerCase())))
    : [];

  const allResults = [...directOutcome.results];
  const uploadPostPlatformsUsed = [];

  if (directOutcome.results.length === 0 && !apiKey) {
    return {
      overallStatus: 'blocked_no_credentials',
      publishMode: publisherMode,
      connectedAccountsReady: false,
      directReadyPlatforms: directStatus.readyPlatforms,
      error: 'Neither direct platform API credentials nor UPLOAD_POST_API_KEY are configured.',
      platformsAttempted: [],
      results: [],
    };
  }

  if (directOutcome.results.length === 0 && profileLookupError && fallbackTargets.length === 0) {
    return {
      overallStatus: 'failed',
      publishMode: publisherMode,
      connectedAccountsReady: false,
      directReadyPlatforms: directStatus.readyPlatforms,
      error: `Upload-Post profile lookup failed: ${profileLookupError}`,
      platformsAttempted: [],
      results: [],
    };
  }

  if (fallbackTargets.length > 0) {
    const plan = buildUploadPlan({
      profileUser: target.username,
      connectedPlatforms: target.connectedPlatforms,
      brand,
      format,
      copy,
      media,
      requestedPlatforms: fallbackTargets,
      runId,
      facebookPageId,
      targetLinkedinPageId,
    });

    const client = new UploadPost(apiKey);
    const executeCall = async (c) => {
      if (c.method === 'upload') return client.upload(c.mediaPath, c.options);
      if (c.method === 'uploadPhotos') return client.uploadPhotos(c.mediaPaths, c.options);
      return client.uploadText(c.options);
    };

    for (const call of plan.calls) {
      uploadPostPlatformsUsed.push(...call.platforms);
      try {
        const response = await executeCall(call);
        allResults.push({
          method: call.method,
          provider: 'upload_post_fallback',
          platforms: call.platforms,
          success: Boolean(response?.success ?? true),
          response,
        });
      } catch (err) {
        const errMsg = err?.message || String(err);
        if (call.platforms.length > 1) {
          console.warn(
            `[UploadPost] Batched ${call.method} (${call.platforms.join(',')}) failed (${errMsg}); isolating per platform...`
          );
          for (const platform of call.platforms) {
            const singleCall = narrowCallForSinglePlatform(call, platform);
            try {
              const response = await executeCall(singleCall);
              allResults.push({
                method: singleCall.method,
                provider: 'upload_post_fallback',
                platforms: singleCall.platforms,
                success: Boolean(response?.success ?? true),
                response,
              });
            } catch (singleErr) {
              allResults.push({
                method: singleCall.method,
                provider: 'upload_post_fallback',
                platforms: singleCall.platforms,
                success: false,
                error: singleErr?.message || String(singleErr),
              });
            }
          }
        } else {
          allResults.push({
            method: call.method,
            provider: 'upload_post_fallback',
            platforms: call.platforms,
            success: false,
            error: errMsg,
          });
        }
      }
    }
  }

  if (allResults.length === 0) {
    return {
      overallStatus: target.connectedPlatforms.length === 0 ? 'blocked_no_accounts' : 'blocked_no_matching_platforms',
      publishMode: publisherMode,
      connectedAccountsReady: false,
      directReadyPlatforms: directStatus.readyPlatforms,
      profileUser: target.username,
      error:
        target.connectedPlatforms.length === 0
          ? 'No ready direct API credentials or connected Upload-Post accounts matched.'
          : 'Requested platforms did not match any configured direct or Upload-Post platforms.',
      platformsAttempted: [],
      results: [],
    };
  }

  const platformOutcomes = new Map();
  for (const r of allResults) {
    for (const p of r.platforms || []) {
      const key = String(p).toLowerCase();
      if (r.success) platformOutcomes.set(key, true);
      else if (!platformOutcomes.has(key)) platformOutcomes.set(key, false);
    }
  }
  const succeededCount = Array.from(platformOutcomes.values()).filter(Boolean).length;
  const overallStatus =
    succeededCount === platformOutcomes.size
      ? 'published'
      : succeededCount > 0
      ? 'partial'
      : 'failed';

  return {
    overallStatus,
    publishMode: publisherMode,
    formatId: format?.id || media?.formatId || 'vertical_avatar_reel',
    connectedAccountsReady: true,
    directReadyPlatforms: directStatus.readyPlatforms,
    directPlatformsUsed: directOutcome.attemptedPlatforms,
    uploadPostFallbackPlatformsUsed: Array.from(new Set(uploadPostPlatformsUsed)),
    profileUser: target.username,
    facebookPageId,
    targetLinkedinPageId,
    platformsAttempted: Array.from(platformOutcomes.keys()),
    results: allResults,
  };
}
