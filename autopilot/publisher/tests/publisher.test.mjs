import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { REPO_ROOT, resolveSupabaseApiKey } from '../src/env.mjs';
import { buildTrackingUrl, buildMayaHandoffUrl, buildWebAppHandoffUrl } from '../src/utm.mjs';
import { loadBrandCatalog, buildWeightedCycle, selectBrandAndAngle } from '../src/rotation.mjs';
import { enforceCopyConstraints, buildFallbackCampaign } from '../src/generator.mjs';
import {
  buildUploadPlan,
  publishCampaign,
  resolveTargetProfile,
  resolveBrandPageId,
  narrowCallForSinglePlatform,
} from '../src/upload-post-client.mjs';
import {
  MAYA_AVATAR_ROSTER,
  MAYA_CONTENT_FORMATS,
  COUNCIL_SEATS,
  applyPronunciationRules,
  detectPhotorealisticProviders,
} from '../src/maya-avatars.mjs';
import { exportSubtitlesToSrt, generateAbHookVariants, buildOmnichannelExportKit } from '../src/channel-kit.mjs';
import { resolveStoreMessaging } from '../src/store-status.mjs';
import { resolveLanguage, localizeBannerText, SUPPORTED_LANGUAGES, listSupportedLanguages } from '../src/localization.mjs';
import {
  detectInputModality,
  buildVttSubtitles,
  parseSubtitleFile,
  runUniversalTranslationPipeline,
} from '../src/universal-translator.mjs';
import { selectTrendForBrand } from '../src/trends.mjs';
import { buildKineticAssSubtitles, escapeAssFilterPath } from '../src/captions-audio.mjs';
import { classifyCommentIntent, buildCommentReply } from '../src/comment-responder.mjs';
import { pickOptimizedChoice } from '../src/optimizer.mjs';
import { requestApprovalWebhook, notifyLowestTierReached } from '../src/approval-gate.mjs';
import { dispatchOmnichannelExtras } from '../src/omnichannel-dispatch.mjs';
import {
  extractWordVisemes,
  analyzePcmFrames,
  buildAudioAlignedVisemeFrames,
} from '../src/lipsync-engine.mjs';
import { findChromeExecutable, computeCouncilAvatarRect, renderLocal3dLipSyncSegments } from '../src/avatar-3d-renderer.mjs';
import {
  normalizeRunRecord,
  buildTrailingSummary,
  buildHistoricalCalendar,
  rankHighestPotentialOptions,
  buildHorizonPlan,
} from '../src/proactive-planner.mjs';
import { buildCheckinMessages, dispatchProactiveCheckin } from '../src/proactive-notifier.mjs';
import { computeCardLayoutMetrics, wrapLines, renderBrandedImage } from '../src/media.mjs';
import {
  STUDIO_VIDEO_ENGINES,
  resolveStudioEngine,
  getStudioEngineCatalog,
} from '../src/studio-engines.mjs';
import { buildBroadcastStageHtml } from '../src/studio-video-engine.mjs';
import { runVisualQualityGate } from '../src/visual-qa.mjs';
import {
  sanitizeLibraryCopy,
  checkRateLimitSafety,
  selectTopLibraryCandidates,
  makeDedupeKey,
  mergeLedgerEntries,
  isSuitableForVisualSocial,
  resolveCandidatePlatforms,
  partitionLibraryCandidatesByTier,
} from '../src/library-publisher.mjs';
import {
  shouldGenerateFreshPost,
  pickNextFreshBrand,
  generateFreshBrandCandidate,
} from '../src/fresh-content-generator.mjs';
import { BRAND_INTEGRITY_RULES } from '../src/brand-integrity.mjs';
import { calibrateProjections } from '../src/performance-eval.mjs';
import {
  loadRulesConfig,
  matchesConditions,
  evaluateContentRules,
  formatRulesForPrompt,
} from '../src/rules-engine.mjs';
import {
  loadAppMediaRegistry,
  getBrandMediaPool,
  selectBestBackgroundForSlide,
  getBrandDemoVideoPath,
} from '../src/app-media-selector.mjs';
import {
  isValidSecret,
  detectDirectPublishers,
  extractLiveUrlsFromResults,
  buildXOAuth1Header,
  refreshXOAuth2Token,
  refreshTikTokOAuth2Token,
  publishDirectX,
  publishDirectFacebook,
  publishDirectInstagram,
  publishDirectTelegram,
  publishDirectTikTok,
} from '../src/direct-publishers.mjs';
import { loadBrandAccountsConfig, resolveBrandPlatformTargets } from '../src/account-routing.mjs';
import {
  completeSentenceTrim,
  buildCompactCoverHeadline,
  buildDeterministicCreativePackage,
  directCreativePackage,
} from '../src/creative-director.mjs';
import {
  EDITORIAL_ARCHETYPES,
  POST_FORMATS,
  BANNED_POLLUTED_HERO_ASSETS,
  BRAND_EDITORIAL_PALETTES,
  computeContrastRatio,
  pickAccessibleTextColor,
  buildEditorialCoverHtml,
  buildCarouselSlideHtml,
  loadBrandCreativeDna,
  selectVisualDirection,
} from '../src/editorial-studio.mjs';
import { buildVisualArtPrompt, generatePostVisualArt } from '../src/visual-art-generator.mjs';
import { validateBrandContentIntegrity } from '../src/brand-integrity.mjs';
import { auditCmoCreativePackage, enforceCmoGuardrails } from '../src/cmo-guardrails.mjs';
import {
  HARD_PLATFORM_CEILINGS,
  normalizePlatformSafeLimits,
  computePlatformUsage24h,
  filterTargetsBySafeCeilings,
} from '../src/platform-rate-limits.mjs';
import {
  DEFAULT_SCHEDULE_CONFIG,
  normalizeScheduleConfig,
  normalizeInstagramPlacements,
  computeScheduledSlotMinutes,
  evaluateScheduleGate,
} from '../src/schedule-config.mjs';

const EXPECTED_BRANDS = [
  'sentaient',
  'icebreaker',
  'mindwave',
  'maya',
  'interstellar',
  'sphinx',
  'legaleagle',
];

test('brands.json defines all 7 required brands with existing local assets and sentaient.com URLs', () => {
  const catalog = loadBrandCatalog();
  const ids = catalog.brands.map((b) => b.id);
  assert.deepEqual(ids.sort(), [...EXPECTED_BRANDS].sort());

  for (const brand of catalog.brands) {
    assert.ok(brand.webUrl.startsWith('https://sentaient.com'), `${brand.id} webUrl must point to sentaient.com`);
    assert.ok(brand.signupUrl.startsWith('https://sentaient.com/register'), `${brand.id} signupUrl must point to sentaient.com/register`);
    assert.ok(Array.isArray(brand.heroAssets) && brand.heroAssets.length > 0, `${brand.id} must have heroAssets`);

    for (const relPath of [...brand.heroAssets, brand.logoAsset]) {
      const fullPath = path.join(REPO_ROOT, relPath);
      assert.ok(fs.existsSync(fullPath), `Missing visual asset for ${brand.id}: ${relPath}`);
    }
  }
});

test('buildTrackingUrl appends valid UTM query parameters', () => {
  const tracked = buildTrackingUrl('https://sentaient.com/icebreaker', {
    platform: 'TikTok',
    brandId: 'icebreaker',
    angle: 'web_launch_no_wait',
  });
  const url = new URL(tracked);
  assert.equal(url.hostname, 'sentaient.com');
  assert.equal(url.pathname, '/icebreaker');
  assert.equal(url.searchParams.get('utm_source'), 'tiktok');
  assert.equal(url.searchParams.get('utm_medium'), 'autopilot');
  assert.equal(url.searchParams.get('utm_campaign'), 'icebreaker');
  assert.equal(url.searchParams.get('utm_content'), 'web_launch_no_wait');
});

test('weighted rotation covers all 7 brands, weights sentaient & icebreaker 2x, and supports overrides', () => {
  const catalog = loadBrandCatalog();
  const cycle = buildWeightedCycle(catalog.brands);
  const counts = cycle.reduce((acc, b) => ({ ...acc, [b.id]: (acc[b.id] || 0) + 1 }), {});

  assert.equal(counts.sentaient, 2);
  assert.equal(counts.icebreaker, 2);
  for (const id of EXPECTED_BRANDS) {
    assert.ok(counts[id] >= 1, `Brand ${id} missing from cycle`);
  }

  for (let i = 1; i < cycle.length; i++) {
    assert.notEqual(cycle[i].id, cycle[i - 1].id, 'Adjacent cycle slots should not repeat the same brand');
  }

  const forced = selectBrandAndAngle(catalog, { brandId: 'icebreaker' });
  assert.equal(forced.brand.id, 'icebreaker');
});

test('copy constraints enforce sentaient.com CTAs, #shorts on YouTube, and <=280 chars on X', () => {
  const catalog = loadBrandCatalog();
  for (const brand of catalog.brands) {
    const angle = catalog.angles[0];
    const fallback = buildFallbackCampaign(brand, angle);

    assert.ok(fallback.videoCaption.includes('sentaient.com'), `${brand.id} videoCaption missing sentaient.com`);
    assert.ok(fallback.linkedinPost.includes('sentaient.com'), `${brand.id} linkedinPost missing sentaient.com`);
    assert.ok(fallback.shortPost.includes('sentaient.com'), `${brand.id} shortPost missing sentaient.com`);
    assert.ok(fallback.xPost.includes('sentaient.com'), `${brand.id} xPost missing sentaient.com`);
    assert.ok(fallback.xPost.length <= 280, `${brand.id} xPost exceeds 280 chars (${fallback.xPost.length})`);
    assert.ok(fallback.youtubeTitle.toLowerCase().includes('#shorts'), `${brand.id} youtubeTitle missing #shorts`);

    // Stress-test overly long AI output without URLs
    const constrained = enforceCopyConstraints(
      {
        hook: 'A'.repeat(120),
        voiceoverScript: 'Test voiceover script.',
        videoCaption: 'Generic caption without any URL',
        youtubeTitle: 'Very long title '.repeat(15),
        xPost: 'Extremely verbose post without a link '.repeat(12),
        linkedinPost: 'Long LinkedIn post without a link',
        shortPost: 'Short post without a link',
      },
      brand,
      angle
    );

    assert.ok(constrained.hook.length <= 58);
    assert.ok(constrained.xPost.length <= 280);
    assert.ok(constrained.xPost.includes('sentaient.com'));
    assert.ok(constrained.videoCaption.includes('sentaient.com'));
  }
});

test('buildUploadPlan splits video vs photo platforms and publishCampaign never mocks live success', async () => {
  const catalog = loadBrandCatalog();
  const brand = catalog.brands.find((b) => b.id === 'icebreaker');
  const copy = buildFallbackCampaign(brand, catalog.angles[0]);

  const plan = buildUploadPlan({
    profileUser: 'sentaient',
    connectedPlatforms: ['tiktok', 'instagram', 'youtube', 'x', 'linkedin'],
    brand,
    copy,
    media: {
      videoPath: '/tmp/fake_video.mp4',
      cardPath: '/tmp/fake_card.png',
    },
    runId: 'test_run_1',
  });

  assert.equal(plan.calls.length, 2);
  assert.equal(plan.calls[0].method, 'upload');
  assert.deepEqual(plan.calls[0].platforms, ['tiktok', 'instagram', 'youtube']);
  assert.equal(plan.calls[1].method, 'uploadPhotos');
  assert.deepEqual(plan.calls[1].platforms, ['x', 'linkedin']);

  const resolved = resolveTargetProfile(
    [{ username: 'sentaient_main', connectedPlatforms: ['tiktok', 'x'] }],
    { brandId: 'icebreaker' }
  );
  assert.equal(resolved.username, 'sentaient_main');

  // Must refuse to fake live publish without credentials or connected accounts
  const blockedNoKey = await publishCampaign({
    brand,
    copy,
    media: null,
    dryRun: false,
    apiKey: '',
  });
  assert.equal(blockedNoKey.overallStatus, 'blocked_no_credentials');
});

test('all 10 Maya enterprise avatars exist on disk and all 6 Maya content formats rotate cleanly', () => {
  assert.equal(MAYA_AVATAR_ROSTER.length, 10);
  for (const avatar of MAYA_AVATAR_ROSTER) {
    const thumbFull = path.join(REPO_ROOT, avatar.thumbAsset);
    assert.ok(fs.existsSync(thumbFull), `Missing Maya avatar thumbnail: ${avatar.thumbAsset}`);
    assert.ok(avatar.voiceName, `${avatar.id} missing voiceName`);
  }

  assert.equal(MAYA_CONTENT_FORMATS.length, 6);
  assert.equal(COUNCIL_SEATS.length, 4);

  const catalog = loadBrandCatalog();
  const seenFormats = new Set();
  for (let i = 0; i < 6; i++) {
    const pick = selectBrandAndAngle(catalog, { now: new Date(Date.UTC(2026, 0, 1 + i, 14, 0, 0)) });
    seenFormats.add(pick.format.id);
    assert.ok(pick.avatar?.id);
    assert.equal(pick.councilRoster.length, 4);
  }
  assert.ok(seenFormats.size >= 4);

  const forcedCouncil = selectBrandAndAngle(catalog, {
    brandId: 'sentaient',
    formatId: 'four_voice_council',
    avatarId: 'alexander_sterling',
  });
  assert.equal(forcedCouncil.format.id, 'four_voice_council');
  assert.equal(forcedCouncil.avatar.id, 'alexander_sterling');

  const spoken = applyPronunciationRules('Launch sentAIent.com, Legaleagle, and Icebreaker AI today.');
  assert.ok(spoken.includes('sentient dot com'));
  assert.ok(spoken.includes('Legal Eagle'));

  const providerState = detectPhotorealisticProviders({});
  assert.equal(providerState.activeProvider, 'local_3d_lipsync');
  assert.ok(providerState.configuredProviders.includes('studio_portrait'));

  for (const avatar of MAYA_AVATAR_ROSTER) {
    assert.ok(avatar.glbAsset, `${avatar.id} missing glbAsset`);
    const glbFull = path.join(REPO_ROOT, avatar.glbAsset);
    assert.ok(fs.existsSync(glbFull), `Missing Maya enterprise GLB: ${avatar.glbAsset}`);
  }
});

test('Maya omnichannel kit generates SRT subtitles, A/B hooks, and format-aware Upload-Post routing', () => {
  const catalog = loadBrandCatalog();
  const brand = catalog.brands.find((b) => b.id === 'sentaient');
  const angle = catalog.angles[0];
  const councilFormat = MAYA_CONTENT_FORMATS.find((f) => f.id === 'four_voice_council');
  const carouselFormat = MAYA_CONTENT_FORMATS.find((f) => f.id === 'square_carousel_kit');
  const avatar = MAYA_AVATAR_ROSTER[0];
  const copy = buildFallbackCampaign(brand, angle, { format: councilFormat, avatar });

  assert.equal(copy.carouselSlides.length, 3);
  assert.equal(copy.councilSegments.length, 4);
  assert.equal(copy.podcastSegments.length, 3);
  assert.ok(copy.redditTitle.length > 5);

  const cues = [
    { startSec: 0, endSec: 4.5, text: copy.hook },
    { startSec: 4.5, endSec: 9.25, text: 'Try it live on sentaient.com right now.' },
  ];
  const srt = exportSubtitlesToSrt(cues);
  assert.ok(srt.includes('00:00:00,000 --> 00:00:04,500'));
  assert.ok(srt.includes('Try it live on sentaient.com right now.'));

  const hooks = generateAbHookVariants(brand, copy);
  assert.equal(hooks.length, 3);

  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'ap-kit-'));
  try {
    const kit = buildOmnichannelExportKit({
      brand,
      avatar,
      format: councilFormat,
      copy,
      media: { durationSec: 22, cardPath: '/tmp/card.png', videoPath: '/tmp/v.mp4' },
      subtitles: cues,
      outDir: tmpOut,
    });
    assert.ok(fs.existsSync(kit.srtPath));
    assert.ok(fs.existsSync(kit.channelKitPath));
    assert.ok(kit.emailHtml.includes('sentaient.com/register'));
    assert.ok(kit.redditMarkdown.includes('sentaient.com'));
    assert.ok(kit.icebreakerFeedPayload.ctaUrl.includes('utm_source=icebreaker'));
    assert.ok(kit.blogIframeHtml.includes('<iframe'));
    assert.ok(kit.websiteWidgetHtml.includes('maya-concierge.js'));
  } finally {
    fs.rmSync(tmpOut, { recursive: true, force: true });
  }

  // Council format sends 16:9 to widescreen platforms, 9:16 to vertical, text to Reddit
  const councilPlan = buildUploadPlan({
    profileUser: 'sentaient',
    connectedPlatforms: ['youtube', 'linkedin', 'x', 'facebook', 'tiktok', 'instagram', 'reddit'],
    brand,
    format: councilFormat,
    copy,
    media: {
      formatId: 'four_voice_council',
      landscapeVideoPath: '/tmp/council_16x9.mp4',
      videoPath: '/tmp/council_9x16.mp4',
      cardPath: '/tmp/card.png',
    },
    runId: 'test_council',
  });
  assert.equal(councilPlan.calls[0].method, 'upload');
  assert.equal(councilPlan.calls[0].mediaPath, '/tmp/council_16x9.mp4');
  assert.deepEqual(councilPlan.calls[0].platforms, ['youtube', 'linkedin', 'x', 'facebook']);
  assert.equal(councilPlan.calls[1].method, 'upload');
  assert.equal(councilPlan.calls[1].mediaPath, '/tmp/council_9x16.mp4');
  assert.deepEqual(councilPlan.calls[1].platforms, ['tiktok', 'instagram']);
  assert.equal(councilPlan.calls[2].method, 'uploadText');
  assert.deepEqual(councilPlan.calls[2].platforms, ['reddit']);

  // Carousel format sends 3-slide uploadPhotos + square/vertical video to YouTube + Reddit text
  const carouselPlan = buildUploadPlan({
    profileUser: 'sentaient',
    connectedPlatforms: ['instagram', 'linkedin', 'tiktok', 'x', 'youtube', 'reddit'],
    brand,
    format: carouselFormat,
    copy,
    media: {
      formatId: 'square_carousel_kit',
      carouselPaths: ['/tmp/s1.png', '/tmp/s2.png', '/tmp/s3.png'],
      squareVideoPath: '/tmp/square.mp4',
      videoPath: '/tmp/vert.mp4',
      cardPath: '/tmp/card.png',
    },
    runId: 'test_carousel',
  });
  assert.equal(carouselPlan.calls[0].method, 'uploadPhotos');
  assert.equal(carouselPlan.calls[0].mediaPaths.length, 3);
  assert.deepEqual(carouselPlan.calls[0].platforms, ['instagram', 'linkedin', 'tiktok', 'x']);
  assert.equal(carouselPlan.calls[1].method, 'upload');
  assert.deepEqual(carouselPlan.calls[1].platforms, ['youtube']);
  assert.equal(carouselPlan.calls[2].method, 'uploadText');
  assert.deepEqual(carouselPlan.calls[2].platforms, ['reddit']);
});

test('store cutover flags, localization, trends, kinetic ASS captions, and Maya handoff URLs work seamlessly', () => {
  const catalog = loadBrandCatalog();
  const icebreaker = catalog.brands.find((b) => b.id === 'icebreaker');

  const pendingStore = resolveStoreMessaging(icebreaker, {});
  assert.equal(pendingStore.mode, 'web_only_pending');

  const iosLive = resolveStoreMessaging(icebreaker, {
    AUTOPILOT_IOS_STATUS_ICEBREAKER: 'live',
    AUTOPILOT_IOS_URL_ICEBREAKER: 'https://apps.apple.com/app/icebreaker/id123',
  });
  assert.equal(iosLive.mode, 'ios_live');
  assert.ok(iosLive.storeLinks[0].includes('apps.apple.com'));

  const bothLive = resolveStoreMessaging(icebreaker, {
    AUTOPILOT_IOS_STATUS_ICEBREAKER: 'live',
    AUTOPILOT_ANDROID_STATUS_ICEBREAKER: 'live',
  });
  assert.equal(bothLive.mode, 'all_live');

  assert.equal(SUPPORTED_LANGUAGES.length, 24);
  const es = resolveLanguage('es');
  assert.equal(es.code, 'es');
  assert.ok(localizeBannerText(es, pendingStore).includes('NAVEGADOR'));

  const matchedTrend = selectTrendForBrand(icebreaker, {
    isLive: true,
    items: [
      { title: 'Unrelated Kernel Patch 6.18', url: 'https://hn.example/1', source: 'hackernews', score: 200 },
      { title: 'Local social networking apps ditch downloads', url: 'https://hn.example/2', source: 'hackernews', score: 90 },
    ],
  });
  assert.ok(matchedTrend.title.includes('social networking'));
  assert.equal(matchedTrend.isLive, true);

  const ass = buildKineticAssSubtitles(
    [
      { startSec: 0, endSec: 2.4, text: 'Try Icebreaker live right now' },
      { startSec: 2.4, endSec: 5.0, text: 'Sign up free at sentaient.com' },
    ],
    { width: 1080, height: 1920, accentHex: '#FF6B35' }
  );
  assert.ok(ass.includes('[Script Info]'));
  assert.ok(ass.includes('PlayResY: 1920'));
  assert.ok(ass.includes('{\\kf'));
  assert.equal(escapeAssFilterPath("C:\\a:b'c.ass"), "C\\:\\\\a\\:b\\'c.ass");

  const mayaUrl = new URL(
    buildMayaHandoffUrl({ brand: icebreaker, avatar: MAYA_AVATAR_ROSTER[1], hook: 'Meet People Live', platform: 'tiktok' })
  );
  assert.equal(mayaUrl.pathname, '/embed/maya');
  assert.equal(mayaUrl.searchParams.get('app'), 'icebreaker');
  assert.equal(mayaUrl.searchParams.get('from'), 'tiktok');

  const webHandoff = new URL(
    buildWebAppHandoffUrl({ brand: icebreaker, avatar: MAYA_AVATAR_ROSTER[1], hook: 'Meet People Live', platform: 'x' })
  );
  assert.equal(webHandoff.searchParams.get('mayaOpen'), '1');
  assert.equal(webHandoff.searchParams.get('mayaApp'), 'icebreaker');
});

test('comment responder, optimizer UCB1 ranking, approval gate, and omnichannel dry-run dispatch behave accurately', async () => {
  const catalog = loadBrandCatalog();
  const brand = catalog.brands.find((b) => b.id === 'legaleagle');

  assert.equal(classifyCommentIntent('link please??'), 'link_request');
  assert.equal(classifyCommentIntent('Is this on iOS app store yet?'), 'store_question');
  assert.equal(classifyCommentIntent('how much does this cost?'), 'pricing_question');
  assert.equal(classifyCommentIntent('love the 3D maya avatar!'), 'maya_interest');
  assert.equal(classifyCommentIntent('check my whatsapp promo https://spam.invalid'), 'ignore');

  const reply = buildCommentReply({
    commentText: 'is this on iphone app store?',
    brand,
    platform: 'tiktok',
    intent: 'store_question',
  });
  assert.ok(reply.includes('sentaient.com/legaleagle'));
  assert.ok(reply.includes('sentaient.com/register'));

  // Optimizer picks high-converting candidate when exploration isn't forced (slotIndex % 4 !== 3)
  const bestFmt = pickOptimizedChoice(
    MAYA_CONTENT_FORMATS,
    {
      vertical_avatar_reel: { runs: 10, conversions: 0, engagementPoints: 10, avgScore: 85 },
      ugc_creator_short: { runs: 10, conversions: 6, engagementPoints: 120, avgScore: 98 },
      landscape_spokesperson: { runs: 10, conversions: 1, engagementPoints: 20, avgScore: 85 },
      square_carousel_kit: { runs: 10, conversions: 1, engagementPoints: 20, avgScore: 85 },
      four_voice_council: { runs: 10, conversions: 2, engagementPoints: 40, avgScore: 90 },
      morning_podcast_briefing: { runs: 10, conversions: 1, engagementPoints: 20, avgScore: 85 },
    },
    0,
    'id'
  );
  assert.equal(bestFmt.id, 'ugc_creator_short');

  const copy = buildFallbackCampaign(brand, catalog.angles[0]);
  const gateRes = await requestApprovalWebhook({
    runId: 'test_gate_1',
    brand,
    angle: catalog.angles[0],
    format: MAYA_CONTENT_FORMATS[0],
    avatar: MAYA_AVATAR_ROSTER[4],
    copy,
    media: null,
    env: {},
  });
  try {
    assert.equal(gateRes.overallStatus, 'awaiting_approval');
    assert.ok(fs.existsSync(gateRes.pendingFile));
  } finally {
    if (gateRes.pendingFile && fs.existsSync(gateRes.pendingFile)) {
      fs.unlinkSync(gateRes.pendingFile);
    }
  }

  const dispatchDry = await dispatchOmnichannelExtras({
    runId: 'test_dispatch_1',
    brand,
    angle: catalog.angles[0],
    format: MAYA_CONTENT_FORMATS[0],
    avatar: MAYA_AVATAR_ROSTER[4],
    copy,
    media: { durationSec: 15 },
    channelKit: { icebreakerFeedPayload: { ctaUrl: brand.webUrl }, emailHtml: '<p>hi</p>', emailSubject: 'Test' },
    dryRun: true,
    sendEmail: true,
    syncSiteBriefing: false,
  });
  assert.equal(dispatchDry.icebreakerFeed, 'dry_run_ready');
  assert.equal(dispatchDry.emailDigest, 'dry_run_preview');
});

test('PCM audio-to-phoneme lip-sync engine aligns words strictly inside voiced islands and closes lips in silences', () => {
  const words = extractWordVisemes('Try sentAIent queue voice through iOS right now!');
  assert.ok(words.some((w) => w.word.toLowerCase().includes('queue') && w.visemes.some((v) => v.viseme === 'U')));
  assert.ok(words.some((w) => w.word.toLowerCase().includes('ios') && w.visemes[0].viseme === 'AA'));

  // Synthesize 16kHz PCM: [0.4s silence] + [0.8s 700Hz speech] + [0.4s silence] + [0.8s 2400Hz speech] + [0.4s silence]
  const sr = 16000;
  const totalSec = 2.8;
  const pcm = new Float32Array(Math.round(sr * totalSec));
  const fillTone = (startSec, endSec, hz, amp = 0.45) => {
    const sIdx = Math.round(startSec * sr);
    const eIdx = Math.round(endSec * sr);
    for (let i = sIdx; i < eIdx; i += 1) {
      pcm[i] = amp * Math.sin((2 * Math.PI * hz * i) / sr);
    }
  };
  fillTone(0.4, 1.2, 700);
  fillTone(1.6, 2.4, 2400);

  const analysis = analyzePcmFrames(pcm, sr, 30);
  assert.equal(analysis.speechIslands.length, 2);

  const track = buildAudioAlignedVisemeFrames({
    text: 'Open Maya voice browser live today!',
    pcmFloat32: pcm,
    sampleRate: sr,
    durationSec: totalSec,
    fps: 30,
  });
  assert.equal(track.speechIslandsCount, 2);
  assert.equal(track.frames.length, analysis.frames.length);

  // Inside initial silence (frame 2) & middle silence gap (frame 42 = 1.4s): mouth MUST be closed
  assert.ok(track.frames[2].sil >= 0.9, `Expected closed mouth in initial silence, got sil=${track.frames[2].sil}`);
  assert.equal(track.frames[2].jawOpen, 0);
  assert.ok(track.frames[42].sil >= 0.9, `Expected closed mouth in mid silence, got sil=${track.frames[42].sil}`);
  assert.equal(track.frames[42].jawOpen, 0);

  // Inside speech islands (0.8s = frame 24 and 2.0s = frame 60): active lip articulation
  assert.ok(track.frames[24].energy > 0.25, `Expected speech energy at 0.8s, got ${track.frames[24].energy}`);
  assert.ok(track.frames[60].energy > 0.25, `Expected speech energy at 2.0s, got ${track.frames[60].energy}`);

  // findChromeExecutable returns null or an existing file path safely
  const chrome = findChromeExecutable();
  if (chrome) assert.ok(fs.existsSync(chrome));

  // Verify 2x2 AI Council 3D avatar rects stay inside quadrant boxes without overlapping labels
  for (const [w, h] of [[1920, 1080], [1080, 1920]]) {
    for (let seat = 0; seat < 4; seat += 1) {
      const r = computeCouncilAvatarRect({ width: w, height: h, seatIndex: seat });
      assert.ok(r.x >= r.boxX && r.x + r.w <= r.boxX + r.boxW, `Seat ${seat} X out of bounds for ${w}x${h}`);
      assert.ok(r.y >= r.boxY && r.y + r.h <= r.boxY + r.boxH - 60, `Seat ${seat} Y overlaps nameplate for ${w}x${h}`);
    }
  }
});

test('renderLocal3dLipSyncSegments degrades gracefully to studio_portrait when GLB missing or empty', async () => {
  const emptyRes = await renderLocal3dLipSyncSegments({ segments: [] });
  assert.equal(emptyRes.rendered, false);
  assert.equal(emptyRes.provider, 'studio_portrait');

  const missingGlbRes = await renderLocal3dLipSyncSegments({
    segments: [{ avatar: { glbAsset: 'public/avatars/does-not-exist.glb' }, text: 'hi', outPath: '/tmp/nope.mp4' }],
  });
  assert.equal(missingGlbRes.rendered, false);
  assert.equal(missingGlbRes.provider, 'studio_portrait');
});

test('resolveBrandPageId picks brand-matched or SentAIent Facebook/LinkedIn pages and buildUploadPlan scopes page IDs', () => {
  const fbPages = [
    { id: '1167422753123384', name: 'MindWave' },
    { id: '1171192242748771', name: 'CloveH2O' },
    { id: '215095011697482', name: 'Sentaient' },
    { id: '105143905809806', name: 'Alpha X Edge' },
  ];
  const liPages = [
    { id: 'urn:li:organization:124713965', name: 'Interstellar', vanityName: 'interstellar-game' },
    { id: 'urn:li:organization:124743960', name: 'MindWave', vanityName: 'mindwave-studio' },
    { id: 'urn:li:organization:124663973', name: 'CloveH2O', vanityName: 'cloveh2o' },
    { id: 'urn:li:organization:103042291', name: 'sentAIent', vanityName: 'sentaient' },
  ];

  assert.equal(resolveBrandPageId(fbPages, { id: 'mindwave', name: 'MindWave' }), '1167422753123384');
  assert.equal(resolveBrandPageId(liPages, { id: 'mindwave', name: 'MindWave' }), 'urn:li:organization:124743960');
  assert.equal(resolveBrandPageId(liPages, { id: 'interstellar', name: 'Interstellar' }), 'urn:li:organization:124713965');

  // Brands without a standalone page fall back to SentAIent (not CloveH2O or Alpha X Edge)
  assert.equal(resolveBrandPageId(fbPages, { id: 'maya', name: 'Maya' }), '215095011697482');
  assert.equal(resolveBrandPageId(liPages, { id: 'icebreaker', name: 'Icebreaker' }), 'urn:li:organization:103042291');
  assert.equal(resolveBrandPageId(fbPages, { id: 'sentaient', name: 'SentAIent' }), '215095011697482');
  assert.equal(resolveBrandPageId(liPages, { id: 'sentaient', name: 'SentAIent' }), 'urn:li:organization:103042291');

  const plan = buildUploadPlan({
    profileUser: 'sentaient',
    connectedPlatforms: ['tiktok', 'instagram', 'youtube', 'facebook', 'linkedin'],
    brand: { id: 'sentaient', name: 'SentAIent' },
    format: { id: 'vertical_avatar_reel' },
    copy: {
      hook: 'Seven AI web apps live today',
      videoCaption: 'Try live at sentaient.com',
      shortPost: 'Try live at sentaient.com',
      xPost: 'Try live at sentaient.com',
      linkedinPost: 'Try live at sentaient.com',
      youtubeTitle: 'SentAIent Web #shorts',
      primaryWebUrl: 'https://sentaient.com',
      primarySignupUrl: 'https://sentaient.com/register',
    },
    media: {
      formatId: 'vertical_avatar_reel',
      videoPath: '/tmp/video.mp4',
      cardPath: '/tmp/card.png',
    },
    requestedPlatforms: [],
    runId: 'test_pages_1',
    facebookPageId: '215095011697482',
    targetLinkedinPageId: 'urn:li:organization:103042291',
  });

  const videoCall = plan.calls.find((c) => c.method === 'upload');
  const photoCall = plan.calls.find((c) => c.method === 'uploadPhotos');
  assert.ok(videoCall, 'Expected upload call for tiktok/instagram/youtube/facebook');
  assert.ok(photoCall, 'Expected uploadPhotos call for linkedin');
  assert.equal(videoCall.options.facebookPageId, '215095011697482');
  assert.equal(videoCall.options.targetLinkedinPageId, undefined);
  assert.equal(photoCall.options.facebookPageId, undefined);
  assert.equal(photoCall.options.targetLinkedinPageId, 'urn:li:organization:103042291');
  assert.equal(photoCall.options.linkedinVisibility, 'PUBLIC');
});

test('narrowCallForSinglePlatform isolates platform-specific options without mutating original call', () => {
  const original = {
    method: 'upload',
    mediaPath: '/tmp/video.mp4',
    platforms: ['tiktok', 'youtube', 'facebook', 'instagram'],
    options: {
      user: 'sentaient',
      platforms: ['tiktok', 'youtube', 'facebook', 'instagram'],
      facebookPageId: '215095011697482',
      instagramMediaType: 'REELS',
      tiktokPrivacyLevel: 'PUBLIC_TO_EVERYONE',
      targetLinkedinPageId: 'urn:li:organization:103042291',
      linkedinVisibility: 'PUBLIC',
      idempotencyKey: 'run_1_video',
    },
  };

  const ytOnly = narrowCallForSinglePlatform(original, 'youtube');
  assert.deepEqual(ytOnly.platforms, ['youtube']);
  assert.deepEqual(ytOnly.options.platforms, ['youtube']);
  assert.equal(ytOnly.options.idempotencyKey, 'run_1_video_youtube');
  assert.equal(ytOnly.options.facebookPageId, undefined);
  assert.equal(ytOnly.options.instagramMediaType, undefined);
  assert.equal(ytOnly.options.tiktokPrivacyLevel, undefined);
  assert.equal(ytOnly.options.targetLinkedinPageId, undefined);
  assert.equal(ytOnly.options.linkedinVisibility, undefined);

  const fbOnly = narrowCallForSinglePlatform(original, 'facebook');
  assert.equal(fbOnly.options.facebookPageId, '215095011697482');
  assert.equal(fbOnly.options.instagramMediaType, undefined);
  assert.equal(fbOnly.options.tiktokPrivacyLevel, undefined);

  const igOnly = narrowCallForSinglePlatform(original, 'instagram');
  assert.equal(igOnly.options.instagramMediaType, 'REELS');
  assert.equal(igOnly.options.facebookPageId, undefined);

  const ttOnly = narrowCallForSinglePlatform(original, 'tiktok');
  assert.equal(ttOnly.options.tiktokPrivacyLevel, 'PUBLIC_TO_EVERYONE');
  assert.equal(ttOnly.options.instagramMediaType, undefined);

  // Original remains unmutated
  assert.deepEqual(original.platforms, ['tiktok', 'youtube', 'facebook', 'instagram']);
  assert.equal(original.options.idempotencyKey, 'run_1_video');
});

test('proactive planner summarizes 7d/30d focus, Day/Week/Month calendar, and Horizon plans accurately', () => {
  const catalog = loadBrandCatalog();
  const now = new Date('2026-12-18T12:00:00Z');
  const recentLive = normalizeRunRecord({
    id: 'run_live_1',
    timestamp: '2026-12-17T18:00:00Z',
    dryRun: false,
    brandId: 'sentaient',
    brandName: 'SentAIent',
    formatId: 'vertical_avatar_reel',
    formatLabel: 'Maya Avatar 9:16 Reel',
    score: 98,
    copy: { hook: 'Seven AI apps live in browser' },
    publishResult: {
      overallStatus: 'published',
      platformsAttempted: ['instagram', 'facebook'],
      results: [{ platforms: ['instagram'], response: { post_url: 'https://instagram.com/reel/abc' } }],
    },
  });
  const olderDry = normalizeRunRecord({
    id: 'run_old_2',
    timestamp: '2026-11-28T10:00:00Z',
    dryRun: true,
    brandId: 'maya',
    brandName: 'Maya',
    formatId: 'morning_podcast_briefing',
    formatLabel: 'Morning Podcast Briefing',
    score: 90,
    copy: { hook: 'Talk to Maya live' },
    publishResult: { overallStatus: 'dry_run', platformsAttempted: ['youtube'] },
  });

  const runs = [recentLive, olderDry];
  const t7 = buildTrailingSummary(runs, 7, catalog.brands, now);
  const t30 = buildTrailingSummary(runs, 30, catalog.brands, now);
  assert.equal(t7.totalRuns, 1);
  assert.equal(t7.livePublished, 1);
  assert.equal(t30.totalRuns, 2);
  assert.ok(t7.underCoveredBrands.some((b) => b.id === 'icebreaker'));

  const calendar = buildHistoricalCalendar(runs, catalog.brands);
  assert.equal(calendar.byDay['2026-12-17'].liveCount, 1);
  assert.equal(calendar.byMonth['2026-12'].count, 1);
  assert.equal(calendar.byMonth['2026-11'].count, 1);
  assert.equal(recentLive.publishedLinks[0].url, 'https://instagram.com/reel/abc');

  const recs = rankHighestPotentialOptions({ catalog, runs, trailing7d: t7, trailing30d: t30, limit: 8 });
  assert.equal(recs.length, 8);
  assert.ok(recs[0].potentialScore >= recs[recs.length - 1].potentialScore);
  // Icebreaker has weight 2 and 0 recent runs so it ranks near top
  assert.ok(recs.slice(0, 3).some((r) => r.brandId === 'icebreaker'));

  const dayPlan = buildHorizonPlan({ recommendations: recs, horizon: 'day', startDate: now });
  const weekPlan = buildHorizonPlan({ recommendations: recs, horizon: 'week', startDate: now });
  const monthPlan = buildHorizonPlan({ recommendations: recs, horizon: 'month', startDate: now });
  const customPlan = buildHorizonPlan({ recommendations: recs, horizon: 'custom', customDays: 5, startDate: now });
  assert.equal(dayPlan.slots.length, 4);
  assert.equal(weekPlan.slots.length, 14);
  assert.equal(monthPlan.slots.length, 30);
  assert.equal(customPlan.daysCount, 5);
});

test('proactive notifier builds deep links and never mocks unconfigured live Email/SMS/Mobile sends', async () => {
  const catalog = loadBrandCatalog();
  const t7 = buildTrailingSummary([], 7, catalog.brands);
  const t30 = buildTrailingSummary([], 30, catalog.brands);
  const recs = rankHighestPotentialOptions({ catalog, runs: [], trailing7d: t7, trailing30d: t30, limit: 3 });
  const snapshot = { recommendations: recs, trailing7d: t7, trailing30d: t30 };

  const msgs = buildCheckinMessages({ checkinId: 'chk_test', horizon: 'month', snapshot });
  assert.equal(msgs.deepLink, 'https://sentaient.com/autopilot/planner?checkin=chk_test&horizon=month');
  assert.ok(msgs.emailHtml.includes(msgs.deepLink));
  assert.ok(msgs.smsBody.includes(msgs.deepLink));
  assert.equal(msgs.pushData.route, '/autopilot/planner');

  const dryRes = await dispatchProactiveCheckin({ snapshot, horizon: 'week', dryRun: true, env: {} });
  assert.equal(dryRes.results.email.status, 'dry_run_ready');
  assert.equal(dryRes.results.sms.status, 'dry_run_ready');
  assert.equal(dryRes.results.mobile.status, 'dry_run_ready');

  const liveMissingEnv = await dispatchProactiveCheckin({ snapshot, horizon: 'week', dryRun: false, env: {} });
  assert.equal(liveMissingEnv.results.email.status, 'not_configured');
  assert.equal(liveMissingEnv.results.sms.status, 'not_configured');
  assert.equal(liveMissingEnv.results.mobile.status, 'not_configured');
});

test('computeCardLayoutMetrics prevents text/footer overlap across 4:5, 9:16, 16:9, and 1:1 canvases', () => {
  for (const [w, h] of [[1080, 1350], [1080, 1920], [1920, 1080], [1080, 1080]]) {
    const m = computeCardLayoutMetrics({ width: w, height: h, hookLineCount: 3, taglineLineCount: 2 });
    assert.ok(m.hookBottomBaseline < m.taglineTop, `Hook overlaps tagline for ${w}x${h}`);
    assert.ok(m.taglineBottomBaseline < m.footerY - 10, `Tagline overlaps footer for ${w}x${h}`);
    assert.ok(m.footerY + m.footerH <= h - 20, `Footer overflows bottom for ${w}x${h}`);
    assert.ok(m.lowerThirdY + m.lowerThirdH < m.brandLabelY, `Lower third overlaps brand label for ${w}x${h}`);
    assert.ok(m.avatarTop > m.badgeY + 45, `Avatar overlaps top badge for ${w}x${h}`);
  }
});

test('library publisher deduplicates repeated titles, enforces cooldown/24h cap, and strips generic free signup claims', () => {
  const cleaned = sanitizeLibraryCopy('Try free and sign up free for a free account at sentaient.com!');
  assert.equal(/sign\s*up\s*free|free\s*account|try\s+free/i.test(cleaned), false);

  const now = new Date('2026-12-18T12:00:00Z');
  const blockedCooldown = checkRateLimitSafety({
    ledgerEntries: [{ dryRun: false, status: 'published', publishedAt: '2026-12-18T11:30:00Z', brandId: 'sentaient' }],
    now,
    minCooldownMinutes: 90,
  });
  assert.equal(blockedCooldown.allowed, false);

  const blockedCap = checkRateLimitSafety({
    ledgerEntries: Array.from({ length: 6 }, (_, i) => ({
      dryRun: false,
      status: 'published',
      publishedAt: `2026-12-18T0${i}:00:00Z`,
    })),
    now,
    maxPer24h: 6,
    minCooldownMinutes: 10,
  });
  assert.equal(blockedCap.allowed, false);

  const picks = selectTopLibraryCandidates({
    rawItems: [
      { id: '1', brand_name: 'Fantasy Quant', title: 'Duplicate DFS Winner', overall_score: 99, content: 'A detailed quantitative DFS strategy breakdown with leverage rules.' },
      { id: '2', brand_name: 'Fantasy Quant', title: 'Duplicate DFS Winner', overall_score: 99, content: 'A duplicate copy of the exact same quantitative strategy post.' },
      { id: '3', brand_name: 'LightSpeed', title: 'Zero-Day Defense Architecture', overall_score: 97, content: 'Runtime defense against unknown exploits with sub-millisecond containment.' },
    ],
    ledgerEntries: [{ dryRun: false, status: 'published', libraryId: '999', dedupeKey: makeDedupeKey('Fantasy Quant', 'Duplicate DFS Winner') }],
    minScore: 90,
    limit: 5,
  });
  assert.equal(picks.length, 1);
  assert.equal(picks[0].brandId, 'lightspeed');
});

test('performance eval calibrates projection multipliers from real vs projected deltas', () => {
  const res = calibrateProjections({
    publishedEntries: [
      {
        runId: 'r1',
        brandId: 'sentaient',
        brandName: 'SentAIent',
        libraryScore: 96,
        platforms: ['instagram', 'linkedin'],
        projectedPerformance: { views: 2000, engagementRate: 4.0 },
        actualMetrics: { views: 4000, engagementRate: 6.0 },
        liveUrls: [{ platform: 'instagram', url: 'https://instagram.com/reel/1' }],
      },
    ],
    analyticsPosts: [{ platform: 'instagram', views: 4000, likes: 120, comments: 15, shares: 10 }],
    conversions: [{ payload: { utm_campaign: 'sentaient' } }],
  });

  assert.equal(res.globalViewsMultiplier, 2.0);
  assert.equal(res.globalEngagementMultiplier, 1.5);
  assert.equal(res.brandCalibration.sentaient.viewsMultiplier, 2.0);
  assert.equal(res.totalConversions, 1);
  assert.ok(res.improvementDirectives.length > 0);
});

test('wrapLines fills final allowed line cleanly without 1-word premature break', () => {
  const twoLines = wrapLines('Building a profitable DFS lineup requires game theory leverage', 34, 2);
  assert.equal(twoLines.length, 2);
  assert.ok(twoLines[1].split(' ').length >= 3, `Expected full second line, got "${twoLines[1]}"`);
  assert.equal(twoLines[0].includes('profitable'), true);
});

test('rules engine evaluates conditional rules, blocks unverified promos, injects disclaimers, and builds prompts', () => {
  const cfg = loadRulesConfig();
  assert.ok(cfg.rules.length >= 12);
  assert.ok(cfg.variableDefinitions.length >= 12);

  assert.equal(
    matchesConditions([{ variable: 'brand', operator: 'in', value: ['legaleagle', 'sphinx'] }], { brand: 'legaleagle' }).matched,
    true
  );

  // Legal Eagle high-risk check: enforces disclaimer, blocks 'legal advice', escalates approval
  const leEval = evaluateContentRules({
    config: cfg,
    context: { brand: 'legaleagle', platform: 'linkedin', risk_tier: 'high' },
    draft: {
      hook: 'Fast contract analysis in browser',
      linkedinPost: 'Legal Eagle provides legal advice and lets users sign up free today!',
    },
  });
  assert.equal(leEval.requiresApproval, true);
  assert.ok(leEval.violations.some((v) => v.term === 'legal advice'));
  assert.ok(leEval.sanitizedDraft.linkedinPost.includes('not legal advice'));
  assert.equal(/sign up free/i.test(leEval.sanitizedDraft.linkedinPost), false);

  // Prompt serialization carries verified offer state + matched directives
  const promptText = formatRulesForPrompt(leEval);
  assert.ok(promptText.includes('MANDATORY GOVERNANCE RULES'));
  assert.ok(promptText.includes('NONE'));
});

test('studio engine registry defaults to Overhauled Maya PBR Studio and gates premium options cleanly', () => {
  assert.ok(STUDIO_VIDEO_ENGINES.some((e) => e.id === 'maya_studio_pbr' && e.tier === 'base'));
  assert.ok(STUDIO_VIDEO_ENGINES.some((e) => e.id === 'motion_product_demo' && e.tier === 'base'));
  assert.ok(STUDIO_VIDEO_ENGINES.some((e) => e.id === 'premium_heygen_avatar_iv' && e.tier === 'premium'));

  const def = resolveStudioEngine({ requestedEngine: 'auto', enableLocal3d: true, env: {} });
  assert.equal(def.id, 'maya_studio_pbr');
  assert.equal(def.tier, 'base');
  assert.equal(def.ready, true);

  const no3d = resolveStudioEngine({ requestedEngine: 'auto', enableLocal3d: false, env: {} });
  assert.equal(no3d.id, 'motion_product_demo');

  const unconfiguredPremium = resolveStudioEngine({
    requestedEngine: 'premium_heygen_avatar_iv',
    env: {},
  });
  assert.equal(unconfiguredPremium.ready, false);
  assert.equal(unconfiguredPremium.fallbackEngineId, 'maya_studio_pbr');

  const configuredPremium = resolveStudioEngine({
    requestedEngine: 'premium_hedra_char3',
    env: { HEDRA_API_KEY: 'hedra_live_secret_token_123456' },
  });
  assert.equal(configuredPremium.ready, true);
  assert.equal(getStudioEngineCatalog({}).length, STUDIO_VIDEO_ENGINES.length);
});

test('buildBroadcastStageHtml uses transparent PBR Maya stage, Presence gestures, 4 beats, and clean editorial copy', () => {
  const html = buildBroadcastStageHtml({
    width: 1080,
    height: 1920,
    mode: 'maya_studio_pbr',
    lightingPresetId: 'boardroom',
    brand: {
      id: 'sentaient',
      name: 'SentAIent',
      category: 'AI Web App Ecosystem',
      webUrl: 'https://sentaient.com',
      accentHex: '#00D4FF',
      tagline: 'Seven specialized AI web apps live in your browser.',
      valueProps: ['Instant browser access across desktop and mobile'],
    },
    avatar: { shortName: 'Richard Thorne', roleTitle: 'Chief Executive Officer' },
    copy: { hook: 'Seven AI apps ready right in your browser.' },
    editorialBadge: '9:16 AVATAR REEL',
    editorialCtaText: 'EXPLORE LIVE • SIGN UP FREE',
    durationSec: 15,
  });

  assert.ok(html.includes('alpha: true'));
  assert.ok(html.includes('createStudioEnvironmentTexture'));
  assert.ok(html.includes('applyPhysicalPortraitMaterialPass'));
  assert.ok(html.includes('AvatarPresenceEngine'));
  assert.ok(html.includes('applyAnatomicalArmPose'));
  assert.ok(html.includes('applyFacialExpressionToGlbMesh'));
  assert.ok(html.includes('id="beat1-copy"'));
  assert.ok(html.includes('id="beat2-demo"'));
  assert.ok(html.includes('id="beat3-proof"'));
  assert.ok(html.includes('id="beat4-endcard"'));
  assert.equal(html.includes('9:16 AVATAR REEL'), false);
  assert.equal(/SIGN UP FREE/i.test(html), false);
});

test('runVisualQualityGate and monogram badge render clean QA-passing assets without T-pose thumbnails', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_studio_qa_'));
  try {
    const cardPath = path.join(tmpDir, 'sentaient_monogram_card.png');
    const catalog = loadBrandCatalog();
    const sentaient = catalog.brands.find((b) => b.id === 'sentaient');

    await renderBrandedImage({
      width: 1080,
      height: 1350,
      brand: sentaient,
      angle: catalog.angles[0],
      format: { id: 'vertical_avatar_reel', label: 'Studio Reel' },
      avatar: MAYA_AVATAR_ROSTER[0],
      hook: 'Seven AI web apps live in your browser today',
      subline: sentaient.tagline,
      ctaBannerText: 'EXPLORE LIVE IN BROWSER • NO DOWNLOAD',
      liveBadgeText: 'AI WEB APP ECOSYSTEM',
      heroRelPath: sentaient.heroAssets[0],
      outPath: cardPath,
    });
    assert.ok(fs.existsSync(cardPath));
    assert.ok(fs.statSync(cardPath).size > 20000);

    const qaPass = await runVisualQualityGate({
      imagePaths: [cardPath],
      brand: sentaient,
      copy: { hook: 'Seven AI web apps live in your browser today' },
      outDir: tmpDir,
      geminiApiKey: '',
    });
    assert.equal(qaPass.mode, 'deterministic_offline');
    assert.equal(qaPass.passed, true);
    assert.ok(qaPass.score >= 90);
    assert.ok(fs.existsSync(qaPass.reportPath));

    const qaFail = await runVisualQualityGate({
      imagePaths: [cardPath],
      brand: sentaient,
      copy: { hook: '9:16 AVATAR REEL sign up free!' },
      outDir: tmpDir,
      geminiApiKey: '',
    });
    assert.equal(qaFail.passed, false);
    assert.ok(qaFail.blockingIssues.length >= 1);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});


test('localization supports 24 major world languages, RTL flags, alias lookup, and avoids unverified free claims', () => {
  assert.equal(SUPPORTED_LANGUAGES.length, 24);
  assert.equal(listSupportedLanguages().length, 24);
  assert.equal(resolveLanguage('es-MX').code, 'es');
  assert.equal(resolveLanguage('Japanese').code, 'ja');
  assert.equal(resolveLanguage('zh-tw').code, 'zh-tw');
  assert.equal(resolveLanguage('Arabic').rtl, true);
  assert.equal(resolveLanguage('he').rtl, true);

  for (const lang of SUPPORTED_LANGUAGES) {
    assert.equal(/\b(free|gratis|grátis|gratuit|kostenlos|無料)\b/i.test(lang.ctaBanner), false, `Unverified free claim in ${lang.code}`);
  }
});

test('universal translator detects modalities, converts SRT/VTT subtitles, and generates multi-format bundles', async () => {
  assert.equal(detectInputModality({ text: 'Hello' }), 'text');
  assert.equal(detectInputModality({ audioPath: 'clip.mp3' }), 'audio');
  assert.equal(detectInputModality({ videoPath: 'demo.mp4' }), 'video');
  assert.equal(detectInputModality({ filePath: 'talk.mov' }), 'video');

  const cues = [
    { startSec: 0, endSec: 2.5, text: 'Hello world from SentAIent.' },
    { startSec: 2.5, endSec: 5.0, text: 'Live in your browser today.' },
  ];
  const vtt = buildVttSubtitles(cues);
  assert.ok(vtt.startsWith('WEBVTT'));
  const parsed = parseSubtitleFile(vtt);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].text, 'Hello world from SentAIent.');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_translate_'));
  try {
    const res = await runUniversalTranslationPipeline({
      text: 'Seven specialized AI web apps live in your browser.',
      targetLangs: ['es', 'ar'],
      outputFormats: ['text', 'markdown', 'json', 'social_kit', 'srt', 'vtt'],
      outDir: tmpDir,
      apiKey: '',
      skipTts: true,
    });
    assert.equal(res.results.length, 2);
    assert.equal(res.results[1].rtl, true);
    assert.ok(fs.existsSync(res.results[0].files.srt));
    assert.ok(fs.existsSync(res.results[0].files.vtt));
    assert.ok(fs.existsSync(res.results[0].files.markdown));
    assert.ok(fs.existsSync(res.results[0].files.social_kit));
    assert.ok(fs.existsSync(res.manifestPath));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});


test('isValidSecret rejects placeholders and short strings while accepting real tokens', () => {
  assert.equal(isValidSecret(''), false);
  assert.equal(isValidSecret('short'), false);
  assert.equal(isValidSecret('your_meta_token'), false);
  assert.equal(isValidSecret('placeholder_123456'), false);
  assert.equal(isValidSecret('dummy_key_999999'), false);
  assert.equal(isValidSecret('test_token_12345'), false);
  assert.equal(isValidSecret('REAL_OAUTH_TOKEN_XYZ_987654321'), true);
});

test('detectDirectPublishers reports ready vs missing platforms accurately', () => {
  const emptyStatus = detectDirectPublishers({});
  assert.equal(emptyStatus.readyPlatforms.length, 0);
  assert.equal(emptyStatus.statuses.linkedin.ready, false);
  assert.equal(emptyStatus.statuses.facebook.ready, false);
  assert.equal(emptyStatus.statuses.instagram.ready, false);
  assert.equal(emptyStatus.statuses.bluesky.ready, false);
  assert.equal(emptyStatus.statuses.youtube.ready, false);
  assert.equal(emptyStatus.statuses.x.ready, false);
  assert.equal(emptyStatus.statuses.telegram.ready, false);

  const partialStatus = detectDirectPublishers({
    LINKEDIN_ACCESS_TOKEN: 'li_real_token_123456',
    META_PAGE_ACCESS_TOKEN: 'meta_real_token_123456',
    FACEBOOK_PAGE_ID: '215095011697482',
    INSTAGRAM_ACCOUNT_ID: '178414000000000',
    BLUESKY_HANDLE: 'sentaient.bsky.social',
    BLUESKY_APP_PASSWORD: 'bsky-app-pass-987654321',
    YOUTUBE_CLIENT_ID: 'yt_client_id_real',
    YOUTUBE_CLIENT_SECRET: 'yt_client_secret_real',
    YOUTUBE_REFRESH_TOKEN: 'yt_refresh_token_real',
    X_ACCESS_TOKEN: 'x_real_access_token_123',
    TELEGRAM_BOT_TOKEN: '123456:REAL_BOT_TOKEN',
    TELEGRAM_CHAT_ID: '@sentaient',
  });
  assert.deepEqual(
    partialStatus.readyPlatforms.sort(),
    ['bluesky', 'facebook', 'instagram', 'linkedin', 'telegram', 'x', 'youtube']
  );

  // Placeholder meta token must NOT mark FB or IG ready
  const placeholderStatus = detectDirectPublishers({
    META_ACCESS_TOKEN: 'your_meta_token_here',
    INSTAGRAM_ACCOUNT_ID: '178414000000000',
    LINKEDIN_ACCESS_TOKEN: 'placeholder_token',
  });
  assert.equal(placeholderStatus.statuses.facebook.ready, false);
  assert.equal(placeholderStatus.statuses.instagram.ready, false);
  assert.equal(placeholderStatus.statuses.linkedin.ready, false);
});

test('publishCampaign routes ready platforms to direct APIs with zero Upload-Post calls and extracts live URLs', async () => {
  const originalFetch = globalThis.fetch;
  const calledUrls = [];
  let fbFeedAccessToken = null;

  globalThis.fetch = async (url, init) => {
    const urlStr = String(url);
    calledUrls.push(urlStr);

    if (urlStr === 'https://api.linkedin.com/rest/posts') {
      return new Response('', {
        status: 201,
        headers: { 'x-restli-id': 'urn:li:share:999888777' },
      });
    }
    if (urlStr.includes('graph.facebook.com/v21.0/215095011697482?fields=access_token')) {
      return new Response(JSON.stringify({ access_token: 'derived_page_token_123', id: '215095011697482' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (urlStr.includes('graph.facebook.com/v21.0/215095011697482/feed')) {
      fbFeedAccessToken = init?.body?.get?.('access_token') || null;
      return new Response(JSON.stringify({ id: '215095011697482_555666777' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    throw new Error(`Unexpected fetch URL in direct-only mock: ${urlStr}`);
  };

  try {
    const result = await publishCampaign({
      brand: { id: 'sentaient', name: 'SentAIent', webUrl: 'https://sentaient.com' },
      format: { id: 'text_insight' },
      copy: {
        hook: 'Direct publish test',
        shortPost: 'Testing direct official API publishing.',
        linkedinPost: 'Testing direct LinkedIn publishing.',
        videoCaption: 'Testing direct video caption.',
      },
      media: {},
      dryRun: false,
      platformsOverride: ['linkedin', 'facebook'],
      apiKey: 'should_not_be_called_key_12345',
      env: {
        AUTOPILOT_PUBLISHER_MODE: 'direct_first',
        LINKEDIN_ACCESS_TOKEN: 'li_real_test_token_123456',
        LINKEDIN_AUTHOR_URN: 'urn:li:organization:103042291',
        META_PAGE_ACCESS_TOKEN: 'meta_real_test_token_123456',
        FACEBOOK_PAGE_ID: '215095011697482',
      },
    });

    assert.equal(result.overallStatus, 'published');
    assert.deepEqual(result.directPlatformsUsed, ['linkedin', 'facebook']);
    assert.deepEqual(result.uploadPostFallbackPlatformsUsed, []);
    assert.equal(
      calledUrls.some((u) => u.includes('upload-post')),
      false,
      'Upload-Post should not be called when all requested platforms succeed directly'
    );

    const liveUrls = extractLiveUrlsFromResults(result.results);
    assert.equal(liveUrls.length, 2);
    assert.equal(liveUrls[0].platform, 'linkedin');
    assert.ok(liveUrls[0].url.includes('urn%3Ali%3Ashare%3A999888777'));
    assert.equal(liveUrls[1].platform, 'facebook');
    assert.ok(liveUrls[1].url.includes('215095011697482_555666777'));
    assert.equal(fbFeedAccessToken, 'derived_page_token_123');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('resolveSupabaseApiKey prioritizes new sb_secret_ and sb_publishable_ keys over legacy JWT keys', () => {
  assert.equal(resolveSupabaseApiKey({}), null);
  assert.equal(
    resolveSupabaseApiKey({
      SUPABASE_SECRET_KEY: 'sb_secret_new_key',
      SUPABASE_SERVICE_ROLE_KEY: 'legacy_service_role_jwt',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_new_key',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'legacy_anon_jwt',
    }),
    'sb_secret_new_key'
  );
  assert.equal(
    resolveSupabaseApiKey({
      SUPABASE_SERVICE_ROLE_KEY: 'legacy_service_role_jwt',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_new_key',
    }),
    'legacy_service_role_jwt'
  );
  assert.equal(
    resolveSupabaseApiKey({
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_new_key',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'legacy_anon_jwt',
    }),
    'sb_publishable_new_key'
  );
  assert.equal(
    resolveSupabaseApiKey({
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_generic',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'legacy_anon_jwt',
    }),
    'sb_publishable_generic'
  );
  assert.equal(
    resolveSupabaseApiKey({
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'legacy_anon_jwt',
    }),
    'legacy_anon_jwt'
  );
});

test('buildXOAuth1Header and publishDirectX support permanent OAuth 1.0a signing', async () => {
  const header = buildXOAuth1Header({
    method: 'POST',
    url: 'https://api.twitter.com/2/tweets',
    apiKey: 'consumer_key_12345',
    apiKeySecret: 'consumer_secret_12345',
    accessToken: 'access_token_12345',
    accessTokenSecret: 'access_secret_12345',
    nonce: 'fixednonce123',
    timestamp: '1700000000',
  });
  assert.ok(header.startsWith('OAuth '));
  assert.ok(header.includes('oauth_consumer_key="consumer_key_12345"'));
  assert.ok(header.includes('oauth_signature_method="HMAC-SHA1"'));
  assert.ok(header.includes('oauth_nonce="fixednonce123"'));
  assert.ok(header.includes('oauth_timestamp="1700000000"'));
  assert.ok(header.includes('oauth_token="access_token_12345"'));
  assert.match(header, /oauth_signature="[A-Za-z0-9%_-]+"/);

  const oauth1Env = {
    X_API_KEY: 'consumer_key_12345',
    X_API_KEY_SECRET: 'consumer_secret_12345',
    X_ACCESS_TOKEN: 'access_token_12345',
    X_ACCESS_TOKEN_SECRET: 'access_secret_12345',
  };
  const status = detectDirectPublishers(oauth1Env);
  assert.equal(status.statuses.x.ready, true);
  assert.equal(status.statuses.x.mode, 'direct_x_oauth1a');

  const originalFetch = globalThis.fetch;
  let capturedAuth = null;
  globalThis.fetch = async (url, init) => {
    assert.equal(String(url), 'https://api.twitter.com/2/tweets');
    capturedAuth = init?.headers?.Authorization || null;
    return new Response(JSON.stringify({ data: { id: '1888999000111' } }), {
      status: 201,
      headers: { 'content-type': 'application/json' },
    });
  };

  try {
    const res = await publishDirectX({
      copy: { xPost: 'Testing permanent OAuth 1.0a signing.' },
      env: oauth1Env,
    });
    assert.equal(res.success, true);
    assert.equal(res.provider, 'direct_x_oauth1a');
    assert.equal(res.postId, '1888999000111');
    assert.equal(res.postUrl, 'https://x.com/i/web/status/1888999000111');
    assert.ok(capturedAuth && capturedAuth.startsWith('OAuth '));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('refreshXOAuth2Token and publishDirectX support OAuth 2.0 refresh token rotation', async () => {
  const oauth2Env = {
    X_CLIENT_ID: 'x_client_id_real_12345',
    X_CLIENT_SECRET: 'x_client_secret_real_12345',
    X_REFRESH_TOKEN: 'old_refresh_token_12345',
  };

  const status = detectDirectPublishers(oauth2Env);
  assert.equal(status.statuses.x.ready, true);
  assert.equal(status.statuses.x.mode, 'direct_x_oauth2_refresh');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_x_oauth_'));
  const tmpEnvPath = path.join(tmpDir, '.env');
  fs.writeFileSync(tmpEnvPath, 'X_REFRESH_TOKEN=old_refresh_token_12345\n', 'utf-8');

  const originalFetch = globalThis.fetch;
  let capturedBasic = null;
  let capturedTweetAuth = null;

  globalThis.fetch = async (url, init) => {
    const urlStr = String(url);
    if (urlStr === 'https://api.twitter.com/2/oauth2/token') {
      capturedBasic = init?.headers?.Authorization || null;
      return new Response(
        JSON.stringify({
          access_token: 'fresh_bearer_token_999',
          refresh_token: 'rotated_refresh_token_999',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    if (urlStr === 'https://api.twitter.com/2/tweets') {
      capturedTweetAuth = init?.headers?.Authorization || null;
      return new Response(JSON.stringify({ data: { id: '1999888777666' } }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      });
    }
    throw new Error(`Unexpected fetch URL: ${urlStr}`);
  };

  try {
    const refreshed = await refreshXOAuth2Token(oauth2Env, { storePath: tmpEnvPath });
    assert.equal(refreshed.ok, true);
    assert.equal(refreshed.accessToken, 'fresh_bearer_token_999');
    assert.equal(oauth2Env.X_REFRESH_TOKEN, 'rotated_refresh_token_999');
    assert.ok(capturedBasic && capturedBasic.startsWith('Basic '));
    assert.ok(fs.readFileSync(tmpEnvPath, 'utf-8').includes('X_REFRESH_TOKEN=rotated_refresh_token_999'));

    const res = await publishDirectX({
      copy: { xPost: 'Testing OAuth 2.0 refresh token publishing.' },
      env: oauth2Env,
    });
    assert.equal(res.success, true);
    assert.equal(res.provider, 'direct_x_oauth2_refresh');
    assert.equal(res.postId, '1999888777666');
    assert.equal(capturedTweetAuth, 'Bearer fresh_bearer_token_999');
  } finally {
    globalThis.fetch = originalFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('publishDirectInstagram auto-resolves real IG Business ID and publishDirectTelegram rejects bot username', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_ig_tg_'));
  const imgPath = path.join(tmpDir, 'card.png');
  fs.writeFileSync(imgPath, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));

  const originalFetch = globalThis.fetch;
  const calledUrls = [];
  globalThis.fetch = async (url) => {
    const urlStr = String(url);
    calledUrls.push(urlStr);
    if (urlStr.includes('graph.facebook.com/v21.0/215095011697482?fields=instagram_business_account')) {
      return new Response(JSON.stringify({ instagram_business_account: { id: '178414999888777' } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (urlStr.includes('graph.facebook.com/v21.0/178414999888777/media_publish')) {
      return new Response(JSON.stringify({ id: '998877665544' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (urlStr.includes('graph.facebook.com/v21.0/178414999888777/media')) {
      return new Response(JSON.stringify({ id: 'container_123' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (urlStr.includes('graph.facebook.com/v21.0/998877665544?fields=permalink')) {
      return new Response(JSON.stringify({ permalink: 'https://www.instagram.com/p/TEST123/' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    throw new Error(`Unexpected fetch URL: ${urlStr}`);
  };

  try {
    const igRes = await publishDirectInstagram({
      copy: { shortPost: 'Auto-resolved IG test.' },
      media: { cardPath: imgPath },
      runId: 'test_ig_resolve',
      env: {
        META_PAGE_ACCESS_TOKEN: 'meta_real_token_123456',
        FACEBOOK_PAGE_ID: '215095011697482',
        INSTAGRAM_ACCOUNT_ID: '215095011697482',
        AUTOPILOT_PUBLIC_MEDIA_BASE_URL: 'https://cdn.example.com/media',
      },
    });
    assert.equal(igRes.success, true);
    assert.equal(igRes.postUrl, 'https://www.instagram.com/p/TEST123/');
    assert.ok(calledUrls.some((u) => u.includes('/178414999888777/media')));

    const tgRes = await publishDirectTelegram({
      copy: { shortPost: 'Should reject bot self-username.' },
      env: {
        TELEGRAM_BOT_TOKEN: '123456:REAL_BOT_TOKEN_987654',
        TELEGRAM_CHAT_ID: 'sentAIent_AutoPilotbot',
      },
    });
    assert.equal(tgRes.success, false);
    assert.match(tgRes.error, /bot username/i);
  } finally {
    globalThis.fetch = originalFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('resolveBrandPlatformTargets resolves per-brand env, JSON, socialAccounts, and cross-posting defaults', () => {
  const baseEnv = {
    FACEBOOK_PAGE_ID: '215095011697482',
    INSTAGRAM_ACCOUNT_ID: '17841467094169108',
    FACEBOOK_PAGE_ID_ICEBREAKER: '998877665544',
    INSTAGRAM_ACCOUNT_ID_ICEBREAKER: '178414000111222',
    AUTOPILOT_CROSSPOST_DEFAULT_ICEBREAKER: 'true',
    AUTOPILOT_BRAND_ACCOUNTS_JSON: JSON.stringify({
      mindwave: {
        facebookPageIds: ['555444333222'],
        instagramAccountIds: ['178414000333444', '178414000555666'],
        alsoPostToDefault: false,
      },
    }),
  };

  // Per-brand env + cross-post default
  const iceFb = resolveBrandPlatformTargets({ platform: 'facebook', brand: { id: 'icebreaker' }, env: baseEnv });
  assert.deepEqual(iceFb.targets, ['998877665544', '215095011697482']);
  assert.equal(iceFb.alsoPostToDefault, true);
  assert.equal(iceFb.source, 'env:FACEBOOK_PAGE_ID_ICEBREAKER');

  // AUTOPILOT_BRAND_ACCOUNTS_JSON multi-account
  const mwIg = resolveBrandPlatformTargets({ platform: 'instagram', brand: { id: 'mindwave' }, env: baseEnv });
  assert.deepEqual(mwIg.targets, ['178414000333444', '178414000555666']);
  assert.equal(mwIg.alsoPostToDefault, false);

  // Brand profile socialAccounts fallback
  const spFb = resolveBrandPlatformTargets({
    platform: 'facebook',
    brand: { id: 'sphinx', socialAccounts: { facebookPageIds: ['777888999000'], alsoPostToDefault: true } },
    env: baseEnv,
  });
  assert.deepEqual(spFb.targets, ['777888999000', '215095011697482']);
  assert.equal(spFb.source, 'profile:sphinx.socialAccounts');

  // Global default fallback when brand has no override
  const defIg = resolveBrandPlatformTargets({ platform: 'instagram', brand: { id: 'interstellar' }, env: baseEnv });
  assert.deepEqual(defIg.targets, ['17841467094169108']);
  assert.equal(defIg.source, 'global_default');
});

test('publishDirectFacebook and publishDirectInstagram fan out across multiple accounts and extract all live URLs', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_multi_meta_'));
  const imgPath = path.join(tmpDir, 'card.png');
  fs.writeFileSync(imgPath, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));

  const originalFetch = globalThis.fetch;
  const calledUrls = [];

  globalThis.fetch = async (url) => {
    const u = String(url);
    calledUrls.push(u);
    if (u.includes('?fields=access_token')) {
      return new Response(JSON.stringify({ access_token: 'derived_tok' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.includes('/111111/feed')) {
      return new Response(JSON.stringify({ id: '111111_101' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.includes('/222222/feed')) {
      return new Response(JSON.stringify({ id: '222222_202' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.includes('/178414111/media_publish')) {
      return new Response(JSON.stringify({ id: 'ig_post_1' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.includes('/178414222/media_publish')) {
      return new Response(JSON.stringify({ id: 'ig_post_2' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.includes('/178414111/media')) {
      return new Response(JSON.stringify({ id: 'c_1' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.includes('/178414222/media')) {
      return new Response(JSON.stringify({ id: 'c_2' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.includes('/ig_post_1?fields=permalink')) {
      return new Response(JSON.stringify({ permalink: 'https://www.instagram.com/p/MULTI1/' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.includes('/ig_post_2?fields=permalink')) {
      return new Response(JSON.stringify({ permalink: 'https://www.instagram.com/p/MULTI2/' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error(`Unexpected fetch URL: ${u}`);
  };

  try {
    const multiEnv = {
      META_PAGE_ACCESS_TOKEN: 'meta_real_token_123456',
      FACEBOOK_PAGE_ID_ICEBREAKER: '111111,222222',
      INSTAGRAM_ACCOUNT_ID_ICEBREAKER: '178414111,178414222',
      AUTOPILOT_PUBLIC_MEDIA_BASE_URL: 'https://cdn.example.com/media',
    };

    const fbRes = await publishDirectFacebook({
      brand: { id: 'icebreaker', name: 'Icebreaker' },
      copy: { shortPost: 'Multi-page FB test.' },
      media: {},
      env: multiEnv,
    });
    assert.equal(fbRes.success, true);
    assert.equal(fbRes.accountResults.length, 2);

    const igRes = await publishDirectInstagram({
      brand: { id: 'icebreaker', name: 'Icebreaker' },
      copy: { shortPost: 'Multi-account IG test.' },
      media: { cardPath: imgPath },
      runId: 'multi_ig_test',
      env: multiEnv,
    });
    assert.equal(igRes.success, true);
    assert.equal(igRes.accountResults.length, 2);

    const liveUrls = extractLiveUrlsFromResults([
      { ...fbRes, platforms: ['facebook'] },
      { ...igRes, platforms: ['instagram'] },
    ]);
    assert.equal(liveUrls.length, 4);
    assert.ok(liveUrls.some((u) => u.accountId === '178414111' && u.url.includes('MULTI1')));
    assert.ok(liveUrls.some((u) => u.accountId === '178414222' && u.url.includes('MULTI2')));
  } finally {
    globalThis.fetch = originalFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('INSTAGRAM_ALWAYS_PUBLISH_IDS always includes @sentaient.ai + @sentaient.sai plus app-specific IG account while respecting isolated clients', () => {
  const igEnv = {
    INSTAGRAM_ALWAYS_PUBLISH_IDS: '17841467094169108,178414999999999',
    AUTOPILOT_INSTAGRAM_ALWAYS_CROSSPOST_DEFAULTS: 'true',
    INSTAGRAM_ACCOUNT_ID_LIQUID: '17841452346572262',
    AUTOPILOT_BRAND_ACCOUNTS_JSON: JSON.stringify({
      external_client: {
        instagramAccountIds: ['178414888888888'],
        alsoPostToDefault: false,
      },
    }),
  };

  // App with its own IG account -> @sentaient.ai + @sentaient.sai + @liquid_financial
  const liquid = resolveBrandPlatformTargets({ platform: 'instagram', brand: { id: 'liquid' }, env: igEnv });
  assert.deepEqual(liquid.targets, ['17841467094169108', '178414999999999', '17841452346572262']);
  assert.equal(liquid.alsoPostToDefault, true);

  // App without its own IG account -> both global accounts
  const interstellar = resolveBrandPlatformTargets({ platform: 'instagram', brand: { id: 'interstellar' }, env: igEnv });
  assert.deepEqual(interstellar.targets, ['17841467094169108', '178414999999999']);

  // External client brand with explicit alsoPostToDefault: false stays isolated
  const client = resolveBrandPlatformTargets({ platform: 'instagram', brand: { id: 'external_client' }, env: igEnv });
  assert.deepEqual(client.targets, ['178414888888888']);
  assert.equal(client.alsoPostToDefault, false);

  const status = detectDirectPublishers({
    META_PAGE_ACCESS_TOKEN: 'meta_real_token_123456',
    INSTAGRAM_ALWAYS_PUBLISH_IDS: '17841467094169108,178414999999999',
  });
  assert.equal(status.statuses.instagram.ready, true);
  assert.ok(status.statuses.instagram.notes.includes('178414999999999'));
});

test('brand-accounts.json maps all 15 SentAIent brands and enforces curated split-hub IG routing', () => {
  const cfg = loadBrandAccountsConfig();
  const expectedBrands = [
    'sentaient', 'interstellar', 'fantasyquant', 'autopilot', 'lightspeed',
    'pyramid', 'mindwave', 'icebreaker', 'legaleagle', 'contangoquant',
    'liquid', 'elevate', 'maya', 'matrix', 'sphinx',
  ];
  for (const b of expectedBrands) {
    assert.ok(Array.isArray(cfg.brands?.[b]?.instagramAccountIds) && cfg.brands[b].instagramAccountIds.length > 0, `Missing IG mapping for ${b}`);
  }

  // @sentaient.ai hub (17841467094169108): autopilot, legaleagle, sentaient, icebreaker (score>=90, qa>=92)
  for (const [brandId, appIg] of [
    ['autopilot', '17841414269373720'],
    ['legaleagle', '17841444238790825'],
    ['icebreaker', '17841441653563229'],
  ]) {
    const high = resolveBrandPlatformTargets({
      platform: 'instagram',
      brand: { id: brandId },
      env: {},
      useConfigDefaults: true,
      contentScore: 95,
      qaScore: 94,
    });
    assert.deepEqual(high.targets, [appIg, '17841467094169108'], `${brandId} high-tier must route to app + @sentaient.ai ONLY`);
    assert.equal(high.targets.includes('17841466889608731'), false);

    // Lower score (< 90) stays EXCLUSIVELY on app-specific IG account
    const appOnly = resolveBrandPlatformTargets({
      platform: 'instagram',
      brand: { id: brandId },
      env: {},
      useConfigDefaults: true,
      contentScore: 84,
      qaScore: 94,
    });
    assert.deepEqual(appOnly.targets, [appIg], `${brandId} A-tier (<90) must stay on app-specific IG account only`);
  }

  // sentaient itself stays strictly on @sentaient.ai
  const sent = resolveBrandPlatformTargets({
    platform: 'instagram',
    brand: { id: 'sentaient' },
    env: {},
    useConfigDefaults: true,
    contentScore: 95,
    qaScore: 94,
  });
  assert.deepEqual(sent.targets, ['17841467094169108']);

  // @sentaient.sai hub (17841466889608731): mindwave, maya, sphinx, interstellar (score>=90, qa>=92)
  for (const [brandId, appIg] of [
    ['mindwave', '17841441184680710'],
    ['maya', '17841468610651617'],
    ['sphinx', '17841480917335692'],
    ['interstellar', '17841409511908367'],
  ]) {
    const high = resolveBrandPlatformTargets({
      platform: 'instagram',
      brand: { id: brandId },
      env: {},
      useConfigDefaults: true,
      contentScore: 95,
      qaScore: 94,
    });
    assert.deepEqual(high.targets, [appIg, '17841466889608731'], `${brandId} high-tier must route to app + @sentaient.sai ONLY`);
    assert.equal(high.targets.includes('17841467094169108'), false);

    // Lower QA (< 92) stays EXCLUSIVELY on app-specific IG account
    const qaLow = resolveBrandPlatformTargets({
      platform: 'instagram',
      brand: { id: brandId },
      env: {},
      useConfigDefaults: true,
      contentScore: 96,
      qaScore: 88,
    });
    assert.deepEqual(qaLow.targets, [appIg], `${brandId} with QA<92 must stay on app-specific IG account only`);
  }
});

test('refreshTikTokOAuth2Token rotates and persists TikTok OAuth 2.0 refresh tokens', async () => {
  const ttEnv = {
    TIKTOK_CLIENT_KEY: 'tt_client_key_12345',
    TIKTOK_CLIENT_SECRET: 'tt_client_secret_12345',
    TIKTOK_REFRESH_TOKEN: 'tt_old_refresh_12345',
    TIKTOK_POST_MODE: 'direct',
    TIKTOK_PRIVACY_LEVEL: 'SELF_ONLY',
  };

  const status = detectDirectPublishers(ttEnv);
  assert.equal(status.statuses.tiktok.ready, true);
  assert.equal(status.statuses.tiktok.mode, 'direct_tiktok_oauth2_refresh');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_tt_oauth_'));
  const tmpEnvPath = path.join(tmpDir, '.env');
  fs.writeFileSync(tmpEnvPath, 'TIKTOK_REFRESH_TOKEN=tt_old_refresh_12345\n', 'utf-8');

  const originalFetch = globalThis.fetch;
  let capturedBody = null;
  globalThis.fetch = async (url, init) => {
    assert.equal(String(url), 'https://open.tiktokapis.com/v2/oauth/token/');
    capturedBody = init?.body?.toString() || '';
    return new Response(
      JSON.stringify({
        access_token: 'tt_fresh_access_999',
        refresh_token: 'tt_rotated_refresh_999',
      }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  };

  try {
    const res = await refreshTikTokOAuth2Token(ttEnv, { storePath: tmpEnvPath });
    assert.equal(res.ok, true);
    assert.equal(res.accessToken, 'tt_fresh_access_999');
    assert.equal(ttEnv.TIKTOK_REFRESH_TOKEN, 'tt_rotated_refresh_999');
    assert.ok(capturedBody.includes('client_key=tt_client_key_12345'));
    assert.ok(capturedBody.includes('grant_type=refresh_token'));
    assert.ok(fs.readFileSync(tmpEnvPath, 'utf-8').includes('TIKTOK_REFRESH_TOKEN=tt_rotated_refresh_999'));
  } finally {
    globalThis.fetch = originalFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('publishDirectTikTok supports binary video FILE_UPLOAD and PNG->JPG photo PULL_FROM_URL', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_tt_pub_'));
  const videoPath = path.join(tmpDir, 'clip.mp4');
  const pngPath = path.join(tmpDir, 'card.png');
  fs.writeFileSync(videoPath, Buffer.alloc(1024, 1));

  // Create a valid tiny 8x8 PNG via sharp
  const { default: sharp } = await import('sharp');
  await sharp({
    create: { width: 8, height: 8, channels: 4, background: { r: 0, g: 212, b: 255, alpha: 1 } },
  }).png().toFile(pngPath);

  const originalFetch = globalThis.fetch;
  let videoPutRange = null;
  let photoPayload = null;

  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u === 'https://open.tiktokapis.com/v2/post/publish/video/init/') {
      return new Response(
        JSON.stringify({
          data: { publish_id: 'v_pub_123', upload_url: 'https://upload.tiktok.example/chunk' },
          error: { code: 'ok', message: '' },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    if (u === 'https://upload.tiktok.example/chunk') {
      videoPutRange = init?.headers?.['Content-Range'] || null;
      return new Response('', { status: 201 });
    }
    if (u === 'https://open.tiktokapis.com/v2/post/publish/content/init/') {
      photoPayload = JSON.parse(init?.body || '{}');
      return new Response(
        JSON.stringify({
          data: { publish_id: 'p_pub_456' },
          error: { code: 'ok', message: '' },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    throw new Error(`Unexpected fetch URL: ${u}`);
  };

  try {
    const ttEnv = {
      TIKTOK_ACCESS_TOKEN: 'tt_bearer_token_12345',
      TIKTOK_POST_MODE: 'direct',
      TIKTOK_PRIVACY_LEVEL: 'SELF_ONLY',
      AUTOPILOT_PUBLIC_MEDIA_BASE_URL: 'https://cdn.example.com/media',
    };

    const vidRes = await publishDirectTikTok({
      brand: { id: 'interstellar', name: 'Interstellar' },
      copy: { videoCaption: 'TikTok video upload test.' },
      media: { videoPath },
      env: ttEnv,
    });
    assert.equal(vidRes.success, true);
    assert.equal(vidRes.postId, 'v_pub_123');
    assert.equal(videoPutRange, 'bytes 0-1023/1024');

    const imgRes = await publishDirectTikTok({
      brand: { id: 'interstellar', name: 'Interstellar' },
      copy: { hook: 'Interstellar Launch', shortPost: 'TikTok photo upload test.' },
      media: { cardPath: pngPath },
      runId: 'tt_photo_test',
      env: ttEnv,
    });
    assert.equal(imgRes.success, true);
    assert.equal(imgRes.postId, 'p_pub_456');
    assert.equal(photoPayload.media_type, 'PHOTO');
    assert.equal(photoPayload.post_mode, 'DIRECT_POST');
    assert.ok(photoPayload.source_info.photo_images[0].endsWith('.jpg'));
  } finally {
    globalThis.fetch = originalFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('mergeLedgerEntries deduplicates by runId and preserves richest liveUrls and newest entry', () => {
  const local = [
    { runId: 'run_1', publishedAt: '2026-12-20T01:00:00Z', liveUrls: [{ platform: 'facebook', url: 'https://fb/1' }] },
    { runId: 'run_2', publishedAt: '2026-12-21T01:00:00Z', liveUrls: [{ platform: 'instagram', url: 'https://ig/2' }] },
  ];
  const remote = [
    {
      runId: 'run_1',
      publishedAt: '2026-12-20T01:00:00Z',
      liveUrls: [
        { platform: 'facebook', url: 'https://fb/1' },
        { platform: 'linkedin', url: 'https://li/1' },
      ],
    },
    { runId: 'run_3', publishedAt: '2026-12-19T01:00:00Z', liveUrls: [] },
  ];
  const merged = mergeLedgerEntries(local, remote);
  assert.equal(merged.length, 3);
  assert.deepEqual(merged.map((e) => e.runId), ['run_3', 'run_1', 'run_2']);
  assert.equal(merged[1].liveUrls.length, 2);
});

test('creative director eliminates ellipsis truncation, hanging endings, and builds 5-slide carousels', () => {
  const headline = buildCompactCoverHeadline(
    'Real-time cybersecurity defense that blocks zero-day exploits before downtime.',
    'LightSpeed',
    40
  );
  assert.ok(headline.length > 8 && headline.length <= 40);
  assert.equal(/\.\.\.|…/.test(headline), false);

  const sub = completeSentenceTrim(
    'Building a profitable DFS lineup is not just about finding the best raw projections. Ownership leverage wins tournaments.',
    84
  );
  assert.equal(/\.\.\.|…/.test(sub), false);
  assert.match(sub, /[.!?]$/);
  assert.equal(/\b(about|finding|the|for|with)\.?$/i.test(sub), false);

  const pkg = buildDeterministicCreativePackage({
    candidate: {
      title: 'Game theory and roster ownership leverage in DFS',
      bodyText: 'Building a profitable DFS lineup is not just about finding the best raw projections. It is a masterclass in game theory. Sign up free today to dominate tournaments.',
    },
    brandMeta: {
      id: 'fantasyquant',
      name: 'Fantasy Quant',
      webUrl: 'https://sentaient.com/fantasyquant',
      category: 'Quantitative Sports Analytics',
      tagline: 'Game-theory & Monte Carlo leverage modeling in your browser.',
      hashtags: ['#FantasyQuant', '#SportsAnalytics'],
    },
  });
  assert.equal(/\.\.\.|…/.test(pkg.coverHeadline), false);
  assert.equal(/\.\.\.|…/.test(pkg.subheadline), false);
  assert.equal(pkg.slides.length, 3);
  assert.equal(/sign\s*up\s*free/i.test(pkg.captions.instagram), false);
  assert.equal(/sign\s*up\s*free/i.test(pkg.captions.linkedin), false);
  assert.ok(pkg.captions.instagram.length > 80);
  assert.ok(pkg.captions.linkedin.length > 80);
});

test('selectVisualDirection alternates dark vs light/color polarity, avoids repeating last 5 archetypes, and cycles 6 formats', () => {
  assert.equal(EDITORIAL_ARCHETYPES.length, 11);
  assert.deepEqual(POST_FORMATS, [
    'ugc_avatar_reel',
    'editorial_carousel',
    'founder_dispatch_reel',
    'product_demo_reel',
    'bts_team_reel',
    'editorial_motion_reel',
    'dual_avatar_skit_reel',
    'data_stat_card',
    'council_debate_reel',
    'visual_bento_showcase',
    'editorial_poster',
  ]);

  // After a dark post, must pick non-dark/non-cinema and never repeat recent 3-5 archetypes
  const d1 = selectVisualDirection({
    brandId: 'mindwave',
    ledgerEntries: [
      { status: 'published', publishedAt: '2026-12-20T01:00:00Z', visualArchetype: 'sculptural_data_poster', colorPolarity: 'dark', postFormat: 'editorial_carousel' },
      { status: 'published', publishedAt: '2026-12-19T01:00:00Z', visualArchetype: 'monolith_hardware_frame', colorPolarity: 'dark', postFormat: 'editorial_motion_reel' },
      { status: 'published', publishedAt: '2026-12-18T01:00:00Z', visualArchetype: 'editorial_ivory_magazine', colorPolarity: 'light', postFormat: 'editorial_poster' },
    ],
  });
  assert.notEqual(d1.colorPolarity, 'dark');
  assert.notEqual(d1.colorPolarity, 'cinema');
  assert.notEqual(d1.archetypeId, 'sculptural_data_poster');
  assert.notEqual(d1.archetypeId, 'monolith_hardware_frame');
  assert.notEqual(d1.archetypeId, 'editorial_ivory_magazine');
  assert.notEqual(d1.postFormat, 'editorial_carousel');
  assert.notEqual(d1.postFormat, 'editorial_motion_reel');
  assert.notEqual(d1.postFormat, 'editorial_poster');

  const d2 = selectVisualDirection({
    brandId: 'fantasyquant',
    ledgerEntries: [
      { status: 'published', publishedAt: '2026-12-21T01:00:00Z', visualArchetype: d1.archetypeId, colorPolarity: d1.colorPolarity, postFormat: d1.postFormat },
      { status: 'published', publishedAt: '2026-12-20T01:00:00Z', visualArchetype: 'sculptural_data_poster', colorPolarity: 'dark', postFormat: 'editorial_carousel' },
      { status: 'published', publishedAt: '2026-12-19T01:00:00Z', visualArchetype: 'monolith_hardware_frame', colorPolarity: 'dark', postFormat: 'editorial_motion_reel' },
    ],
  });
  assert.notEqual(d2.postFormat, d1.postFormat);
  assert.notEqual(d2.archetypeId, d1.archetypeId);

  const dUcb = selectVisualDirection({
    brandId: 'autopilot',
    ledgerEntries: [],
    optimizationPolicy: {
      formats: {
        editorial_carousel: { ucbScore: 1.0 },
        visual_bento_showcase: { ucbScore: 2.9 },
      },
      archetypes: {
        comparison_vs_card: { ucbScore: 2.8 },
        bento_feature_grid: { ucbScore: 2.7 },
        editorial_ivory_magazine: { ucbScore: 0.5 },
      },
    },
  });
  assert.equal(dUcb.postFormat, 'visual_bento_showcase');
  assert.equal(dUcb.archetypeId, 'bento_feature_grid');
});

test('publishDirectInstagram supports native CAROUSEL multi-slide posts and FB attached_media carousels', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ig-carousel-test-'));
  const s1 = path.join(tmpDir, 's1.png');
  const s2 = path.join(tmpDir, 's2.png');
  const tinyPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  fs.writeFileSync(s1, tinyPng);
  fs.writeFileSync(s2, tinyPng);

  const calls = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    calls.push({ url: u, body: opts.body instanceof URLSearchParams ? Object.fromEntries(opts.body.entries()) : opts.body });
    if (u.includes('/storage/v1/object/')) {
      return new Response(JSON.stringify({ Key: 'ok' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (u.includes('/media_publish')) {
      return new Response(JSON.stringify({ id: 'ig_pub_carousel_1' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (u.includes('/media')) {
      const b = opts.body instanceof URLSearchParams ? Object.fromEntries(opts.body.entries()) : {};
      return new Response(JSON.stringify({ id: b.media_type === 'CAROUSEL' ? 'parent_123' : `child_${calls.length}` }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (u.includes('fields=permalink')) {
      return new Response(JSON.stringify({ permalink: 'https://www.instagram.com/p/CAROUSEL1/' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (u.includes('fields=access_token')) {
      return new Response(JSON.stringify({ access_token: 'page_tok_real_123456' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (u.includes('/photos')) {
      return new Response(JSON.stringify({ id: `fb_photo_${calls.length}` }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (u.includes('/feed')) {
      return new Response(JSON.stringify({ id: '215095011697482_carousel_99' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({}), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };

  try {
    const igEnv = {
      META_PAGE_ACCESS_TOKEN: 'meta_real_token_1234567890',
      INSTAGRAM_ACCOUNT_ID: '17841467094169108',
      INSTAGRAM_ALWAYS_PUBLISH_IDS: '17841467094169108',
      AUTOPILOT_INSTAGRAM_ALWAYS_CROSSPOST_DEFAULTS: 'false',
      NEXT_PUBLIC_SUPABASE_URL: 'https://example-proj.supabase.co',
      SUPABASE_SECRET_KEY: 'sb_secret_real_test_key_123456',
      FACEBOOK_PAGE_ID: '215095011697482',
    };
    const igRes = await publishDirectInstagram({
      brand: { id: 'client_isolated' },
      copy: { videoCaption: 'Swipe through 5 slides.' },
      media: { formatId: 'editorial_carousel', cardPath: s1, carouselPaths: [s1, s2] },
      runId: 'test_car_1',
      env: igEnv,
    });
    assert.equal(igRes.success, true);
    assert.equal(igRes.postUrl, 'https://www.instagram.com/p/CAROUSEL1/');
    assert.equal(igRes.response.mediaKind, 'CAROUSEL');
    assert.equal(igRes.response.slideCount, 2);
    const parentCall = calls.find((c) => c.body?.media_type === 'CAROUSEL');
    assert.ok(parentCall, 'Expected parent CAROUSEL container call');
    assert.equal(parentCall.body.children.split(',').length, 2);

    const fbRes = await publishDirectFacebook({
      brand: { id: 'client_isolated' },
      copy: { shortPost: 'FB multi-photo carousel.' },
      media: { formatId: 'editorial_carousel', cardPath: s1, carouselPaths: [s1, s2] },
      env: igEnv,
    });
    assert.equal(fbRes.success, true);
    assert.equal(fbRes.response.endpointType, 'carousel_feed');
  } finally {
    globalThis.fetch = origFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('runVisualQualityGate rejects truncated ellipsis headlines and accepts crisp complete copy', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-trunc-test-'));
  // Build a bright high-contrast PNG (> 15KB so file size gate passes)
  const validPng = path.join(tmpDir, 'bright.png');
  const sharpMod = (await import('sharp')).default;
  await sharpMod({
    create: { width: 1080, height: 1350, channels: 4, background: { r: 245, g: 241, b: 232, alpha: 1 } },
  })
    .composite([{
      input: Buffer.from('<svg width="1080" height="1350" xmlns="http://www.w3.org/2000/svg"><rect x="120" y="300" width="840" height="750" rx="40" fill="#0B0E14"/><circle cx="540" cy="675" r="240" fill="#059669"/></svg>'),
      top: 0,
      left: 0,
    }])
    .png()
    .toFile(validPng);

  try {
    const bad = await runVisualQualityGate({
      imagePaths: [validPng],
      brand: { id: 'lightspeed', name: 'LightSpeed' },
      copy: { hook: 'Real-time cybersecurity defense that blocks zero-day...', subline: 'Your infrastructure is leaking data.' },
      outDir: tmpDir,
      geminiApiKey: null,
    });
    assert.equal(bad.passed, false);
    assert.equal(bad.checks.noTruncatedCopy, false);

    const good = await runVisualQualityGate({
      imagePaths: [validPng],
      brand: { id: 'lightspeed', name: 'LightSpeed' },
      copy: { hook: 'Block Zero-Day Exploits First', subline: 'Autonomous runtime defense stops breaches before downtime.' },
      outDir: tmpDir,
      geminiApiKey: null,
    });
    assert.equal(good.passed, true);
    assert.equal(good.checks.noTruncatedCopy, true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});


test('resolveCandidatePlatforms pairs FB/IG, gates dry LinkedIn memos, and supports hourly cadence', () => {
  const req = ['instagram', 'facebook', 'linkedin', 'telegram'];

  // TikTok/IG item -> pairs IG + FB + telegram, does NOT force onto LinkedIn
  const igNative = resolveCandidatePlatforms({
    candidate: { brandId: 'mindwave', platform: 'tiktok,instagram', type: 'video', score: 95, title: '40Hz Focus', bodyText: 'Calm attention in minutes.' },
    requestedPlatforms: req,
    brandMeta: { id: 'mindwave' },
  });
  assert.equal(igNative.includes('instagram'), true);
  assert.equal(igNative.includes('facebook'), true);
  assert.equal(igNative.includes('telegram'), true);
  assert.equal(igNative.includes('linkedin'), false);

  // LinkedIn + Facebook -> pairs BOTH IG + FB + LinkedIn
  const liFb = resolveCandidatePlatforms({
    candidate: { brandId: 'sentaient', platform: 'linkedin,facebook', type: 'social', score: 92, title: 'Unified AI Suite', bodyText: 'All apps in your browser.' },
    requestedPlatforms: req,
    brandMeta: { id: 'sentaient' },
  });
  assert.deepEqual([...liFb].sort(), ['facebook', 'instagram', 'linkedin', 'telegram']);

  // LinkedIn + Twitter product/visual item -> also routes to IG + FB since every app has an IG account
  const liSuitable = resolveCandidatePlatforms({
    candidate: { brandId: 'fantasyquant', platform: 'linkedin,twitter', type: 'social', score: 99, title: 'Game Theory in DFS', bodyText: 'Ownership leverage beats raw projections.' },
    requestedPlatforms: req,
    brandMeta: { id: 'fantasyquant' },
  });
  assert.equal(liSuitable.includes('linkedin'), true);
  assert.equal(liSuitable.includes('instagram'), true);
  assert.equal(liSuitable.includes('facebook'), true);
  assert.equal(isSuitableForVisualSocial({ candidate: { brandId: 'fantasyquant', score: 99, title: 'Game Theory in DFS', bodyText: 'Ownership leverage beats projections.' }, brandMeta: { id: 'fantasyquant' } }), true);

  // Dry B2B corporate compliance memo -> LinkedIn only (+ telegram), NOT IG/FB
  const liDryMemo = resolveCandidatePlatforms({
    candidate: { brandId: 'legaleagle', platform: 'linkedin,twitter', type: 'social', score: 90, title: 'Quarterly SEC Filing & Board Resolution', bodyText: 'Updated procurement policy and SOC 2 audit memo for enterprise counsel.' },
    requestedPlatforms: req,
    brandMeta: { id: 'legaleagle' },
  });
  assert.equal(liDryMemo.includes('linkedin'), true);
  assert.equal(liDryMemo.includes('instagram'), false);
  assert.equal(liDryMemo.includes('facebook'), false);

  // Hourly safety cap allows 50m elapsed and 24 prior posts in 24h
  const now = new Date('2026-12-21T18:00:00Z');
  const hourlyOk = checkRateLimitSafety({
    ledgerEntries: Array.from({ length: 24 }, (_, i) => ({
      dryRun: false,
      status: 'published',
      publishedAt: new Date(now.getTime() - (50 + i * 55) * 60000).toISOString(),
    })),
    now,
    maxPer24h: 25,
    minCooldownMinutes: 45,
  });
  assert.equal(hourlyOk.allowed, true);
});

test('validateBrandContentIntegrity blocks cross-brand contamination for Elevate, Icebreaker, and PyRAmid', () => {
  // Elevate MUST reject MindWave dopamine/circadian/neuroscience posts and suggest mindwave
  const badElevate1 = validateBrandContentIntegrity({
    brandId: 'elevate',
    title: 'Dopamine equilibrium and high-velocity execution',
    bodyText: 'Stop trading your long-term cognitive bandwidth for cheap dopamine hits.',
  });
  assert.equal(badElevate1.valid, false);
  assert.equal(badElevate1.suggestedBrand, 'mindwave');

  const badElevate2 = validateBrandContentIntegrity({
    brandId: 'elevate',
    title: 'Circadian alignment and cognitive stamina',
    bodyText: 'Using circadian acoustic rhythms to optimize deep cognitive output.',
  });
  assert.equal(badElevate2.valid, false);

  // Elevate MUST accept real snowboarding/mountain content
  const goodElevate = validateBrandContentIntegrity({
    brandId: 'elevate',
    title: 'Snowboard simulation gaming and realistic mountain physics',
    bodyText: 'Carve backcountry powder lines with realistic alpine physics and GPS vertical drop stats.',
  });
  assert.equal(goodElevate.valid, true);

  // Icebreaker MUST reject cold-email SDR spam and accept IRL social discovery
  const badIce = validateBrandContentIntegrity({
    brandId: 'icebreaker',
    title: 'Domain warm-up and inbox deliverability optimization',
    bodyText: 'Autonomous SDR agents driving cold leads into high-ticket enterprise contracts.',
  });
  assert.equal(badIce.valid, false);
  const goodIce = validateBrandContentIntegrity({
    brandId: 'icebreaker',
    title: 'Real-world location-based social networking',
    bodyText: 'Meet people at coffee shops and networking events without awkwardness.',
  });
  assert.equal(goodIce.valid, true);

  // PyRAmid MUST reject ancient Egyptian sacred geometry
  const badPyr = validateBrandContentIntegrity({
    brandId: 'pyramid',
    title: 'Harmonic proportions and the golden ratio in sacred architecture',
    bodyText: 'Exploring ancient Egyptian temple geometry across Giza.',
  });
  assert.equal(badPyr.valid, false);
  const goodPyr = validateBrandContentIntegrity({
    brandId: 'pyramid',
    title: 'Autonomous business opportunity discovery and validation',
    bodyText: 'AI ops brain turning market data into high-margin business ventures.',
  });
  assert.equal(goodPyr.valid, true);

  // selectTopLibraryCandidates must quarantine contaminated Elevate dopamine item automatically
  const picks = selectTopLibraryCandidates({
    rawItems: [
      { id: 'bad_el', brand_name: 'Elevate', title: 'Dopamine equilibrium and high-velocity execution', overall_score: 96, content: 'Dopamine hits drain your cognitive bandwidth every morning.' },
      { id: 'good_el', brand_name: 'Elevate', title: 'Snowboard simulation gaming and realistic mountain physics', overall_score: 91, content: 'When simulation gaming matches real alpine mountain physics, carving powder feels unreal.' },
    ],
    ledgerEntries: [],
    minScore: 80,
    brandFilter: 'elevate',
    limit: 5,
  });
  assert.equal(picks.length, 1);
  assert.equal(picks[0].libraryId, 'good_el');
});

test('schedule-config enforces safe 30m app-page default + 5am-11pm / 2am overnight in Pacific Time (PST & PDT DST-aware)', () => {
  const defaultSlots = computeScheduledSlotMinutes(DEFAULT_SCHEDULE_CONFIG);
  assert.equal(DEFAULT_SCHEDULE_CONFIG.daytimeWindow.intervalMinutes, 30);
  assert.equal(DEFAULT_SCHEDULE_CONFIG.maxPostsPer24h, 32);
  assert.equal(DEFAULT_SCHEDULE_CONFIG.minCooldownMinutes, 25);
  assert.equal(defaultSlots.length, 38); // 37 daytime (05:00..23:00 every 30m) + 1 overnight (02:00)

  const cfg30 = {
    ...DEFAULT_SCHEDULE_CONFIG,
    daytimeWindow: { ...DEFAULT_SCHEDULE_CONFIG.daytimeWindow, intervalMinutes: 30 },
  };
  const slots = computeScheduledSlotMinutes(cfg30);
  assert.equal(slots.length, 38); // 37 daytime (05:00..23:00 inclusive) + 1 overnight (02:00)

  // Winter PST (UTC-8): 2026-12-21 (30m schedule has no daytime :15/:45 dead zone)
  assert.equal(evaluateScheduleGate({ config: cfg30, now: new Date('2026-12-21T13:00:00Z') }).allowed, true);  // 05:00 PST
  assert.equal(evaluateScheduleGate({ config: cfg30, now: new Date('2026-12-21T17:15:00Z') }).allowed, true);  // 09:15 PST (no daytime :15 dead zone)
  assert.equal(evaluateScheduleGate({ config: cfg30, now: new Date('2026-12-21T17:45:00Z') }).allowed, true);  // 09:45 PST (no daytime :45 dead zone)
  assert.equal(evaluateScheduleGate({ config: cfg30, now: new Date('2026-12-21T22:32:00Z') }).allowed, true);  // 14:32 PST (jitter within 15m)
  assert.equal(evaluateScheduleGate({ config: cfg30, now: new Date('2026-12-22T07:00:00Z') }).allowed, true);  // 23:00 PST
  assert.equal(evaluateScheduleGate({ config: cfg30, now: new Date('2026-12-22T07:30:00Z') }).allowed, false); // 23:30 PST
  assert.equal(evaluateScheduleGate({ config: cfg30, now: new Date('2026-12-22T09:00:00Z') }).allowed, false); // 01:00 PST
  assert.equal(evaluateScheduleGate({ config: cfg30, now: new Date('2026-12-22T10:00:00Z') }).allowed, true);  // 02:00 PST
  assert.equal(evaluateScheduleGate({ config: cfg30, now: new Date('2026-12-22T10:30:00Z') }).allowed, false); // 02:30 PST
  assert.equal(evaluateScheduleGate({ config: cfg30, now: new Date('2026-12-22T12:30:00Z') }).allowed, false); // 04:30 PST

  // Default safe hourly (60m) schedule allows delayed daytime GH Actions cron ticks and blocks overnight non-2am slots
  assert.equal(evaluateScheduleGate({ config: DEFAULT_SCHEDULE_CONFIG, now: new Date('2026-12-21T13:00:00Z') }).allowed, true);  // 05:00 PST
  assert.equal(evaluateScheduleGate({ config: DEFAULT_SCHEDULE_CONFIG, now: new Date('2026-12-21T17:27:00Z') }).allowed, true);  // 09:27 PST (delayed cron tick inside daytime window)
  assert.equal(evaluateScheduleGate({ config: DEFAULT_SCHEDULE_CONFIG, now: new Date('2026-12-21T22:38:00Z') }).allowed, true);  // 14:38 PST (delayed cron tick inside daytime window)
  assert.equal(evaluateScheduleGate({ config: DEFAULT_SCHEDULE_CONFIG, now: new Date('2026-12-22T07:30:00Z') }).allowed, false); // 23:30 PST (strictly blocked outside window)
  assert.equal(evaluateScheduleGate({ config: DEFAULT_SCHEDULE_CONFIG, now: new Date('2026-12-22T09:00:00Z') }).allowed, false); // 01:00 PST
  assert.equal(evaluateScheduleGate({ config: DEFAULT_SCHEDULE_CONFIG, now: new Date('2026-12-22T10:00:00Z') }).allowed, true);  // 02:00 PST
  assert.equal(evaluateScheduleGate({ config: DEFAULT_SCHEDULE_CONFIG, now: new Date('2026-12-22T10:30:00Z') }).allowed, false); // 02:30 PST
  assert.equal(evaluateScheduleGate({ config: DEFAULT_SCHEDULE_CONFIG, now: new Date('2026-12-22T12:30:00Z') }).allowed, false); // 04:30 PST

  // Regression guard: library-publisher.mjs must never reference undefined `scheduleConfig`
  const libPubSrc = fs.readFileSync(
    new URL('../src/library-publisher.mjs', import.meta.url),
    'utf8'
  );
  assert.equal(/\bscheduleConfig\b/.test(libPubSrc), false, 'library-publisher.mjs must use scheduleCfg, never undefined scheduleConfig');

  // Summer PDT (UTC-7): 2026-07-15
  assert.equal(evaluateScheduleGate({ config: DEFAULT_SCHEDULE_CONFIG, now: new Date('2026-07-15T12:00:00Z') }).allowed, true);  // 05:00 PDT
  assert.equal(evaluateScheduleGate({ config: DEFAULT_SCHEDULE_CONFIG, now: new Date('2026-07-15T09:00:00Z') }).allowed, true);  // 02:00 PDT
  assert.equal(evaluateScheduleGate({ config: DEFAULT_SCHEDULE_CONFIG, now: new Date('2026-07-15T08:00:00Z') }).allowed, false); // 01:00 PDT

  // pausedUntil blocks even during active slot
  const pausedCfg = { ...DEFAULT_SCHEDULE_CONFIG, pausedUntil: '2026-12-22T00:00:00Z' };
  assert.equal(evaluateScheduleGate({ config: pausedCfg, now: new Date('2026-12-21T20:00:00Z') }).allowed, false);
});

test('contentMix config normalizes defaults and clamps bounds safely', () => {
  const def = normalizeScheduleConfig({});
  assert.equal(def.contentMix.mode, 'hybrid');
  assert.equal(def.contentMix.newContentEveryNPosts, 3);
  assert.equal(def.contentMix.lowestTierThreshold, 80);
  assert.equal(def.contentMix.lowestTierFloor, 70);
  assert.equal(def.contentMix.allowLowestTier, false);
  assert.equal(def.contentMix.notifyBeforeLowestTier, true);
  assert.equal(def.contentMix.lowestTierNotifiedAt, null);

  const clamped = normalizeScheduleConfig({
    contentMix: {
      mode: 'invalid_mode',
      newContentEveryNPosts: 99,
      lowestTierThreshold: 78,
      lowestTierFloor: 90,
      allowLowestTier: true,
      notifyBeforeLowestTier: false,
      lowestTierNotifiedAt: '2026-12-22T01:00:00.000Z',
    },
  });
  assert.equal(clamped.contentMix.mode, 'hybrid');
  assert.equal(clamped.contentMix.newContentEveryNPosts, 10);
  assert.equal(clamped.contentMix.lowestTierThreshold, 78);
  assert.equal(clamped.contentMix.lowestTierFloor, 77);
  assert.equal(clamped.contentMix.allowLowestTier, true);
  assert.equal(clamped.contentMix.notifyBeforeLowestTier, false);
  assert.equal(clamped.contentMix.lowestTierNotifiedAt, '2026-12-22T01:00:00.000Z');
});

test('shouldGenerateFreshPost enforces hybrid cadence (Library -> Library -> New), mode toggles, and overrides', () => {
  const mk = (origin, idx) => ({
    status: 'published',
    dryRun: false,
    contentOrigin: origin,
    publishedAt: new Date(Date.UTC(2026, 11, 21, idx, 0, 0)).toISOString(),
  });
  const mix = { mode: 'hybrid', newContentEveryNPosts: 3 };

  assert.equal(shouldGenerateFreshPost({ ledgerEntries: [], contentMix: mix }), false);
  assert.equal(shouldGenerateFreshPost({ ledgerEntries: [mk('library_archive', 1)], contentMix: mix }), false);
  assert.equal(shouldGenerateFreshPost({ ledgerEntries: [mk('library_archive', 1), mk('library_archive', 2)], contentMix: mix }), true);
  assert.equal(shouldGenerateFreshPost({ ledgerEntries: [mk('library_archive', 1), mk('library_archive', 2), mk('fresh_generated', 3)], contentMix: mix }), false);
  assert.equal(shouldGenerateFreshPost({ ledgerEntries: [mk('library_archive', 1), mk('library_archive', 2), mk('fresh_generated', 3), mk('library_archive', 4)], contentMix: mix }), false);
  assert.equal(shouldGenerateFreshPost({ ledgerEntries: [mk('library_archive', 1), mk('library_archive', 2), mk('fresh_generated', 3), mk('library_archive', 4), mk('library_archive', 5)], contentMix: mix }), true);

  assert.equal(shouldGenerateFreshPost({ ledgerEntries: [], contentMix: { mode: 'library_only', newContentEveryNPosts: 2 } }), false);
  assert.equal(shouldGenerateFreshPost({ ledgerEntries: [], contentMix: { mode: 'new_only', newContentEveryNPosts: 5 } }), true);
  assert.equal(shouldGenerateFreshPost({ ledgerEntries: [], contentMix: { mode: 'library_only' }, sourceOverride: 'new' }), true);
  assert.equal(shouldGenerateFreshPost({ ledgerEntries: [], contentMix: { mode: 'new_only' }, sourceOverride: 'library' }), false);
});

test('partitionLibraryCandidatesByTier drains 90-100% then 80-89% and separates 70-79% lowest tier', () => {
  const rawItems = [
    { id: 'c74', brand_name: 'MindWave', title: 'Binaural alpha calm for evenings', overall_score: 74, content: 'Calm evening binaural beats support restful sleep and steady nervous system recovery.' },
    { id: 'c88', brand_name: 'Fantasy Quant', title: 'DFS ownership leverage modeling', overall_score: 88, content: 'Monte Carlo simulations reveal winning fantasy football tournament roster leverage.' },
    { id: 'c96', brand_name: 'Elevate', title: 'Alpine snowboarding edge control physics', overall_score: 96, content: 'Realistic 3D snowboarding physics make carving steep mountain powder lines feel authentic.' },
    { id: 'c82', brand_name: 'Legal Eagle', title: 'Clause-by-clause indemnification review', overall_score: 82, content: 'Automated contract redlining flags risky indemnification clauses in commercial agreements.' },
    { id: 'c91', brand_name: 'Icebreaker', title: 'Real-world coffee shop social discovery', overall_score: 91, content: 'Meet people at local coffee shops and networking events without awkwardness or endless swiping.' },
    { id: 'c79', brand_name: 'Sphinx', title: 'Zero-trust perimeter threat alerts', overall_score: 79, content: 'Real-time threat intelligence shields smart home perimeters and API keys before impact.' },
    { id: 'cbad', brand_name: 'Elevate', title: 'Dopamine equilibrium cognitive bandwidth', overall_score: 99, content: 'Stop trading your cognitive bandwidth for cheap dopamine hits every morning.' },
  ];

  const parted = partitionLibraryCandidatesByTier({
    rawItems,
    ledgerEntries: [],
    lowestTierThreshold: 80,
    lowestTierFloor: 70,
  });

  assert.deepEqual(parted.tierS.map((c) => c.libraryId), ['c96', 'c91']);
  assert.deepEqual(parted.tierA.map((c) => c.libraryId), ['c88', 'c82']);
  assert.deepEqual(parted.tierLowest.map((c) => c.libraryId), ['c79', 'c74']);
  assert.deepEqual(parted.autoEligible.map((c) => c.libraryId), ['c96', 'c91', 'c88', 'c82']);
  assert.deepEqual(parted.counts, { tier90Plus: 2, tier80To89: 2, tier70To79: 2 });
});

test('notifyLowestTierReached dispatches alert to configured Telegram and webhook channels', async () => {
  const calls = [];
  const mockFetch = async (url, init) => {
    calls.push({ url: String(url), body: init?.body ? String(init.body) : '' });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  const res = await notifyLowestTierReached({
    lowestTierCount: 23,
    topSamples: [{ score: 79, brandName: 'Sphinx', title: 'Threat alert precision' }],
    threshold: 80,
    floor: 70,
    env: {
      TELEGRAM_BOT_TOKEN: '123456:TEST_TOKEN',
      TELEGRAM_CHAT_ID: '1475885654',
      SLACK_WEBHOOK_URL: 'https://hooks.slack.com/test/abc',
    },
    fetchImpl: mockFetch,
  });

  assert.deepEqual(res.notifiedChannels.sort(), ['slack', 'telegram']);
  assert.equal(calls.length, 2);
  assert.ok(res.message.includes('23 posts remain in the lowest tier (70–79%)'));
  assert.ok(res.message.includes('Sphinx: Threat alert precision'));
});

test('generateFreshBrandCandidate passes validateBrandContentIntegrity for ALL 15 brands and rotates evenly', async () => {
  const allBrands = Object.keys(BRAND_INTEGRITY_RULES);
  assert.equal(allBrands.length, 15);

  for (const brandId of allBrands) {
    const cand = await generateFreshBrandCandidate({
      brandId,
      brandMeta: {
        id: brandId,
        name: BRAND_INTEGRITY_RULES[brandId].name,
        webUrl: `https://sentaient.com/${brandId}`,
      },
      ledgerEntries: [],
      skipLlm: true,
    });
    assert.equal(cand.contentOrigin, 'fresh_generated');
    assert.equal(cand.grade, 'NEW');
    const check = validateBrandContentIntegrity({
      brandId,
      title: cand.title,
      bodyText: cand.bodyText,
    });
    assert.equal(check.valid, true, `Fresh candidate failed integrity for ${brandId}: ${check.reason}`);
  }

  const next = pickNextFreshBrand({
    ledgerEntries: [
      { brandId: 'elevate', contentOrigin: 'fresh_generated', status: 'published', publishedAt: '2026-12-21T10:00:00Z' },
    ],
    avoidBrandId: 'elevate',
    brandIds: ['elevate', 'mindwave', 'icebreaker'],
  });
  assert.equal(next, 'mindwave');
});

test('normalizeInstagramPlacements and schedule-config support post, story, reel, Trial Reels, and all combinations', () => {
  assert.deepEqual(DEFAULT_SCHEDULE_CONFIG.platformRules.instagramPlacements, ['post', 'story', 'reel']);
  assert.equal(DEFAULT_SCHEDULE_CONFIG.platformRules.instagramStoryFormat, 'image');
  assert.equal(DEFAULT_SCHEDULE_CONFIG.platformRules.instagramTrialReels.enabled, true);
  assert.equal(DEFAULT_SCHEDULE_CONFIG.platformRules.instagramTrialReels.graduationStrategy, 'SS_PERFORMANCE');
  assert.equal(DEFAULT_SCHEDULE_CONFIG.platformRules.instagramTrialReels.trialRatioPercent, 60);
  assert.deepEqual(normalizeInstagramPlacements('post,story,reel'), ['post', 'story', 'reel']);
  assert.deepEqual(normalizeInstagramPlacements(['story', 'STORY', 'invalid']), ['story']);
  assert.deepEqual(normalizeInstagramPlacements(['reel', 'story']), ['reel', 'story']);
  assert.deepEqual(normalizeInstagramPlacements([]), ['post', 'story', 'reel']);

  const cfg = normalizeScheduleConfig({
    platformRules: {
      instagramPlacements: ['post', 'story', 'reel'],
      instagramStoryFormat: 'video',
      instagramTrialReels: { enabled: true, graduationStrategy: 'MANUAL', trialRatioPercent: 80 },
    },
  });
  assert.deepEqual(cfg.platformRules.instagramPlacements, ['post', 'story', 'reel']);
  assert.equal(cfg.platformRules.instagramStoryFormat, 'video');
  assert.equal(cfg.platformRules.instagramTrialReels.graduationStrategy, 'MANUAL');
  assert.equal(cfg.platformRules.instagramTrialReels.trialRatioPercent, 80);
});

test('publishDirectInstagram publishes Story-only, Story+Reel, and All-3 (Post+Story+Reel) across multiple IG accounts', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_ig_multi_'));
  const cardPath = path.join(tmpDir, 'card.jpg');
  const storyPath = path.join(tmpDir, 'story.jpg');
  const videoPath = path.join(tmpDir, 'reel.mp4');
  fs.writeFileSync(cardPath, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]));
  fs.writeFileSync(storyPath, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]));
  fs.writeFileSync(videoPath, Buffer.from('fake-mp4-bytes'));

  const originalFetch = globalThis.fetch;
  const originalSetTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (fn) => originalSetTimeout(fn, 0);

  const calls = [];
  let seq = 1;
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    const bodyStr = init?.body instanceof URLSearchParams ? init.body.toString() : String(init?.body || '');
    calls.push({ url: u, method: init?.method || 'GET', body: bodyStr });

    if (u.includes('/storage/v1/object/')) {
      return new Response(JSON.stringify({ Key: 'ok' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.endsWith('/media') && init?.method === 'POST') {
      return new Response(JSON.stringify({ id: `cont_${seq++}` }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.includes('fields=status_code')) {
      return new Response(JSON.stringify({ status_code: 'FINISHED' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.endsWith('/media_publish') && init?.method === 'POST') {
      const id = `pub_${seq++}`;
      return new Response(JSON.stringify({ id }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.includes('fields=permalink')) {
      const idMatch = u.match(/v21\.0\/([^?]+)/);
      return new Response(JSON.stringify({ permalink: `https://www.instagram.com/p/${idMatch?.[1] || 'x'}/` }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    throw new Error(`Unexpected fetch URL in IG multi-placement test: ${u}`);
  };

  try {
    const baseEnv = {
      META_PAGE_ACCESS_TOKEN: 'meta_real_test_token_123456',
      INSTAGRAM_ACCOUNT_ID: '178414000000001,178414000000002',
      INSTAGRAM_ALWAYS_PUBLISH_IDS: '178414000000001,178414000000002',
      NEXT_PUBLIC_SUPABASE_URL: 'https://real-test.supabase.co',
      SUPABASE_SECRET_KEY: 'sb_secret_real_test_key_123456',
    };

    // 1) Story-only: zero caption parameter allowed on STORIES (explicit allowIdenticalPixelCrosspost=true for 2-account test)
    calls.length = 0;
    const storyOnly = await publishDirectInstagram({
      brand: { id: 'sentaient', name: 'SentAIent' },
      copy: { shortPost: 'Caption should NOT appear on stories' },
      media: { cardPath, storyPath, instagramPlacements: ['story'], allowIdenticalPixelCrosspost: true },
      runId: 'story_only_test',
      env: baseEnv,
    });
    assert.equal(storyOnly.success, true);
    assert.deepEqual(storyOnly.placementsPublished, ['story']);
    assert.equal(storyOnly.accountResults.length, 2);
    const storyContainers = calls.filter((c) => c.url.endsWith('/media') && c.body.includes('media_type=STORIES'));
    assert.equal(storyContainers.length, 2);
    for (const sc of storyContainers) {
      assert.equal(sc.body.includes('caption='), false, 'STORIES container must omit caption param');
    }

    // 2) Anti-identical-pixel default: 2 linked accounts get STRICTLY different media types (Hub -> Reel+Story, App -> 4:5 Post)
    calls.length = 0;
    const splitMedia = await publishDirectInstagram({
      brand: { id: 'sentaient', name: 'SentAIent' },
      copy: { shortPost: 'Split placement test', videoCaption: 'Split video caption' },
      media: { cardPath, storyPath, videoPath, instagramPlacements: ['post', 'story', 'reel'] },
      runId: 'all3_default_noncannibal',
      env: baseEnv,
    });
    assert.equal(splitMedia.success, true);
    assert.equal(splitMedia.accountResults.length, 3);
    const acctsByPlacement = splitMedia.accountResults.map((r) => `${r.accountId}:${r.placement}`);
    assert.equal(new Set(acctsByPlacement).size, 3);
    const acct0Placements = splitMedia.accountResults.filter((r) => r.accountId === splitMedia.accountResults[0].accountId).map((r) => r.placement).sort();
    const acct1Placements = splitMedia.accountResults.filter((r) => r.accountId !== splitMedia.accountResults[0].accountId).map((r) => r.placement).sort();
    assert.deepEqual(acct0Placements, ['reel', 'story']);
    assert.deepEqual(acct1Placements, ['post']);
    const soloReels = calls.filter((c) => c.url.endsWith('/media') && c.body.includes('media_type=REELS'));
    assert.equal(soloReels.length, 1);
    assert.ok(soloReels[0].body.includes('share_to_feed=true'));

    // 2b) Explicit allowSimultaneousPostAndReel=true + allowIdenticalPixelCrosspost=true still sends all 3 across both (6 publishes); Reel sets share_to_feed=false
    calls.length = 0;
    const allThree = await publishDirectInstagram({
      brand: { id: 'sentaient', name: 'SentAIent' },
      copy: { shortPost: 'All 3 placement test', videoCaption: 'All 3 video caption' },
      media: { cardPath, storyPath, videoPath, instagramPlacements: ['post', 'story', 'reel'], allowSimultaneousPostAndReel: true, allowIdenticalPixelCrosspost: true },
      runId: 'all3_test',
      env: baseEnv,
    });
    assert.equal(allThree.success, true);
    assert.deepEqual(allThree.placementsPublished.sort(), ['post', 'reel', 'story']);
    assert.equal(allThree.accountResults.length, 6);
    const reelWithPost = calls.filter((c) => c.url.endsWith('/media') && c.body.includes('media_type=REELS'));
    assert.equal(reelWithPost.length, 2);
    assert.ok(reelWithPost.every((r) => r.body.includes('share_to_feed=false')));

    const liveUrls = extractLiveUrlsFromResults([{ ...allThree, platforms: ['instagram'] }]);
    assert.equal(liveUrls.length, 6);
    assert.deepEqual([...new Set(liveUrls.map((u) => u.placement))].sort(), ['post', 'reel', 'story']);

    // 3) Story + Reel (no Feed Post): Reel sets share_to_feed=true so Reel still appears in Feed
    calls.length = 0;
    const storyReel = await publishDirectInstagram({
      brand: { id: 'sentaient', name: 'SentAIent' },
      copy: { videoCaption: 'Story + Reel caption' },
      media: { cardPath, storyPath, videoPath, instagramPlacements: ['story', 'reel'] },
      runId: 'story_reel_test',
      env: { ...baseEnv, INSTAGRAM_ACCOUNT_ID: '178414000000001', INSTAGRAM_ALWAYS_PUBLISH_IDS: '' },
    });
    assert.equal(storyReel.success, true);
    assert.deepEqual(storyReel.placementsPublished.sort(), ['reel', 'story']);
    const reelNoPost = calls.filter((c) => c.url.endsWith('/media') && c.body.includes('media_type=REELS'));
    assert.equal(reelNoPost.length, 1);
    assert.ok(reelNoPost[0].body.includes('share_to_feed=true'));

    // 4) reelShareToFeedMode overrides default clean-grid rule
    calls.length = 0;
    const alwaysFeed = await publishDirectInstagram({
      brand: { id: 'sentaient', name: 'SentAIent' },
      copy: { shortPost: 'Post caption', videoCaption: 'Reel caption' },
      media: { cardPath, storyPath, videoPath, instagramPlacements: ['post', 'reel'], reelShareToFeedMode: 'always_share', allowSimultaneousPostAndReel: true },
      runId: 'reel_always_feed_test',
      env: { ...baseEnv, INSTAGRAM_ACCOUNT_ID: '178414000000001', INSTAGRAM_ALWAYS_PUBLISH_IDS: '' },
    });
    assert.equal(alwaysFeed.success, true);
    const reelAlways = calls.filter((c) => c.url.endsWith('/media') && c.body.includes('media_type=REELS'));
    assert.ok(reelAlways[0].body.includes('share_to_feed=true'));

    calls.length = 0;
    const reelsOnlyTab = await publishDirectInstagram({
      brand: { id: 'sentaient', name: 'SentAIent' },
      copy: { videoCaption: 'Reel tab only' },
      media: { cardPath, storyPath, videoPath, instagramPlacements: ['reel'], reelShareToFeedMode: 'reels_tab_only' },
      runId: 'reel_tab_only_test',
      env: { ...baseEnv, INSTAGRAM_ACCOUNT_ID: '178414000000001', INSTAGRAM_ALWAYS_PUBLISH_IDS: '' },
    });
    assert.equal(reelsOnlyTab.success, true);
    const reelTabOnly = calls.filter((c) => c.url.endsWith('/media') && c.body.includes('media_type=REELS'));
    assert.ok(reelTabOnly[0].body.includes('share_to_feed=false'));
  } finally {
    globalThis.fetch = originalFetch;
    globalThis.setTimeout = originalSetTimeout;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('creativeControls and publishingControls normalize cleanly and drive visual direction & captions live', async () => {
  const cfg = normalizeScheduleConfig({
    creativeControls: {
      enabledArchetypes: ['editorial_ivory_magazine', 'swiss_color_flood'],
      defaultPostFormat: 'editorial_poster',
      antiRepeatWindow: 12,
      carouselSlideCount: 2,
      creativityTemperature: 2.0,
      maxHashtags: 2,
      emojiPolicy: 'none',
      ctaStyle: 'question_prompt',
      voicePersona: 'Charon',
      aiCreativeDirector: false,
      visualQaMinScore: 105,
    },
    publishingControls: {
      approvalMode: 'require_approval_new_only',
      publisherTransport: 'direct_only',
      crosspostDefaultIgAccounts: false,
      reelShareToFeedMode: 'reels_tab_only',
      alertChannels: ['telegram', 'invalid_chan'],
    },
  });

  assert.deepEqual(cfg.creativeControls.enabledArchetypes, ['editorial_ivory_magazine', 'swiss_color_flood']);
  assert.equal(cfg.creativeControls.antiRepeatWindow, 5);
  assert.equal(cfg.creativeControls.carouselSlideCount, 3);
  assert.equal(cfg.creativeControls.creativityTemperature, 0.9);
  assert.equal(cfg.creativeControls.maxHashtags, 2);
  assert.equal(cfg.creativeControls.visualQaMinScore, 98);
  assert.equal(cfg.creativeControls.voicePersona, 'Charon');
  assert.equal(cfg.publishingControls.approvalMode, 'require_approval_new_only');
  assert.equal(cfg.publishingControls.publisherTransport, 'direct_only');
  assert.equal(cfg.publishingControls.crosspostDefaultIgAccounts, false);
  assert.equal(cfg.publishingControls.reelShareToFeedMode, 'reels_tab_only');
  assert.deepEqual(cfg.publishingControls.alertChannels, ['telegram']);

  const dir = selectVisualDirection({
    ledgerEntries: [],
    brandId: 'sphinx',
    enabledArchetypes: ['swiss_color_flood'],
    alternateLightDarkPolarity: false,
  });
  assert.equal(dir.archetypeId, 'swiss_color_flood');

  const pkg = await directCreativePackage({
    candidate: { title: 'Alpine carving physics in the browser', bodyText: 'Realistic 3D snowboarding physics down steep mountain slopes.' },
    brandMeta: { id: 'elevate', name: 'Elevate', webUrl: 'https://sentaient.com/elevate', hashtags: ['#Elevate', '#Snowboarding', '#Alpine', '#Gaming', '#SentAIent'] },
    creativeControls: { aiCreativeDirector: false, maxHashtags: 2 },
    env: { GEMINI_API_KEY: 'should_not_be_used' },
  });
  assert.equal(pkg.source, 'deterministic_editorial');
  const igTags = pkg.captions.instagram.match(/#[A-Za-z0-9_]+/g) || [];
  assert.ok(igTags.length <= 2, `Expected <=2 hashtags, got ${igTags.length}`);
});

test('brand-creative-dna enforces full-bleed key-art archetypes across gaming/visual brands and blocks PDF/text slides', async () => {
  const dnaRoot = loadBrandCreativeDna();
  const brandKeys = Object.keys(dnaRoot.brands || {});
  assert.equal(brandKeys.length, 15, `Expected all 15 SentAIent brands in brand-creative-dna.json, got ${brandKeys.length}`);

  const bannedPdfArchetypes = ['bold_manifesto_quote', 'swiss_color_flood', 'editorial_ivory_magazine', 'sculptural_data_poster'];
  const visualFirstBrands = ['elevate', 'interstellar', 'icebreaker', 'mindwave', 'maya'];

  for (const bId of visualFirstBrands) {
    const dna = loadBrandCreativeDna(bId);
    assert.equal(dna.requireFullBleedVisual, true, `${bId} must require full-bleed visual`);
    for (const banned of bannedPdfArchetypes) {
      assert.ok(dna.bannedArchetypes.includes(banned), `${bId} must ban ${banned}`);
      const forced = selectVisualDirection({
        ledgerEntries: [],
        brandId: bId,
        archetypeOverride: banned,
        enabledArchetypes: [banned],
      });
      assert.notEqual(forced.archetypeId, banned, `${bId} must never resolve to banned archetype ${banned}`);
    }
  }

  const elevateMeta = {
    id: 'elevate',
    name: 'Elevate',
    webUrl: 'https://sentaient.com/elevate',
    heroAsset: 'public/elevate_action_hero.jpg',
    heroGallery: [
      'public/elevate_action_hero.jpg',
      'public/elevate_survival_storm.jpg',
      'public/elevate_cliff_drop.jpg',
    ],
    logoAsset: 'public/elevate_logo_final.png',
    accentHex: '#38BDF8',
    category: 'Backcountry Snowboarding Survival Game',
    tagline: 'Carve Alaskan spines, drop 400ft granite cliffs & survive alpine whiteouts.',
  };

  for (const archId of ['cinematic_action_poster', 'game_hud_keyart', 'editorial_magazine_cover']) {
    const html = buildEditorialCoverHtml({
      width: 1080,
      height: 1350,
      archetypeId: archId,
      creative: {
        eyebrow: 'BACKCOUNTRY SURVIVAL',
        coverHeadline: 'Drop the Alaskan Spine',
        accentPhrase: 'Alaskan Spine',
        subheadline: '400ft sheer cliff drops and whiteout carving physics live in browser.',
        shortDomain: 'sentaient.com/elevate',
        heroStat: { value: '416FT', label: 'CLIFF DROP' },
      },
      brandMeta: elevateMeta,
      issueNumber: '01',
    });
    assert.ok(html.includes('<img src="/public/elevate_'), `${archId} must embed full-bleed Elevate key-art image`);
  }

  // Ensure Elevate rotates across full-bleed visual archetypes (including split diptych & bento),
  // bans text-only/PDF boxes, removes forced editorial_poster hijack, and caps carousels at 4
  const elevateDna = loadBrandCreativeDna('elevate');
  assert.deepEqual(elevateDna.allowedArchetypes, [
    'cinematic_action_poster',
    'game_hud_keyart',
    'editorial_magazine_cover',
    'split_editorial_diptych',
    'bento_feature_grid',
  ]);
  assert.ok(elevateDna.bannedArchetypes.includes('bold_manifesto_quote'));
  assert.ok(elevateDna.bannedArchetypes.includes('monolith_hardware_frame'));
  assert.equal(elevateDna.defaultFormat, undefined);
  assert.equal(elevateDna.maxCarouselSlides, 4);

  const elevateDir = selectVisualDirection({ ledgerEntries: [], brandId: 'elevate', formatOverride: 'auto' });
  assert.ok(POST_FORMATS.includes(elevateDir.postFormat));
  assert.ok(elevateDna.allowedArchetypes.includes(elevateDir.archetypeId));

  const elevatePkg = buildDeterministicCreativePackage({
    candidate: { title: 'Drop off 400ft Alaskan cliffs', bodyText: 'Carve steep Alaskan spines and survive whiteouts.' },
    brandMeta: elevateMeta,
  });
  assert.equal(elevatePkg.slides[0].headline, 'Razor Alaskan spines');
  assert.ok(!/old playbook/i.test(JSON.stringify(elevatePkg.slides)));

  // Ensure visual QA hard-fails if banned PDF archetype slips into a visual-first brand
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_dna_qa_'));
  try {
    const qaBlocked = await runVisualQualityGate({
      imagePaths: [path.join(REPO_ROOT, 'public', 'elevate_action_hero.jpg')],
      brand: elevateMeta,
      copy: { hook: 'Drop the Alaskan Spine' },
      archetypeId: 'bold_manifesto_quote',
      outDir: tmpDir,
      geminiApiKey: '',
    });
    assert.equal(qaBlocked.passed, false);
    assert.ok(qaBlocked.blockingIssues.some((msg) => /banned/i.test(msg)));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});


test('cmo-guardrails blocks cryptic acronyms (0ms/Oms, telemetry, robotic jargon), auto-heals drafts, and enforces prominent brand lockups across all 15 brands', async () => {
  const dnaRoot = loadBrandCreativeDna();
  const brandIds = Object.keys(dnaRoot.brands || {});
  assert.equal(brandIds.length, 15);

  // Every single one of the 15 brands MUST have a plain-English appDescriptor, hooks, 3 featureBenefits, and pass CMO audit
  for (const id of brandIds) {
    const dna = loadBrandCreativeDna(id);
    assert.ok(dna.appDescriptor && dna.appDescriptor.length >= 8, `${id} missing appDescriptor`);
    assert.ok(Array.isArray(dna.plainEnglishHooks) && dna.plainEnglishHooks.length >= 2, `${id} missing plainEnglishHooks`);
    assert.ok(Array.isArray(dna.featureBenefits) && dna.featureBenefits.length === 3, `${id} must have 3 featureBenefits`);
    const audit = auditCmoCreativePackage({
      brandId: id,
      brandName: dna.name,
      dna,
      creative: {
        coverHeadline: dna.plainEnglishHooks[0],
        subheadline: `${dna.featureBenefits[0]}.`,
        heroStat: dna.hudMetrics?.[0] || { value: '24/7 LIVE', label: 'READY NOW' },
        appDescriptor: dna.appDescriptor,
        featureBenefits: dna.featureBenefits,
      },
    });
    assert.equal(audit.passed, true, `${id} failed CMO audit: ${audit.violations.join('; ')}`);
  }

  // Bad Sphinx "Oms" / "telemetry" post MUST fail CMO audit hard
  const badSphinxAudit = auditCmoCreativePackage({
    brandId: 'sphinx',
    brandName: 'Sphinx',
    dna: loadBrandCreativeDna('sphinx'),
    creative: {
      coverHeadline: 'Outrun the shockwave',
      subheadline: 'Triangulate seismic telemetry before the ground even shifts.',
      heroStat: { value: '0ms', label: 'TRUE ZERO LAG' },
      appDescriptor: '',
      featureBenefits: [],
    },
  });
  assert.equal(badSphinxAudit.passed, false);
  assert.equal(badSphinxAudit.checks.noCrypticJargon, false);
  assert.equal(badSphinxAudit.checks.hasFeatureBenefits, false);

  // Bad Elevate robotic jargon MUST fail CMO audit hard
  const badElevateAudit = auditCmoCreativePackage({
    brandId: 'elevate',
    brandName: 'Elevate',
    dna: loadBrandCreativeDna('elevate'),
    creative: {
      coverHeadline: 'Mastering high consequence lines in technical alpine terrain',
      subheadline: 'Technical alpine terrain execution.',
      heroStat: { value: '416FT', label: 'CLIFF DROP' },
      appDescriptor: '3D Snowboarding Survival Game',
      featureBenefits: ['One benefit only'],
    },
  });
  assert.equal(badElevateAudit.passed, false);
  assert.equal(badElevateAudit.checks.noCrypticJargon, false);

  // enforceCmoGuardrails MUST auto-heal offending jargon into crisp plain-English hooks + 3 featureBenefits
  const healedSphinx = enforceCmoGuardrails({
    brandMeta: { id: 'sphinx', name: 'Sphinx', category: 'Real-Time Disaster Alerts' },
    dna: loadBrandCreativeDna('sphinx'),
    creative: {
      coverHeadline: 'OMS zero lag alert',
      subheadline: 'Triangulate seismic telemetry before sirens.',
      heroStat: { value: '0ms', label: 'ZERO LAG' },
      featureBenefits: [],
    },
  });
  assert.equal(healedSphinx.audit.passed, true);
  assert.ok(!/\b(0ms|oms|telemetry|triangulat)/i.test(JSON.stringify(healedSphinx.creative)));
  assert.equal(healedSphinx.creative.featureBenefits.length, 3);

  // Rendered HTML for sculptural_data_poster & cinematic_action_poster MUST include >=96px logo, >=42px brand name, descriptor & benefits
  const sphinxHtml = buildEditorialCoverHtml({
    width: 1080,
    height: 1350,
    archetypeId: 'sculptural_data_poster',
    creative: healedSphinx.creative,
    brandMeta: {
      id: 'sphinx',
      name: 'Sphinx',
      webUrl: 'https://sentaient.com/sphinx',
      heroAsset: 'public/autopilot_command_center.jpg',
      logoAsset: 'public/sphinx_logo_final.png',
    },
  });
  assert.ok(sphinxHtml.includes('width:114px;height:114px'), 'Sphinx logo chip must be >=114px');
  assert.ok(sphinxHtml.includes('font-size:58px'), 'Sphinx brand name must be >=58px');
  assert.ok(sphinxHtml.includes('font-size:28px'), 'Sphinx website URL must be >=28px');
  assert.ok(sphinxHtml.includes('font-size:20px;font-weight:800'), 'Sphinx CTA pill must be >=20px bold');
  assert.ok(!sphinxHtml.includes('backdrop-filter'), 'Must not include backdrop-filter (causes Chromium --disable-gpu tile artifact)');
  assert.ok(sphinxHtml.includes('REAL-TIME DISASTER &amp; SAFETY ALERTS'), 'Sphinx appDescriptor must render');
  assert.ok(sphinxHtml.includes(healedSphinx.creative.featureBenefits[0].replace(/&/g, '&amp;')), 'Sphinx featureBenefits must render on visual');
  assert.ok(!/>Oms</i.test(sphinxHtml) && !/>0ms</i.test(sphinxHtml), 'Must never render cryptic Oms/0ms headline');

  // visual-qa hard-fails if cryptic jargon slips into creative object
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_cmo_qa_'));
  try {
    const qaFail = await runVisualQualityGate({
      imagePaths: [path.join(REPO_ROOT, 'public', 'autopilot_command_center.jpg')],
      brand: { id: 'sphinx', name: 'Sphinx' },
      copy: { hook: 'Outrun the shockwave' },
      creative: {
        coverHeadline: 'OMS zero lag',
        subheadline: 'Triangulate seismic telemetry.',
        heroStat: { value: '0ms', label: 'ZERO LAG' },
        featureBenefits: [],
      },
      outDir: tmpDir,
      geminiApiKey: '',
    });
    assert.equal(qaFail.passed, false);
    assert.ok(qaFail.blockingIssues.some((m) => /CMO Guardrail/i.test(m)));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('platform-rate-limits hard-clamps caps, enforces 24h/cooldown/same-brand ceilings, filters per-IG account placements, and diversifies LinkedIn copy', async () => {
  // 1. Absolute hard caps cannot be exceeded by user config
  const clamped = normalizePlatformSafeLimits({
    linkedin: { maxPer24h: 99, minCooldownMinutes: 5 },
    facebook: { maxPer24h: 99 },
    instagramCentral: { maxTotalPer24h: 100, maxFeedPer24h: 50 },
    instagramPerAccount: { maxTotalPer24h: 50, maxFeedPer24h: 25 },
    x: { maxPer24h: 40 },
    tiktok: { maxPer24h: 30 },
    youtube: { maxPer24h: 12 },
  });
  assert.equal(clamped.linkedin.maxPer24h, HARD_PLATFORM_CEILINGS.linkedin.absoluteHardMax);
  assert.equal(clamped.linkedin.minCooldownMinutes, 60);
  assert.equal(clamped.facebook.maxPer24h, HARD_PLATFORM_CEILINGS.facebook.absoluteHardMax);
  assert.equal(clamped.instagramCentral.maxTotalPer24h, HARD_PLATFORM_CEILINGS.instagramCentral.absoluteHardMaxTotal);
  assert.equal(clamped.instagramPerAccount.maxTotalPer24h, HARD_PLATFORM_CEILINGS.instagramPerAccount.absoluteHardMaxTotal);
  assert.equal(clamped.x.maxPer24h, HARD_PLATFORM_CEILINGS.x.absoluteHardMax);
  assert.equal(clamped.tiktok.maxPer24h, HARD_PLATFORM_CEILINGS.tiktok.absoluteHardMax);
  assert.equal(clamped.youtube.maxPer24h, HARD_PLATFORM_CEILINGS.youtube.absoluteHardMax);

  // 2. Per-platform & per-IG-account enforcement
  const now = new Date('2026-12-23T06:00:00Z');
  const hAgo = (h) => new Date(now.getTime() - h * 3600 * 1000).toISOString();
  const sampleLedger = [
    {
      runId: 'r1',
      status: 'published',
      brandId: 'elevate',
      publishedAt: hAgo(2),
      platforms: ['instagram', 'facebook', 'linkedin', 'telegram'],
      liveUrls: [
        { platform: 'linkedin', postId: 'li1' },
        { platform: 'facebook', postId: 'fb1' },
        { platform: 'telegram', postId: 'tg1' },
        { platform: 'instagram', accountId: '17841467094169108', placement: 'post', postId: 'p1' },
        { platform: 'instagram', accountId: '17841466889608731', placement: 'post', postId: 'p2' },
      ],
    },
    {
      runId: 'r2',
      status: 'published',
      brandId: 'sphinx',
      publishedAt: hAgo(7),
      platforms: ['instagram', 'facebook', 'linkedin'],
      liveUrls: [
        { platform: 'linkedin', postId: 'li2' },
        { platform: 'facebook', postId: 'fb2' },
        { platform: 'instagram', accountId: '17841467094169108', placement: 'post', postId: 'p3' },
        { platform: 'instagram', accountId: '17841467094169108', placement: 'story', postId: 's1' },
      ],
    },
    {
      runId: 'r3',
      status: 'published',
      brandId: 'mindwave',
      publishedAt: hAgo(11),
      platforms: ['instagram'],
      liveUrls: [
        { platform: 'instagram', accountId: '17841467094169108', placement: 'post', postId: 'p4' },
      ],
    },
    {
      runId: 'r4',
      status: 'published',
      brandId: 'legaleagle',
      publishedAt: hAgo(16),
      platforms: ['instagram'],
      liveUrls: [
        { platform: 'instagram', accountId: '17841467094169108', placement: 'post', postId: 'p5' },
      ],
    },
  ];

  const check = filterTargetsBySafeCeilings({
    platforms: ['instagram', 'facebook', 'linkedin', 'telegram'],
    brandId: 'fantasyquant',
    instagramTargets: ['17841467094169108', '17841466889608731', '17841499999999999'],
    instagramPlacements: ['post', 'story'],
    ledgerEntries: sampleLedger,
    now,
  });

  // LinkedIn is at 2/2 in 24h -> MUST be blocked
  assert.equal(check.allowedPlatforms.includes('linkedin'), false);
  // Central IG @9108 is at 4/4 Feed posts -> Feed blocked, Story STILL allowed
  assert.deepEqual(check.allowedInstagramAccountPlacements['17841467094169108'], ['story']);
  // Central IG @8731 is at 1/4 Feed & 2h < 3h feed cooldown -> Feed blocked, Story allowed
  assert.deepEqual(check.allowedInstagramAccountPlacements['17841466889608731'], ['story']);
  // Untouched app IG @9999 -> BOTH post + story allowed!
  assert.deepEqual(check.allowedInstagramAccountPlacements['17841499999999999'], ['post', 'story']);
  assert.equal(check.allowedPlatforms.includes('instagram'), true);
  assert.equal(check.allowedPlatforms.includes('facebook'), true);
  assert.equal(check.allowedPlatforms.includes('telegram'), true);

  // Same-brand LinkedIn 48h cooldown check (even when 24h count is 0)
  const sameBrandCheck = filterTargetsBySafeCeilings({
    platforms: ['linkedin'],
    brandId: 'elevate',
    ledgerEntries: [{
      runId: 'old_li',
      status: 'published',
      brandId: 'elevate',
      publishedAt: hAgo(30),
      platforms: ['linkedin'],
      liveUrls: [{ platform: 'linkedin', postId: 'li_old' }],
    }],
    now,
  });
  assert.equal(sameBrandCheck.allowedPlatforms.includes('linkedin'), false);
  assert.ok(sameBrandCheck.blockedPlatforms[0].reason.includes('same-brand cooldown'));

  // 3. LinkedIn narrative variety: across 12 titles, NOT all use "Before:" / "Old way:"
  const titles = [
    'Alpha Launch Update',
    'Beta Signal Breakdown',
    'Gamma Workflow Notes',
    'Delta Strategy Guide',
    'Epsilon Speed Gains',
    'Zeta Field Report',
    'Eta Playbook Release',
    'Theta Market Read',
  ];
  const liPosts = titles.map((t) =>
    buildDeterministicCreativePackage({
      candidate: { title: t, bodyText: 'Focus on crisp outcomes and real browser speed for everyday users.' },
      brandMeta: { id: 'sphinx', name: 'Sphinx', webUrl: 'https://sentaient.com/sphinx' },
    }).captions.linkedin
  );
  const beforeCount = liPosts.filter((p) => /^Before:/m.test(p)).length;
  const bulletCount = liPosts.filter((p) => /^• /m.test(p)).length;
  const hotTakeCount = liPosts.filter((p) => /^Hot take:/m.test(p)).length;
  assert.ok(beforeCount < liPosts.length, 'LinkedIn must not repeat Before/After template on every post');
  assert.ok(bulletCount >= 1 && hotTakeCount >= 1, `Expected varied LinkedIn styles, got before=${beforeCount}, bullet=${bulletCount}, hotTake=${hotTakeCount}`);

  // 4. publishDirectInstagram respects media.allowedInstagramAccountPlacements
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_ig_ceil_'));
  const cardPath = path.join(tmpDir, 'card.png');
  fs.writeFileSync(cardPath, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'));
  const igCalls = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    igCalls.push(String(url));
    if (String(url).includes('/media_publish')) {
      return new Response(JSON.stringify({ id: 'ig_pub_1' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (String(url).includes('fields=permalink')) {
      return new Response(JSON.stringify({ permalink: 'https://instagram.com/p/test' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return new Response(JSON.stringify({ id: 'container_1' }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  try {
    const res = await publishDirectInstagram({
      brand: { id: 'fantasyquant', name: 'Fantasy Quant' },
      copy: { shortPost: 'Test IG ceiling filter' },
      media: {
        cardPath,
        instagramPlacements: ['post', 'story'],
        allowedInstagramAccountPlacements: {
          '17841499999999999': ['post'],
        },
      },
      runId: 'ceil_test',
      env: {
        META_PAGE_ACCESS_TOKEN: 'real_meta_token_1234567890',
        INSTAGRAM_ALWAYS_PUBLISH_IDS: '17841467094169108,17841466889608731',
        INSTAGRAM_ACCOUNT_ID: '17841499999999999',
        SUPABASE_URL: 'https://dummy.supabase.co',
      },
    });
    assert.ok(igCalls.every((u) => !u.includes('17841467094169108') && !u.includes('17841466889608731')), 'Capped central IG accounts must be skipped');
    assert.ok(res.accountResults.length <= 1);
  } finally {
    globalThis.fetch = origFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('editorial-studio enforces WCAG contrast, blocks polluted legacy hero assets, and fixes MindWave dangling/duplicate slide copy', () => {
  // 1. Every brand darkAccent achieves >= 7.0:1 contrast on #050A14, and pickAccessibleTextColor achieves >= 7.0:1
  for (const [brandId, pal] of Object.entries(BRAND_EDITORIAL_PALETTES)) {
    const darkRatio = computeContrastRatio(pal.darkAccent, '#050A14');
    assert.ok(darkRatio >= 7.0, `${brandId} darkAccent ${pal.darkAccent} contrast on #050A14 is ${darkRatio} (< 7.0)`);
    const ctaText = pickAccessibleTextColor(pal.darkAccent);
    const ctaRatio = computeContrastRatio(pal.darkAccent, ctaText);
    assert.ok(ctaRatio >= 7.0, `${brandId} CTA text ${ctaText} on ${pal.darkAccent} is ${ctaRatio} (< 7.0)`);
  }

  // 2. Polluted legacy assets are blocked even if injected via brandProfile/brandMeta
  const pollutedProfile = {
    assets: {
      heroAsset: 'public/mirror_lake_hero.jpg',
      approvedGallery: ['public/mirror_lake_hero.jpg', 'public/ocean_hero.jpg', 'public/hero_slide_mindwave.jpg'],
    },
  };
  const mwCreative = buildDeterministicCreativePackage({
    candidate: {
      title: 'Calibrate deep focus with synchronized binaural brainwave acoustics',
      bodyText: 'MindWave blends precision binaural beats and soothing visual waves in one calm studio. Quiet racing thoughts fast without noisy playlists.',
    },
    brandMeta: {
      id: 'mindwave',
      name: 'MindWave',
      webUrl: 'https://sentaient.com/mindwave',
      heroAsset: 'public/mirror_lake_hero.jpg',
      tagline: 'Focus, calm & deep-sleep soundscapes in your browser.',
    },
    brandProfile: pollutedProfile,
  });

  // Dangling modifiers must never terminate the headline
  const lastWord = mwCreative.coverHeadline.split(/\s+/).pop().toLowerCase().replace(/[^a-z]/g, '');
  assert.ok(!['binaural', 'synchronized', 'acoustic'].includes(lastWord), `Headline ended on dangling modifier: "${mwCreative.coverHeadline}"`);

  // Slide 2 body, Slide 4 body, and Slide 4 takeaway must not repeat verbatim
  assert.notEqual(mwCreative.slides[0].body, mwCreative.slides[2].body, 'Slide 2 and Slide 4 bodies must differ');
  assert.notEqual(mwCreative.slides[0].body, mwCreative.slides[2].takeaway, 'Slide 2 body and Slide 4 takeaway must differ');

  // Rendered cover & carousel endcard must never reference any banned polluted asset
  const coverHtml = buildEditorialCoverHtml({
    archetypeId: 'monolith_hardware_frame',
    creative: mwCreative,
    brandMeta: { id: 'mindwave', name: 'MindWave', webUrl: 'https://sentaient.com/mindwave' },
    brandProfile: pollutedProfile,
  });
  const endcardHtml = buildCarouselSlideHtml({
    archetypeId: 'monolith_hardware_frame',
    slideKind: 'endcard',
    slideNumber: 5,
    totalSlides: 5,
    creative: mwCreative,
    brandMeta: { id: 'mindwave', name: 'MindWave', webUrl: 'https://sentaient.com/mindwave', tagline: 'Focus, calm & deep-sleep soundscapes.' },
    brandProfile: pollutedProfile,
  });
  for (const bannedFile of BANNED_POLLUTED_HERO_ASSETS) {
    assert.ok(!coverHtml.includes(bannedFile), `Cover HTML leaked banned asset: ${bannedFile}`);
    assert.ok(!endcardHtml.includes(bannedFile), `Endcard HTML leaked banned asset: ${bannedFile}`);
  }
  assert.ok(endcardHtml.includes('color:#F8FAFC'), 'Endcard subtext must render crisp #F8FAFC on dark backgrounds');
  assert.ok(
    coverHtml.includes('mindwave_focus_keyart.jpg') ||
      coverHtml.includes('mindwave_calm_sanctuary.jpg') ||
      coverHtml.includes('mindwave_sleep_waves.jpg') ||
      coverHtml.includes('/public/app-media/mindwave/'),
    'Expected clean MindWave key art or connected app-media capture on cover'
  );

  // Brand Creative DNA config itself must contain zero banned assets
  const dnaRaw = fs.readFileSync(path.join(REPO_ROOT, 'autopilot/publisher/config/brand-creative-dna.json'), 'utf-8');
  for (const bannedFile of BANNED_POLLUTED_HERO_ASSETS) {
    assert.ok(!dnaRaw.includes(bannedFile), `brand-creative-dna.json still references banned asset: ${bannedFile}`);
  }
});

test('visual-art-generator builds zero-text per-post prompts, parses Gemini image responses, and all 15 brands have unique multi-image rotating galleries', async () => {
  // 1. Prompt builder creates distinct zero-text prompts per post & slide
  const p1 = buildVisualArtPrompt({
    brandMeta: { id: 'sphinx', name: 'Sphinx' },
    creative: { coverHeadline: 'Know Seconds Before Sirens Sound', subheadline: 'Live storm and quake alerts.' },
    slideIndex: 0,
    totalVariants: 2,
    seed: 'run_a',
  });
  const p2 = buildVisualArtPrompt({
    brandMeta: { id: 'sphinx', name: 'Sphinx' },
    creative: { coverHeadline: 'Protect Your Home Perimeter Live', subheadline: 'Instant safety notifications.' },
    slideIndex: 0,
    totalVariants: 2,
    seed: 'run_b',
  });
  assert.notEqual(p1, p2, 'Two posts for the same brand must generate distinct visual art prompts');
  assert.match(p1, /ZERO text/i);
  assert.match(p1, /ZERO logos/i);

  // 2. generatePostVisualArt parses mocked Gemini image response & saves normalized JPEG
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_visart_'));
  const fakePng = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGP4z8BAEmIY1TCqYQQHAQBTQwEP5F236AAAAABJRU5ErkJggg==',
    'base64'
  );
  // Pad valid PNG dimensions? Sharp handles any valid PNG — create a 64x64 PNG dynamically via sharp
  const sharp = (await import('sharp')).default;
  const noisy = Buffer.alloc(240 * 320 * 3);
  for (let i = 0; i < noisy.length; i += 1) noisy[i] = (i * 37 + (i >>> 3) * 17) & 255;
  const realSampleBuf = await sharp(noisy, { raw: { width: 240, height: 320, channels: 3 } }).png().toBuffer();

  try {
    const okRes = await generatePostVisualArt({
      brandMeta: { id: 'sphinx', name: 'Sphinx' },
      creative: { coverHeadline: 'Storm Warnings Before Sirens' },
      postFormat: 'editorial_poster',
      outDir: tmpDir,
      runId: 'mock_ok',
      env: { GEMINI_API_KEY: 'test_gemini_key_123456' },
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ inlineData: { mimeType: 'image/png', data: realSampleBuf.toString('base64') } }],
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        ),
    });
    assert.equal(okRes.source, 'ai_bespoke');
    assert.equal(okRes.paths.length, 1);
    assert.ok(fs.existsSync(okRes.paths[0]));

    // Disabled / missing key falls back gracefully
    const offRes = await generatePostVisualArt({
      brandMeta: { id: 'sphinx', name: 'Sphinx' },
      creative: { coverHeadline: 'Storm Warnings Before Sirens' },
      outDir: tmpDir,
      creativeControls: { autoGenerateBackgrounds: false },
      env: { GEMINI_API_KEY: 'test_gemini_key_123456' },
    });
    assert.equal(offRes.source, 'gallery_rotated');
    assert.equal(offRes.paths.length, 0);

    // 3. buildEditorialCoverHtml & buildCarouselSlideHtml serve /dynamic/0 when dynamicHeroPaths passed
    const dynCover = buildEditorialCoverHtml({
      archetypeId: 'monolith_hardware_frame',
      creative: { coverHeadline: 'Test Dynamic Backdrop', shortDomain: 'sentaient.com/sphinx' },
      brandMeta: { id: 'sphinx', name: 'Sphinx' },
      dynamicHeroPaths: okRes.paths,
    });
    const dynSlide = buildCarouselSlideHtml({
      archetypeId: 'cinematic_action_poster',
      slideKind: 'endcard',
      creative: { coverHeadline: 'Test Dynamic Backdrop', shortDomain: 'sentaient.com/sphinx' },
      brandMeta: { id: 'sphinx', name: 'Sphinx' },
      dynamicHeroPaths: okRes.paths,
    });
    assert.ok(dynCover.includes('/dynamic/0'), 'Cover must use dynamic bespoke backdrop when supplied');
    assert.ok(dynSlide.includes('/dynamic/0'), 'Carousel slide must use dynamic bespoke backdrop when supplied');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    void fakePng;
  }

  // 4. Static gallery automatically rotates across consecutive posts for EVERY archetype
  const sphinxCover1 = buildEditorialCoverHtml({
    archetypeId: 'monolith_hardware_frame',
    issueNumber: '01',
    creative: { coverHeadline: 'Storm Alert Alpha', shortDomain: 'sentaient.com/sphinx' },
    brandMeta: { id: 'sphinx', name: 'Sphinx' },
  });
  const sphinxCover2 = buildEditorialCoverHtml({
    archetypeId: 'monolith_hardware_frame',
    issueNumber: '02',
    creative: { coverHeadline: 'Home Shield Beta', shortDomain: 'sentaient.com/sphinx' },
    brandMeta: { id: 'sphinx', name: 'Sphinx' },
  });
  const extractImg = (html) => (html.match(/<img src="(\/public\/(?:sphinx_|app-media\/sphinx\/)[^"]+)"/) || [])[1];
  const img1 = extractImg(sphinxCover1);
  const img2 = extractImg(sphinxCover2);
  assert.ok(img1 && img2, 'Expected valid hero image URLs on both Sphinx covers');

  // Check across issues 01..06 that BOTH Sphinx gallery images get used (no stuck index 0!)
  const seenSphinx = new Set();
  for (let n = 1; n <= 6; n += 1) {
    const h = buildEditorialCoverHtml({
      archetypeId: 'monolith_hardware_frame',
      issueNumber: String(n).padStart(2, '0'),
      creative: { coverHeadline: `Alert Check ${n}`, shortDomain: 'sentaient.com/sphinx' },
      brandMeta: { id: 'sphinx', name: 'Sphinx' },
    });
    seenSphinx.add(extractImg(h));
  }
  assert.ok(seenSphinx.size >= 2, `Expected Sphinx cover to rotate across >=2 backdrops, saw: ${[...seenSphinx]}`);

  // 5. ALL 15 brands in brand-creative-dna.json have >= 2 clean existing images and UNIQUE heroGallery[0]
  const dnaFull = JSON.parse(
    fs.readFileSync(path.join(REPO_ROOT, 'autopilot/publisher/config/brand-creative-dna.json'), 'utf-8')
  );
  const primarySet = new Set();
  for (const [id, b] of Object.entries(dnaFull.brands)) {
    const gal = b.heroGallery || [];
    assert.ok(gal.length >= 2, `Brand ${id} should have >= 2 rotating backdrops, got ${gal.length}`);
    for (const rel of gal) {
      assert.ok(fs.existsSync(path.join(REPO_ROOT, rel)), `Missing gallery file for ${id}: ${rel}`);
      assert.ok(!BANNED_POLLUTED_HERO_ASSETS.has(path.basename(rel)), `Banned asset in ${id}: ${rel}`);
    }
    assert.ok(!primarySet.has(gal[0]), `Duplicate primary heroGallery[0] across brands: ${id} -> ${gal[0]}`);
    primarySet.add(gal[0]);
  }
});

test('connected 15-app media registry & smart selector cover all apps without repetition', () => {
  const EXPECTED_BRANDS = [
    'sentaient',
    'sphinx',
    'contangoquant',
    'liquid',
    'pyramid',
    'autopilot',
    'maya',
    'matrix',
    'lightspeed',
    'legaleagle',
    'mindwave',
    'elevate',
    'icebreaker',
    'interstellar',
    'fantasyquant',
  ];

  const registry = loadAppMediaRegistry({ forceReload: true });
  assert.ok(registry?.brands, 'Expected app-media-registry.json to load with brands map');

  for (const id of EXPECTED_BRANDS) {
    const entry = registry.brands[id];
    assert.ok(entry, `Missing registry entry for ${id}`);
    assert.equal(entry.hasWorld3d, true, `${id} must have hasWorld3d=true`);
    assert.equal(entry.hasDemoImages, true, `${id} must have hasDemoImages=true`);
    assert.equal(entry.hasDemoVideo, true, `${id} must have hasDemoVideo=true`);
    for (const asset of entry.assets || []) {
      const fullPath = path.join(REPO_ROOT, asset.path);
      assert.ok(fs.existsSync(fullPath), `Missing captured media asset on disk for ${id}: ${asset.path}`);
    }
  }

  const demoPick = selectBestBackgroundForSlide({
    brandId: 'sphinx',
    archetypeId: 'monolith_hardware_frame',
    slideIndex: 0,
    slideKind: 'cover',
    headline: 'Inside the live dashboard demo UI',
    usedPaths: new Set(),
  });
  assert.equal(demoPick.type, 'app_demo_ui', `Expected app_demo_ui for demo cover, got ${demoPick.type}`);

  const used = new Set();
  const fullBleedPick = selectBestBackgroundForSlide({
    brandId: 'sphinx',
    archetypeId: 'cinematic_action_poster',
    slideIndex: 2,
    slideKind: 'contrast',
    headline: 'Explore the 3D world universe',
    usedPaths: used,
  });
  assert.equal(fullBleedPick.type, 'editorial_keyart', `Full-bleed archetypes must ONLY pick clean editorial_keyart, got ${fullBleedPick.type}`);
  assert.ok(!/world\.jpg|demo_0\d\.jpg/i.test(fullBleedPick.path), 'Full-bleed archetypes must never pick world.jpg or demo screenshots');
  assert.ok(used.has(fullBleedPick.path), 'Selector must record chosen path in usedPaths');

  const secondPick = selectBestBackgroundForSlide({
    brandId: 'sphinx',
    archetypeId: 'cinematic_action_poster',
    slideIndex: 2,
    slideKind: 'contrast',
    headline: 'Explore the 3D world universe',
    usedPaths: used,
  });
  assert.notEqual(secondPick.path, fullBleedPick.path, 'Selector must avoid repeating paths already in usedPaths');

  const pool = getBrandMediaPool('autopilot');
  assert.ok(pool.world3d.length >= 1, 'Expected AutoPilot world3d asset');
  assert.ok(pool.appDemoUi.length >= 1, 'Expected AutoPilot appDemoUi asset');

  const demoVideoPath = getBrandDemoVideoPath('autopilot');
  assert.ok(demoVideoPath && demoVideoPath.endsWith('.mp4') && fs.existsSync(demoVideoPath), 'Expected existing demo.mp4 for AutoPilot');
});

test('brand profile manager enforces exact char limits, official API syncs, and read-only copy kits', async () => {
  const {
    SOCIAL_PROFILE_CAPABILITIES,
    buildBrandProfileKit,
    syncTelegramProfile,
    syncFacebookPagePicture,
    syncBlueskyProfile,
  } = await import('../src/profile-manager.mjs');

  assert.equal(SOCIAL_PROFILE_CAPABILITIES.telegram.apiMode, 'direct_api');
  assert.equal(SOCIAL_PROFILE_CAPABILITIES.bluesky.apiMode, 'direct_api');
  assert.equal(SOCIAL_PROFILE_CAPABILITIES.facebook.canEditAvatar, true);
  assert.equal(SOCIAL_PROFILE_CAPABILITIES.facebook.canEditBio, false);
  assert.equal(SOCIAL_PROFILE_CAPABILITIES.instagram.apiMode, 'copy_kit');
  assert.equal(SOCIAL_PROFILE_CAPABILITIES.tiktok.bioMaxChars, 80);

  const kit = buildBrandProfileKit({
    id: 'sphinx',
    name: 'Sphinx',
    category: 'Real Estate & Geospatial Intelligence',
    webUrl: 'https://sentaient.com/sphinx',
    approvedFacts: ['Instant parcel intel, severe weather radar, and site risk analysis built for real-world operators across every US county.'],
    assets: { logoAsset: 'public/sphinx_logo_final.png' },
  }, { handles: ['@sphinx_defense'] });

  assert.ok(kit.bios.instagram.length <= 150);
  assert.ok(kit.bios.tiktok.length <= 80);
  assert.ok(kit.bios.x.length <= 160);
  assert.ok(kit.bios.telegram.length <= 255);
  assert.equal(kit.logoPath, '/sphinx_logo_final.png');

  const tgCalls = [];
  const fakeFetch = async (url, opts) => {
    tgCalls.push({ url, method: opts?.method || 'GET' });
    return {
      ok: true,
      status: 200,
      json: async () => ({ ok: true, accessJwt: 'jwt', did: 'did:plc:123', blob: { ref: 'b' }, value: {} }),
    };
  };

  const tgRes = await syncTelegramProfile({ chatId: '@test', title: 'Sphinx', bio: 'Hello', botToken: 'tok123', fetchImpl: fakeFetch });
  assert.equal(tgRes.ok, true);
  assert.ok(tgCalls.some((c) => c.url.includes('setChatDescription')));
  assert.ok(tgCalls.some((c) => c.url.includes('setChatTitle')));

  const fbRes = await syncFacebookPagePicture({ pageId: '123', pageAccessToken: 'tok', logoUrl: 'https://sentaient.com/sphinx_logo_final.png', fetchImpl: fakeFetch });
  assert.equal(fbRes.ok, true);
  assert.deepEqual(fbRes.updatedFields, ['avatar']);

  const bsRes = await syncBlueskyProfile({ handle: 'sentaient.bsky.social', appPassword: 'pw', displayName: 'Sphinx', bio: 'Bio', fetchImpl: fakeFetch });
  assert.equal(bsRes.ok, true);
  assert.deepEqual(bsRes.updatedFields, ['title', 'bio']);
});

test('markLibraryItemPublishedInSupabase, direct Meta metrics, and enriched calibrateProjections work cleanly', async () => {
  const { markLibraryItemPublishedInSupabase } = await import('../src/library-publisher.mjs');
  const { fetchDirectMetaMetricsForEntry, calibrateProjections } = await import('../src/performance-eval.mjs');

  const calls = [];
  const fakeSbFetch = async (url, opts) => {
    calls.push({ url, method: opts?.method || 'GET', body: opts?.body ? JSON.parse(opts.body) : null });
    if (opts?.method === 'PATCH') return { ok: true, status: 204, text: async () => '' };
    return { ok: true, status: 200, json: async () => [{ id: 'ap_123', status: 'ready_to_publish', details: { scores: { overall: 94 } } }] };
  };
  const wb = await markLibraryItemPublishedInSupabase({
    libraryId: 'ap_123',
    runId: 'lib_sphinx_1',
    status: 'published',
    platforms: ['instagram', 'facebook'],
    liveUrls: [{ platform: 'facebook', url: 'https://fb.com/1', postId: '111_222' }],
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SECRET_KEY: 'sb_secret_test' },
    fetchImpl: fakeSbFetch,
  });
  assert.equal(wb.ok, true);
  assert.equal(wb.mode, 'updated');
  const patchCall = calls.find((c) => c.method === 'PATCH');
  assert.equal(patchCall.body.status, 'published');
  assert.equal(patchCall.body.details.publishCategory, 'posted');
  assert.equal(patchCall.body.details.postedRunId, 'lib_sphinx_1');

  const freshCalls = [];
  const fakeFreshFetch = async (url, opts) => {
    freshCalls.push({ url, method: opts?.method || 'GET', body: opts?.body ? JSON.parse(opts.body) : null });
    if (url.includes('order=content_number.desc')) {
      return { ok: true, status: 200, json: async () => [{ content_number: 1126 }] };
    }
    if (opts?.method === 'POST') return { ok: true, status: 201, text: async () => '' };
    return { ok: true, status: 200, json: async () => [] };
  };
  const wbFresh = await markLibraryItemPublishedInSupabase({
    libraryId: 'fresh_test_1',
    runId: 'lib_elevate_fresh_1',
    brandName: 'Elevate',
    title: 'Fresh Elevate Post',
    status: 'published',
    platforms: ['instagram'],
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SECRET_KEY: 'sb_secret_test' },
    fetchImpl: fakeFreshFetch,
  });
  assert.equal(wbFresh.ok, true);
  assert.equal(wbFresh.mode, 'inserted');
  const postCall = freshCalls.find((c) => c.method === 'POST');
  assert.equal(postCall.body.content_number, 1127);
  assert.equal(postCall.body.details.publishCategory, 'posted');

  const fakeMetaFetch = async (url) => {
    if (url.includes('180000001?fields=')) return { ok: true, json: async () => ({ like_count: 12, comments_count: 3 }) };
    if (url.includes('180000001/insights')) return { ok: true, json: async () => ({ data: [{ name: 'views', values: [{ value: 400 }] }, { name: 'reach', values: [{ value: 320 }] }, { name: 'saved', values: [{ value: 5 }] }] }) };
    return { ok: false, status: 400, json: async () => ({}) };
  };
  const metrics = await fetchDirectMetaMetricsForEntry(
    { liveUrls: [{ platform: 'instagram', postId: '180000001' }] },
    { META_PAGE_ACCESS_TOKEN: 'meta_tok' },
    fakeMetaFetch
  );
  assert.equal(metrics.views, 400);
  assert.equal(metrics.reach, 320);
  assert.equal(metrics.likes, 12);
  assert.equal(metrics.engagements, 20);

  const cal = calibrateProjections({
    publishedEntries: [
      {
        runId: 'r1',
        brandId: 'sphinx',
        brandName: 'Sphinx',
        title: 'Test Post',
        visualArchetype: 'cinematic_action_poster',
        libraryScore: 95,
        qaScore: 94,
        platforms: ['instagram'],
        liveUrls: [{ platform: 'instagram', postId: '180000001' }],
        actualMetrics: metrics,
      },
    ],
  });
  assert.equal(cal.totals.views, 400);
  assert.equal(cal.totals.engagements, 20);
  assert.equal(cal.brandLeaderboard[0].brandId, 'sphinx');
  assert.equal(cal.archetypePerformance[0].archetype, 'cinematic_action_poster');
  assert.equal(cal.topPerformingPosts[0].views, 400);
});

test('all 15 brands have >=3 clean zero-text editorialKeyart assets, zero banned polluted paths, and anti-repeat recentBackgroundPaths', async () => {
  const { loadAppMediaRegistry, getBrandMediaPool, selectBestBackgroundForSlide, BANNED_BASENAMES } = await import('../src/app-media-selector.mjs');
  const registry = loadAppMediaRegistry({ forceReload: true });
  const brands = Object.keys(registry.brands || {});
  assert.ok(brands.length >= 15, `Expected >=15 brands, got ${brands.length}`);

  for (const bId of brands) {
    const pool = getBrandMediaPool(bId);
    assert.ok(pool.editorialKeyart.length >= 3, `${bId} needs >=3 clean editorialKeyart assets, found ${pool.editorialKeyart.length}`);
    for (const item of pool.editorialKeyart) {
      const base = path.basename(item.path).toLowerCase();
      assert.equal(BANNED_BASENAMES.has(base), false, `${bId} references banned asset ${base}`);
      assert.equal(fs.existsSync(path.join(REPO_ROOT, item.path)), true, `${bId} missing file on disk: ${item.path}`);
    }
  }

  const recent = new Set(getBrandMediaPool('legaleagle').editorialKeyart.slice(0, 2).map((a) => a.path));
  const pick = selectBestBackgroundForSlide({
    brandId: 'legaleagle',
    archetypeId: 'editorial_magazine_cover',
    slideIndex: 0,
    slideKind: 'cover',
    headline: 'Stop Missing Contract Deadlines',
    recentBackgroundPaths: recent,
    usedPaths: new Set(),
  });
  assert.equal(recent.has(pick.path), false, 'Selector must avoid repeating recentBackgroundPaths across runs');
});

test('native IG Story layouts, comparison_vs_card headers, and carousel contrast slide maximize readability', async () => {
  const { STORY_LAYOUTS, buildNativeStoryHtml, buildEditorialCoverHtml, buildCarouselSlideHtml } = await import('../src/editorial-studio.mjs');
  assert.equal(STORY_LAYOUTS.length, 4);

  const brandMeta = { id: 'autopilot', name: 'AutoPilot', webUrl: 'https://sentaient.com/autopilot', logoAsset: 'public/autopilot_logo_final.png' };
  const creative = {
    coverHeadline: 'Turn One Idea Into 15 Posts',
    subheadline: 'Plan, design, publish, and learn autonomously across every social channel.',
    shortDomain: 'sentaient.com/autopilot',
    heroStat: { value: '6x', label: 'FORMAT DIVERSITY' },
    slides: [
      { kind: 'cover', headline: 'Turn One Idea Into 15 Posts' },
      { kind: 'contrast', oldWay: 'Hours spent tweaking identical templates every morning.', newWay: 'AutoPilot rotates 11 visual layouts and learns what converts.' },
    ],
  };

  for (const layout of STORY_LAYOUTS) {
    const { html } = buildNativeStoryHtml({ layout, creative, brandMeta });
    assert.ok(html.includes('padding:260px 68px 285px 68px'), `${layout} must respect IG 9:16 Story safe padding`);
    assert.ok(html.includes('width:108px;height:108px'), `${layout} must render prominent 108px brand logo`);
    assert.ok(html.includes('font-size:58px'), `${layout} must render prominent 58px brand name`);
    if (layout === 'story_vs_split') {
      assert.ok(html.includes('THE OLD WAY'), 'story_vs_split must show THE OLD WAY pill');
      assert.ok(html.includes('WITH AUTOPILOT'), 'story_vs_split must show WITH AUTOPILOT pill');
    }
  }

  const vsCoverHtml = buildEditorialCoverHtml({ archetypeId: 'comparison_vs_card', creative, brandMeta });
  assert.ok(vsCoverHtml.includes('THE OLD WAY') && vsCoverHtml.includes('background:#DC2626'), 'comparison_vs_card must use high-contrast crimson THE OLD WAY pill');
  assert.ok(vsCoverHtml.includes('WITH AUTOPILOT'), 'comparison_vs_card must use prominent WITH [BRAND] pill');

  const slideHtml = buildCarouselSlideHtml({ slideKind: 'contrast', slideData: creative.slides[1], slideNumber: 2, totalSlides: 5, creative, brandMeta, archetypeId: 'editorial_ivory_magazine' });
  assert.ok(slideHtml.includes('THE OLD WAY') && slideHtml.includes('WITH AUTOPILOT'), 'Carousel contrast slide must prominently label THE OLD WAY & WITH [BRAND]');
});

test('publishDirectInstagram sends trial_params for Trial Reels and falls back cleanly on ineligible account', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_trial_reel_'));
  const mp4Path = path.join(tmpDir, 'reel.mp4');
  fs.writeFileSync(mp4Path, Buffer.alloc(512, 1));
  const seenParams = [];
  const origFetch = globalThis.fetch;

  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (u.includes('/storage/v1/object/')) return new Response(JSON.stringify({ Key: 'ok' }), { status: 200 });
    if (u.includes('/media_publish')) return new Response(JSON.stringify({ id: 'ig_pub_trial_1' }), { status: 200 });
    if (u.includes('/media')) {
      const b = opts.body instanceof URLSearchParams ? Object.fromEntries(opts.body.entries()) : {};
      seenParams.push(b);
      if (b.trial_params) {
        return new Response(JSON.stringify({ error: { message: 'Account not eligible for trial_params' } }), { status: 400 });
      }
      return new Response(JSON.stringify({ id: 'fallback_container_1' }), { status: 200 });
    }
    if (u.includes('fields=status_code')) return new Response(JSON.stringify({ status_code: 'FINISHED' }), { status: 200 });
    if (u.includes('fields=permalink')) return new Response(JSON.stringify({ permalink: 'https://www.instagram.com/reel/TEST/' }), { status: 200 });
    return new Response(JSON.stringify({}), { status: 200 });
  };

  try {
    const res = await publishDirectInstagram({
      brand: { id: 'client_trial' },
      copy: { videoCaption: 'Trial reel test' },
      media: {
        formatId: 'editorial_motion_reel',
        videoPath: mp4Path,
        instagramPlacements: ['reel'],
        useTrialReel: true,
        trialGraduationStrategy: 'SS_PERFORMANCE',
      },
      runId: 'trial_test_1',
      env: {
        META_PAGE_ACCESS_TOKEN: 'meta_real_token_1234567890',
        INSTAGRAM_ACCOUNT_ID: '17841467094169108',
        INSTAGRAM_ALWAYS_PUBLISH_IDS: '17841467094169108',
        AUTOPILOT_INSTAGRAM_ALWAYS_CROSSPOST_DEFAULTS: 'false',
        NEXT_PUBLIC_SUPABASE_URL: 'https://example-proj.supabase.co',
        SUPABASE_SECRET_KEY: 'sb_secret_real_test_key_123456',
      },
    });
    assert.equal(res.success, true);
    assert.equal(seenParams.length, 2, 'Should attempt trial_params first then fall back once');
    assert.ok(seenParams[0].trial_params.includes('SS_PERFORMANCE'));
    assert.equal(seenParams[1].trial_params, undefined);
    assert.equal(res.accountResults[0].isTrialReel, false, 'Fallback reel should accurately record isTrialReel=false');
  } finally {
    globalThis.fetch = origFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('media-type-aware IG Insights v22.0, conversion attribution, and computeAutonomousOptimizationPolicy work end-to-end', async () => {
  const { fetchDirectMetaMetricsForEntry, summarizeConversions, computeAutonomousOptimizationPolicy } = await import('../src/performance-eval.mjs');
  const requestedUrls = [];
  const fakeFetch = async (url) => {
    const u = String(url);
    requestedUrls.push(u);
    if (u.includes('story_123?fields=')) {
      return { ok: true, json: async () => ({ media_type: 'IMAGE', media_product_type: 'STORY', like_count: 0, comments_count: 0 }) };
    }
    if (u.includes('story_123/insights?metric=views,reach,replies')) {
      return { ok: false, status: 400, json: async () => ({}) };
    }
    if (u.includes('story_123/insights?metric=views&')) {
      return { ok: true, json: async () => ({ data: [{ name: 'views', values: [{ value: 180 }] }] }) };
    }
    if (u.includes('story_123/insights?metric=reach&')) {
      return { ok: true, json: async () => ({ data: [{ name: 'reach', values: [{ value: 140 }] }] }) };
    }
    return { ok: false, status: 400, json: async () => ({}) };
  };

  const storyMetrics = await fetchDirectMetaMetricsForEntry(
    { liveUrls: [{ platform: 'instagram', postId: 'story_123', placement: 'story' }] },
    { META_PAGE_ACCESS_TOKEN: 'tok' },
    fakeFetch
  );
  assert.equal(storyMetrics.views, 180);
  assert.equal(storyMetrics.reach, 140);
  assert.ok(requestedUrls.some((u) => u.includes('metric=views,reach,replies')), 'STORY must query views,reach,replies (never saved/shares)');

  const conv = [
    { event_type: 'purchase', created_at: '2026-12-23T17:15:00Z', payload: { brand: 'autopilot', utm_content: 'product_demo_reel_comparison_vs_card_costly_mistake', amount_cents: 4900 } },
    { event_type: 'signup_conversion', created_at: '2026-12-23T17:45:00Z', payload: { brand: 'autopilot', utm_content: 'product_demo_reel_comparison_vs_card_costly_mistake' } },
  ];
  const convSummary = summarizeConversions(conv);
  assert.equal(convSummary.totalConversions, 2);
  assert.equal(convSummary.totalRevenueCents, 4900);
  assert.equal(convSummary.byFormat.product_demo_reel.count, 2);
  assert.equal(convSummary.byArchetype.comparison_vs_card.count, 2);
  assert.equal(convSummary.byHookStyle.costly_mistake.count, 2);

  const policy = computeAutonomousOptimizationPolicy({
    publishedEntries: [
      { brandId: 'autopilot', postFormat: 'product_demo_reel', visualArchetype: 'comparison_vs_card', hookStyle: 'costly_mistake', isTrialReel: true, publishHourPT: 9, actualMetrics: { views: 2400, engagements: 180, engagementRate: 7.5, saves: 40, shares: 22 } },
      { brandId: 'sentaient', postFormat: 'editorial_poster', visualArchetype: 'editorial_ivory_magazine', hookStyle: 'curiosity_gap', isTrialReel: false, publishHourPT: 14, actualMetrics: { views: 450, engagements: 12, engagementRate: 2.7, saves: 2, shares: 1 } },
    ],
    conversions: conv,
    platformSummary: [{ platform: 'instagram', completed: 2, views: 2850, engagements: 192 }],
  });
  assert.equal(policy.topFormat.id, 'product_demo_reel');
  assert.equal(policy.topArchetype.id, 'comparison_vs_card');
  assert.equal(policy.topHookStyle.id, 'costly_mistake');
  assert.equal(policy.exploreEveryNPosts, 4);
  assert.ok(policy.autoPromptDirectives.length >= 3);
});

test('creative director selects UCB1 hookStyle and encodes granular utm_content attribution', () => {
  const pkg = buildDeterministicCreativePackage({
    candidate: { title: 'Stop repeating identical templates', bodyText: 'Rotate 11 visual layouts and track every conversion.' },
    brandMeta: { id: 'autopilot', name: 'AutoPilot', webUrl: 'https://sentaient.com/autopilot', category: 'Autonomous Social Growth', tagline: 'Plan, design, and publish autonomously.' },
    postFormat: 'product_demo_reel',
    archetypeId: 'comparison_vs_card',
    optimizationPolicy: {
      hookStyles: {
        costly_mistake: { ucbScore: 2.4 },
        pattern_interrupt: { ucbScore: 0.9 },
      },
    },
  });
  assert.equal(pkg.hookStyle, 'costly_mistake');
  assert.equal(pkg.attributionAngle, 'product_demo_reel_comparison_vs_card_costly_mistake');
  assert.equal(/https?:\/\//i.test(pkg.captions.instagram), false, 'IG caption body must NOT contain raw URL');
  assert.equal(/https?:\/\//i.test(pkg.captions.facebook), false, 'FB caption body must NOT contain raw URL');
  assert.equal(/https?:\/\//i.test(pkg.captions.linkedin), false, 'LinkedIn caption body must NOT contain raw URL');
  assert.ok(pkg.trackingUrls.instagram.includes('utm_content=product_demo_reel_comparison_vs_card_costly_mistake'));
  assert.ok(pkg.firstComments.linkedin.includes('utm_content=product_demo_reel_comparison_vs_card_costly_mistake'));
  assert.ok(pkg.firstComments.facebook.includes('utm_content=product_demo_reel_comparison_vs_card_costly_mistake'));
});

test('renderEditorialStory defaults to native full-height Story engine unless reuseReelFrame=true, and loadRemoteJsonState is exported', async () => {
  const { renderEditorialStory } = await import('../src/editorial-studio.mjs');
  const { loadRemoteJsonState } = await import('../src/library-publisher.mjs');
  assert.equal(typeof loadRemoteJsonState, 'function');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_story_reuse_'));
  const fakeReelPng = path.join(tmpDir, 'reel_frame.png');
  const { default: sharp } = await import('sharp');
  await sharp({ create: { width: 1080, height: 1920, channels: 4, background: { r: 10, g: 20, b: 30, alpha: 1 } } })
    .png()
    .toFile(fakeReelPng);

  try {
    const reused = await renderEditorialStory({
      brandMeta: { id: 'autopilot', name: 'AutoPilot', webUrl: 'https://sentaient.com/autopilot' },
      creative: { coverHeadline: 'Test Story' },
      outDir: tmpDir,
      source9x16PngPath: fakeReelPng,
      reuseReelFrame: true,
    });
    assert.equal(reused.reusedFrame, true);
    assert.equal(reused.storyLayout, 'reel_frame');
    assert.equal(fs.existsSync(reused.storyPath), true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('schedule-config focuses content exclusively on the 8 core priority brands', async () => {
  const { loadScheduleConfigLocal } = await import('../src/schedule-config.mjs');
  const { partitionLibraryCandidatesByTier } = await import('../src/library-publisher.mjs');
  const { pickNextFreshBrand } = await import('../src/fresh-content-generator.mjs');

  const cfg = loadScheduleConfigLocal();
  const focusBrands = [
    'icebreaker',
    'mindwave',
    'autopilot',
    'maya',
    'sphinx',
    'interstellar',
    'legaleagle',
    'sentaient',
  ];
  const pausedBrands = [
    'elevate',
    'fantasyquant',
    'lightspeed',
    'pyramid',
    'liquid',
    'matrix',
    'contangoquant',
  ];

  assert.deepEqual([...(cfg.brandBlacklist || [])].sort(), [...pausedBrands].sort());

  const rawItems = [
    ...focusBrands.map((b, i) => ({
      id: `focus_${i}`,
      brand_name: b === 'legaleagle' ? 'Legal Eagle' : b,
      title: `Priority update about ${b} workflow automation and product launch`,
      overall_score: 95 - i,
      content: `Real user benefit from ${b} designed to deliver immediate value and clarity right in the browser.`,
    })),
    ...pausedBrands.map((b, i) => ({
      id: `paused_${i}`,
      brand_name: b,
      title: `Paused brand update for ${b} security snowboarding finance`,
      overall_score: 99,
      content: `Should be paused ${b} item that must never enter the eligible queue when blacklisted.`,
    })),
  ];

  const inv = partitionLibraryCandidatesByTier({
    rawItems,
    ledgerEntries: [],
    enforceBrandIntegrity: false,
    brandBlacklist: cfg.brandBlacklist,
  });
  const eligibleBrands = inv.autoEligible.map((c) => c.brandId);
  assert.deepEqual([...eligibleBrands].sort(), [...focusBrands].sort());
  for (const pb of pausedBrands) {
    assert.equal(eligibleBrands.includes(pb), false, `Paused brand ${pb} must not appear in eligible queue`);
  }

  const nextFresh = pickNextFreshBrand({
    ledgerEntries: [],
    brandBlacklist: cfg.brandBlacklist,
    brandIds: [...focusBrands, ...pausedBrands],
  });
  assert.ok(focusBrands.includes(nextFresh), `pickNextFreshBrand picked non-focus brand: ${nextFresh}`);
  assert.equal(pausedBrands.includes(nextFresh), false);
});

test('Contango Quant resolves to clean zero-text CQ mark and remaps legacy text-baked logos', async () => {
  const { resolveLibraryBrandMeta } = await import('../src/library-publisher.mjs');
  const { buildEditorialCoverHtml } = await import('../src/editorial-studio.mjs');
  const { buildBrandProfileKit } = await import('../src/profile-manager.mjs');

  const meta = resolveLibraryBrandMeta('Contango Quant');
  assert.equal(meta.logoAsset, 'public/assets/images/contango_quant_logo_new.png');
  assert.equal(fs.existsSync(path.join(REPO_ROOT, meta.logoAsset)), true);

  const html = buildEditorialCoverHtml({
    archetypeId: 'swiss_color_flood',
    creative: { coverHeadline: 'Read the Curve First', subheadline: 'Live futures curve intelligence.' },
    brandMeta: { ...meta, logoAsset: 'public/contango_quant_logo.png' },
  });
  assert.ok(html.includes('/public/assets/images/contango_quant_logo_new.png'), 'Legacy logo must remap to clean CQ mark');
  assert.equal(html.includes('/public/contango_quant_logo.png'), false, 'Text-baked legacy Contango logo must never render');

  const kit = buildBrandProfileKit({
    id: 'contangoquant',
    name: 'Contango Quant',
    assets: { logoAsset: 'public/contango_quant_logo.png' },
  });
  assert.equal(kit.logoAsset, 'public/assets/images/contango_quant_logo_new.png');
});


test('fetchDirectMetaMetricsForEntry derives FB Page Access Token and flags missing IG insights permission', async () => {
  const { fetchDirectMetaMetricsForEntry } = await import('../src/performance-eval.mjs');
  const calls = [];
  const fakeFetch = async (url) => {
    calls.push(url);
    if (url.includes('/215095011697482?fields=access_token')) {
      return { ok: true, status: 200, json: async () => ({ access_token: 'PAGE_TOK_123' }) };
    }
    if (url.includes('/215095011697482_999?fields=likes.summary(true)')) {
      assert.ok(url.includes('access_token=PAGE_TOK_123'), 'FB post fields must use derived Page Access Token');
      return {
        ok: true,
        status: 200,
        json: async () => ({ likes: { summary: { total_count: 14 } }, comments: { summary: { total_count: 3 } }, shares: { count: 2 } }),
      };
    }
    if (url.includes('/215095011697482_999/insights')) {
      assert.ok(url.includes('access_token=PAGE_TOK_123'), 'FB insights must use derived Page Access Token');
      assert.ok(url.includes('metric=post_media_view,post_clicks,post_reactions_by_type_total'), 'FB insights must use Meta Graph v22.0 clean batch');
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: [
            { name: 'post_media_view', values: [{ value: 420 }] },
            { name: 'post_clicks', values: [{ value: 27 }] },
            { name: 'post_reactions_by_type_total', values: [{ value: { LIKE: 10, LOVE: 4 } }] },
          ],
        }),
      };
    }
    if (url.includes('/17899999?fields=like_count')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ like_count: 8, comments_count: 1, media_type: 'IMAGE', media_product_type: 'FEED' }),
      };
    }
    if (url.includes('/17899999/insights')) {
      return {
        ok: false,
        status: 400,
        json: async () => ({ error: { code: 10, message: '(#10) Application does not have permission for this action.' } }),
      };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };

  const diagnostics = { missingIgInsightsPermission: false, igInsightsError: null, fbPageTokenResolved: 0 };
  const pageTokenCache = new Map();
  const metrics = await fetchDirectMetaMetricsForEntry(
    {
      liveUrls: [
        { platform: 'facebook', postId: '215095011697482_999' },
        { platform: 'instagram', postId: '17899999', placement: 'post' },
      ],
    },
    { META_PAGE_ACCESS_TOKEN: 'USER_TOK_RAW' },
    fakeFetch,
    { pageTokenCache, diagnostics }
  );

  assert.equal(metrics.views, 420);
  assert.equal(metrics.clicks, 27);
  assert.equal(metrics.likes, 22);
  assert.equal(metrics.comments, 4);
  assert.equal(metrics.shares, 2);
  assert.equal(diagnostics.missingIgInsightsPermission, true);
  assert.equal(diagnostics.fbPageTokenResolved, 1);
  // Ensure IG code 10 does not spam redundant single-metric insight retries
  const igInsightCalls = calls.filter((u) => u.includes('/17899999/insights'));
  assert.equal(igInsightCalls.length, 1);
});

test('schedule-config.json activates IG, FB, LinkedIn, and Telegram while keeping X limits ready', () => {
  const cfgPath = path.join(REPO_ROOT, 'autopilot', 'publisher', 'config', 'schedule-config.json');
  const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
  for (const plat of ['instagram', 'facebook', 'linkedin', 'telegram']) {
    assert.ok(cfg.platforms.includes(plat), `Expected platform ${plat} to be enabled in schedule-config.json`);
  }
  assert.equal(cfg.platforms.includes('x'), false, 'X should remain paused until X API credits are active');
  assert.ok(cfg.platformSafeLimits?.x?.maxPer24h > 0, 'X safe limits should stay configured for 1-click re-enable');
});

test('direct-publishers IG Trial Reel fallback retries as standard Reel on Meta permission error', () => {
  const src = fs.readFileSync(path.join(REPO_ROOT, 'autopilot', 'publisher', 'src', 'direct-publishers.mjs'), 'utf-8');
  assert.ok(
    /trial\|follower\|eligib\|graduation\|unsupported\|parameter\|permission\|not authorized/i.test(src),
    'Trial Reel fallback regex must catch Meta permission errors'
  );
});


test('auditCompleteThought, headline guardrails, ALL 90 CURATED_FRESH_BANK entries, and hard QA block enforce complete copy', async () => {
  const { auditCompleteThought } = await import('../src/cmo-guardrails.mjs');
  const { buildCompactCoverHeadline, completeSentenceTrim } = await import('../src/creative-director.mjs');
  const { CURATED_FRESH_BANK } = await import('../src/fresh-content-generator.mjs');
  const { validateBrandContentIntegrity } = await import('../src/brand-integrity.mjs');
  const { runVisualQualityGate } = await import('../src/visual-qa.mjs');

  // 1. Rejects incomplete thoughts & dangling adjectives/modifiers
  assert.equal(auditCompleteThought('Endless swiping never replaced real-world human', { isHeadline: true }).valid, false);
  assert.equal(auditCompleteThought('Turn everyday coffee shops into effortless real-world', { isHeadline: true }).valid, false);
  assert.equal(auditCompleteThought('Built for real-time', { isHeadline: true }).valid, false);
  assert.equal(auditCompleteThought('Drop in...', { isHeadline: true }).valid, false);
  assert.equal(auditCompleteThought('Build your your empire', { isHeadline: true }).valid, false);
  assert.equal(auditCompleteThought('Survive the mountain.', { isHeadline: true }).valid, false);

  // 2. Accepts crisp, complete headlines including valid verb complements
  assert.equal(auditCompleteThought('Drop In Live', { isHeadline: true }).valid, true);
  assert.equal(auditCompleteThought('Survive 400ft Alaskan Cliff Drops', { isHeadline: true }).valid, true);
  assert.equal(auditCompleteThought('Endless swiping never beat real chemistry', { isHeadline: true }).valid, true);
  assert.equal(auditCompleteThought('Ship Fast', { isHeadline: true }).valid, true);
  assert.equal(auditCompleteThought('Stay Calm', { isHeadline: true }).valid, true);

  // 3. buildCompactCoverHeadline NEVER chops words mid-thought
  const healed = buildCompactCoverHeadline(
    'Endless swiping never replaced real-world human chemistry',
    'Icebreaker',
    54,
    ['Meet People in Real Life']
  );
  assert.equal(healed, 'Meet People in Real Life');
  assert.equal(auditCompleteThought(healed, { isHeadline: true }).valid, true);

  // 4. completeSentenceTrim NEVER chops a single long sentence in half
  const longSingle =
    'Icebreaker turns everyday coffee shops, campus lounges, and live conferences into warm, natural real-world conversations with people genuinely open to meeting right now.';
  const trimmed = completeSentenceTrim(longSingle, 90, { requirePeriod: true });
  assert.equal(trimmed, longSingle);
  assert.equal(auditCompleteThought(trimmed, { requireTerminalPunctuation: true }).valid, true);

  // 5. Audit ALL 90 CURATED_FRESH_BANK entries across all 15 brands
  const bankBrands = Object.keys(CURATED_FRESH_BANK);
  assert.equal(bankBrands.length, 15);
  let totalEntries = 0;
  for (const brandId of bankBrands) {
    for (const item of CURATED_FRESH_BANK[brandId]) {
      totalEntries += 1;
      assert.ok(
        item.title.length <= 52,
        `${brandId} title too long (${item.title.length}): "${item.title}"`
      );
      const tAudit = auditCompleteThought(item.title, { field: `${brandId}.title`, isHeadline: true });
      assert.equal(tAudit.valid, true, `${brandId} title failed complete-thought QA: ${tAudit.issues.join(' | ')}`);
      const bAudit = auditCompleteThought(item.bodyText, { field: `${brandId}.bodyText`, requireTerminalPunctuation: true });
      assert.equal(bAudit.valid, true, `${brandId} body failed complete-thought QA: ${bAudit.issues.join(' | ')}`);
      const integrity = validateBrandContentIntegrity({ brandId, title: item.title, bodyText: item.bodyText });
      assert.equal(integrity.valid, true, `${brandId} failed brand integrity: ${integrity.reason}`);
    }
  }
  assert.equal(totalEntries, 92);

  // 6. Audit all 15 brands in brand-creative-dna.json
  const dnaRaw = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'autopilot', 'publisher', 'config', 'brand-creative-dna.json'), 'utf-8'));
  for (const [brandId, dna] of Object.entries(dnaRaw.brands || {})) {
    for (const h of dna.plainEnglishHooks || []) {
      const res = auditCompleteThought(h, { field: `dna.${brandId}.hook`, isHeadline: true });
      assert.equal(res.valid, true, `DNA hook failed (${brandId}): "${h}" -> ${res.issues.join(' | ')}`);
    }
    for (const b of dna.featureBenefits || []) {
      const res = auditCompleteThought(b, { field: `dna.${brandId}.benefit` });
      assert.equal(res.valid, true, `DNA benefit failed (${brandId}): "${b}" -> ${res.issues.join(' | ')}`);
    }
  }

  // 7. runVisualQualityGate hard-fails incomplete headline copy (score <= 55, passed === false)
  const tmpDir = path.join(REPO_ROOT, 'autopilot', 'publisher', 'tmp_qa_incomplete_test');
  fs.mkdirSync(tmpDir, { recursive: true });
  const qa = await runVisualQualityGate({
    imagePaths: [],
    brand: { id: 'icebreaker', name: 'Icebreaker', category: 'Social Discovery' },
    copy: { hook: 'Endless swiping never replaced real-world human', subline: 'Meet people in real life.' },
    creative: {
      coverHeadline: 'Endless swiping never replaced real-world human',
      subheadline: 'Meet people in real life.',
      appDescriptor: 'Real-World Social App',
      featureBenefits: [
        'Find open conversations in real coffee shops',
        'Meet collaborators face to face with privacy built in',
      ],
    },
    outDir: tmpDir,
    minScore: 88,
    geminiApiKey: null,
  });
  fs.rmSync(tmpDir, { recursive: true, force: true });
  assert.equal(qa.passed, false);
  assert.ok(qa.score <= 55, `Expected capped score <= 55, got ${qa.score}`);
  assert.ok(qa.blockingIssues.some((m) => /real-world human|human/i.test(m)));

  // 8. library-publisher.mjs hard-blocks publishing when QA fails
  const libSrc = fs.readFileSync(path.join(REPO_ROOT, 'autopilot', 'publisher', 'src', 'library-publisher.mjs'), 'utf-8');
  assert.ok(libSrc.includes('[VisualQAGate] HARD BLOCK before publish'), 'library-publisher.mjs must throw hard block when QA fails');

  // 9. Caption URL-introducer stripping prevents false positives on "...live at https://..." while still catching incomplete prose
  const { auditCmoCreativePackage } = await import('../src/cmo-guardrails.mjs');
  const okCapAudit = auditCmoCreativePackage({
    brandId: 'icebreaker',
    brandName: 'Icebreaker',
    creative: {
      coverHeadline: 'Meet People in Real Life',
      subheadline: 'Turn everyday coffee shops into natural conversations.',
      appDescriptor: 'Real-World Social App',
      featureBenefits: [
        'Find open conversations in real coffee shops',
        'Meet collaborators face to face with privacy built in',
      ],
      captions: {
        linkedin: 'Explore the complete real-world social discovery experience for Icebreaker in the comments below.',
        x: 'Explore the complete real-world social discovery experience for Icebreaker live at https://sentaient.com/icebreaker?utm_source=x',
      },
    },
  });
  assert.equal(okCapAudit.passed, true, `Valid CTA URL caption falsely failed: ${okCapAudit.violations.join(' | ')}`);

  const badCapAudit = auditCmoCreativePackage({
    brandId: 'icebreaker',
    brandName: 'Icebreaker',
    creative: {
      coverHeadline: 'Meet People in Real Life',
      subheadline: 'Turn everyday coffee shops into natural conversations.',
      appDescriptor: 'Real-World Social App',
      featureBenefits: [
        'Find open conversations in real coffee shops',
        'Meet collaborators face to face with privacy built in',
      ],
      captions: {
        instagram: 'Endless swiping never replaced real-world human',
      },
    },
  });
  assert.equal(badCapAudit.passed, false);
  assert.ok(badCapAudit.violations.some((v) => v.includes('captions.instagram')));
});

test('publishDirectLinkedIn fans out to SentAIent org + personal profile with distinct copy and graceful partial success', async () => {
  const { publishDirectLinkedIn, extractLiveUrlsFromResults } = await import('../src/direct-publishers.mjs');
  const tmpCard = path.join(os.tmpdir(), `li_dual_${Date.now()}.png`);
  fs.writeFileSync(tmpCard, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]));
  const prevFetch = globalThis.fetch;

  const baseCopy = {
    hook: 'Launch your browser workspace faster',
    linkedinPost: 'Launch your browser workspace faster.\n\nNo heavy desktop downloads required.\n\nExplore live: https://sentaient.com/autopilot?utm_source=linkedin\n\n#SentAIent #AutoPilot',
  };
  const brand = { id: 'autopilot', name: 'AutoPilot' };
  const dualEnv = {
    LINKEDIN_ACCESS_TOKEN: 'li_valid_token_123456',
    LINKEDIN_ORG_ID: '103042291',
    LINKEDIN_POST_BOTH: 'true',
  };

  try {
    // Case A: Both Org + Personal succeed with separate image uploads, distinct link-free commentary, and UTM link in first comment
    const uploadOwners = [];
    const postPayloads = [];
    const commentPayloads = [];
    let counter = 0;
    globalThis.fetch = async (url, opts) => {
      if (url.includes('/v2/userinfo')) {
        return { ok: true, status: 200, json: async () => ({ sub: 'shgjMibRuR' }) };
      }
      if (url.includes('/rest/images?action=initializeUpload')) {
        const body = JSON.parse(opts.body);
        uploadOwners.push(body.initializeUploadRequest.owner);
        counter += 1;
        return {
          ok: true,
          status: 200,
          json: async () => ({ value: { uploadUrl: `https://upload.linkedin.test/${counter}`, image: `urn:li:image:${counter}` } }),
        };
      }
      if (url.startsWith('https://upload.linkedin.test/')) {
        return { ok: true, status: 201 };
      }
      if (url.includes('/rest/socialActions/') && url.includes('/comments')) {
        commentPayloads.push({ url, body: JSON.parse(opts.body) });
        return { ok: true, status: 201, text: async () => '' };
      }
      if (url.includes('/rest/posts')) {
        const body = JSON.parse(opts.body);
        postPayloads.push(body);
        const id = body.author.includes('organization') ? 'urn:li:share:org111' : 'urn:li:share:person222';
        return { ok: true, status: 201, headers: { get: (k) => (k.toLowerCase() === 'x-restli-id' ? id : null) }, text: async () => '' };
      }
      return { ok: false, status: 404, text: async () => '' };
    };

    const resA = await publishDirectLinkedIn({
      brand,
      copy: {
        ...baseCopy,
        firstComments: { linkedin: 'Try AutoPilot live in your browser: https://sentaient.com/autopilot?utm_source=linkedin' },
      },
      media: { cardPath: tmpCard },
      env: dualEnv,
    });
    assert.equal(resA.success, true);
    assert.equal(resA.accountResults.length, 2);
    assert.deepEqual(uploadOwners, ['urn:li:organization:103042291', 'urn:li:person:shgjMibRuR']);
    assert.equal(postPayloads.length, 2);
    assert.notEqual(postPayloads[0].commentary, postPayloads[1].commentary, 'Org and Personal LinkedIn copy must be distinct');
    assert.equal(/https?:\/\//i.test(postPayloads[0].commentary), false, 'Org commentary must strip outbound URLs');
    assert.equal(/https?:\/\//i.test(postPayloads[1].commentary), false, 'Personal commentary must strip outbound URLs');
    assert.equal(commentPayloads.length, 2, 'Both Org & Personal posts must auto-post first comment with UTM link');
    assert.ok(commentPayloads.every((c) => c.body.message.text.includes('https://sentaient.com/autopilot?utm_source=linkedin')));
    assert.ok(resA.accountResults.every((r) => r.firstCommentPosted === true));
    const extracted = extractLiveUrlsFromResults([{ success: true, platforms: ['linkedin'], provider: 'direct_linkedin_api', accountResults: resA.accountResults }]);
    assert.equal(extracted.length, 2);

    // Case B: Org returns HTTP 403 (missing w_organization_social) while Personal succeeds -> graceful partial success
    globalThis.fetch = async (url, opts) => {
      if (url.includes('/v2/userinfo')) {
        return { ok: true, status: 200, json: async () => ({ sub: 'shgjMibRuR' }) };
      }
      if (url.includes('/rest/images?action=initializeUpload')) {
        return { ok: false, status: 403, text: async () => 'ACCESS_DENIED' };
      }
      if (url.includes('/rest/posts')) {
        const body = JSON.parse(opts.body);
        if (body.author.includes('organization')) {
          return { ok: false, status: 403, headers: { get: () => null }, text: async () => 'ACCESS_DENIED w_organization_social' };
        }
        return { ok: true, status: 201, headers: { get: (k) => (k.toLowerCase() === 'x-restli-id' ? 'urn:li:share:person333' : null) }, text: async () => '' };
      }
      return { ok: false, status: 404, text: async () => '' };
    };

    const resB = await publishDirectLinkedIn({ brand, copy: baseCopy, media: { cardPath: tmpCard }, env: dualEnv });
    assert.equal(resB.success, true);
    assert.equal(resB.postId, 'urn:li:share:person333');
    assert.equal(resB.accountResults[0].success, false);
    assert.equal(resB.accountResults[1].success, true);
    assert.ok(Array.isArray(resB.warnings) && resB.warnings.length === 1);

    // Case C: Separate LinkedIn Developer Apps (LINKEDIN_ORG_ACCESS_TOKEN + LINKEDIN_ACCESS_TOKEN)
    const authHeadersSeen = [];
    globalThis.fetch = async (url, opts) => {
      const auth = opts?.headers?.Authorization || '';
      authHeadersSeen.push({ url, auth });
      if (url.includes('/v2/userinfo')) {
        assert.equal(auth, 'Bearer person_tok_xyz');
        return { ok: true, status: 200, json: async () => ({ sub: 'shgjMibRuR' }) };
      }
      if (url.includes('/rest/images?action=initializeUpload')) {
        const body = JSON.parse(opts.body);
        const expected = body.initializeUploadRequest.owner.includes('organization') ? 'Bearer org_tok_abc' : 'Bearer person_tok_xyz';
        assert.equal(auth, expected, 'initializeUpload must use account-matched LinkedIn app token');
        return { ok: true, status: 200, json: async () => ({ value: { uploadUrl: 'https://upload.linkedin.test/c', image: 'urn:li:image:c' } }) };
      }
      if (url.startsWith('https://upload.linkedin.test/')) {
        return { ok: true, status: 201 };
      }
      if (url.includes('/rest/posts')) {
        const body = JSON.parse(opts.body);
        const expected = body.author.includes('organization') ? 'Bearer org_tok_abc' : 'Bearer person_tok_xyz';
        assert.equal(auth, expected, '/rest/posts must use account-matched LinkedIn app token');
        const id = body.author.includes('organization') ? 'urn:li:share:org444' : 'urn:li:share:person555';
        return { ok: true, status: 201, headers: { get: (k) => (k.toLowerCase() === 'x-restli-id' ? id : null) }, text: async () => '' };
      }
      return { ok: false, status: 404, text: async () => '' };
    };

    const resC = await publishDirectLinkedIn({
      brand,
      copy: baseCopy,
      media: { cardPath: tmpCard },
      env: {
        LINKEDIN_ACCESS_TOKEN: 'person_tok_xyz',
        LINKEDIN_ORG_ACCESS_TOKEN: 'org_tok_abc',
        LINKEDIN_ORG_ID: '103042291',
        LINKEDIN_POST_BOTH: 'true',
      },
    });
    assert.equal(resC.success, true);
    assert.equal(resC.accountResults.length, 2);
    assert.ok(authHeadersSeen.some((h) => h.url.includes('/rest/posts') && h.auth === 'Bearer org_tok_abc'));
    assert.ok(authHeadersSeen.some((h) => h.url.includes('/rest/posts') && h.auth === 'Bearer person_tok_xyz'));
  } finally {
    globalThis.fetch = prevFetch;
    fs.rmSync(tmpCard, { force: true });
  }
});

test('selectTopLibraryCandidates skips partial/published rows and matches ledger coverHeadline', () => {
  const rawItems = [
    { id: 'mw_dup_1', brand_name: 'MindWave', title: 'Stop fighting your own racing mind', overall_score: 100, status: 'partial', content: 'Long enough body text for testing deduplication against partial status rows.' },
    { id: 'mw_dup_2', brand_name: 'MindWave', title: 'Stop fighting your own racing mind', overall_score: 99, status: 'ready', content: 'Duplicate row whose title matches a prior ledger coverHeadline entry.' },
    { id: 'mw_pub_1', brand_name: 'Sphinx', title: 'Brand new alert system for homes', overall_score: 98, status: 'published', content: 'Already published row should never be selected again even if not in ledger.' },
    { id: 'le_ok_1', brand_name: 'Legal Eagle', title: 'Review contracts faster with AI', overall_score: 93, status: 'ready', content: 'Clause-by-clause contract analysis that highlights hidden risks before you sign.' },
  ];
  const ledgerEntries = [
    {
      runId: 'lib_mindwave_prev',
      libraryId: 'ap_orig_mw',
      dedupeKey: 'mindwave::using synced audio visuals',
      brandId: 'mindwave',
      brandName: 'MindWave',
      coverHeadline: 'Stop fighting your own racing mind',
      status: 'partial',
      publishedAt: '2026-12-27T04:53:38.507Z',
    },
  ];
  const selected = selectTopLibraryCandidates({ rawItems, ledgerEntries, minScore: 80, limit: 5, enforceBrandIntegrity: false });
  assert.deepEqual(selected.map((c) => c.libraryId), ['le_ok_1']);
});

test('auditCompleteThought allows valid closing words cold/carving while blocking dangling human', async () => {
  const { auditCompleteThought } = await import('../src/cmo-guardrails.mjs');
  assert.equal(auditCompleteThought('Stops threats cold.', { field: 'caption' }).valid, true);
  assert.equal(auditCompleteThought('Built for precision carving.', { field: 'caption' }).valid, true);
  assert.equal(auditCompleteThought('Endless swiping never replaced real-world human', { field: 'coverHeadline', isHeadline: true }).valid, false);
});

test('runVisualQualityGate does not override Vision 100 pass on dark frame but still caps copy violations', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-dark-test-'));
  const darkPng = path.join(tmpDir, 'dark_endcard.png');
  const prevFetch = globalThis.fetch;
  try {
    // Generate a valid non-empty dark PNG (>15KB) with subtle gradient (mean ~13, stdev ~19)
    const width = 400;
    const height = 400;
    const buf = Buffer.alloc(width * height * 3);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 3;
        const val = (x % 40 === 0 || y % 40 === 0) ? 75 : 8;
        buf[idx] = val;
        buf[idx + 1] = val + 2;
        buf[idx + 2] = val + 6;
      }
    }
    const { default: sharp } = await import('sharp');
    await sharp(buf, { raw: { width, height, channels: 3 } }).png({ compressionLevel: 0 }).toFile(darkPng);

    globalThis.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                score: 100,
                passed: true,
                blockingIssues: [],
                notes: ['Clean dark theme'],
                checks: { highColorContrast: true, lightingAndPolish: true, noTruncatedCopy: true },
              }),
            }],
          },
        }],
      }),
    });

    const passReport = await runVisualQualityGate({
      imagePaths: [darkPng],
      brand: { id: 'sentaient', name: 'SentAIent' },
      copy: { hook: 'See threats before impact', subline: 'Spot problems early.' },
      outDir: tmpDir,
      minScore: 88,
      geminiApiKey: 'test-key-123',
    });
    assert.equal(passReport.passed, true);
    assert.equal(passReport.score, 100);

    const failCopyReport = await runVisualQualityGate({
      imagePaths: [darkPng],
      brand: { id: 'sentaient', name: 'SentAIent' },
      copy: { hook: 'Endless swiping never replaced real-world human', subline: 'Spot problems early.' },
      outDir: tmpDir,
      minScore: 88,
      geminiApiKey: 'test-key-123',
    });
    assert.equal(failCopyReport.passed, false);
    assert.ok(failCopyReport.score <= 55, `Expected score <= 55 for incomplete copy, got ${failCopyReport.score}`);
  } finally {
    globalThis.fetch = prevFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('health-watchdog incident lifecycle sends opened, throttled ongoing reminder, and resolved alerts', async () => {
  const { reconcileIncidents, createEmptyHealthState } = await import('../src/health-watchdog.mjs');
  const sent = [];
  const alertSender = async (payload) => {
    sent.push({ eventType: payload.eventType, id: payload.incident?.id, autoHealed: payload.autoHealed, reminderCount: payload.incident?.reminderCount });
    return { notifiedChannels: ['telegram'] };
  };

  const t0 = new Date('2026-12-27T20:00:00.000Z');
  const inc = [{ id: 'publish_stall', severity: 'critical', title: 'Stall', summary: 'No post in 120m', remediation: 'Check CI' }];

  // 1. First detection opens incident and sends alert immediately
  const r1 = await reconcileIncidents({ state: createEmptyHealthState(), detectedIncidents: inc, now: t0, alertSender });
  assert.equal(r1.openIncidents.length, 1);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].eventType, 'opened');

  // 2. Re-check 10m later does NOT spam
  const t1 = new Date('2026-12-27T20:10:00.000Z');
  const r2 = await reconcileIncidents({ state: r1.state, detectedIncidents: inc, now: t1, alertSender });
  assert.equal(sent.length, 1);
  assert.equal(r2.state.incidents.publish_stall.occurrences, 2);

  // 3. Re-check 35m later triggers ongoing reminder #2
  const t2 = new Date('2026-12-27T20:35:00.000Z');
  const r3 = await reconcileIncidents({ state: r2.state, detectedIncidents: inc, now: t2, alertSender });
  assert.equal(sent.length, 2);
  assert.equal(sent[1].eventType, 'reminder');
  assert.equal(r3.state.incidents.publish_stall.reminderCount, 2);

  // 4. Clearing incident triggers resolved alert with duration & history entry
  const t3 = new Date('2026-12-27T21:00:00.000Z');
  const r4 = await reconcileIncidents({ state: r3.state, detectedIncidents: [], checkedScopes: ['publish_stall'], now: t3, alertSender });
  assert.equal(r4.openIncidents.length, 0);
  assert.equal(sent.length, 3);
  assert.equal(sent[2].eventType, 'resolved');
  assert.equal(r4.state.incidents.publish_stall.status, 'resolved');
  assert.equal(r4.state.incidents.publish_stall.durationMs, 3600000);
  assert.equal(r4.state.recentHistory[0].event, 'resolved');
});

test('health-watchdog autonomous self-healing resolves crash immediately and fires self-healed alert', async () => {
  const { runWatchdogCycle } = await import('../src/health-watchdog.mjs');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'watchdog-heal-'));
  const statePath = path.join(tmpDir, 'health-incidents.json');
  const alerts = [];
  let healCalled = 0;

  try {
    // Seed an open crash incident
    fs.writeFileSync(statePath, JSON.stringify({
      version: '1.0.0',
      incidents: {
        publish_pipeline_crash: {
          id: 'publish_pipeline_crash',
          severity: 'critical',
          title: 'Publish Pipeline Crash (library_drip)',
          summary: 'Prior QA crash',
          status: 'open',
          openedAt: '2026-12-27T19:00:00.000Z',
          lastAlertSentAt: '2026-12-27T19:00:00.000Z',
          reminderCount: 1,
        },
      },
      recentHistory: [],
    }));

    const res = await runWatchdogCycle({
      mode: 'heal',
      stepName: 'library_drip',
      stepExit: 1,
      errorText: 'Simulated ffmpeg crash',
      now: new Date('2026-12-27T22:00:00.000Z'), // 2pm PT
      env: {}, // no remote supabase needed for test
      statePath,
      ledgerOverride: { entries: [{ status: 'published', publishedAt: '2026-12-27T21:45:00.000Z' }] },
      scheduleConfigOverride: {
        enabled: true,
        timezone: 'America/Los_Angeles',
        daytimeWindow: { enabled: true, startHour: 5, startMinute: 0, endHour: 23, endMinute: 0, intervalMinutes: 30 },
        maxPostsPer24h: 24,
      },
      supabaseFactory: () => ({}),
      fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ id: '1' }) }),
      healRunner: async () => {
        healCalled += 1;
        return { ok: true, summary: 'editorial_carousel fallback succeeded' };
      },
      alertSender: async (p) => {
        alerts.push(p);
        return { notifiedChannels: ['telegram'] };
      },
    });

    assert.equal(healCalled, 1);
    assert.equal(res.state.totalSelfHealsSucceeded, 1);
    assert.equal(res.state.incidents.publish_pipeline_crash.status, 'resolved');
    assert.equal(res.state.incidents.publish_pipeline_crash.autoHealed, true);
    assert.ok(alerts.some((a) => a.eventType === 'resolved' && a.autoHealed === true && a.incident.id === 'publish_pipeline_crash'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('evaluatePublishStall respects Pacific overnight window, cooldown, and daytime stall threshold', async () => {
  const { evaluatePublishStall } = await import('../src/health-watchdog.mjs');
  const scheduleConfig = {
    enabled: true,
    timezone: 'America/Los_Angeles',
    daytimeWindow: { enabled: true, startHour: 5, startMinute: 0, endHour: 23, endMinute: 0, intervalMinutes: 30 },
    activeDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
    maxPostsPer24h: 24,
  };

  // Overnight (3am PT = 11:00 UTC in PST) -> never false-alarm
  const overnight = evaluatePublishStall({
    ledgerEntries: [{ status: 'published', publishedAt: '2026-12-27T05:00:00.000Z' }],
    scheduleConfig,
    now: new Date('2026-12-27T11:00:00.000Z'),
  });
  assert.equal(overnight.stalled, false);

  // Daytime (2pm PT = 22:00 UTC) with post 45m ago -> healthy
  const healthy = evaluatePublishStall({
    ledgerEntries: [{ status: 'published', publishedAt: '2026-12-27T21:15:00.000Z' }],
    scheduleConfig,
    now: new Date('2026-12-27T22:00:00.000Z'),
  });
  assert.equal(healthy.stalled, false);

  // Daytime (2pm PT = 22:00 UTC) with last post 180m ago -> stalled!
  const stalled = evaluatePublishStall({
    ledgerEntries: [{ status: 'published', publishedAt: '2026-12-27T19:00:00.000Z' }],
    scheduleConfig,
    now: new Date('2026-12-27T22:00:00.000Z'),
  });
  assert.equal(stalled.stalled, true);
  assert.equal(stalled.minutesSinceLastPublish, 180);
});

test('runLiveHealthProbes flags invalid Meta token and auto-creates missing Supabase buckets', async () => {
  const { runLiveHealthProbes } = await import('../src/health-watchdog.mjs');
  const createdBuckets = [];
  const res = await runLiveHealthProbes({
    env: {
      AUTOPILOT_LIBRARY_SUPABASE_URL: 'https://iutmwkcfbxtdxbsfnnio.supabase.co',
      SUPABASE_SECRET_KEY: 'sb_secret_test1234567890',
      META_PAGE_ACCESS_TOKEN: 'EAAGtesttoken12345678901234567890',
    },
    allowSelfHealBuckets: true,
    supabaseFactory: () => ({
      from: () => ({ select: () => ({ limit: async () => ({ error: null }) }) }),
      storage: {
        listBuckets: async () => ({ data: [{ name: 'autopilot-secrets' }], error: null }),
        createBucket: async (name) => {
          createdBuckets.push(name);
          return { error: null };
        },
      },
    }),
    fetchImpl: async () => ({
      ok: false,
      status: 400,
      json: async () => ({ error: { code: 190, message: 'Session has expired' } }),
    }),
  });

  assert.deepEqual(createdBuckets, ['autopilot-media']);
  assert.equal(res.probes.supabase.ok, true);
  assert.equal(res.probes.meta.ok, false);
  assert.ok(res.detectedIncidents.some((i) => i.id === 'meta_token_invalid'));
  assert.ok(res.selfHeals.some((s) => s.includes('autopilot-media')));
});

test('computeDeepContentAnalytics analyzes titles, subtitles, text, visuals, hashtags, and alternatives considered', async () => {
  const { computeDeepContentAnalytics } = await import('../src/deep-analytics.mjs');
  const publishedEntries = [
    {
      runId: 'run_1',
      brandId: 'legaleagle',
      brandName: 'Legal Eagle',
      status: 'published',
      publishedAt: '2026-12-27T20:00:00.000Z',
      title: 'Why manual contract drafting slows deals',
      coverHeadline: 'Close Deals Faster Now',
      postFormat: 'product_demo_reel',
      visualArchetype: 'sculptural_data_poster',
      colorPolarity: 'dark',
      qaScore: 100,
      actualMetrics: { views: 240, reach: 180, likes: 14, comments: 4, shares: 6, saves: 8, engagements: 32, engagementRate: 13.33 },
      contentAnatomy: {
        source: 'gemini_creative_director',
        title: { selected: 'Close Deals Faster Now', rawTitle: 'Why manual contract drafting slows deals', wordCount: 4, charCount: 22, hookStyle: 'costly_mistake', openingType: 'imperative' },
        subtitle: { selected: 'Review any contract risk in seconds.', wordCount: 6, charCount: 36 },
        text: { captionCharCount: 280, captionWordCount: 42, hasBullets: true, hasQuestionCloser: true, hasSavePrompt: true, voiceoverWordCount: 34, cmoAutoFixes: [] },
        hashtags: { selected: ['#LegalEagle', '#LegalTech', '#SentAIent'], count: 3 },
        visuals: { postFormat: 'product_demo_reel', archetypeId: 'sculptural_data_poster', colorPolarity: 'dark', qaScore: 100, qaRetried: false, isTrialReel: true },
      },
      alternativesConsidered: {
        titles: [{ text: 'Stop signing risky deals', source: 'brand_dna_hook_bank', reason: 'Alternative' }],
        subtitles: [{ text: 'Clause review fast.', source: 'deterministic_fallback', reason: 'Fallback' }],
        hashtags: [{ tag: '#ContractReview', reason: 'Trimmed by maxHashtags' }],
        visuals: { candidateFormats: [{ format: 'editorial_carousel', reason: 'Alt' }], candidateArchetypes: [{ archetypeId: 'swiss_color_flood', polarity: 'color', reason: 'Alt' }] },
        queueRunnerUps: [{ libraryId: 'ap_2', brandName: 'Sphinx', title: 'See threats', score: 92 }],
      },
    },
  ];
  const deep = computeDeepContentAnalytics({ publishedEntries });
  assert.equal(deep.totalPostsAnalyzed, 1);
  assert.equal(deep.overallAvgViews, 240);
  assert.equal(deep.titleAnalysis.wordCountBuckets[0].key, '2-4 words');
  assert.equal(deep.subtitleAnalysis.lengthBuckets[0].key, 'concise (<=55)');
  assert.equal(deep.hashtagAnalysis.perHashtagLeaderboard.length, 3);
  assert.equal(deep.visualsAnalysis.trialVsStandardReels[0].key, 'trial_reel');
  assert.equal(deep.alternativesAnalysis.summary.postsWithTraces, 1);
  assert.ok(deep.alternativesAnalysis.summary.totalAlternativesLogged >= 5);
  assert.ok(deep.strategicInsights.length >= 4);
});

test('normalizeScheduleConfig normalizes multi-email, multi-SMS, Telegram chat IDs, and report sections', () => {
  const cfg = normalizeScheduleConfig({
    reportingConfig: {
      enabled: true,
      frequency: 'daily',
      deliveryHour: 18,
      deliveryMinute: 30,
      timezone: 'America/Los_Angeles',
      channels: { telegram: true, email: true, sms: true },
      emails: ['A@SentAIent.com', 'b@client.com', 'not-an-email', 'a@sentaient.com'],
      smsNumbers: ['+1 (415) 555-1234', 'bad', '+14155551234'],
      telegramChatIds: ['1475885654', 'abc'],
      slackWebhookUrl: 'http://insecure.example.com/hook',
      includeSections: { alternativesAudit: true, visualsAndFormats: false },
    },
  });
  assert.deepEqual(cfg.reportingConfig.emails, ['a@sentaient.com', 'b@client.com']);
  assert.deepEqual(cfg.reportingConfig.smsNumbers, ['+14155551234']);
  assert.deepEqual(cfg.reportingConfig.telegramChatIds, ['1475885654']);
  assert.equal(cfg.reportingConfig.slackWebhookUrl, '');
  assert.equal(cfg.reportingConfig.includeSections.visualsAndFormats, false);
  assert.equal(cfg.reportingConfig.includeSections.alternativesAudit, true);
});

test('daily-analytics-report builds rich multi-section report and fans out to Telegram, multiple emails, and SMS', async () => {
  const { buildDailyAnalyticsReport, dispatchDailyAnalyticsReport } = await import('../src/daily-analytics-report.mjs');
  const evalReport = {
    totals: { actualViews: 591, reach: 58, likes: 12, actualEngagements: 18 },
    totalPublishedTracked: 11,
    totalConversions: 2,
    totalRevenueCents: 29800,
    deepAnalytics: {
      totalPostsAnalyzed: 11,
      titleAnalysis: {
        openingTypes: [{ key: 'imperative', avgViews: 240, avgEngRate: 13.3 }],
        wordCountBuckets: [{ key: '2-4 words', avgViews: 240, avgEngRate: 13.3 }],
        topTitles: [{ brandName: 'Legal Eagle', headline: 'Close Deals Faster Now', openingType: 'imperative', wordCount: 4, views: 240, engagementRate: 13.3 }],
      },
      subtitleAnalysis: { topSubtitles: [{ brandName: 'Legal Eagle', subtitle: 'Review risk in seconds.', views: 240 }] },
      textCopyAnalysis: { structureSignals: [{ key: 'with_bullets', count: 3, avgViews: 180, avgEngRate: 9.2 }] },
      hashtagAnalysis: { perHashtagLeaderboard: [{ key: '#legaleagle', count: 2, views: 240, avgViews: 120, avgEngRate: 8.5 }] },
      visualsAnalysis: { postFormats: [{ key: 'editorial_carousel', count: 7, views: 497, avgViews: 99, avgEngRate: 2.94 }], archetypes: [], polarities: [] },
      alternativesAnalysis: { summary: { postsWithTraces: 1, totalAlternativesLogged: 6 }, recentDecisionAudits: [{ brandName: 'Legal Eagle', selected: { title: 'Close Deals Faster Now', format: 'product_demo_reel' }, alternatives: { titles: [{ text: 'Stop signing blind' }] }, views: 240, verdict: 'Outperformer' }] },
      strategicInsights: ['Scale imperative hooks.'],
    },
  };
  const reportingConfig = {
    enabled: true,
    channels: { telegram: true, email: true, sms: true },
    emails: ['bleonard@sentaient.com', 'ops@sentaient.com'],
    smsNumbers: ['+14155551234', '+14155559999'],
    telegramChatIds: ['1475885654'],
  };
  const built = buildDailyAnalyticsReport({ evalReport, healthStatus: { incidents: {}, totalSelfHealsSucceeded: 1, totalSelfHealsAttempted: 1 }, reportingConfig });
  assert.ok(built.emailHtml.includes('Close Deals Faster Now'));
  assert.ok(built.emailHtml.includes('#legaleagle'));
  assert.ok(built.emailHtml.includes('Stop signing blind'));
  assert.ok(built.telegramChunks[0].includes('591'));
  assert.ok(built.smsText.length <= 300);

  const calls = [];
  const res = await dispatchDailyAnalyticsReport({
    evalReport,
    healthStatus: { incidents: {} },
    reportingConfig,
    env: {
      TELEGRAM_BOT_TOKEN: '123456:ABCDEF',
      RESEND_API_KEY: 're_test_123456',
      TWILIO_ACCOUNT_SID: 'AC123',
      TWILIO_AUTH_TOKEN: 'tok123',
      TWILIO_FROM_NUMBER: '+14155550000',
    },
    fetchImpl: async (url, opts) => {
      calls.push({ url, body: opts?.body });
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    },
  });
  assert.equal(res.delivery.telegram.status, 'sent');
  assert.equal(res.delivery.email.status, 'sent');
  assert.equal(res.delivery.email.sentCount, 2);
  assert.equal(res.delivery.sms.status, 'sent');
  assert.equal(res.delivery.sms.sentCount, 2);
  assert.ok(calls.some((c) => c.url.includes('api.telegram.org')));
  assert.ok(calls.some((c) => c.url.includes('api.resend.com') && String(c.body).includes('ops@sentaient.com')));
  assert.equal(calls.filter((c) => c.url.includes('api.twilio.com')).length, 2);
});

test('directCreativePackage attaches productionTrace with title, subtitle, and hashtag alternatives', async () => {
  const pkg = await directCreativePackage({
    candidate: { libraryId: 't1', title: 'Why manual contract drafting is slow and expensive', bodyText: 'Stop losing hours to redlines. Review every clause cleanly in seconds.' },
    brandMeta: { id: 'legaleagle', name: 'Legal Eagle', webUrl: 'https://sentaient.com/legaleagle', tagline: 'Fast contract risk review.', hashtags: ['#LegalEagle', '#LegalTech', '#Contracts', '#AI', '#SentAIent'] },
    creativeControls: { maxHashtags: 3 },
    skipLlm: true,
  });
  assert.ok(pkg.productionTrace);
  assert.ok(pkg.productionTrace.title.alternativesConsidered.length >= 1);
  assert.equal(pkg.productionTrace.hashtags.selected.length, 3);
  assert.ok(pkg.productionTrace.hashtags.alternativesConsidered.length >= 1);
});

test('platform-growth-rules strip outbound URLs, block broken template splices, differentiate hub IG copy, and avoid Feed+Reel cannibalization', async () => {
  const {
    stripLinksForPlatform,
    buildDifferentiatedInstagramCaption,
    resolveNonCannibalizingIgPlacements,
    auditPlatformGrowthCompliance,
  } = await import('../src/platform-growth-rules.mjs');

  const igClean = stripLinksForPlatform(
    'Great hook.\n\n→ Try Legal Eagle live in your browser: https://sentaient.com/legaleagle?utm_source=instagram\n\n#LegalEagle #AI',
    { platform: 'instagram', brandName: 'Legal Eagle', brandId: 'legaleagle' }
  );
  assert.equal(/https?:\/\//i.test(igClean), false);
  assert.ok(igClean.includes('"LEGAL"'));

  const liClean = stripLinksForPlatform(
    'Sharp opening line.\n\nExplore Legal Eagle live: https://sentaient.com/legaleagle?utm_source=linkedin\n\n#LegalTech',
    { platform: 'linkedin', brandName: 'Legal Eagle', brandId: 'legaleagle' }
  );
  assert.equal(/https?:\/\//i.test(liClean), false);
  assert.ok(/comments below/i.test(liClean));

  const badAudit = auditPlatformGrowthCompliance({
    captions: {
      instagram: 'The costly mistake holding teams back: ignoring static text chatbots push visitors away. https://sentaient.com/maya',
    },
  });
  assert.equal(badAudit.passed, false);
  assert.ok(badAudit.violations.length >= 2);

  const appCap = buildDifferentiatedInstagramCaption({
    baseCaption: igClean,
    brand: { id: 'legaleagle', name: 'Legal Eagle' },
    accountId: '17841444238790825',
    accountIndex: 0,
    isHub: false,
  });
  const hubCap = buildDifferentiatedInstagramCaption({
    baseCaption: igClean,
    brand: { id: 'legaleagle', name: 'Legal Eagle' },
    accountId: '17841467094169108',
    accountIndex: 1,
    isHub: true,
    hubHandle: '@sentaient.ai',
  });
  assert.notEqual(appCap, hubCap);
  assert.ok(hubCap.includes('@sentaient.ai'));
  assert.equal(/https?:\/\//i.test(hubCap), false);

  assert.deepEqual(
    resolveNonCannibalizingIgPlacements({ requestedPlacements: ['post', 'reel', 'story'], formatId: 'product_demo_reel', hasVideo: true }),
    ['reel', 'story']
  );
  assert.deepEqual(
    resolveNonCannibalizingIgPlacements({ requestedPlacements: ['post', 'reel', 'story'], formatId: 'editorial_carousel', hasCarousel: true, hasVideo: true }),
    ['post', 'story']
  );
  assert.deepEqual(
    resolveNonCannibalizingIgPlacements({ requestedPlacements: ['post', 'reel', 'story'], formatId: 'product_demo_reel', hasVideo: true, allowSimultaneousPostAndReel: true }),
    ['post', 'reel', 'story']
  );
});

test('publishDirectFacebook strips URL from main photo caption and auto-posts UTM link in first comment', async () => {
  const { publishDirectFacebook } = await import('../src/direct-publishers.mjs');
  const tmpCard = path.join(os.tmpdir(), `fb_fc_${Date.now()}.png`);
  fs.writeFileSync(tmpCard, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]));
  const prevFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, opts) => {
    calls.push({ url, method: opts?.method || 'GET', body: opts?.body });
    if (url.includes('fields=access_token')) {
      return { ok: true, status: 200, json: async () => ({ access_token: 'page_tok_123' }) };
    }
    if (url.endsWith('/photos')) {
      return { ok: true, status: 200, json: async () => ({ post_id: '215095011697482_999' }) };
    }
    if (url.endsWith('/215095011697482_999/comments')) {
      return { ok: true, status: 200, json: async () => ({ id: 'cmt_123' }) };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };
  try {
    const res = await publishDirectFacebook({
      brand: { id: 'legaleagle', name: 'Legal Eagle' },
      copy: {
        facebookPost: 'Review contracts faster.\n\nExplore live: https://sentaient.com/legaleagle?utm_source=facebook\n\n#LegalEagle',
        firstComments: { facebook: 'Explore Legal Eagle live: https://sentaient.com/legaleagle?utm_source=facebook' },
      },
      media: { cardPath: tmpCard },
      env: { META_PAGE_ACCESS_TOKEN: 'meta_tok_123456', FACEBOOK_PAGE_ID: '215095011697482' },
    });
    assert.equal(res.success, true);
    const photoCall = calls.find((c) => c.url.endsWith('/photos'));
    const photoCaption = photoCall.body.get('caption');
    assert.equal(/https?:\/\//i.test(photoCaption), false, 'FB photo caption must not include outbound URL');
    const commentCall = calls.find((c) => c.url.endsWith('/215095011697482_999/comments'));
    assert.ok(commentCall, 'FB first comment endpoint must be called');
    assert.ok(commentCall.body.get('message').includes('https://sentaient.com/legaleagle?utm_source=facebook'));
  } finally {
    globalThis.fetch = prevFetch;
    fs.rmSync(tmpCard, { force: true });
  }
});

test('fetchDirectLinkedInOrgMetrics parses live LinkedIn share statistics and follower count', async () => {
  const { fetchDirectLinkedInOrgMetrics } = await import('../src/performance-eval.mjs');
  const fakeFetch = async (url) => {
    if (url.includes('/networkSizes/')) {
      return { ok: true, json: async () => ({ firstDegreeSize: 34 }) };
    }
    if (url.includes('/organizationalEntityShareStatistics')) {
      return {
        ok: true,
        json: async () => ({
          elements: [
            {
              totalShareStatistics: {
                impressionCount: 304,
                uniqueImpressionsCount: 49,
                clickCount: 31,
                likeCount: 6,
                commentCount: 0,
                shareCount: 0,
                engagement: 0.1217,
              },
            },
          ],
        }),
      };
    }
    return { ok: false, json: async () => ({}) };
  };
  const m = await fetchDirectLinkedInOrgMetrics({ LINKEDIN_ORG_ACCESS_TOKEN: 'li_valid_token_999' }, fakeFetch);
  assert.equal(m.followers, 34);
  assert.equal(m.impressions, 304);
  assert.equal(m.uniqueImpressions, 49);
  assert.equal(m.clicks, 31);
  assert.equal(m.likes, 6);
  assert.equal(m.engagements, 37);
  assert.equal(m.engagementRate, 12.17);

  // Multi-org aggregation sums metrics across SentAIent + app Company Pages and returns byOrg map
  const multiFetch = async (url) => {
    if (url.includes('103042291')) {
      return url.includes('/networkSizes/')
        ? { ok: true, json: async () => ({ firstDegreeSize: 34 }) }
        : { ok: true, json: async () => ({ elements: [{ totalShareStatistics: { impressionCount: 200, uniqueImpressionsCount: 40, clickCount: 10, likeCount: 5, commentCount: 1, shareCount: 2 } }] }) };
    }
    if (url.includes('144323884')) {
      return url.includes('/networkSizes/')
        ? { ok: true, json: async () => ({ firstDegreeSize: 12 }) }
        : { ok: true, json: async () => ({ elements: [{ totalShareStatistics: { impressionCount: 100, uniqueImpressionsCount: 25, clickCount: 8, likeCount: 4, commentCount: 0, shareCount: 1 } }] }) };
    }
    return { ok: false, json: async () => ({}) };
  };
  const multi = await fetchDirectLinkedInOrgMetrics(
    { LINKEDIN_ORG_ACCESS_TOKEN: 'li_valid_token_999' },
    multiFetch,
    { orgUrns: ['urn:li:organization:103042291', 'urn:li:organization:144323884'] }
  );
  assert.equal(multi.followers, 46);
  assert.equal(multi.impressions, 300);
  assert.equal(multi.uniqueImpressions, 65);
  assert.equal(multi.clicks, 18);
  assert.equal(multi.likes, 9);
  assert.equal(multi.comments, 1);
  assert.equal(multi.shares, 3);
  assert.equal(multi.engagements, 31);
  assert.equal(multi.engagementRate, 10.33);
  assert.equal(multi.byOrg['urn:li:organization:103042291'].followers, 34);
  assert.equal(multi.byOrg['urn:li:organization:144323884'].followers, 12);
});

test('intent-personalized comment-to-DM replies include verified promo only when active and LinkedIn org responder skips own posts', async () => {
  const {
    buildPrivateDmReply,
    loadActiveVerifiedPromoForBrand,
    runDirectLinkedinCommentResponder,
  } = await import('../src/comment-responder.mjs');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap-promo-test-'));
  try {
    const offersFile = path.join(tmpDir, 'pricing-offers.json');
    fs.writeFileSync(
      offersFile,
      JSON.stringify({
        offers: [
          {
            code: 'LAUNCH20',
            percentOff: 20,
            brands: ['legaleagle'],
            active: true,
            expiresAt: new Date(Date.now() + 86400000).toISOString(),
          },
        ],
      })
    );
    const activePromo = loadActiveVerifiedPromoForBrand('legaleagle', offersFile);
    assert.equal(activePromo.code, 'LAUNCH20');
    assert.equal(loadActiveVerifiedPromoForBrand('mindwave', offersFile), null);

    const dmPricing = buildPrivateDmReply({
      brand: { id: 'legaleagle', name: 'Legal Eagle', webUrl: 'https://sentaient.com/legaleagle' },
      commentText: 'How much is pricing?',
      intent: 'pricing_question',
      activePromo,
    });
    assert.ok(dmPricing.includes('LAUNCH20') && dmPricing.includes('20% off'));
    assert.ok(/maya/i.test(dmPricing));

    const postedBodies = [];
    const fakeFetch = async (url, opts) => {
      if (url.includes('/rest/posts?q=author')) {
        return {
          ok: true,
          json: async () => ({
            elements: [{ id: 'urn:li:share:555', commentary: 'Spot risky indemnity clauses in Legal Eagle' }],
          }),
        };
      }
      if (url.includes('/comments?count=20')) {
        return {
          ok: true,
          json: async () => ({
            elements: [
              { id: 'c_own', actor: 'urn:li:organization:103042291', message: { text: 'Link here' } },
              { id: 'c_prospect', actor: 'urn:li:person:abc', message: { text: 'How do I try this? Send link!' } },
            ],
          }),
        };
      }
      if (opts?.method === 'POST' && url.includes('/comments')) {
        postedBodies.push(JSON.parse(opts.body));
        return { ok: true, json: async () => ({}) };
      }
      return { ok: false, json: async () => ({}) };
    };

    const liRes = await runDirectLinkedinCommentResponder({
      dryRun: false,
      env: { LINKEDIN_ORG_ACCESS_TOKEN: 'li_valid_token_999' },
      fetchImpl: fakeFetch,
      orgTargetsOverride: [{ orgUrn: 'urn:li:organization:103042291', brandId: 'sentaient' }],
      repliedIdsOverride: new Set(),
    });
    assert.equal(liRes.repliedCount, 1);
    assert.equal(postedBodies.length, 1);
    assert.equal(postedBodies[0].actor, 'urn:li:organization:103042291');
    assert.ok(postedBodies[0].message.text.includes('sentaient.com/legaleagle'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('FOCUS_8_BRANDS covers all 8 focus apps and auditRecordedDemoVideo validates real H.264 1080x1920 clips', async () => {
  const { execFile } = await import('child_process');
  const { promisify } = await import('util');
  const ffmpegStatic = (await import('ffmpeg-static')).default;
  const { FOCUS_8_BRANDS, auditRecordedDemoVideo } = await import('../src/app-media-harvester.mjs');

  assert.deepEqual(
    [...FOCUS_8_BRANDS].sort(),
    ['autopilot', 'icebreaker', 'interstellar', 'legaleagle', 'maya', 'mindwave', 'sentaient', 'sphinx']
  );

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap-demo-qa-'));
  const execFileAsync = promisify(execFile);
  try {
    const blackMp4 = path.join(tmpDir, 'black.mp4');
    await execFileAsync(ffmpegStatic, [
      '-y', '-f', 'lavfi', '-t', '5.5', '-i', 'color=c=black:s=1080x1920:r=30',
      '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', blackMp4,
    ]);
    const badQa = await auditRecordedDemoVideo({ videoPath: blackMp4, minBytes: 1000 });
    assert.equal(badQa.passed, false, 'Blank black video must fail auditRecordedDemoVideo');

    const goodMp4 = path.join(tmpDir, 'good.mp4');
    await execFileAsync(ffmpegStatic, [
      '-y', '-f', 'lavfi', '-t', '5.5', '-i', 'testsrc=size=1080x1920:rate=30',
      '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', goodMp4,
    ]);
    const goodQa = await auditRecordedDemoVideo({ videoPath: goodMp4, minBytes: 1000 });
    assert.equal(goodQa.passed, true, `Valid colorful 1080x1920 video failed QA: ${goodQa.issues.join(' | ')}`);
    assert.equal(goodQa.width, 1080);
    assert.equal(goodQa.height, 1920);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('editorial cover, carousel slide, and native story render peripheral AutoPilot credit stamp without duplicating AutoPilot icon', async () => {
  const { buildEditorialCoverHtml, buildCarouselSlideHtml, buildNativeStoryHtml } = await import('../src/editorial-studio.mjs');
  const creative = {
    coverHeadline: 'Plain-English Red Flags',
    subheadline: 'Spot risky clauses in seconds.',
    shortDomain: 'sentaient.com/legaleagle',
    eyebrow: 'LEGAL TECH',
  };
  const coverHtml = buildEditorialCoverHtml({
    archetypeId: 'cinematic_action_poster',
    creative,
    brandMeta: { id: 'legaleagle', name: 'Legal Eagle', webUrl: 'https://sentaient.com/legaleagle' },
  });
  assert.ok(coverHtml.includes('data-autopilot-credit="true"'));
  assert.ok(coverHtml.includes('/public/autopilot_logo.png'));
  assert.ok(coverHtml.includes('PRODUCED BY AUTOPILOT • AI'));

  const slideHtml = buildCarouselSlideHtml({
    archetypeId: 'editorial_ivory_magazine',
    slideKind: 'shift',
    slideData: { kicker: 'THE SHIFT', headline: 'Why deals slow down', body: 'Manual redlines take hours.' },
    slideNumber: 2,
    totalSlides: 5,
    creative,
    brandMeta: { id: 'legaleagle', name: 'Legal Eagle', webUrl: 'https://sentaient.com/legaleagle' },
  });
  assert.ok(slideHtml.includes('data-autopilot-credit="true"'));
  assert.ok(slideHtml.includes('/public/autopilot_logo.png'));

  const storyBuilt = buildNativeStoryHtml({
    creative,
    brandMeta: { id: 'legaleagle', name: 'Legal Eagle', webUrl: 'https://sentaient.com/legaleagle' },
    storyLayout: 'story_vs_split',
  });
  assert.ok(storyBuilt.html.includes('data-autopilot-credit="true"'));
  assert.ok(storyBuilt.html.includes('/public/autopilot_logo.png'));

  const autopilotCover = buildEditorialCoverHtml({
    archetypeId: 'editorial_ivory_magazine',
    creative: { ...creative, shortDomain: 'sentaient.com/autopilot' },
    brandMeta: { id: 'autopilot', name: 'AutoPilot', webUrl: 'https://sentaient.com/autopilot' },
  });
  assert.ok(autopilotCover.includes('AI-ASSISTED • PRODUCED BY AUTOPILOT'));
  const creditIdx = autopilotCover.indexOf('data-autopilot-credit="true"');
  assert.ok(creditIdx > 0);
  const creditSnippet = autopilotCover.slice(creditIdx, creditIdx + 600);
  assert.equal(creditSnippet.includes('/public/autopilot_logo.png'), false, 'AutoPilot own posts must omit duplicate icon in credit stamp');
});

test('embedAiProvenanceImageMetadata writes readable IPTC XMP DigitalSourceType and EXIF onto PNG and JPEG', async () => {
  const { embedAiProvenanceImageMetadata } = await import('../src/editorial-studio.mjs');
  const { AI_PROVENANCE_DIGITAL_SOURCE_TYPE } = await import('../src/platform-growth-rules.mjs');
  const { default: sharp } = await import('sharp');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_xmp_test_'));
  const pngPath = path.join(tmpDir, 'sample.png');
  const jpgPath = path.join(tmpDir, 'sample.jpg');
  try {
    await sharp({ create: { width: 64, height: 64, channels: 4, background: { r: 16, g: 24, b: 40, alpha: 1 } } }).png().toFile(pngPath);
    await sharp({ create: { width: 64, height: 64, channels: 3, background: { r: 16, g: 24, b: 40 } } }).jpeg().toFile(jpgPath);

    assert.equal(await embedAiProvenanceImageMetadata(pngPath, { brandName: 'Legal Eagle' }), true);
    assert.equal(await embedAiProvenanceImageMetadata(jpgPath, { brandName: 'Legal Eagle' }), true);

    const pngMeta = await sharp(pngPath).metadata();
    const jpgMeta = await sharp(jpgPath).metadata();
    assert.ok(pngMeta.xmp && pngMeta.xmp.toString('utf8').includes(AI_PROVENANCE_DIGITAL_SOURCE_TYPE), 'PNG must embed IPTC DigitalSourceType XMP');
    assert.ok(jpgMeta.xmp && jpgMeta.xmp.toString('utf8').includes(AI_PROVENANCE_DIGITAL_SOURCE_TYPE), 'JPEG must embed IPTC DigitalSourceType XMP');
    assert.ok(jpgMeta.exif && jpgMeta.exif.toString('latin1').includes('SentAIent AutoPilot AI'), 'JPEG must embed CreatorTool/Software EXIF');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('publishDirectYouTube sends containsSyntheticMedia and publishDirectTikTok sends is_aigc on video and photo', async () => {
  const { publishDirectYouTube, publishDirectTikTok } = await import('../src/direct-publishers.mjs');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_ai_flags_'));
  const videoPath = path.join(tmpDir, 'clip.mp4');
  const cardPath = path.join(tmpDir, 'card.jpg');
  fs.writeFileSync(videoPath, Buffer.alloc(1024, 1));
  const { default: sharp } = await import('sharp');
  await sharp({ create: { width: 64, height: 64, channels: 3, background: { r: 10, g: 20, b: 30 } } }).jpeg().toFile(cardPath);

  const prevFetch = globalThis.fetch;
  const captured = [];
  globalThis.fetch = async (url, opts) => {
    captured.push({ url: String(url), method: opts?.method || 'GET', body: opts?.body });
    if (String(url).includes('oauth2.googleapis.com/token')) {
      return { ok: true, status: 200, json: async () => ({ access_token: 'yt_tok' }) };
    }
    if (String(url).includes('upload/youtube/v3/videos')) {
      return { ok: true, status: 200, headers: { get: (k) => (k.toLowerCase() === 'location' ? 'https://yt.upload.test/res' : null) }, json: async () => ({}) };
    }
    if (String(url) === 'https://yt.upload.test/res') {
      return { ok: true, status: 200, json: async () => ({ id: 'yt_vid_123' }) };
    }
    if (String(url).includes('open.tiktokapis.com/v2/post/publish/video/init/')) {
      return { ok: true, status: 200, json: async () => ({ data: { upload_url: 'https://tt.upload.test/vid', publish_id: 'tt_vid_1' }, error: { code: 'ok' } }) };
    }
    if (String(url) === 'https://tt.upload.test/vid') {
      return { ok: true, status: 201 };
    }
    if (String(url).includes('open.tiktokapis.com/v2/post/publish/content/init/')) {
      return { ok: true, status: 200, json: async () => ({ data: { publish_id: 'tt_img_1' }, error: { code: 'ok' } }) };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };
  try {
    const yt = await publishDirectYouTube({
      brand: { id: 'legaleagle', name: 'Legal Eagle' },
      copy: { youtubeTitle: 'Review Deals Faster #shorts', videoCaption: 'Legal Eagle demo.' },
      media: { videoPath },
      env: { YOUTUBE_CLIENT_ID: 'cid_123456', YOUTUBE_CLIENT_SECRET: 'sec_123456', YOUTUBE_REFRESH_TOKEN: 'ref_123456' },
    });
    assert.equal(yt.success, true);
    const ytInit = captured.find((c) => c.url.includes('upload/youtube/v3/videos'));
    assert.equal(JSON.parse(ytInit.body).status.containsSyntheticMedia, true);

    const ttVid = await publishDirectTikTok({
      brand: { id: 'legaleagle', name: 'Legal Eagle' },
      copy: { videoCaption: 'TikTok AI video test' },
      media: { videoPath },
      env: { TIKTOK_ACCESS_TOKEN: 'tt_valid_tok_123456', TIKTOK_POST_MODE: 'direct' },
    });
    assert.equal(ttVid.success, true);
    const ttVidInit = captured.find((c) => c.url.includes('/video/init/'));
    assert.equal(JSON.parse(ttVidInit.body).post_info.is_aigc, true);

    const ttPhoto = await publishDirectTikTok({
      brand: { id: 'legaleagle', name: 'Legal Eagle' },
      copy: { hook: 'Legal Eagle', videoCaption: 'TikTok AI photo test' },
      media: { cardPath },
      env: {
        TIKTOK_ACCESS_TOKEN: 'tt_valid_tok_123456',
        TIKTOK_POST_MODE: 'direct',
        AUTOPILOT_PUBLIC_MEDIA_BASE_URL: 'https://cdn.example.com/ap',
      },
    });
    assert.equal(ttPhoto.success, true);
    const ttPhotoInit = captured.find((c) => c.url.includes('/content/init/'));
    assert.equal(JSON.parse(ttPhotoInit.body).post_info.is_aigc, true);
  } finally {
    globalThis.fetch = prevFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('auditPlatformGrowthCompliance blocks deceptive synthetic claims and directCreativePackage appends Produced by AutoPilot AI disclosure', async () => {
  const { auditPlatformGrowthCompliance } = await import('../src/platform-growth-rules.mjs');
  const bad = auditPlatformGrowthCompliance({
    captions: {
      instagram: 'This is a real customer photo and 100% human-made.',
      linkedin: 'Earn guaranteed returns with our tool.',
    },
    creative: {
      coverHeadline: 'Unedited Live Footage Today',
    },
  });
  assert.equal(bad.passed, false);
  assert.ok(bad.violations.some((v) => /real customer photo/i.test(v)));
  assert.ok(bad.violations.some((v) => /100% human|origin claim/i.test(v)));
  assert.ok(bad.violations.some((v) => /guarantee/i.test(v)));
  assert.ok(bad.violations.some((v) => /unedited live footage/i.test(v)));

  const pkg = await directCreativePackage({
    candidate: { libraryId: 'disc1', title: 'Review contracts in seconds', bodyText: 'Spot risky clauses cleanly inside your browser without slow manual passes.' },
    brandMeta: { id: 'legaleagle', name: 'Legal Eagle', webUrl: 'https://sentaient.com/legaleagle', tagline: 'Fast contract risk review.', hashtags: ['#LegalEagle', '#LegalTech', '#AI'] },
    skipLlm: true,
  });
  for (const plat of ['instagram', 'facebook', 'linkedin']) {
    assert.ok(pkg.captions[plat].includes('Produced by AutoPilot AI.'), `${plat} caption missing Produced by AutoPilot AI. disclosure`);
    assert.equal(/https?:\/\//i.test(pkg.captions[plat]), false, `${plat} caption must remain URL-free`);
  }
});

test('direct Meta comment-responder matches all 15 brand keywords, sends IG Private Reply DM + clean public reply, and replies on FB', async () => {
  const { detectTriggeredBrandKeyword, classifyCommentIntent, runDirectMetaCommentResponder } = await import('../src/comment-responder.mjs');
  const { BRAND_COMMENT_KEYWORDS } = await import('../src/platform-growth-rules.mjs');

  for (const [brandId, kw] of Object.entries(BRAND_COMMENT_KEYWORDS)) {
    const hit = detectTriggeredBrandKeyword(kw);
    assert.ok(hit && hit.brandId === brandId, `Keyword ${kw} must map to ${brandId}`);
    assert.equal(classifyCommentIntent(kw), 'keyword_trigger');
  }
  assert.equal(detectTriggeredBrandKeyword('whatsapp crypto promo https://spam.invalid'), null);

  const calls = [];
  const fakeFetch = async (url, opts) => {
    const u = String(url);
    calls.push({ url: u, method: opts?.method || 'GET', body: opts?.body ? String(opts.body) : '' });
    if (u.includes('/17841467094169108/media')) {
      return { ok: true, status: 200, json: async () => ({ data: [{ id: 'ig_m1', caption: 'Contract review playbook' }] }) };
    }
    if (u.includes('/ig_m1/comments')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: [
            { id: 'c_legal', text: 'LEGAL', username: 'founder_jane', replies: { data: [] } },
            { id: 'c_self', text: 'LEGAL', username: 'sentaient.ai', replies: { data: [] } },
          ],
        }),
      };
    }
    if (u.includes('/17841467094169108/messages')) {
      return { ok: true, status: 200, json: async () => ({ recipient_id: 'founder_jane', message_id: 'dm_1' }) };
    }
    if (u.includes('/c_legal/replies')) {
      return { ok: true, status: 200, json: async () => ({ id: 'rep_1' }) };
    }
    if (u.includes('fields=access_token')) {
      return { ok: true, status: 200, json: async () => ({ access_token: 'fb_page_tok' }) };
    }
    if (u.includes('/215095011697482/posts')) {
      return { ok: true, status: 200, json: async () => ({ data: [{ id: 'fb_p1', message: 'Legal Eagle demo' }] }) };
    }
    if (u.includes('/fb_p1/comments')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: [
            { id: 'fbc_own', message: 'Explore Legal Eagle live in your browser: https://sentaient.com/legaleagle', from: { id: '215095011697482' } },
            { id: 'fbc_user', message: 'How do I try this? CALM', from: { id: '999888' } },
          ],
        }),
      };
    }
    if (u.includes('/fbc_user/comments')) {
      return { ok: true, status: 200, json: async () => ({ id: 'fbc_rep_1' }) };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };

  const res = await runDirectMetaCommentResponder({
    dryRun: false,
    env: { META_PAGE_ACCESS_TOKEN: 'meta_tok_test_123456' },
    fetchImpl: fakeFetch,
    repliedIdsOverride: new Set(),
    accountsOverride: {
      igAccounts: [{ igId: '17841467094169108', handle: 'sentaient.ai', brandId: 'sentaient', isHub: true }],
      fbPageId: '215095011697482',
    },
  });
  assert.equal(res.mode, 'direct_meta_graph');
  assert.equal(res.dmSentCount, 1);
  assert.equal(res.repliedCount, 2);
  const dmCall = calls.find((c) => c.url.includes('/17841467094169108/messages'));
  assert.ok(dmCall && dmCall.body.includes('sentaient.com/legaleagle'), 'DM must route LEGAL keyword to Legal Eagle URL');
  const igRepCall = calls.find((c) => c.url.includes('/c_legal/replies'));
  assert.ok(igRepCall && !/https?:\/\//i.test(decodeURIComponent(igRepCall.body)), 'IG public reply must remain URL-free');
});

test('all 15 brand deterministic creative packages have zero duplicate consecutive sentences and pass CMO audit with bulleted IG playbooks', async () => {
  const { auditCmoCreativePackage } = await import('../src/cmo-guardrails.mjs');
  const { loadBrandCreativeDna } = await import('../src/editorial-studio.mjs');
  const { auditPlatformGrowthCompliance } = await import('../src/platform-growth-rules.mjs');
  const brands = ['sentaient', 'legaleagle', 'mindwave', 'icebreaker', 'maya', 'autopilot', 'sphinx', 'interstellar', 'elevate', 'lightspeed', 'fantasyquant', 'contangoquant', 'liquid', 'matrix', 'pyramid'];
  for (const id of brands) {
    const bodyText = 'Your next decision moves faster when you replace slow manual guesswork. Open directly in your browser with zero installs required.';
    const pkg = buildDeterministicCreativePackage({
      candidate: { libraryId: `dup_${id}`, title: `Upgrade ${id} workflow speed`, bodyText },
      brandMeta: { id, name: id.toUpperCase(), webUrl: `https://sentaient.com/${id}`, category: 'AI Web App', tagline: 'Built for instant browser access.', hashtags: ['#SentAIent', '#AI', `#${id}`] },
    });
    const growth = auditPlatformGrowthCompliance({ captions: pkg.captions, creative: pkg });
    assert.equal(growth.passed, true, `${id} failed growth compliance: ${growth.violations.join(' | ')}`);
    const cmo = auditCmoCreativePackage({ brandId: id, brandName: id.toUpperCase(), creative: pkg, dna: loadBrandCreativeDna(id) });
    assert.equal(cmo.passed, true, `${id} failed CMO audit: ${cmo.violations.join(' | ')}`);
    assert.ok(pkg.captions.instagram.includes('• '), `${id} IG caption should include bulleted value playbook`);
  }
});

test('detectCompositorWrapArtifact detects top-to-bottom viewport wrap seams without false-positiving on solid headers', async () => {
  const { detectCompositorWrapArtifact } = await import('../src/editorial-studio.mjs');
  const { default: sharp } = await import('sharp');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_wrap_check_'));
  const width = 1080;
  const height = 1350;
  const channels = 3;
  try {
    // 1. Clean image with varied top band (simulating logo + text header)
    const cleanBuf = Buffer.alloc(width * height * channels);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = (y * width + x) * channels;
        if (y < 90) {
          cleanBuf[i] = (x * 7 + y * 3) % 256;
          cleanBuf[i + 1] = (x * 3 + y * 11) % 256;
          cleanBuf[i + 2] = (x * 5 + y * 13) % 256;
        } else {
          cleanBuf[i] = 18;
          cleanBuf[i + 1] = 22;
          cleanBuf[i + 2] = 34;
        }
      }
    }
    const cleanPath = path.join(tmpDir, 'clean.png');
    await sharp(cleanBuf, { raw: { width, height, channels } }).png().toFile(cleanPath);
    const cleanRes = await detectCompositorWrapArtifact(cleanPath);
    assert.equal(cleanRes.corrupted, false, 'Clean varied-header image must not trigger wrap detector');

    // 2. Corrupted image reproducing exact Maya cover wrap (rows 0..86 copied to y=1263..1349)
    const wrappedBuf = Buffer.from(cleanBuf);
    const stride = width * channels;
    wrappedBuf.copy(wrappedBuf, 1263 * stride, 0, 87 * stride);
    const wrappedPath = path.join(tmpDir, 'wrapped.png');
    await sharp(wrappedBuf, { raw: { width, height, channels } }).png().toFile(wrappedPath);
    const wrappedRes = await detectCompositorWrapArtifact(wrappedPath);
    assert.equal(wrappedRes.corrupted, true, 'Wrapped viewport image must be detected');
    assert.equal(wrappedRes.seamY, 1263, 'Seam Y must pinpoint exact wrap start row');

    // 3. Solid uniform color image must NOT false-positive
    const solidPath = path.join(tmpDir, 'solid.png');
    await sharp({
      create: { width, height, channels: 3, background: { r: 20, g: 24, b: 36 } },
    }).png().toFile(solidPath);
    const solidRes = await detectCompositorWrapArtifact(solidPath);
    assert.equal(solidRes.corrupted, false, 'Solid uniform image must never false-positive');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('publishDirectLinkedIn self-heals comment HTTP 403 via PARTIAL_UPDATE and caches capability for 24h', async () => {
  const { publishDirectLinkedIn, buildPersonalLinkedInVariant } = await import('../src/direct-publishers.mjs');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_li_403_'));
  const tmpCard = path.join(tmpDir, 'card.png');
  const cachePath = path.join(tmpDir, 'li-comment-cache.json');
  fs.writeFileSync(tmpCard, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]));
  const prevFetch = globalThis.fetch;

  const env = {
    LINKEDIN_ORG_ACCESS_TOKEN: 'org_tok_123456',
    LINKEDIN_ORG_ID: '103042291',
    LINKEDIN_COMMENT_CACHE_PATH: cachePath,
  };
  const brand = { id: 'maya', name: 'Maya', webUrl: 'https://sentaient.com/maya' };
  const copy = {
    hook: 'Meet your expressive 3D AI concierge',
    primaryWebUrl: 'https://sentaient.com/maya',
    linkedinPost: 'Meet your expressive 3D AI concierge.\n\nNatural voice replies with lifelike 3D facial expression.\n\nLink in the comments below.\n\nProduced by AutoPilot AI.\n\n#MayaAI #SentAIent',
    firstComments: {
      linkedin: 'Try Maya live in your browser: https://sentaient.com/maya?utm_source=linkedin',
    },
  };

  try {
    // Verify personal variant preserves Produced by AutoPilot AI. and respects allowFirstComment=false
    const personalPlain = buildPersonalLinkedInVariant(copy.linkedinPost, {
      brand,
      copy,
      allowFirstComment: false,
    });
    assert.ok(personalPlain.includes('Produced by AutoPilot AI.'), 'Personal variant must retain AutoPilot disclosure');
    assert.ok(personalPlain.includes('Explore Maya live in your browser: sentaient.com/maya'), 'Personal variant must use plain domain when comments disabled');
    assert.equal(/link in the comments/i.test(personalPlain), false, 'Personal variant must not promise unavailable comments');
    assert.equal(/https?:\/\//i.test(personalPlain), false, 'Personal variant must not include raw https URL');

    // Run 1: Comment returns HTTP 403 -> PARTIAL_UPDATE self-heals immediately
    const calls1 = [];
    globalThis.fetch = async (url, opts = {}) => {
      const u = String(url);
      calls1.push({ url: u, method: opts.method || 'GET', headers: opts.headers || {}, body: opts.body });
      if (u.includes('rest/images?action=initializeUpload')) {
        return { ok: true, status: 200, json: async () => ({ value: { uploadUrl: 'https://li.upload.test/img', image: 'urn:li:image:1' } }) };
      }
      if (u === 'https://li.upload.test/img') {
        return { ok: true, status: 201 };
      }
      if (u === 'https://api.linkedin.com/rest/posts') {
        return { ok: true, status: 201, headers: { get: (k) => (k.toLowerCase() === 'x-restli-id' ? 'urn:li:share:maya403' : null) }, text: async () => '' };
      }
      if (u.includes('/socialActions/') && u.endsWith('/comments')) {
        return { ok: false, status: 403, text: async () => '{"code":"ACCESS_DENIED"}' };
      }
      if (u.includes('/rest/posts/urn%3Ali%3Ashare%3Amaya403') && opts.headers?.['X-RestLi-Method'] === 'PARTIAL_UPDATE') {
        return { ok: true, status: 204, text: async () => '' };
      }
      return { ok: false, status: 404, text: async () => '' };
    };

    const res1 = await publishDirectLinkedIn({ brand, copy, media: { cardPath: tmpCard }, env });
    assert.equal(res1.success, true);
    assert.equal(res1.accountResults[0].firstCommentPosted, false);
    assert.equal(res1.accountResults[0].firstCommentStatus, 403);
    assert.equal(res1.accountResults[0].commentFallbackApplied, true);
    assert.equal(res1.accountResults[0].partialUpdateStatus, 204);

    const commentReq = calls1.find((c) => c.url.includes('/socialActions/') && c.url.endsWith('/comments'));
    assert.ok(commentReq, 'First run should attempt comment creation once');
    const commentBody = JSON.parse(commentReq.body);
    assert.equal(commentBody.object, 'urn:li:share:maya403', 'Comment payload must include object URN');

    const patchReq = calls1.find((c) => c.headers?.['X-RestLi-Method'] === 'PARTIAL_UPDATE');
    assert.ok(patchReq, 'HTTP 403 on comment must trigger PARTIAL_UPDATE self-heal');
    const patchCommentary = JSON.parse(patchReq.body).patch.$set.commentary;
    assert.equal(/link in the comments/i.test(patchCommentary), false, 'Self-healed commentary must drop broken comment promise');
    assert.ok(patchCommentary.includes('Explore Maya live in your browser: sentaient.com/maya'), 'Self-healed commentary must use clean plain-domain CTA');
    assert.equal(/https?:\/\//i.test(patchCommentary), false, 'Self-healed commentary must not add raw https:// URL');

    // Run 2: Cached 403 -> skips wasted comment API call and publishes plain domain upfront
    const calls2 = [];
    globalThis.fetch = async (url, opts = {}) => {
      const u = String(url);
      calls2.push({ url: u, method: opts.method || 'GET', headers: opts.headers || {}, body: opts.body });
      if (u.includes('rest/images?action=initializeUpload')) {
        return { ok: true, status: 200, json: async () => ({ value: { uploadUrl: 'https://li.upload.test/img', image: 'urn:li:image:2' } }) };
      }
      if (u === 'https://li.upload.test/img') {
        return { ok: true, status: 201 };
      }
      if (u === 'https://api.linkedin.com/rest/posts') {
        return { ok: true, status: 201, headers: { get: (k) => (k.toLowerCase() === 'x-restli-id' ? 'urn:li:share:maya_cached' : null) }, text: async () => '' };
      }
      return { ok: false, status: 404, text: async () => '' };
    };

    const res2 = await publishDirectLinkedIn({ brand, copy, media: { cardPath: tmpCard }, env });
    assert.equal(res2.success, true);
    assert.equal(res2.accountResults[0].firstCommentSkippedReason, 'cached_or_disabled_using_plain_domain');
    assert.equal(res2.accountResults[0].commentFallbackApplied, true);
    assert.equal(calls2.some((c) => c.url.includes('/socialActions/')), false, 'Cached 403 must skip wasted comment call');
    const postReq2 = calls2.find((c) => c.url === 'https://api.linkedin.com/rest/posts');
    const postCommentary2 = JSON.parse(postReq2.body).commentary;
    assert.equal(/link in the comments/i.test(postCommentary2), false, 'Cached-403 post must never promise unavailable comments');
    assert.ok(postCommentary2.includes('Explore Maya live in your browser: sentaient.com/maya'));
    assert.ok(postCommentary2.includes('Produced by AutoPilot AI.'));
  } finally {
    globalThis.fetch = prevFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('buildPersonalLinkedInVariant deduplicates inline hook, compacts bullets, and enforces canonical footer order', async () => {
  const { buildPersonalLinkedInVariant } = await import('../src/direct-publishers.mjs');
  const inlineMaya =
    'Meet your expressive 3D AI concierge. Natural voice replies with lifelike 3D facial expression. What stands out in Maya:\n' +
    '• Natural voice replies with lifelike 3D facial expression\n' +
    '• Guides visitors, answers questions & explains apps live\n' +
    '• Works directly inside your web browser in seconds Which step slows your team down most right now? Link in the comments below. Produced by AutoPilot AI. #MayaAI #3DAvatar #SentAIent';

  const result = buildPersonalLinkedInVariant(inlineMaya, {
    brand: { id: 'maya', name: 'Maya', webUrl: 'https://sentaient.com/maya' },
    copy: { hook: 'Meet your expressive 3D AI concierge', primaryWebUrl: 'https://sentaient.com/maya' },
    allowFirstComment: false,
  });

  const hookMatches = result.match(/Meet your expressive 3D AI concierge/gi) || [];
  assert.equal(hookMatches.length, 1, 'Hook must appear only once in founder lead');
  assert.equal(/link in the comments/i.test(result), false, 'Must strip comment promise when comments disabled');
  assert.equal(/https?:\/\//i.test(result), false, 'Must not include raw https URL');
  assert.ok(
    result.includes('• Natural voice replies with lifelike 3D facial expression\n• Guides visitors, answers questions & explains apps live\n• Works directly inside your web browser in seconds'),
    'Consecutive bullets must be joined with single newline'
  );

  const ctaIdx = result.indexOf('Explore Maya live in your browser: sentaient.com/maya');
  const discIdx = result.indexOf('Produced by AutoPilot AI.');
  const tagIdx = result.indexOf('#MayaAI #3DAvatar #SentAIent');
  assert.ok(ctaIdx > 0 && discIdx > 0 && tagIdx > 0, 'CTA, disclosure, and hashtags must all be present');
  assert.ok(ctaIdx < discIdx && discIdx < tagIdx, 'Order must be strictly: plain-domain CTA -> Produced by AutoPilot AI. -> hashtags');
});

test('applyPronunciationRules pronounces SentAIent and all brand URLs cleanly without hyphenated Contango or raw slashes', async () => {
  const cq = applyPronunciationRules('Read futures curves and volatility regimes. Try Contango Quant live at sentaient.com/contangoquant.');
  assert.equal(/con-tang-go/i.test(cq), false, 'Must not hyphenate Contango');
  assert.equal(cq.includes('/'), false, 'Must not leave raw slash in spoken URL');
  assert.ok(cq.includes('Contango Quant'), 'Must pronounce Contango Quant cleanly');
  assert.ok(cq.includes('sentient dot com, slash Contango Quant'), `Unexpected spoken output: ${cq}`);

  const camel = applyPronunciationRules('Explore ContangoQuant at sentAIent.com/legaleagle and sentAIent.com/fantasyquant.');
  assert.ok(camel.includes('Contango Quant'));
  assert.ok(camel.includes('sentient dot com, slash Legal Eagle'));
  assert.ok(camel.includes('sentient dot com, slash Fantasy Quant'));
  assert.equal(camel.includes('/'), false);

  const unknownSlug = applyPronunciationRules('Visit sentaient.com/new-tool today.');
  assert.ok(unknownSlug.includes('sentient dot com, slash new tool'));
  assert.equal(unknownSlug.includes('/'), false);
});

test('synthesizeSpeechSegment tries gemini-3.8-flash-tts with clean text only, guards duration, and never falls back to google_tts', async () => {
  const {
    synthesizeSpeechSegment,
    GEMINI_TTS_MODELS,
    buildWavFromPcm,
    buildGeminiTtsPayload,
    isPlausibleSpeechDuration,
  } = await import('../src/maya-voice.mjs');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap_tts_test_'));
  const prevFetch = globalThis.fetch;

  try {
    assert.equal(GEMINI_TTS_MODELS[0], 'gemini-3.8-flash-tts', 'Fastest neural TTS model must be tried first');

    const cleanPayload = buildGeminiTtsPayload({
      spokenText: 'Try Contango Quant live at sentient dot com, slash Contango Quant.',
      voiceName: 'Charon',
    });
    const payloadText = cleanPayload.contents[0].parts[0].text;
    assert.equal(payloadText, 'Try Contango Quant live at sentient dot com, slash Contango Quant.');
    assert.equal(/pronounce|prosody|sen-shunt|micro-pauses|broadcast pacing|without adding extra words/i.test(payloadText), false);
    assert.equal('systemInstruction' in cleanPayload, false, 'Must not send systemInstruction to Gemini 3.8 TTS');

    assert.equal(isPlausibleSpeechDuration({ spokenText: 'One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twentyone twentytwo twentythree twentyfour twentyfive.', durationSec: 10.5 }), true);
    assert.equal(isPlausibleSpeechDuration({ spokenText: 'One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty.', durationSec: 25.0 }), false, 'Must reject doubled/hallucinated TTS audio');
    assert.equal(isPlausibleSpeechDuration({ spokenText: 'One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty.', durationSec: 2.0 }), false, 'Must reject truncated TTS audio');

    // Case A: First model succeeds with plausible duration -> sends ONLY clean spokenText (zero leaked instructions)
    const seenUrls = [];
    const seenBodies = [];
    const goodPcm = Buffer.alloc(24000 * 2 * 4, 0); // 4.0s at 24kHz 16-bit mono
    globalThis.fetch = async (url, opts = {}) => {
      seenUrls.push(String(url));
      seenBodies.push(String(opts.body || ''));
      if (String(url).includes('gemini-3.8-flash-tts')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            candidates: [{
              content: {
                parts: [{ inlineData: { mimeType: 'audio/L16;rate=24000', data: buildWavFromPcm(goodPcm).toString('base64') } }],
              },
            }],
          }),
        };
      }
      return { ok: false, status: 500, json: async () => ({}) };
    };

    const hit = await synthesizeSpeechSegment({
      text: 'Try Contango Quant live at sentaient.com/contangoquant.',
      voiceName: 'Aoede',
      outBasePath: path.join(tmpDir, 'ok_vo'),
      geminiApiKey: 'fake_test_key_123456',
      openAiApiKey: '',
    });
    assert.equal(hit.provider, 'gemini_tts:gemini-3.8-flash-tts:Aoede');
    assert.equal(hit.usedFallbackAudio, false);
    assert.equal(seenUrls.length, 1);
    const parsedReq = JSON.parse(seenBodies[0]);
    const sentText = parsedReq.contents[0].parts[0].text;
    assert.equal(sentText, 'Try Contango Quant live at sentient dot com, slash Contango Quant.');
    assert.equal(sentText.includes('SEN-shunt'), false, 'Must NEVER send stage/pronunciation hints inside user text');
    assert.equal(sentText.includes('Pronounce'), false, 'Must NEVER leak Pronounce instruction');
    assert.equal(sentText.includes('prosody'), false, 'Must NEVER leak prosody instruction');

    // Case B: 3.8 returns anomalous 22s doubled clip -> automatically fails over to 3.1-flash-tts-preview
    const doubledPcm = Buffer.alloc(24000 * 2 * 22, 0);
    const failoverUrls = [];
    globalThis.fetch = async (url) => {
      failoverUrls.push(String(url));
      const isBad = String(url).includes('gemini-3.8-flash-tts');
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [{
            content: {
              parts: [{ inlineData: { mimeType: 'audio/L16;rate=24000', data: buildWavFromPcm(isBad ? doubledPcm : goodPcm).toString('base64') } }],
            },
          }],
        }),
      };
    };
    const failoverHit = await synthesizeSpeechSegment({
      text: 'Try Contango Quant live at sentaient.com/contangoquant.',
      voiceName: 'Aoede',
      outBasePath: path.join(tmpDir, 'failover_vo'),
      geminiApiKey: 'fake_test_key_123456',
      openAiApiKey: '',
    });
    assert.equal(failoverHit.provider, 'gemini_tts:gemini-3.1-flash-tts-preview:Aoede');
    assert.equal(failoverUrls.length, 2);

    // Case C: All Gemini models fail & no OpenAI key -> refuses google_tts and returns silent_aac fallback
    const failUrls = [];
    globalThis.fetch = async (url) => {
      failUrls.push(String(url));
      return { ok: false, status: 503, json: async () => ({}) };
    };

    const fallback = await synthesizeSpeechSegment({
      text: 'Test fallback safety.',
      voiceName: 'Aoede',
      outBasePath: path.join(tmpDir, 'fail_vo'),
      geminiApiKey: 'fake_test_key_123456',
      openAiApiKey: '',
      fallbackDurationSec: 4,
    });
    assert.equal(failUrls.some((u) => u.includes('translate.google.com')), false, 'Must NEVER call robotic Google Translate TTS by default');
    assert.equal(fallback.provider, 'silent_aac');
    assert.equal(fallback.usedFallbackAudio, true);
  } finally {
    globalThis.fetch = prevFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('computeReelTiming always exceeds voiceover duration so -shortest never clips ending', async () => {
  const { computeReelTiming } = await import('../src/editorial-studio.mjs');

  const ed = computeReelTiming({ audioDurationSec: 19.5, mode: 'editorial', fade: 0.28 });
  assert.ok(ed.totalDur >= 21.0, `Expected editorial totalDur >= 21.0, got ${ed.totalDur}`);
  assert.ok(ed.clipDur * 4 - ed.fade * 3 >= 21.0, '4*clipDur - 3*fade must cover voiceover + 1.5s tail');

  const pdLong = computeReelTiming({ audioDurationSec: 14.2, mode: 'product_demo', fade: 0.25 });
  assert.ok(pdLong.demoDur > 6.0, `Expected product_demo demoDur to expand beyond 6.0s, got ${pdLong.demoDur}`);
  assert.ok(pdLong.totalDur >= 15.7, `Expected product_demo totalDur >= 15.7, got ${pdLong.totalDur}`);
  assert.ok(pdLong.hookDur + pdLong.demoDur + pdLong.endDur - pdLong.fade * 2 >= 15.7);

  const pdSilent = computeReelTiming({ audioDurationSec: 0, mode: 'product_demo', fade: 0.25 });
  assert.equal(pdSilent.demoDur, 6.0);
  assert.equal(pdSilent.totalDur, 11.5);
});

test('buildCleanVoiceoverScript keeps closing CTA intact and avoids mid-sentence truncation', async () => {
  const { buildCleanVoiceoverScript } = await import('../src/creative-director.mjs');
  const script = buildCleanVoiceoverScript({
    coverHeadline: 'Founders treat contract review like a dusty textbook exercise every quarter',
    subheadline: 'A single misaligned indemnity clause can wipe out your hard-earned deal margin before you even close.',
    benefitLine: 'Instant clause-by-clause risk scans finish inside your browser in seconds without manual redlines.',
    brandName: 'Legal Eagle',
    shortDomain: 'sentaient.com/legaleagle',
    maxChars: 240,
  });
  assert.ok(script.endsWith('Explore Legal Eagle now at sentaient.com/legaleagle.'), `Missing intact CTA in: ${script}`);
  assert.ok(script.length <= 240, `Script exceeded 240 chars: ${script.length}`);
  assert.ok(/legal eagle/i.test(script), 'Script must mention brandName');
  assert.equal(/\.\.\.|…/.test(script), false, 'Script must never contain ellipsis');
});

test('Netlify TTS functions send only clean spoken text to Gemini TTS without instruction leakage', () => {
  const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
  const mayaSpeechSrc = fs.readFileSync(path.join(repoRoot, 'netlify/functions/maya-speech.js'), 'utf-8');
  const translateSrc = fs.readFileSync(path.join(repoRoot, 'netlify/functions/autopilot-translate.js'), 'utf-8');

  assert.equal(mayaSpeechSrc.includes('deliveryDirection'), false, 'maya-speech.js must not prepend deliveryDirection to Gemini TTS');
  assert.equal(mayaSpeechSrc.includes('Read the following text naturally'), false, 'maya-speech.js must not send spoken instruction prompt');
  assert.equal(translateSrc.includes('Speak fluently in ${languageName}'), false, 'autopilot-translate.js must not prepend language instruction to Gemini TTS');
  assert.equal(translateSrc.includes('isPlausibleSpeechDuration'), true, 'autopilot-translate.js must validate TTS duration');
});

test('personal LinkedIn posting is hard-paused and per-app LinkedIn company pages fan out with SentAIent main org', async () => {
  const { resolveLinkedinAuthorUrns, publishDirectLinkedIn } = await import('../src/direct-publishers.mjs');
  const cfg = loadBrandAccountsConfig();

  assert.equal(cfg.globalDefaults.linkedinPersonalPaused, true);
  assert.equal(cfg.globalDefaults.linkedinPostBoth, false);
  assert.equal(cfg.globalDefaults.linkedinAlsoPostToMainOrg, true);
  assert.deepEqual(cfg.globalDefaults.linkedinAuthorUrns, ['urn:li:organization:103042291']);
  assert.equal(cfg.globalDefaults.linkedinAuthorUrns.includes('personal'), false);

  const expectedBrands = [
    'sentaient', 'interstellar', 'fantasyquant', 'autopilot', 'lightspeed',
    'pyramid', 'mindwave', 'icebreaker', 'legaleagle', 'contangoquant',
    'liquid', 'elevate', 'maya', 'matrix', 'sphinx',
  ];
  for (const b of expectedBrands) {
    assert.ok(Array.isArray(cfg.brands?.[b]?.linkedinAuthorUrns), `Missing linkedinAuthorUrns array for ${b}`);
  }
  assert.deepEqual(cfg.brands.sentaient.linkedinAuthorUrns, ['urn:li:organization:103042291']);
  const wiredAppPages = {
    autopilot: 'urn:li:organization:144323884',
    elevate: 'urn:li:organization:144339938',
    sphinx: 'urn:li:organization:144334982',
    mindwave: 'urn:li:organization:124743960',
    interstellar: 'urn:li:organization:124713965',
  };
  const allConfiguredUrns = Object.values(cfg.brands).flatMap((b) => b?.linkedinAuthorUrns || []);
  assert.equal(allConfiguredUrns.includes('urn:li:organization:124663973'), false, 'Must not include unrelated CloveH2O page');
  for (const [brandId, orgUrn] of Object.entries(wiredAppPages)) {
    assert.deepEqual(cfg.brands[brandId].linkedinAuthorUrns, [orgUrn], `Wrong LinkedIn org URN for ${brandId}`);
    const resolved = resolveBrandPlatformTargets({
      platform: 'linkedin',
      brand: { id: brandId },
      env: {},
      useConfigDefaults: true,
    });
    assert.deepEqual(resolved.targets, [orgUrn, 'urn:li:organization:103042291'], `Expected dual-org fan-out for ${brandId}`);
  }

  // Default brand with no app LinkedIn page yet -> ONLY SentAIent org page
  const leDefault = resolveBrandPlatformTargets({
    platform: 'linkedin',
    brand: { id: 'legaleagle' },
    env: {},
    useConfigDefaults: true,
  });
  assert.deepEqual(leDefault.targets, ['urn:li:organization:103042291']);

  // Brand with dedicated LinkedIn Company Page -> app org page + SentAIent main org page (zero personal)
  const leWithPage = resolveBrandPlatformTargets({
    platform: 'linkedin',
    brand: { id: 'legaleagle' },
    env: { LINKEDIN_AUTHOR_URN_LEGALEAGLE: 'urn:li:organization:999888777' },
    useConfigDefaults: true,
  });
  assert.deepEqual(leWithPage.targets, ['urn:li:organization:999888777', 'urn:li:organization:103042291']);

  // External client with alsoPostToDefault: false stays isolated on its own org page
  const isolatedClient = resolveBrandPlatformTargets({
    platform: 'linkedin',
    brand: { id: 'client_co' },
    env: {
      AUTOPILOT_BRAND_ACCOUNTS_JSON: JSON.stringify({
        client_co: { linkedinAuthorUrns: ['urn:li:organization:111222333'], alsoPostToDefault: false },
      }),
    },
    useConfigDefaults: true,
  });
  assert.deepEqual(isolatedClient.targets, ['urn:li:organization:111222333']);

  // Even when stale env flags try to enable personal posting, LINKEDIN_PAUSE_PERSONAL=true hard-blocks it
  const prevFetch = globalThis.fetch;
  let userInfoCalls = 0;
  const uploadOwners = [];
  const postAuthors = [];
  const tmpCard = path.join(os.tmpdir(), `li_org_fanout_${Date.now()}.png`);
  fs.writeFileSync(tmpCard, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]));

  try {
    globalThis.fetch = async (url, opts) => {
      const u = String(url);
      if (u.includes('/v2/userinfo')) {
        userInfoCalls += 1;
        return { ok: true, status: 200, json: async () => ({ sub: 'should_never_be_called' }) };
      }
      if (u.includes('/rest/images?action=initializeUpload')) {
        const body = JSON.parse(opts?.body || '{}');
        uploadOwners.push(body?.initializeUploadRequest?.owner);
        const idx = uploadOwners.length;
        return {
          ok: true,
          status: 200,
          json: async () => ({ value: { uploadUrl: `https://upload.linkedin.example/${idx}`, image: `urn:li:image:${idx}` } }),
        };
      }
      if (u.startsWith('https://upload.linkedin.example/')) {
        return { ok: true, status: 201 };
      }
      if (u.endsWith('/rest/posts')) {
        const body = JSON.parse(opts?.body || '{}');
        postAuthors.push(body?.author);
        return {
          ok: true,
          status: 201,
          headers: { get: (h) => (String(h).toLowerCase() === 'x-restli-id' ? `urn:li:share:${postAuthors.length}` : null) },
        };
      }
      if (u.includes('/socialActions/')) {
        return { ok: true, status: 201, json: async () => ({ id: 'c1' }) };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    };

    const pausedAuthors = await resolveLinkedinAuthorUrns(
      'li_valid_token_123456',
      {
        LINKEDIN_PAUSE_PERSONAL: 'true',
        LINKEDIN_POST_BOTH: 'true',
        LINKEDIN_USE_PERSONAL: 'true',
        LINKEDIN_ORG_ID: '103042291',
      },
      { targets: ['personal', 'urn:li:person:abc123', 'urn:li:organization:103042291'] }
    );
    assert.deepEqual(pausedAuthors, ['urn:li:organization:103042291']);
    assert.equal(userInfoCalls, 0, 'Must never query /v2/userinfo when personal LinkedIn is paused');

    const fanoutRes = await publishDirectLinkedIn({
      brand: { id: 'legaleagle', name: 'Legal Eagle' },
      copy: {
        hook: 'Scan contracts in seconds',
        linkedinPost: 'Scan contracts in seconds.\n\nCatch hidden risks before you sign.\n\n#LegalEagle #SentAIent',
      },
      media: { cardPath: tmpCard },
      env: {
        LINKEDIN_ACCESS_TOKEN: 'li_valid_token_123456',
        LINKEDIN_PAUSE_PERSONAL: 'true',
        LINKEDIN_POST_BOTH: 'true',
        LINKEDIN_USE_PERSONAL: 'true',
        AUTOPILOT_USE_CONFIG_DEFAULTS: 'true',
        LINKEDIN_AUTHOR_URN_LEGALEAGLE: 'urn:li:organization:999888777',
      },
    });
    assert.equal(fanoutRes.success, true);
    assert.equal(userInfoCalls, 0);
    assert.deepEqual(postAuthors, ['urn:li:organization:999888777', 'urn:li:organization:103042291']);
    assert.deepEqual(uploadOwners, ['urn:li:organization:999888777', 'urn:li:organization:103042291']);
  } finally {
    globalThis.fetch = prevFetch;
    if (fs.existsSync(tmpCard)) fs.unlinkSync(tmpCard);
  }

  // Verify GitHub Actions workflow hard-pauses personal LinkedIn
  const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
  const wfSrc = fs.readFileSync(path.join(repoRoot, '.github/workflows/autopilot-library-eval.yml'), 'utf-8');
  assert.equal(wfSrc.includes("LINKEDIN_POST_BOTH: 'true'"), false, 'Workflow must not set LINKEDIN_POST_BOTH to true');
  assert.ok(wfSrc.includes("LINKEDIN_PAUSE_PERSONAL: 'true'"), 'Workflow must set LINKEDIN_PAUSE_PERSONAL to true');
});

test('auditTranscriptCompleteness and runAudioQualityGate block leaked prompts, garbles, repetitions, and cut-off endings', async () => {
  const { auditTranscriptCompleteness, runAudioQualityGate } = await import('../src/audio-qa.mjs');
  const expected = 'Uncapped indemnity clauses can wipe out a startup after one dispute. Always cap liability at 12 months of fees and check 60-day auto-renewal windows. Legal Eagle flags both in seconds. Explore Legal Eagle at sentaient.com/legaleagle.';

  // Clean full transcript passes
  const ok = auditTranscriptCompleteness({
    transcript: 'Uncapped indemnity clauses can wipe out a startup after one dispute. Always cap liability at 12 months of fees and check 60-day auto-renewal windows. Legal Eagle flags both in seconds. Explore Legal Eagle at sentient.com/legaleagle.',
    expectedScript: expected,
  });
  assert.equal(ok.passed, true, `Clean transcript falsely failed: ${ok.issues.join(' | ')}`);

  // Leaked TTS instruction fails
  const leaked = auditTranscriptCompleteness({
    transcript: "Pronounce 'sentient' smoothly, like the standard English word. Deliver this with warm, grounded, human conversational prosody.",
    expectedScript: expected,
  });
  assert.equal(leaked.passed, false);
  assert.ok(leaked.issues.some((i) => /leaked/i.test(i)));

  // Pronunciation education fails
  const pronEdu = auditTranscriptCompleteness({
    transcript: 'Here is how to pronounce sentient before we start. ' + expected,
    expectedScript: expected,
  });
  assert.equal(pronEdu.passed, false);

  // 1-word garble fails
  const garble = auditTranscriptCompleteness({ transcript: 'sentsient', expectedScript: expected });
  assert.equal(garble.passed, false);
  assert.ok(garble.issues.some((i) => /truncated|garbled/i.test(i)));

  // Cut-off ending fails
  const cutoff = auditTranscriptCompleteness({
    transcript: 'Uncapped indemnity clauses can wipe out a startup after one dispute. Always cap liability at 12 months of fees and check',
    expectedScript: expected,
  });
  assert.equal(cutoff.passed, false);
  assert.ok(cutoff.issues.some((i) => /cut off|truncated/i.test(i)));

  // 2x repeated audio fails
  const repeated = auditTranscriptCompleteness({
    transcript: `${expected} ${expected}`,
    expectedScript: expected,
  });
  assert.equal(repeated.passed, false);
  assert.ok(repeated.issues.some((i) => /repeated/i.test(i)));

  // Seamless loop bridge verification: dropped bridge fails, spoken bridge passes
  const expectedLoop = 'Uncapped indemnity clauses drain startup cash fast. Check 60-day auto-renewal windows. Explore Legal Eagle at sentaient.com/legaleagle, because right now,';
  const droppedBridge = auditTranscriptCompleteness({
    transcript: 'Uncapped indemnity clauses drain startup cash fast. Check 60-day auto-renewal windows. Explore Legal Eagle at sentient.com/legaleagle.',
    expectedScript: expectedLoop,
  });
  assert.equal(droppedBridge.passed, false);
  assert.ok(droppedBridge.issues.some((i) => /loop bridge/i.test(i)));

  const spokenBridge = auditTranscriptCompleteness({
    transcript: 'Uncapped indemnity clauses drain startup cash fast. Check 60-day auto-renewal windows. Explore Legal Eagle at sentient.com/legaleagle because right now,',
    expectedScript: expectedLoop,
  });
  assert.equal(spokenBridge.passed, true, `Spoken loop bridge falsely failed: ${spokenBridge.issues.join(' | ')}`);

  // Missing file fails runAudioQualityGate
  const missing = await runAudioQualityGate({ videoPath: '/tmp/nonexistent_reel_qa.mp4', expectedScript: expected, skipLlm: true });
  assert.equal(missing.passed, false);
});

test('buildReelCaptionsAss creates safe-zone 9:16 kinetic captions with zero 1-word orphans', async () => {
  const { buildReelCaptionsAss } = await import('../src/editorial-studio.mjs');
  const script = 'Uncapped indemnity can drain a startup fast. Always cap liability at 12 months of fees, and check 60-day auto-renewal notice. Explore Legal Eagle at sentaient.com/legaleagle, because right now,';
  const ass = buildReelCaptionsAss({ script, durationSec: 14.5, width: 1080, height: 1920 });

  assert.ok(ass.includes('PlayResX: 1080') && ass.includes('PlayResY: 1920'));
  assert.ok(ass.includes('WrapStyle: 0'), 'Must enable smart balanced wrapping (WrapStyle: 0) to prevent horizontal overflow');
  assert.ok(ass.includes(',72,204,492,1'), 'Must position captions in universal 9:16 safe zone MarginL=72, MarginR=204, MarginV=492');
  const dialogues = ass.split('\n').filter((l) => l.startsWith('Dialogue:'));
  assert.ok(dialogues.length >= 4, `Expected >=4 caption chunks, got ${dialogues.length}`);
  for (const line of dialogues) {
    const textPart = (line.split(',{\\fad(80,60)}')[1] || '').trim();
    const words = textPart.split(/\s+/).filter(Boolean);
    assert.ok(words.length >= 1 && words.length <= 5, `Unexpected caption chunk length (${words.length}): ${textPart}`);
    assert.ok(textPart.length <= 28, `Caption chunk too wide for safe band (${textPart.length} chars): ${textPart}`);
  }
  assert.ok(ass.toUpperCase().includes('LEGALEAGLE'));
});

test('scoreContentValueDensity blocks AI-slop clichés and pronunciation commentary while rewarding specific value', async () => {
  const { scoreContentValueDensity } = await import('../src/cmo-guardrails.mjs');

  const sloppy = scoreContentValueDensity({
    brandMeta: { id: 'legaleagle', name: 'Legal Eagle' },
    creative: {
      coverHeadline: 'Founders face contract issues',
      subheadline: 'Contracts are a dusty textbook exercise before the ink dries.',
      voiceoverScript: 'Pivot from reactive contract review and learn how to pronounce SentAIent today. This game-changer unlocks your potential.',
      captions: { instagram: 'Would you run this workflow? It is a seamless experience.' },
    },
  });
  assert.equal(sloppy.passed, false);
  assert.ok(sloppy.slopMatches.length >= 4, `Expected >=4 slop matches, got ${sloppy.slopMatches.length}`);

  const highValue = scoreContentValueDensity({
    brandMeta: { id: 'legaleagle', name: 'Legal Eagle' },
    creative: {
      coverHeadline: '3 Clauses That Drain Founders',
      subheadline: 'Spot uncapped indemnity and 60-day auto-renewal traps before signing.',
      voiceoverScript: 'Uncapped indemnity, 60-day auto-renewal traps, and broad IP assignment silently drain startup equity. Check those three clauses before every signature. Legal Eagle flags all three in 10 seconds inside your browser. Explore Legal Eagle at sentaient.com/legaleagle.',
      captions: {
        instagram: 'Before signing any commercial deal, check these 3 clauses:\n\n• Cap mutual indemnity at 12 months of fees\n• Flag 60-day auto-renewal notice windows\n• Confirm your team retains background IP rights\n\nSave this checklist before your next contract review.\nComment "LEGAL" for the direct link.',
      },
      slides: [],
    },
  });
  assert.equal(highValue.passed, true, `High-value copy failed: ${highValue.issues.join(' | ')}`);
  assert.ok(highValue.score >= 85, `Expected high value score >=85, got ${highValue.score}`);
});

test('buildDifferentiatedInstagramCaption leads with value-first hook instead of robotic Spotlight prefix', async () => {
  const { buildDifferentiatedInstagramCaption } = await import('../src/platform-growth-rules.mjs');
  const base = '3 contract traps founders miss before signing:\n\n• Uncapped indemnity\n• 60-day auto-renewal\n• Broad IP carve-outs\n\nSave this checklist.\nComment "LEGAL" for the link.\n\n#LegalEagle #Founders #Contracts';
  const hubOut = buildDifferentiatedInstagramCaption({
    baseCaption: base,
    brand: { id: 'legaleagle', name: 'Legal Eagle' },
    accountId: '17841467094169108',
    isHub: true,
    hubHandle: '@sentaient.ai',
  });
  assert.equal(/^spotlight from/i.test(hubOut), false, 'Must NOT prepend robotic "Spotlight from" line');
  assert.ok(hubOut.startsWith('3 contract traps founders miss before signing:'), `Expected value-first hook on line 1, got: ${hubOut}`);
  assert.ok(hubOut.includes('• Uncapped indemnity'), 'Must preserve full bulleted body');
  assert.ok(hubOut.includes('@sentaient.ai'), 'Must retain ecosystem attribution cleanly at the bottom');
});

test('universal cross-platform safe zones keep Reels, Stories, captions, and credit stamps clear of UI chrome', async () => {
  const {
    PLATFORM_SAFE_ZONES,
    getVerticalSafeZone,
    buildEditorialCoverHtml,
    buildCarouselSlideHtml,
    buildNativeStoryHtml,
    renderAutopilotCreditStamp,
  } = await import('../src/editorial-studio.mjs');

  const sz = getVerticalSafeZone('universal_reel');
  assert.equal(sz.top, 296);
  assert.equal(sz.bottom, 610);
  assert.equal(sz.left, 72);
  assert.equal(sz.right, 204);
  assert.equal(sz.captionMarginV, 492);
  assert.equal(sz.creditBottom, 452);
  assert.equal(PLATFORM_SAFE_ZONES.instagram_story.top, 260);
  assert.equal(PLATFORM_SAFE_ZONES.instagram_story.bottom, 285);

  const brandMeta = { id: 'legaleagle', name: 'Legal Eagle', accentHex: '#F59E0B', category: 'Contract AI', logoAsset: 'public/legal_eagle_logo.png', heroAsset: 'public/sentaient_cobalt_prism_keyart.jpg' };
  const creative = {
    eyebrow: 'CONTRACT RISK',
    coverHeadline: 'Spot Unfair Clauses Fast',
    accentPhrase: 'Unfair Clauses',
    subheadline: 'Legal Eagle flags risky indemnity terms in seconds.',
    heroStat: { value: '10 SEC', label: 'CONTRACT SCAN' },
    shortDomain: 'sentaient.com/legaleagle',
    slides: [
      { kicker: 'WHAT YOU GET', headline: 'Skip slow manual redlines', body: 'Upload any PDF and see every trap highlighted clearly.' },
      { kicker: 'OLD VS NEW', headline: 'Spot traps early', oldWay: 'Hours reading dense legal text.', newWay: 'Instant plain-English clause flags.' },
      { kicker: 'WHY IT WINS', headline: 'Sign with confidence', body: 'Protect liability caps before every deal closes.', takeaway: 'Review once, save thousands.' },
    ],
  };

  const reelCoverHtml = buildEditorialCoverHtml({ width: 1080, height: 1920, archetypeId: 'cinematic_action_poster', creative, brandMeta });
  assert.ok(reelCoverHtml.includes('padding:296px 204px 610px 72px;'), '9:16 Reel cover must enforce universal safe-zone padding');
  assert.ok(reelCoverHtml.includes('bottom:452px;left:72px;'), '9:16 credit stamp must sit cleanly above bottom platform UI and left of right rail');

  const reelSlideHtml = buildCarouselSlideHtml({ width: 1080, height: 1920, archetypeId: 'cinematic_action_poster', slideKind: 'contrast', slideData: creative.slides[1], slideNumber: 3, totalSlides: 4, creative, brandMeta });
  assert.ok(reelSlideHtml.includes('padding:296px 204px 610px 72px;'), '9:16 Reel interior slide must enforce universal safe-zone padding');

  const storyBuilt = buildNativeStoryHtml({ creative, brandMeta, storyLayout: 'story_vs_split' });
  assert.ok(storyBuilt.html.includes('padding:260px 68px 285px 68px;'), 'IG Story must stay clear of top username bar and bottom reply bar');
  assert.ok(storyBuilt.html.includes('bottom:224px;left:50%;'), 'IG Story credit stamp must clear bottom reply bar');

  const feedStamp = renderAutopilotCreditStamp({ isVerticalReel: false, isStory: false, brandId: 'legaleagle' });
  assert.ok(feedStamp.includes('bottom:18px;right:66px;'), '4:5 feed credit stamp must remain unchanged');
});

test('seamless loop voiceover helpers, thought audit, timing, audio trimming, and QA gate work together', async () => {
  const { execFile } = await import('child_process');
  const { promisify } = await import('util');
  const ffmpegStatic = (await import('ffmpeg-static')).default;
  const {
    buildLoopBridgePhrase,
    ensureSeamlessLoopScript,
    buildCleanVoiceoverScript,
  } = await import('../src/creative-director.mjs');
  const { auditCompleteThought } = await import('../src/cmo-guardrails.mjs');
  const { computeReelTiming } = await import('../src/editorial-studio.mjs');
  const { prepareSeamlessLoopAudio, probeAudioDuration } = await import('../src/maya-voice.mjs');
  const { runAudioQualityGate } = await import('../src/audio-qa.mjs');

  assert.equal(buildLoopBridgePhrase('Why do founders miss this clause?'), ', so ask yourself,');
  assert.equal(buildLoopBridgePhrase('Check these three clauses before signing.'), ', so starting today,');
  assert.equal(buildLoopBridgePhrase('Uncapped indemnity drains startup cash.'), ', because right now,');

  const bridged = buildCleanVoiceoverScript({
    coverHeadline: 'Uncapped indemnity drains startup cash',
    subheadline: 'Legal Eagle flags risky terms in seconds.',
    brandName: 'Legal Eagle',
    shortDomain: 'sentaient.com/legaleagle',
    seamlessLoop: true,
  });
  assert.ok(bridged.endsWith(', because right now,'), `Expected loop bridge ending, got: ${bridged}`);
  assert.equal(ensureSeamlessLoopScript(bridged), bridged, 'ensureSeamlessLoopScript must be idempotent');

  // Loop-bridge-aware thought audit accepts valid continuation bridges, still rejects broken fragments
  assert.equal(auditCompleteThought(bridged, { field: 'voiceoverScript', allowSeamlessLoopBridge: true }).valid, true);
  assert.equal(auditCompleteThought('Endless swiping never replaced real-world human', { field: 'voiceoverScript', allowSeamlessLoopBridge: true }).valid, false);
  assert.equal(auditCompleteThought('Check these three clauses before signing,', { field: 'voiceoverScript', allowSeamlessLoopBridge: true }).valid, false);

  // Tight loop timing avoids +1.5s dead-air pause
  const edLoop = computeReelTiming({ audioDurationSec: 13.4, mode: 'editorial', seamlessLoop: true });
  assert.ok(edLoop.totalDur >= 13.44 && edLoop.totalDur <= 13.65, `Expected tight editorial loop duration, got ${edLoop.totalDur}`);
  assert.equal(edLoop.loopDissolve, 0.24);

  const pdLoop = computeReelTiming({ audioDurationSec: 13.4, mode: 'product_demo', seamlessLoop: true });
  assert.ok(pdLoop.totalDur >= 13.44 && pdLoop.totalDur <= 13.65, `Expected tight demo loop duration, got ${pdLoop.totalDur}`);

  // Synthetic WAV with 0.6s leading silence + 3.0s 440Hz tone + 0.8s trailing silence -> trims to ~3.19s
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ap-loop-test-'));
  const execFileAsync = promisify(execFile);
  try {
    const rawWav = path.join(tmpDir, 'raw_padded.wav');
    const loopedWav = path.join(tmpDir, 'looped.wav');
    await execFileAsync(ffmpegStatic, [
      '-y',
      '-f', 'lavfi', '-t', '0.6', '-i', 'anullsrc=r=48000:cl=mono',
      '-f', 'lavfi', '-t', '3.0', '-i', 'sine=frequency=440:duration=3.0:sample_rate=48000',
      '-f', 'lavfi', '-t', '0.8', '-i', 'anullsrc=r=48000:cl=mono',
      '-filter_complex', '[0:a][1:a][2:a]concat=n=3:v=0:a=1[a]',
      '-map', '[a]',
      '-c:a', 'pcm_s16le',
      rawWav,
    ]);
    const res = await prepareSeamlessLoopAudio(rawWav, loopedWav, { leadInMs: 50, tailBreathMs: 140 });
    assert.equal(res.trimmed, true, 'Expected leading/trailing silence to be trimmed');
    const probed = await probeAudioDuration(loopedWav, 0);
    assert.ok(probed >= 3.05 && probed <= 3.45, `Expected ~3.19s trimmed loop audio, got ${probed}s`);

    // Build a 6.0s video with audio for AudioQA loop-gap check
    const tightMp4 = path.join(tmpDir, 'tight.mp4');
    await execFileAsync(ffmpegStatic, [
      '-y',
      '-f', 'lavfi', '-t', '6.0', '-i', 'color=c=black:s=1080x1920:r=24',
      '-f', 'lavfi', '-t', '6.0', '-i', 'sine=frequency=440:duration=6.0:sample_rate=48000',
      '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', '-shortest',
      tightMp4,
    ]);
    const qaPass = await runAudioQualityGate({ videoPath: tightMp4, expectedAudioDurationSec: 5.9, skipLlm: true, seamlessLoop: true });
    assert.equal(qaPass.passed, true, `Tight loop AudioQA failed: ${qaPass.blockingIssues.join(' | ')}`);
    const qaDeadAir = await runAudioQualityGate({ videoPath: tightMp4, expectedAudioDurationSec: 4.5, skipLlm: true, seamlessLoop: true });
    assert.equal(qaDeadAir.passed, false, 'AudioQA seamlessLoop must reject excessive dead-air tail');
    assert.ok(qaDeadAir.blockingIssues.some((i) => /dead air/i.test(i)));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
