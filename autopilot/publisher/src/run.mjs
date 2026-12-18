import { loadPublisherEnv } from './env.mjs';
import { loadBrandCatalog, selectBrandAndAngle } from './rotation.mjs';
import { detectPhotorealisticProviders } from './maya-avatars.mjs';
import { getStudioEngineCatalog, resolveStudioEngine } from './studio-engines.mjs';
import { resolveLanguage } from './localization.mjs';
import { resolveStoreMessaging } from './store-status.mjs';
import { fetchLiveTrends, selectTrendForBrand } from './trends.mjs';
import { computePerformanceWeights } from './optimizer.mjs';
import { generateCampaignCopy } from './generator.mjs';
import { generateCampaignMedia } from './media.mjs';
import { publishCampaign } from './upload-post-client.mjs';
import { dispatchOmnichannelExtras } from './omnichannel-dispatch.mjs';
import { notifyPublishWebhook, requestApprovalWebhook } from './approval-gate.mjs';
import { persistRunReport } from './persistence.mjs';
import {
  generatePlannerSnapshot,
  loadActivePlanNextSlot,
  writePlannerSnapshot,
} from './proactive-planner.mjs';

function parseArgs(argv) {
  const args = {
    dryRun: argv.includes('--dry-run'),
    skipMedia: argv.includes('--skip-media'),
    trend: argv.includes('--trend') || process.env.AUTOPILOT_TREND === 'true',
    withBroll: !argv.includes('--no-broll') && process.env.AUTOPILOT_BROLL !== 'false',
    captions: !argv.includes('--no-captions'),
    music: !argv.includes('--no-music'),
    liveAvatar: !argv.includes('--no-live-avatar'),
    local3d: !argv.includes('--no-3d-avatar'),
    visualQa: !argv.includes('--no-qa'),
    requireApproval: argv.includes('--require-approval') || process.env.AUTOPILOT_REQUIRE_APPROVAL === 'true',
    approved: argv.includes('--approved') || process.env.AUTOPILOT_APPROVED === 'true',
    sendEmail: argv.includes('--send-email') || process.env.AUTOPILOT_SEND_EMAIL === 'true',
    syncSiteBriefing: argv.includes('--sync-site-briefing') || process.env.AUTOPILOT_SYNC_SITE_BRIEFING === 'true',
    optimize: argv.includes('--optimize') || process.env.AUTOPILOT_OPTIMIZE === 'true',
    brand: 'auto',
    angle: 'auto',
    format: 'auto',
    avatar: 'auto',
    videoEngine: 'maya_studio_pbr',
    lang: 'en',
    user: null,
    platforms: [],
  };

  const getValue = (flag) => {
    const idx = argv.indexOf(flag);
    return idx !== -1 && argv[idx + 1] && !argv[idx + 1].startsWith('--') ? argv[idx + 1] : null;
  };

  args.brand = getValue('--brand') || process.env.AUTOPILOT_BRAND || 'auto';
  args.angle = getValue('--angle') || process.env.AUTOPILOT_ANGLE || 'auto';
  args.format = getValue('--format') || process.env.AUTOPILOT_FORMAT || 'auto';
  args.avatar = getValue('--avatar') || process.env.AUTOPILOT_AVATAR || 'auto';
  args.videoEngine = getValue('--video-engine') || process.env.AUTOPILOT_VIDEO_ENGINE || 'maya_studio_pbr';
  args.lang = getValue('--lang') || process.env.AUTOPILOT_LANG || 'en';
  args.user = getValue('--user') || null;

  const platformsRaw = getValue('--platforms') || process.env.UPLOAD_POST_PLATFORMS || '';
  if (platformsRaw) {
    args.platforms = platformsRaw
      .split(',')
      .map((p) => p.trim().toLowerCase())
      .filter(Boolean);
  }

  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const envStatus = loadPublisherEnv();
  const catalog = loadBrandCatalog();
  const activePlanSlot =
    args.brand === 'auto' && args.format === 'auto' ? loadActivePlanNextSlot() : null;
  const optimizationHints = args.optimize ? await computePerformanceWeights().catch(() => null) : null;
  const { brand, angle, heroAsset, slotIndex, format, avatar, councilRoster } =
    selectBrandAndAngle(catalog, {
      brandId: activePlanSlot?.brandId || args.brand,
      angleId: activePlanSlot?.angleId || args.angle,
      formatId: activePlanSlot?.formatId || args.format,
      avatarId: activePlanSlot?.avatarId || args.avatar,
      optimizationHints,
    });
  const photorealisticProviders = detectPhotorealisticProviders();
  const studioEngine = resolveStudioEngine({
    requestedEngine: args.videoEngine,
    enableLocal3d: args.local3d,
    enableVeo: process.env.AUTOPILOT_ENABLE_VEO === 'true',
  });
  const studioEngineCatalog = getStudioEngineCatalog();
  const language = resolveLanguage(args.lang);
  const storeMessaging = resolveStoreMessaging(brand);
  const trendFeed = args.trend ? await fetchLiveTrends().catch(() => null) : null;
  const trendContext = trendFeed ? selectTrendForBrand(brand, trendFeed) : null;

  const runId = `${brand.id}_${Date.now()}`;
  console.log(
    `[Autopilot] Run ${runId} | slot=${slotIndex} | brand=${brand.id} | angle=${angle.id} | format=${format.id} | avatar=${avatar.id} (${avatar.name}) | lang=${language.code} | store=${storeMessaging.mode} | studioEngine=${studioEngine.id} (${studioEngine.tier}) | dryRun=${args.dryRun}`
  );
  console.log(
    `[Autopilot] Env readiness: uploadPost=${envStatus.hasUploadPostKey} gemini=${envStatus.hasGeminiKey} supabase=${envStatus.hasSupabase}${trendContext ? ` | trend="${trendContext.title}"` : ''}`
  );

  const copy = await generateCampaignCopy(brand, angle, {
    format,
    avatar,
    councilRoster,
    lang: language,
    storeMessaging,
    trendContext,
  });
  console.log(`[Autopilot] Copy generated via ${copy.source} | hook="${copy.hook}"`);

  let media = null;
  if (!args.skipMedia) {
    media = await generateCampaignMedia({
      brand,
      angle,
      format,
      avatar,
      councilRoster,
      copy,
      heroAsset,
      runId,
      lang: language,
      storeMessaging,
      enableCaptions: args.captions,
      enableMusicDucking: args.music,
      enableBroll: args.withBroll,
      enableLiveAvatar: args.liveAvatar,
      enableLocal3d: args.local3d,
      videoEngine: studioEngine.id,
      enableVisualQa: args.visualQa,
    });
    console.log(
      `[Autopilot] Media built (${media.formatId}): card=${media.cardPath} video=${media.videoPath} studioEngine=${media.studioEngine || media.avatarRenderMode} productMode=${media.liveProductMode || media.brollMode} islands=${media.lipSyncSpeechIslands || 0} voice=${media.voiceProvider} (${media.durationSec}s)${media.visualQa ? ` | QA=${media.visualQa.score}/100 (${media.visualQa.mode}, passed=${media.visualQa.passed})` : ''}`
    );
  }

  const omnichannelDispatch = await dispatchOmnichannelExtras({
    runId,
    brand,
    angle,
    format,
    avatar,
    copy,
    media,
    lang: language.code,
    dryRun: args.dryRun,
    sendEmail: args.sendEmail,
    syncSiteBriefing: args.syncSiteBriefing,
  });

  let publishResult;
  let approvalGate = null;
  if (args.requireApproval && !args.approved) {
    approvalGate = await requestApprovalWebhook({
      runId,
      brand,
      angle,
      format,
      avatar,
      copy,
      media,
      lang: language.code,
    });
    publishResult = approvalGate;
  } else {
    publishResult = await publishCampaign({
      brand,
      format,
      copy,
      media,
      dryRun: args.dryRun,
      userOverride: args.user,
      platformsOverride: args.platforms,
      runId,
    });
    if (!args.dryRun && publishResult.overallStatus === 'published') {
      await notifyPublishWebhook({ runId, brand, format, publishResult });
    }
  }

  const persisted = await persistRunReport({
    brand,
    angle,
    format,
    avatar,
    lang: language.code,
    storeMessaging,
    trendContext,
    photorealisticProviders,
    studioEngine,
    studioEngineCatalog,
    omnichannelDispatch,
    approvalGate,
    copy,
    media,
    publishResult,
    dryRun: args.dryRun,
  });

  try {
    const plannerSnapshot = await generatePlannerSnapshot({ includeSupabase: false });
    writePlannerSnapshot(plannerSnapshot);
  } catch (err) {
    console.warn(`[Autopilot] Non-fatal planner snapshot refresh warning: ${err?.message || err}`);
  }

  const summary = {
    runId,
    brand: brand.id,
    angle: angle.id,
    format: format.id,
    avatar: avatar.id,
    lang: language.code,
    storeMode: storeMessaging.mode,
    trendContext,
    optimized: Boolean(optimizationHints),
    photorealisticProviders,
    studioEngine,
    studioEngineCatalog,
    omnichannelDispatch,
    approvalGate,
    dryRun: args.dryRun,
    copySource: copy.source,
    score: persisted.score,
    logFile: persisted.logFile,
    supabaseSynced: persisted.supabaseSynced,
    media,
    copy,
    publishResult,
  };

  console.log('\n=== AUTOPILOT RUN SUMMARY ===');
  console.log(JSON.stringify(summary, null, 2));

  if (!args.dryRun && publishResult.overallStatus !== 'published' && publishResult.overallStatus !== 'awaiting_approval') {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('[Autopilot] Fatal error:', err?.message || err);
  process.exit(1);
});
