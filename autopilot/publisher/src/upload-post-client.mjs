import { UploadPost } from 'upload-post';
import { fetchUploadPostProfiles } from './check-accounts.mjs';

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

function buildVideoCall({ mediaPath, platforms, profileUser, brand, copy, runId, suffix, isYouTubeShorts = true }) {
  const mayaLink = copy.mayaHandoffUrl ? ` • Talk to Maya live: ${copy.mayaHandoffUrl}` : '';
  const registerCtaComment = `Try ${brand.name} live right now: ${copy.primaryWebUrl} — Free signup: ${copy.primarySignupUrl}${mayaLink}`;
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
      facebookTitle: copy.videoCaption,
      threadsTitle: copy.shortPost,
      xTitle: copy.xPost,
      linkedinTitle: copy.linkedinPost,
      linkedinDescription: copy.linkedinPost,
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

function buildPhotoCall({ mediaPaths, platforms, profileUser, brand, copy, runId, suffix = 'photo' }) {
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
      blueskyTitle: copy.shortPost,
      pinterestTitle: copy.hook,
      pinterestDescription: copy.videoCaption,
      instagramTitle: copy.videoCaption,
      facebookTitle: copy.shortPost,
      threadsTitle: copy.shortPost,
      altText: `${brand.name} — ${copy.hook}. Try live at sentaient.com`,
      asyncUpload: true,
      idempotencyKey: `${runId}_${suffix}`,
    },
  };
}

function buildTextCall({ platforms, profileUser, brand, copy, runId, suffix = 'text' }) {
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
 * Publishes a campaign via Upload-Post or constructs an exact dry-run preview.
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
}) {
  let profilesData = { profiles: [] };
  let profileLookupError = null;

  if (apiKey) {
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

  if (dryRun) {
    const previewPlatforms =
      target.connectedPlatforms.length > 0
        ? target.connectedPlatforms
        : DEFAULT_PREVIEW_PLATFORMS;

    const plan = buildUploadPlan({
      profileUser: target.username,
      connectedPlatforms: previewPlatforms,
      brand,
      format,
      copy,
      media,
      requestedPlatforms: platformsOverride,
      runId,
    });

    return {
      overallStatus: 'dry_run',
      formatId: plan.formatId,
      connectedAccountsReady: target.connectedPlatforms.length > 0,
      profileUser: target.username,
      profileFound: target.profileFound,
      profileLookupError,
      platformsAttempted: plan.activePlatforms,
      plannedCalls: plan.calls,
      note:
        target.connectedPlatforms.length > 0
          ? 'Dry-run only; no live posts sent.'
          : 'Upload-Post currently has 0 connected profiles/accounts; link social accounts via `npm --prefix autopilot/publisher run connect` or app.upload-post.com before live publishing.',
    };
  }

  if (!apiKey) {
    return {
      overallStatus: 'blocked_no_credentials',
      connectedAccountsReady: false,
      error: 'UPLOAD_POST_API_KEY is not configured.',
      platformsAttempted: [],
      results: [],
    };
  }

  if (profileLookupError) {
    return {
      overallStatus: 'failed',
      connectedAccountsReady: false,
      error: `Upload-Post profile lookup failed: ${profileLookupError}`,
      platformsAttempted: [],
      results: [],
    };
  }

  if (target.connectedPlatforms.length === 0) {
    return {
      overallStatus: 'blocked_no_accounts',
      connectedAccountsReady: false,
      profileUser: target.username,
      error:
        'Upload-Post has 0 connected social accounts for this profile. Connect accounts in Upload-Post dashboard or run `npm --prefix autopilot/publisher run connect`.',
      platformsAttempted: [],
      results: [],
    };
  }

  const plan = buildUploadPlan({
    profileUser: target.username,
    connectedPlatforms: target.connectedPlatforms,
    brand,
    format,
    copy,
    media,
    requestedPlatforms: platformsOverride,
    runId,
  });

  if (plan.calls.length === 0) {
    return {
      overallStatus: 'blocked_no_matching_platforms',
      connectedAccountsReady: true,
      profileUser: target.username,
      error: 'Requested platforms did not match any connected Upload-Post platforms.',
      platformsAttempted: [],
      results: [],
    };
  }

  const client = new UploadPost(apiKey);
  const results = [];

  for (const call of plan.calls) {
    try {
      let response;
      if (call.method === 'upload') {
        response = await client.upload(call.mediaPath, call.options);
      } else if (call.method === 'uploadPhotos') {
        response = await client.uploadPhotos(call.mediaPaths, call.options);
      } else {
        response = await client.uploadText(call.options);
      }
      results.push({
        method: call.method,
        platforms: call.platforms,
        success: Boolean(response?.success ?? true),
        response,
      });
    } catch (err) {
      results.push({
        method: call.method,
        platforms: call.platforms,
        success: false,
        error: err?.message || String(err),
      });
    }
  }

  const successCount = results.filter((r) => r.success).length;
  const overallStatus =
    successCount === results.length
      ? 'published'
      : successCount > 0
      ? 'partial'
      : 'failed';

  return {
    overallStatus,
    formatId: plan.formatId,
    connectedAccountsReady: true,
    profileUser: target.username,
    platformsAttempted: plan.activePlatforms,
    results,
  };
}
