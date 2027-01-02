import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import {
  buildScheduledMayaBroadcastFeed,
  SCHEDULED_ANALYST_ROSTER,
  SCHEDULED_BROADCAST_CADENCE,
  SCHEDULED_FEED_MIRROR_PATHS,
} from '../scripts/produce-scheduled-maya-broadcasts.mjs';

const require = createRequire(import.meta.url);
const fqRoot = path.resolve(new URL('..', import.meta.url).pathname);
const repoRoot = path.resolve(fqRoot, '..');

test('buildScheduledMayaBroadcastFeed emits public_pro feed with 12 synced avatars, 3 categories, and 6 formats', () => {
  const feed = buildScheduledMayaBroadcastFeed(
    {
      runId: 'test-run-1',
      mode: 'post_game_mnf_final',
      generatedAtIso: '2026-12-30T20:00:00.000Z',
      calendar: { season: 2026, week: 17, displayWeekLabel: 'Week 17' },
      previousWeekSettlement: { finalGames: 16, totalTrackedGames: 16 },
      activeWeekGames: Array.from({ length: 16 }, (_, i) => ({ gameId: `g_${i}` })),
      deltas: {
        injuryAndRosterDeltas: [
          {
            team: 'KC',
            playerName: 'Xavier Worthy',
            fromStatus: 'ACTIVE',
            toStatus: 'DNP',
            impactNote: 'Left shoulder monitor ahead of Saturday.',
          },
        ],
        vegasLineDeltas: [
          {
            gameId: '2026_17_NYG_DAL',
            matchup: 'NYG @ DAL',
            homeTeam: 'DAL',
            spreadDelta: -0.5,
            totalDelta: 1.5,
          },
        ],
      },
    },
    { triggerMode: 'post_game_mnf_final' }
  );

  assert.equal(feed.redactionTier, 'public_pro');
  assert.equal(feed.triggerCategory, 'WEEK_SUMMARY');
  assert.equal(feed.avatarKnowledgePack.length, 12);
  assert.equal(feed.scheduledProductions.length, 6);
  assert.ok(feed.breakingInjuryAlerts.length >= 2);
  assert.equal(feed.scheduleMatrix.length, SCHEDULED_BROADCAST_CADENCE.length);

  // Every analyst ID matches roster
  const expectedIds = SCHEDULED_ANALYST_ROSTER.map((a) => a.id).sort();
  const actualIds = feed.avatarKnowledgePack.map((a) => a.analystId).sort();
  assert.deepEqual(actualIds, expectedIds);

  // All 3 trigger categories & all 6 broadcast formats represented
  const categories = new Set(feed.scheduledProductions.map((p) => p.category));
  assert.deepEqual(
    Array.from(categories).sort(),
    ['REALTIME_INJURY_WIRE', 'UPCOMING_ANALYTICS', 'WEEK_SUMMARY']
  );

  const formats = new Set(feed.scheduledProductions.map((p) => p.format));
  assert.deepEqual(
    Array.from(formats).sort(),
    [
      'CLIP_STUDIO_HANDOFF',
      'PLAY_BY_PLAY_BOOTH',
      'PODCAST',
      'SIDELINE_COURTSIDE',
      'SPORTS_PUBLICATION',
      'STUDIO_PANEL',
    ]
  );

  for (const prod of feed.scheduledProductions) {
    assert.ok(prod.turns.length >= 4, `Expected >=4 turns for ${prod.productionId}`);
    assert.ok(prod.publicationArticle.markdownExport.length > 80);
    assert.ok(prod.mayaEcosystemHandoff.shotList.length >= 4);
  }

  // Strict zero-admin leak check
  const serialized = JSON.stringify(feed);
  assert.ok(!serialized.includes('/admin'), 'Scheduled feed must never include /admin paths');
  assert.ok(!/shadowWeight|internalDiagnostics|v1Proj|v2Proj/i.test(serialized));
});

test('All 3 mirrored JSON feed files exist identically across FantasyQuant, Root Hub, and Maya App', () => {
  const contents = SCHEDULED_FEED_MIRROR_PATHS.map((rel) => {
    const abs = path.join(repoRoot, rel);
    assert.ok(fs.existsSync(abs), `Missing mirrored feed file: ${rel}`);
    return fs.readFileSync(abs, 'utf8');
  });
  assert.equal(contents[0], contents[1], 'fantasy-quant and root public feed must match');
  assert.equal(contents[0], contents[2], 'fantasy-quant and maya public feed must match');
  const parsed = JSON.parse(contents[0]);
  assert.equal(parsed.redactionTier, 'public_pro');
  assert.equal(parsed.avatarKnowledgePack.length, 12);
});

test('Netlify maya-sports-feed function filters GET queries, builds prompt briefing, and blocks unauthenticated POST', async () => {
  const {
    handler,
    buildMayaSportsPromptBriefing,
  } = require(path.join(repoRoot, 'netlify/functions/maya-sports-feed.js'));

  const getRes = await handler(
    {
      httpMethod: 'GET',
      headers: { origin: 'https://sentaient.com' },
      queryStringParameters: { category: 'WEEK_SUMMARY', analyst: 'maya_vance' },
    },
    {},
    { skipSupabase: true }
  );
  assert.equal(getRes.statusCode, 200);
  const body = JSON.parse(getRes.body);
  assert.equal(body.ok, true);
  assert.equal(body.redactionTier, 'public_pro');
  assert.equal(body.avatarKnowledgePack.length, 1);
  assert.equal(body.avatarKnowledgePack[0].analystId, 'maya_vance');
  assert.ok(body.scheduledProductions.length >= 1);
  assert.ok(body.scheduledProductions.every((p) => p.category === 'WEEK_SUMMARY'));

  const postRes = await handler(
    {
      httpMethod: 'POST',
      headers: {},
      body: JSON.stringify({ redactionTier: 'public_pro' }),
    },
    {},
    { skipSupabase: true, env: { CRON_SECRET: 'test-cron-secret' } }
  );
  assert.equal(postRes.statusCode, 401);

  const rawFeed = JSON.parse(
    fs.readFileSync(path.join(repoRoot, 'fantasy-quant/data/maya-sports-broadcast-feed.json'), 'utf8')
  );
  const briefing = buildMayaSportsPromptBriefing(rawFeed, { analystId: 'darius_knox' });
  assert.ok(briefing.includes('LIVE FANTASYQUANT SCHEDULED SPORTS'));
  assert.ok(briefing.includes('Darius Knox'));
  assert.ok(!briefing.includes('/admin'));
});

test('Cross-app scheduled broadcast wiring is intact and vercel.json stays at 19 crons', () => {
  const vercelJson = JSON.parse(fs.readFileSync(path.join(fqRoot, 'vercel.json'), 'utf8'));
  assert.equal(vercelJson.crons.length, 19, 'fantasy-quant/vercel.json must remain at 19 crons');

  const ghaWorkflow = fs.readFileSync(
    path.join(repoRoot, '.github/workflows/fantasy-quant-weekly-autopilot.yml'),
    'utf8'
  );
  for (const rel of SCHEDULED_FEED_MIRROR_PATHS) {
    assert.ok(ghaWorkflow.includes(rel), `Workflow must commit ${rel}`);
  }

  const netlifyToml = fs.readFileSync(path.join(repoRoot, 'netlify.toml'), 'utf8');
  assert.ok(netlifyToml.includes('fantasy-quant-weekly-cron'));
  assert.ok(netlifyToml.includes('fantasy-quant/data/maya-sports-broadcast-feed.json'));

  const mayaAgent = fs.readFileSync(path.join(repoRoot, 'netlify/functions/maya-agent.js'), 'utf8');
  assert.ok(mayaAgent.includes('loadLatestMayaSportsFeed'));
  assert.ok(mayaAgent.includes('sportsBriefingBlock'));

  const askMaya = fs.readFileSync(
    path.join(repoRoot, 'src/components/ecosystem/AskMayaConcierge.jsx'),
    'utf8'
  );
  assert.ok(askMaya.includes('MayaSportsNetworkDrawer'));
  assert.ok(askMaya.includes('maya-sports-network-btn'));

  const sportsAnalytics = fs.readFileSync(
    path.join(repoRoot, 'src/pages/SportsAnalytics.jsx'),
    'utf8'
  );
  assert.ok(sportsAnalytics.includes('MayaSportsNetworkDrawer'));

  const mayaHeader = fs.readFileSync(path.join(repoRoot, 'maya/src/components/maya-header.tsx'), 'utf8');
  assert.ok(mayaHeader.includes('openSportsNetwork'));
  assert.ok(mayaHeader.includes('maya-studio-sports-network-btn'));

  const mayaCore = fs.readFileSync(path.join(repoRoot, 'maya/src/components/maya-core.tsx'), 'utf8');
  assert.ok(mayaCore.includes('MayaSportsNetworkModal'));
  assert.ok(mayaCore.includes('fetchMayaSportsFeed'));

  // Zero /admin leaks in new public components
  for (const rel of [
    'fantasy-quant/src/components/maya/MayaSportsNetworkStudio.tsx',
    'fantasy-quant/src/components/maya/MayaQuantPopup.tsx',
    'src/components/ecosystem/MayaSportsNetworkDrawer.jsx',
    'maya/src/components/maya-sports-network-modal.tsx',
  ]) {
    const txt = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
    assert.ok(!txt.includes('/admin'), `${rel} must not contain /admin references`);
  }
});
