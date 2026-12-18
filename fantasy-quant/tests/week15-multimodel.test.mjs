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

async function loadWeek15Modules() {
  const govSrc = fs.readFileSync(
    path.join(rootDir, 'src/lib/quant/modelGovernanceEngine.ts'),
    'utf8'
  );
  const govUrl = compileToDataUrl(govSrc);

  const slateSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/nflSlateLedgerEngine.ts'), 'utf8')
    .replace('./modelGovernanceEngine', govUrl);
  const slateUrl = compileToDataUrl(slateSrc);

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

  return {
    gov: await import(govUrl),
    slate: await import(slateUrl),
    comp: await import(compUrl),
    w15: await import(w15Url),
  };
}

test('Week 14 Final 15/15 MNF Settlement & V3 Bootstrap Governance Model', async () => {
  const { gov, slate, comp } = await loadWeek15Modules();

  const sched = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(sched, gov.INITIAL_CHAMPION_MODEL.version);
  const fant = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);
  const adminState = comp.buildWeek14AdminComparisonState(sched, bets, fant);

  comp.applyVerifiedWeek14SundayActuals(adminState);
  comp.applyVerifiedWeek14MnfActual(adminState);

  assert.equal(adminState.v1Snapshot.scorecard.gradedGamesCount, 15, 'Week 14 must reach 15/15 graded games after MNF');
  assert.equal(adminState.v2Snapshot.scorecard.gradedGamesCount, 15);
  assert.ok(adminState.v2Snapshot.scorecard.kellyUnitsPnl > adminState.v1Snapshot.scorecard.kellyUnitsPnl, 'V2 must outperform V1 across full 15-game Week 14');
  assert.ok(adminState.v2Snapshot.scorecard.avgBrierScore < adminState.v1Snapshot.scorecard.avgBrierScore, 'V2 Brier must beat V1 across full 15-game Week 14');

  const mnfGame = adminState.v2Snapshot.schedule.find((g) => g.gameId === '2026_14_PIT_JAX');
  assert.equal(mnfGame?.status, 'FINAL');
  assert.equal(mnfGame?.actualAwayScore, 9);
  assert.equal(mnfGame?.actualHomeScore, 27);

  assert.equal(gov.V3_CALIBRATED_MODEL.version, 'v5.1.0-w14-calibrated');
  assert.equal(gov.V3_BOOTSTRAP_CHANGE_LOG_ENTRY.trigger, 'BOOTSTRAP_STRUCTURAL_HOLE_OVERRIDE');
});

test('Week 15 Multi-Model Slate: 16 Games, 48 Active Players, Zero IR/OUT Leakage & All 8 V3 Fixes Active', async () => {
  const { w15 } = await loadWeek15Modules();
  const state = w15.buildWeek15MultiModelState();

  assert.equal(state.week, 15);
  assert.equal(state.gameComparisons.length, 16, 'Must include all 16 Week 15 games (zero byes)');
  assert.equal(state.playerComparisons.length, 48, 'Must include 48 active Week 15 skill players');
  assert.equal(state.structuralFixes.length, 8, 'Must document all 8 V3 structural fixes');

  assert.equal(state.models.v1.bets.length, 96);
  assert.equal(state.models.v2.bets.length, 96);
  assert.equal(state.models.v3.bets.length, 96);
  assert.equal(state.models.v1.fantasy.length, 48);
  assert.equal(state.models.v3.fantasy.length, 48);

  const irOutPlayers = [
    'Jalen Hurts',
    'Lamar Jackson',
    'Drake Maye',
    'Puka Nacua',
    'Davante Adams',
    "De'Von Achane",
    'A.J. Brown',
  ];
  for (const excluded of irOutPlayers) {
    assert.ok(
      !state.playerComparisons.some((p) => p.playerName === excluded),
      `IR/OUT star ${excluded} must not appear as an active Week 15 play`
    );
  }

  const v1Summary = state.summaryByModel.v1;
  const v3Summary = state.summaryByModel.v3;

  assert.ok(
    v3Summary.propOversCount < v1Summary.propOversCount,
    `V3 Over count (${v3Summary.propOversCount}) must shrink well below V1 (${v1Summary.propOversCount})`
  );
  const v3GameBetsActive = state.models.v3.bets.filter(
    (b) => b.category === 'GAME_LINE' && b.kellyUnits > 0
  ).length;
  assert.ok(
    v3Summary.propUndersCount >= 8,
    `V3 must emit meaningful prop Unders (got ${v3Summary.propUndersCount})`
  );
  assert.ok(
    v3Summary.qualifyingBets >= 10 && v3GameBetsActive >= 3,
    `V3 must emit balanced qualifying game (${v3GameBetsActive}) + total (${v3Summary.qualifyingBets}) plays`
  );
  assert.ok(
    v3Summary.totalKellyRisked < v1Summary.totalKellyRisked,
    `V3 total Kelly risked (${v3Summary.totalKellyRisked}u) must be tightly disciplined vs V1 (${v1Summary.totalKellyRisked}u)`
  );
  assert.ok(
    v3Summary.meanFantasyPpr < v1Summary.meanFantasyPpr,
    `V3 mean PPR (${v3Summary.meanFantasyPpr}) must damp +2.44 PPR TD bias vs V1 (${v1Summary.meanFantasyPpr})`
  );

  // Check Questionable player 12% discount rule (Hole #8)
  const gibbs = state.playerComparisons.find((p) => p.playerName === 'Jahmyr Gibbs');
  const love = state.playerComparisons.find((p) => p.playerName === 'Jeremiyah Love');
  assert.ok(gibbs && love, 'Gibbs and Love must be tracked on Week 15 slate');
  assert.equal(gibbs.injuryStatus, 'QUESTIONABLE');
  assert.equal(love.injuryStatus, 'QUESTIONABLE');
  assert.ok(gibbs.v3AdjustmentTags.includes('Q_TAG_12PCT_DISCOUNT'));
  assert.ok(love.v3AdjustmentTags.includes('Q_TAG_12PCT_DISCOUNT'));
  assert.ok(gibbs.v3PropMedian < gibbs.v1PropMean);
  assert.ok(love.v3PropMedian < love.v1PropMean);

  // Check TNF SF @ LAC tonight
  const tnf = state.gameComparisons.find((g) => g.gameId === '2026_15_SF_LAC');
  assert.ok(tnf, 'Week 15 TNF SF @ LAC must be present');
  assert.equal(tnf.slot, 'TNF');
});

test('Week 15 Multi-Model Grading Preserves V1/V2/V3 Pre-Game Projections Strictly', async () => {
  const { w15 } = await loadWeek15Modules();
  const state = w15.buildWeek15MultiModelState();

  const preV1Herbert = state.models.v1.bets.find(
    (b) => b.gameId === '2026_15_SF_LAC' && b.playerName === 'Justin Herbert'
  );
  const preV2Spread = state.models.v2.bets.find(
    (b) => b.gameId === '2026_15_SF_LAC' && b.market === 'Point Spread'
  );
  const preV3Total = state.models.v3.bets.find(
    (b) => b.gameId === '2026_15_SF_LAC' && b.market === 'Game Total'
  );
  assert.ok(preV1Herbert && preV2Spread && preV3Total);

  const sealedV1Proj = preV1Herbert.modelProjection;
  const sealedV2SpreadProj = preV2Spread.modelProjection;
  const sealedV3TotalProj = preV3Total.modelProjection;

  w15.gradeWeek15MultiModelGame(state, {
    gameId: '2026_15_SF_LAC',
    awayScore: 24,
    homeScore: 20,
    playerActuals: {
      'Christian McCaffrey': { actualPropValue: 78, actualPpr: 22.4 },
      'George Kittle': { actualPropValue: 59, actualPpr: 14.9 },
      'Justin Herbert': { actualPropValue: 238, actualPpr: 17.5 },
    },
  });

  const postTnf = state.gameComparisons.find((g) => g.gameId === '2026_15_SF_LAC');
  assert.equal(postTnf?.status, 'FINAL');
  assert.equal(postTnf?.actualAwayScore, 24);
  assert.equal(postTnf?.actualHomeScore, 20);
  assert.equal(state.summaryByModel.v1.scorecard.gradedGamesCount, 1);
  assert.equal(state.summaryByModel.v2.scorecard.gradedGamesCount, 1);
  assert.equal(state.summaryByModel.v3.scorecard.gradedGamesCount, 1);

  assert.equal(preV1Herbert.modelProjection, sealedV1Proj, 'V1 pre-game projection must remain immutable after grading');
  assert.equal(preV2Spread.modelProjection, sealedV2SpreadProj, 'V2 pre-game projection must remain immutable after grading');
  assert.equal(preV3Total.modelProjection, sealedV3TotalProj, 'V3 pre-game projection must remain immutable after grading');
  assert.equal(preV1Herbert.status, 'GRADED');
});

test('Public Week 15 Slate Redacts All V1/V2/V3 Internals, Adjustments & Structural Fixes Strictly', async () => {
  const { w15 } = await loadWeek15Modules();
  const state = w15.buildWeek15MultiModelState();
  const pub = w15.buildPublicWeek15Slate(state);

  assert.equal(pub.games.length, 16);
  assert.equal(pub.players.length, 48);
  assert.equal(pub.summary.totalGames, 16);
  assert.equal(pub.summary.totalPlayers, 48);
  assert.ok(pub.summary.activePlaysCount >= 10);

  // Ensure PASS (...) internal deadzone text is sanitized to 'No Play'
  const kittle = pub.players.find((p) => p.playerName === 'George Kittle');
  assert.ok(kittle);
  assert.equal(kittle.propPick, 'No Play');
  assert.ok(
    kittle.pprProj > 0 &&
      kittle.halfPprProj > 0 &&
      kittle.stdProj > 0 &&
      kittle.tepProj > kittle.pprProj &&
      kittle.dkSalary > 0 &&
      kittle.fdSalary > 0,
    'Public player rows must carry all 5 fantasy formats and DK/FD salaries'
  );

  // Ensure ZERO internal markers leak anywhere in serialized public payload
  const serialized = JSON.stringify(pub);
  const forbiddenMarkers = [
    'structuralFixes',
    'v1Fair',
    'v2Fair',
    'v3AdjustmentTags',
    'v3AdjustmentSummary',
    'deadzone',
    'MEDIAN_SHRINK',
    'Q_TAG_12PCT_DISCOUNT',
    'BOOTSTRAP',
    'featureDrivers',
    'brierError',
    'modelVersion',
    'PASS (',
  ];
  for (const marker of forbiddenMarkers) {
    assert.ok(
      !serialized.includes(marker),
      `Public Week 15 payload leaked forbidden internal marker: ${marker}`
    );
  }
});
