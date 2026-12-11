import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { REPO_ROOT } from '../src/env.mjs';
import { buildTrackingUrl } from '../src/utm.mjs';
import { loadBrandCatalog, buildWeightedCycle, selectBrandAndAngle } from '../src/rotation.mjs';
import { enforceCopyConstraints, buildFallbackCampaign } from '../src/generator.mjs';
import { buildUploadPlan, publishCampaign, resolveTargetProfile } from '../src/upload-post-client.mjs';
import {
  MAYA_AVATAR_ROSTER,
  MAYA_CONTENT_FORMATS,
  COUNCIL_SEATS,
  applyPronunciationRules,
  detectPhotorealisticProviders,
} from '../src/maya-avatars.mjs';
import { exportSubtitlesToSrt, generateAbHookVariants, buildOmnichannelExportKit } from '../src/channel-kit.mjs';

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
  assert.equal(providerState.activeProvider, 'studio_portrait');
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
