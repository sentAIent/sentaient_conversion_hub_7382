import { loadPublisherEnv } from './env.mjs';
import { loadBrandCatalog, selectBrandAndAngle } from './rotation.mjs';
import { detectPhotorealisticProviders } from './maya-avatars.mjs';
import { generateCampaignCopy } from './generator.mjs';
import { generateCampaignMedia } from './media.mjs';
import { publishCampaign } from './upload-post-client.mjs';
import { persistRunReport } from './persistence.mjs';

function parseArgs(argv) {
  const args = {
    dryRun: argv.includes('--dry-run'),
    skipMedia: argv.includes('--skip-media'),
    brand: 'auto',
    angle: 'auto',
    format: 'auto',
    avatar: 'auto',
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
  const { brand, angle, heroAsset, slotIndex, format, avatar, councilRoster } =
    selectBrandAndAngle(catalog, {
      brandId: args.brand,
      angleId: args.angle,
      formatId: args.format,
      avatarId: args.avatar,
    });
  const photorealisticProviders = detectPhotorealisticProviders();

  const runId = `${brand.id}_${Date.now()}`;
  console.log(
    `[Autopilot] Run ${runId} | slot=${slotIndex} | brand=${brand.id} | angle=${angle.id} | format=${format.id} | avatar=${avatar.id} (${avatar.name}) | liveAvatar=${photorealisticProviders.activeProvider} | dryRun=${args.dryRun}`
  );
  console.log(
    `[Autopilot] Env readiness: uploadPost=${envStatus.hasUploadPostKey} gemini=${envStatus.hasGeminiKey} supabase=${envStatus.hasSupabase}`
  );

  const copy = await generateCampaignCopy(brand, angle, { format, avatar, councilRoster });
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
    });
    console.log(
      `[Autopilot] Media built (${media.formatId}): card=${media.cardPath} video=${media.videoPath} landscape=${media.landscapeVideoPath || 'n/a'} voice=${media.voiceProvider} (${media.durationSec}s)`
    );
  }

  const publishResult = await publishCampaign({
    brand,
    format,
    copy,
    media,
    dryRun: args.dryRun,
    userOverride: args.user,
    platformsOverride: args.platforms,
    runId,
  });

  const persisted = await persistRunReport({
    brand,
    angle,
    format,
    avatar,
    photorealisticProviders,
    copy,
    media,
    publishResult,
    dryRun: args.dryRun,
  });

  const summary = {
    runId,
    brand: brand.id,
    angle: angle.id,
    format: format.id,
    avatar: avatar.id,
    photorealisticProviders,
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

  if (!args.dryRun && publishResult.overallStatus !== 'published') {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('[Autopilot] Fatal error:', err?.message || err);
  process.exit(1);
});
