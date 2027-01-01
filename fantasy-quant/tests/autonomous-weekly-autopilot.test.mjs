import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

function compileToDataUrl(source) {
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  return `data:text/javascript;base64,${Buffer.from(js, 'utf8').toString('base64')}`;
}

async function loadModules() {
  const govSrc = fs.readFileSync(
    path.join(rootDir, 'src/lib/quant/modelGovernanceEngine.ts'),
    'utf8'
  );
  const govUrl = compileToDataUrl(govSrc);

  const compSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/adminComparisonLedgerEngine.ts'), 'utf8')
    .replace('./modelGovernanceEngine', govUrl)
    .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '');
  const compUrl = compileToDataUrl(compSrc);

  const w15Src = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/week15MultiModelEngine.ts'), 'utf8')
    .replace('./modelGovernanceEngine', govUrl)
    .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
    .replace(/from '\.\/adminComparisonLedgerEngine';/, `from '${compUrl}';`);
  const w15Url = compileToDataUrl(w15Src);

  const weatherUrl = compileToDataUrl(
    fs.readFileSync(path.join(rootDir, 'src/lib/quant/stadiumWeatherEngine.ts'), 'utf8')
  );
  const autoSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/autonomousWeeklyEngine.ts'), 'utf8')
    .replace('./modelGovernanceEngine', govUrl)
    .replace('./adminComparisonLedgerEngine', compUrl)
    .replace('./stadiumWeatherEngine', weatherUrl)
    .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '');
  const autoUrl = compileToDataUrl(autoSrc);

  return {
    w15: await import(w15Url),
    auto: await import(autoUrl),
  };
}

test('resolveCurrentNflWeek Dynamically Resolves Regular Season, Rollover, Playoffs & Next Season', async () => {
  const { auto } = await loadModules();

  const w1 = auto.resolveCurrentNflWeek('2026-09-10T18:00:00Z');
  assert.equal(w1.season, 2026);
  assert.equal(w1.week, 1);
  assert.equal(w1.seasonType, 2);

  const w14 = auto.resolveCurrentNflWeek('2026-12-13T18:00:00Z');
  assert.equal(w14.season, 2026);
  assert.equal(w14.week, 14);

  const w15 = auto.resolveCurrentNflWeek('2026-12-21T17:00:00Z');
  assert.equal(w15.season, 2026);
  assert.equal(w15.week, 15);
  assert.equal(w15.nextWeek, 16);
  assert.equal(w15.displayWeekLabel, 'Week 15');

  const w16Rollover = auto.resolveCurrentNflWeek('2026-12-22T15:00:00Z');
  assert.equal(w16Rollover.season, 2026);
  assert.equal(w16Rollover.week, 16);
  assert.equal(w16Rollover.rolloverWindowActive, true);

  const w18 = auto.resolveCurrentNflWeek('2027-01-09T18:00:00Z');
  assert.equal(w18.season, 2026);
  assert.equal(w18.week, 18);
  assert.equal(w18.isPostseason, false);

  const wc = auto.resolveCurrentNflWeek('2027-01-16T18:00:00Z');
  assert.equal(wc.season, 2026);
  assert.equal(wc.week, 19);
  assert.equal(wc.seasonType, 3);
  assert.equal(wc.displayWeekLabel, 'Wild Card Round');

  const sb = auto.resolveCurrentNflWeek('2027-02-07T18:00:00Z');
  assert.equal(sb.season, 2026);
  assert.equal(sb.week, 22);
  assert.equal(sb.seasonType, 3);
  assert.equal(sb.displayWeekLabel, 'Super Bowl');
  assert.equal(sb.nextWeek, null);

  const s2027w1 = auto.resolveCurrentNflWeek('2027-09-09T20:00:00Z');
  assert.equal(s2027w1.season, 2027);
  assert.equal(s2027w1.week, 1);
});

test('applyVerifiedWeek15CompletedScores Settles 15/16 Games Strictly Without Fabricating Props', async () => {
  const { w15 } = await loadModules();
  const state = w15.buildWeek15MultiModelState();

  const sealedSample = state.models.v3.bets.find(
    (b) => b.gameId === '2026_15_DET_MIN' && b.market === 'Point Spread'
  );
  assert.ok(sealedSample);
  const sealedProj = sealedSample.modelProjection;

  w15.applyVerifiedWeek15CompletedScores(state);

  assert.equal(state.summaryByModel.v1.scorecard.gradedGamesCount, 15);
  assert.equal(state.summaryByModel.v2.scorecard.gradedGamesCount, 15);
  assert.equal(state.summaryByModel.v3.scorecard.gradedGamesCount, 15);

  const mnf = state.gameComparisons.find((g) => g.gameId === '2026_15_NE_KC');
  assert.equal(mnf?.status, 'SCHEDULED', 'Tonight MNF NE @ KC must remain SCHEDULED');

  const tieGame = state.gameComparisons.find((g) => g.gameId === '2026_15_BAL_PIT');
  assert.equal(tieGame?.status, 'FINAL');
  assert.equal(tieGame?.actualAwayScore, 13);
  assert.equal(tieGame?.actualHomeScore, 13);

  assert.equal(
    sealedSample.modelProjection,
    sealedProj,
    'Sealed V3 pre-game spread projection must remain strictly unchanged'
  );

  // Verify props without playerActuals are NOT fabricated as WIN/LOSS
  const detProp = state.models.v3.bets.find(
    (b) => b.gameId === '2026_15_DET_MIN' && b.category === 'PLAYER_PROP'
  );
  assert.ok(detProp);
  assert.equal(detProp.status, 'PENDING');
  assert.equal(detProp.outcome, null);
  assert.equal(detProp.actualValue, null);
  assert.equal(detProp.profitUnits, 0);
});

test('Autonomous Week Formulation, Pre-Game Sealing & Live Final Grading Rollover (Week 16)', async () => {
  const { auto } = await loadModules();

  const sampleEspnGames = [
    {
      gameId: '2026_16_KC_DEN',
      espnEventId: 'evt-1',
      season: 2026,
      seasonType: 2,
      week: 16,
      awayTeam: 'KC',
      homeTeam: 'DEN',
      matchupLabel: 'KC @ DEN',
      kickoffIso: '2026-12-27T21:25:00Z',
      kickoffLabel: 'Sun Dec 27 · 4:25 PM ET',
      slot: 'SUN_LATE',
      venue: 'Empower Field',
      isDome: false,
      vegasSpreadHome: 2.5,
      vegasTotal: 42.5,
      homeMoneyline: 120,
      awayMoneyline: -140,
      status: 'SCHEDULED',
      awayScore: null,
      homeScore: null,
      playerStatLeaders: {},
    },
    {
      gameId: '2026_16_PHI_DAL',
      espnEventId: 'evt-2',
      season: 2026,
      seasonType: 2,
      week: 16,
      awayTeam: 'PHI',
      homeTeam: 'DAL',
      matchupLabel: 'PHI @ DAL',
      kickoffIso: '2026-12-27T21:25:00Z',
      kickoffLabel: 'Sun Dec 27 · 4:25 PM ET',
      slot: 'SUN_LATE',
      venue: 'AT&T Stadium',
      isDome: true,
      vegasSpreadHome: -3.5,
      vegasTotal: 46.5,
      homeMoneyline: -185,
      awayMoneyline: 155,
      status: 'SCHEDULED',
      awayScore: null,
      homeScore: null,
      playerStatLeaders: {},
    },
  ];

  const slate = auto.formulateAutonomousWeekSlate({
    season: 2026,
    week: 16,
    espnGames: sampleEspnGames,
    nowIso: '2026-12-23T12:00:00Z',
  });

  assert.equal(slate.slateKey, '2026_W16');
  assert.equal(slate.games.length, 2);
  assert.ok(slate.sealedPreGameHash.length === 16);

  const sealedKcFair = slate.games.find((g) => g.gameId === '2026_16_KC_DEN').v3FairSpreadHome;

  // Grade both games as FINAL and assert rollover triggers + sealed fair spread immutable
  const finalGames = sampleEspnGames.map((g, i) => ({
    ...g,
    status: 'FINAL',
    awayScore: i === 0 ? 20 : 17,
    homeScore: i === 0 ? 17 : 27,
  }));

  const graded = auto.gradeAutonomousWeekFromEspn(slate, finalGames);
  assert.equal(graded.newlyGradedCount, 2);
  assert.equal(graded.slate.scorecard.allGamesFinal, true);
  assert.equal(graded.slate.scorecard.readyForNextWeekRollover, true);
  assert.equal(
    graded.slate.games.find((g) => g.gameId === '2026_16_KC_DEN').v3FairSpreadHome,
    sealedKcFair,
    'Sealed fair spread must remain unchanged after ESPN final grading'
  );
  assert.ok(graded.slate.scorecard.avgBrierScore !== null);

  // Re-formulate after kickoff: sealed projections must remain untouched
  const reformulated = auto.formulateAutonomousWeekSlate({
    season: 2026,
    week: 16,
    espnGames: finalGames.map((g) => ({ ...g, vegasSpreadHome: 9.5 })),
    existingSlate: graded.slate,
    nowIso: '2026-12-28T12:00:00Z',
  });
  assert.equal(
    reformulated.games.find((g) => g.gameId === '2026_16_KC_DEN').v3FairSpreadHome,
    sealedKcFair
  );
});

test('Autonomous Weekly Cron Pipeline Artifacts, Migration & Workflow Exist', () => {
  const required = [
    'src/lib/quant/autonomousWeeklyEngine.ts',
    'src/app/api/cron/weekly-autopilot/route.ts',
    'supabase/migrations/20261221000001_autonomous_weekly_autopilot.sql',
    '.github/workflows/fantasy-quant-weekly-autopilot.yml',
  ];
  for (const rel of required) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing autonomous artifact: ${rel}`);
  }

  for (const cronRel of [
    'src/app/api/cron/slate-formulate/route.ts',
    'src/app/api/cron/post-game-review/route.ts',
    'src/app/api/cron/pre-kickoff-refresh/route.ts',
    'src/app/api/cron/post-game-reconciliation/route.ts',
  ]) {
    const txt = fs.readFileSync(path.join(rootDir, cronRel), 'utf8');
    assert.ok(
      txt.includes('resolveCurrentNflWeek'),
      `${cronRel} must dynamically resolve the active NFL week via resolveCurrentNflWeek`
    );
  }
});
