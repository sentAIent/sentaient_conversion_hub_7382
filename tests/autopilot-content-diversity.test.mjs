import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  FOCUS_8_BRANDS,
  EVERYDAY_UGC_AVATARS,
  CONTENT_FORMAT_PLAYBOOK,
  REEL_VIDEO_FORMATS,
  isReelVideoFormat,
  isAvatarLedReelFormat,
  castAvatarForFormat,
  buildFormatCreativePromptDirective,
} from '../autopilot/publisher/src/content-format-matrix.mjs';
import { POST_FORMATS, selectVisualDirection, buildAvatarReelBeatHtml } from '../autopilot/publisher/src/editorial-studio.mjs';
import { directCreativePackage } from '../autopilot/publisher/src/creative-director.mjs';
import { rankLibraryCandidatesByFairness } from '../autopilot/publisher/src/library-publisher.mjs';
import { resolveMultiAccountIgPlacements } from '../autopilot/publisher/src/platform-growth-rules.mjs';

const REPO_ROOT = path.resolve(new URL('..', import.meta.url).pathname);

test('Content Diversity: all everyday UGC avatar thumbnails exist on disk', () => {
  assert.ok(EVERYDAY_UGC_AVATARS.length >= 12);
  for (const av of EVERYDAY_UGC_AVATARS) {
    const abs = path.join(REPO_ROOT, av.thumbAsset);
    assert.ok(fs.existsSync(abs), `Missing avatar asset: ${av.thumbAsset}`);
  }
});

test('Content Diversity: 11 POST_FORMATS match playbook and reel helpers classify all 8 video formats', () => {
  assert.equal(POST_FORMATS.length, 11);
  for (const fmt of POST_FORMATS) {
    assert.ok(CONTENT_FORMAT_PLAYBOOK[fmt], `Missing playbook entry for ${fmt}`);
  }
  assert.equal(REEL_VIDEO_FORMATS.size, 8);
  assert.equal(isReelVideoFormat('ugc_avatar_reel'), true);
  assert.equal(isReelVideoFormat('founder_dispatch_reel'), true);
  assert.equal(isReelVideoFormat('bts_team_reel'), true);
  assert.equal(isReelVideoFormat('council_debate_reel'), true);
  assert.equal(isReelVideoFormat('dual_avatar_skit_reel'), true);
  assert.equal(isReelVideoFormat('editorial_carousel'), false);
  assert.equal(isReelVideoFormat('editorial_poster'), false);
  assert.equal(isAvatarLedReelFormat('ugc_avatar_reel'), true);
  assert.equal(isAvatarLedReelFormat('product_demo_reel'), false);
});

test('Content Diversity: castAvatarForFormat casts audience-matched UGC, Founder, BTS, Council, and Dual Skit avatars', () => {
  const iceUgc = castAvatarForFormat({ brandId: 'icebreaker', postFormat: 'ugc_avatar_reel', seed: 0 });
  assert.equal(iceUgc.castType, 'everyday_ugc');
  assert.equal(iceUgc.primary.assetExists, true);
  assert.ok(iceUgc.primary.brandIds.includes('icebreaker'));

  const founder0 = castAvatarForFormat({ brandId: 'sentaient', postFormat: 'founder_dispatch_reel', seed: 0 });
  assert.equal(founder0.castType, 'founder');
  assert.equal(founder0.badgeLabel, 'FOUNDER DISPATCH');
  assert.equal(founder0.primary.assetExists, true);

  const sphinxBts = castAvatarForFormat({ brandId: 'sphinx', postFormat: 'bts_team_reel', seed: 0 });
  assert.equal(sphinxBts.castType, 'team_employee');
  assert.equal(sphinxBts.primary.id, 'elena_rostova');
  assert.doesNotMatch(sphinxBts.primary.thumbAsset, /\/enterprise\/thumbs\//, 'Must never emit T-pose enterprise thumbnail');

  const legalBts = castAvatarForFormat({ brandId: 'legaleagle', postFormat: 'bts_team_reel', seed: 0 });
  assert.equal(legalBts.primary.id, 'julian_mercer');
  assert.doesNotMatch(legalBts.primary.thumbAsset, /\/enterprise\/thumbs\//, 'Must never emit T-pose enterprise thumbnail');

  const iceBts = castAvatarForFormat({ brandId: 'icebreaker', postFormat: 'bts_team_reel', seed: 0 });
  assert.equal(iceBts.primary.id, 'nadia_al_mansoor');

  const council = castAvatarForFormat({ brandId: 'autopilot', postFormat: 'council_debate_reel', seed: 0 });
  assert.equal(council.castType, 'council_4');
  assert.equal(council.seats.length, 4);
  for (const s of council.seats) {
    assert.doesNotMatch(s.avatar.thumbAsset, /\/enterprise\/thumbs\//, 'Council seat must never use T-pose thumbnail');
  }

  const skit = castAvatarForFormat({ brandId: 'icebreaker', postFormat: 'dual_avatar_skit_reel', seed: 0 });
  assert.equal(skit.castType, 'dual_ugc_skit');
  assert.notEqual(skit.primary.id, skit.secondary.id);
});

test('Content Diversity: selectVisualDirection aliases and directCreativePackage emit format-specific scripts', async () => {
  const ugcDir = selectVisualDirection({ brandId: 'icebreaker', formatOverride: 'ugc', ledgerEntries: [] });
  assert.equal(ugcDir.postFormat, 'ugc_avatar_reel');
  const founderDir = selectVisualDirection({ brandId: 'sentaient', formatOverride: 'founder', ledgerEntries: [] });
  assert.equal(founderDir.postFormat, 'founder_dispatch_reel');
  const btsDir = selectVisualDirection({ brandId: 'sphinx', formatOverride: 'bts', ledgerEntries: [] });
  assert.equal(btsDir.postFormat, 'bts_team_reel');
  const councilDir = selectVisualDirection({ brandId: 'autopilot', formatOverride: 'council', ledgerEntries: [] });
  assert.equal(councilDir.postFormat, 'council_debate_reel');

  const brandMeta = { id: 'icebreaker', name: 'Icebreaker', webUrl: 'https://sentaient.com/icebreaker', category: 'IRL Social Discovery' };
  const candidate = { libraryId: 't1', title: 'Turn coffee stops into real friends', bodyText: 'Meet people genuinely open to chat inside the exact same cafe.' };

  const ugcPkg = await directCreativePackage({ candidate, brandMeta, postFormat: 'ugc_avatar_reel', skipLlm: true });
  const founderPkg = await directCreativePackage({ candidate, brandMeta, postFormat: 'founder_dispatch_reel', skipLlm: true });
  const btsPkg = await directCreativePackage({ candidate, brandMeta, postFormat: 'bts_team_reel', skipLlm: true });
  const councilPkg = await directCreativePackage({ candidate, brandMeta, postFormat: 'council_debate_reel', skipLlm: true });
  const skitPkg = await directCreativePackage({ candidate, brandMeta, postFormat: 'dual_avatar_skit_reel', skipLlm: true });

  assert.match(ugcPkg.voiceoverScript, /tired of dealing/i);
  assert.match(founderPkg.voiceoverScript, /Founder update/i);
  assert.match(btsPkg.voiceoverScript, /Behind the scenes/i);
  assert.match(councilPkg.voiceoverScript, /Four perspectives/i);
  assert.match(skitPkg.voiceoverScript, /asked if Icebreaker/i);

  const directive = buildFormatCreativePromptDirective({ postFormat: 'ugc_avatar_reel', brandMeta, cast: castAvatarForFormat({ brandId: 'icebreaker', postFormat: 'ugc_avatar_reel' }) });
  assert.match(directive, /UGC/i);

  const html = buildAvatarReelBeatHtml({
    postFormat: 'ugc_avatar_reel',
    creative: ugcPkg,
    brandMeta,
    cast: castAvatarForFormat({ brandId: 'icebreaker', postFormat: 'ugc_avatar_reel' }),
  });
  assert.match(html, /REAL USE CASE/);
  assert.match(html, /BY AUTOPILOT/);
  assert.match(html, /everyday-barista\.png/);
});

test('Icebreaker Fairness: starved Focus-8 Icebreaker outranks higher-score recent & non-Focus-8 apps', () => {
  const nowMs = Date.parse('2027-01-01T20:00:00Z');
  assert.ok(FOCUS_8_BRANDS.includes('icebreaker'));
  const candidates = [
    { libraryId: 'nonfocus', brandId: 'lightspeed', brandName: 'LightSpeed', score: 96 },
    { libraryId: 'recent_le', brandId: 'legaleagle', brandName: 'Legal Eagle', score: 94 },
    { libraryId: 'starved_ice', brandId: 'icebreaker', brandName: 'Icebreaker', score: 86 },
  ];
  const ledgerEntries = [
    { brandId: 'legaleagle', status: 'published', publishedAt: '2027-01-01T19:00:00Z' },
    { brandId: 'icebreaker', status: 'published', publishedAt: '2026-12-30T10:00:00Z' }, // 58h ago!
  ];
  const ranked = rankLibraryCandidatesByFairness({ candidates, ledgerEntries, nowMs, starvationHours: 18 });
  assert.equal(ranked[0].brandId, 'icebreaker');
  assert.equal(ranked[1].brandId, 'legaleagle');
  assert.equal(ranked[2].brandId, 'lightspeed');

  // Verify app-first placement plan gives primary account (@realicebreaker) the Reel!
  const plan = resolveMultiAccountIgPlacements({
    accountIds: ['17841441653563229', '17841467094169108'], // app account FIRST, hub SECOND
    requestedPlacements: ['post', 'reel', 'story'],
    formatId: 'ugc_avatar_reel',
    hasCard: true,
    hasVideo: true,
    hasStory: true,
  });
  assert.ok(plan['17841441653563229'].includes('reel'), 'Dedicated @realicebreaker page must receive the Reel');
  assert.equal(plan['17841467094169108'].includes('reel'), false, 'Hub must receive differentiated secondary placement');
});
