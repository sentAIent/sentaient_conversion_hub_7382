import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

async function loadComparisonModules() {
  const govSrc = fs.readFileSync(path.join(rootDir, 'src/lib/quant/modelGovernanceEngine.ts'), 'utf8');
  const govUrl = `data:text/javascript;base64,${Buffer.from(
    ts.transpileModule(govSrc, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    'utf8'
  ).toString('base64')}`;

  const slateSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/nflSlateLedgerEngine.ts'), 'utf8')
    .replace('./modelGovernanceEngine', govUrl);
  const slateUrl = `data:text/javascript;base64,${Buffer.from(
    ts.transpileModule(slateSrc, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    'utf8'
  ).toString('base64')}`;

  const compSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/adminComparisonLedgerEngine.ts'), 'utf8')
    .replace('./modelGovernanceEngine', govUrl)
    .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '');
  const compUrl = `data:text/javascript;base64,${Buffer.from(
    ts.transpileModule(compSrc, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    'utf8'
  ).toString('base64')}`;

  return {
    gov: await import(govUrl),
    slate: await import(slateUrl),
    comp: await import(compUrl),
  };
}

test('DC Scheme Profiles & Dampeners Reflect 2026 Top Defenses (Flores, Spagnuolo, Macdonald)', async () => {
  const { comp } = await loadComparisonModules();
  const minDc = comp.getDefensiveSystemProfile('MIN');
  const kcDc = comp.getDefensiveSystemProfile('KC');
  const seaDc = comp.getDefensiveSystemProfile('SEA');
  const jaxDc = comp.getDefensiveSystemProfile('JAX');

  assert.equal(minDc.dcName, 'Brian Flores');
  assert.ok(minDc.blitzRatePct >= 60);
  assert.equal(minDc.schemeInjuryDampener, 0.42);
  assert.equal(kcDc.dcName, 'Steve Spagnuolo');
  assert.equal(kcDc.schemeInjuryDampener, 0.45);
  assert.ok(seaDc.disguiseIndex >= 90);
  assert.ok(minDc.schemeInjuryDampener < jaxDc.schemeInjuryDampener);

  const tnfPenalty = comp.computeDcBackupQbPenalty('MIN', true, true);
  assert.ok(tnfPenalty.passYdsDelta <= -25, `Expected strong negative backup QB penalty vs Flores MIN, got ${tnfPenalty.passYdsDelta}`);
  assert.ok(tnfPenalty.intProbLiftPct >= 20);
});

test('V1 Initial vs V2 Reanalysis Enforces Empirical Prop Sigma, Correlation Cap & Grades TNF Outperformance', async () => {
  const { gov, slate, comp } = await loadComparisonModules();
  const sched = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(sched, gov.INITIAL_CHAMPION_MODEL.version);
  const fant = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);

  const state = comp.buildWeek14AdminComparisonState(sched, bets, fant);

  // Immutability & completeness
  assert.equal(state.v1Snapshot.schedule.length, 15);
  assert.equal(state.v2Snapshot.schedule.length, 15);
  assert.equal(state.v1Snapshot.bets.length, 90);
  assert.equal(state.v2Snapshot.bets.length, 90);
  assert.equal(state.v1Snapshot.fantasy.length, 45);
  assert.equal(state.v2Snapshot.fantasy.length, 45);

  // V2 prop Kelly cap <= 1.5u & same-game total Kelly cap <= 4.5u
  for (const b of state.v2Snapshot.bets) {
    if (b.category === 'PLAYER_PROP') {
      assert.ok(b.kellyUnits <= 1.5, `${b.betId}: V2 prop Kelly ${b.kellyUnits}u must be <= 1.5u`);
    }
  }
  for (const g of state.v2Snapshot.schedule) {
    const sumKelly = state.v2Snapshot.bets
      .filter((b) => b.gameId === g.gameId)
      .reduce((s, b) => s + b.kellyUnits, 0);
    assert.ok(sumKelly <= 4.52, `${g.gameId}: V2 same-game Kelly ${sumKelly}u must respect <= 4.5u correlation cap`);
  }

  // TNF MIN 10-9 NE pre-graded V1 vs V2 comparison
  assert.equal(state.v1Snapshot.scorecard.gradedGamesCount, 1);
  assert.equal(state.v2Snapshot.scorecard.gradedGamesCount, 1);
  assert.ok(
    state.v2Snapshot.scorecard.kellyUnitsPnl > state.v1Snapshot.scorecard.kellyUnitsPnl,
    `V2 TNF Kelly P&L (${state.v2Snapshot.scorecard.kellyUnitsPnl}u) must beat V1 (${state.v1Snapshot.scorecard.kellyUnitsPnl}u)`
  );
  assert.ok(
    state.v2Snapshot.scorecard.avgBrierScore < state.v1Snapshot.scorecard.avgBrierScore,
    `V2 TNF Brier (${state.v2Snapshot.scorecard.avgBrierScore}) must be lower than V1 (${state.v1Snapshot.scorecard.avgBrierScore})`
  );

  // Grading a Sunday game compares BOTH snapshots and appends running takeaway
  const beforeCount = state.runningTakeaways.length;
  const graded = comp.gradeWeekendGameComparison(state, {
    gameId: '2026_14_KC_CIN',
    awayScore: 24,
    homeScore: 20,
    adminNotes: 'Spagnuolo #2 defense kept KC @ CIN Under 48.5.',
  });
  assert.ok(graded.v1Result && graded.v2Result);
  assert.equal(state.v1Snapshot.scorecard.gradedGamesCount, 2);
  assert.equal(state.v2Snapshot.scorecard.gradedGamesCount, 2);
  assert.equal(state.runningTakeaways.length, beforeCount + 1);

  // Custom takeaway add & status transition
  const added = comp.addRunningTakeaway(state, {
    gameId: '2026_14_TB_BAL',
    category: 'RB_TIMESHARE_USAGE',
    severity: 'HIGH',
    title: 'Monitor Brissett checkdown split to Henry vs Hill',
    observation: 'BAL backup QB raises checkdown share.',
    rootCause: 'Lamar Jackson on IR.',
    quantEvidence: 'Target share shift +3.2%.',
    actionRule: 'Require RB checkdown adjustment whenever starter QB on IR.',
  });
  assert.equal(added.status, 'OPEN');
  const updated = comp.updateRunningTakeawayStatus(state, added.takeawayId, 'ADOPTED_IN_MODEL');
  assert.equal(updated.status, 'ADOPTED_IN_MODEL');
});

test('Running Ledger Captures All Development Milestones With Best-Practice Search, Operators & Facets', async () => {
  const { gov, slate, comp } = await loadComparisonModules();
  const sched = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(sched, gov.INITIAL_CHAMPION_MODEL.version);
  const fant = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);

  const state = comp.buildWeek14AdminComparisonState(sched, bets, fant);

  // Must carry all 12 development & live post-game records across feature weights, calibration, risk & data pipeline
  assert.ok(state.runningTakeaways.length >= 12, `Expected >= 12 ledger entries, got ${state.runningTakeaways.length}`);
  const baselineSearch = comp.searchRunningTakeaways(state.runningTakeaways, {});
  assert.ok(baselineSearch.facets.byDomainGroup.FEATURE_WEIGHTS >= 4);
  assert.ok(baselineSearch.facets.byDomainGroup.CALIBRATION_MATH >= 3);
  assert.ok(baselineSearch.facets.byDomainGroup.DATA_PIPELINE >= 2);
  assert.ok(baselineSearch.facets.byDomainGroup.PORTFOLIO_RISK >= 2);
  assert.ok(baselineSearch.facets.topTags.length >= 8);
  assert.ok(baselineSearch.facets.topFeatures.length >= 6);

  // Fielded search operator: feature:olYbcWeight
  const olYbcHits = comp.searchRunningTakeaways(state.runningTakeaways, { q: 'feature:olYbcWeight' });
  assert.ok(olYbcHits.totalMatched >= 3);
  assert.ok(olYbcHits.entries.every((e) => e.affectedFeatures.includes('olYbcWeight')));

  // Tag + exclusion search: tag:brier -cdf_fix
  const tagMinus = comp.searchRunningTakeaways(state.runningTakeaways, { q: 'tag:brier -cdf_fix' });
  assert.ok(tagMinus.totalMatched >= 1);
  assert.equal(
    tagMinus.entries.some((e) => e.takeawayId === 'tk-dev-spread-cdf-sign-fix'),
    false,
    '-cdf_fix must exclude the spread CDF entry'
  );

  // Exact quoted phrase search: "blind walk-forward"
  const phraseHits = comp.searchRunningTakeaways(state.runningTakeaways, { q: '"blind walk-forward"' });
  assert.equal(phraseHits.totalMatched, 1);
  assert.equal(phraseHits.entries[0].takeawayId, 'tk-dev-w13-blind-walkforward-replay');

  // Module search + ROI sort
  const moduleHits = comp.searchRunningTakeaways(state.runningTakeaways, {
    q: 'module:modelGovernanceEngine',
    sortBy: 'ROI_IMPACT',
  });
  assert.ok(moduleHits.totalMatched >= 5);
  assert.ok(moduleHits.entries[0].matchedFields.includes('module'));
});

test('Zero-Manipulation Week 14 Sunday Grading Preserves Sealed Pre-Game Projections & Confirms V2 Outperformance', async () => {
  const { gov, slate, comp } = await loadComparisonModules();
  const sched = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(sched, gov.INITIAL_CHAMPION_MODEL.version);
  const fant = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);

  const state = comp.buildWeek14AdminComparisonState(sched, bets, fant);

  // Snapshot sealed pre-game projections BEFORE grading Sunday actuals
  const v1PreSpreads = state.v1Snapshot.schedule.map((g) => [g.gameId, g.modelFairSpreadHome, g.modelFairTotal]);
  const v2PreSpreads = state.v2Snapshot.schedule.map((g) => [g.gameId, g.modelFairSpreadHome, g.modelFairTotal]);
  const v1PreProps = state.v1Snapshot.bets.map((b) => [b.betId, b.modelProjection, b.pick]);
  const v2PreProps = state.v2Snapshot.bets.map((b) => [b.betId, b.modelProjection, b.pick]);
  const v2PreFant = state.v2Snapshot.fantasy.map((f) => [f.projId, f.pprProj]);

  comp.applyVerifiedWeek14SundayActuals(state);

  // Strict zero-manipulation guarantee
  assert.deepEqual(
    state.v1Snapshot.schedule.map((g) => [g.gameId, g.modelFairSpreadHome, g.modelFairTotal]),
    v1PreSpreads,
    'V1 pre-game schedule projections must remain 100% unmodified after Sunday grading'
  );
  assert.deepEqual(
    state.v2Snapshot.schedule.map((g) => [g.gameId, g.modelFairSpreadHome, g.modelFairTotal]),
    v2PreSpreads,
    'V2 pre-game schedule projections must remain 100% unmodified after Sunday grading'
  );
  assert.deepEqual(
    state.v1Snapshot.bets.map((b) => [b.betId, b.modelProjection, b.pick]),
    v1PreProps,
    'V1 pre-game bet projections and picks must remain 100% unmodified'
  );
  assert.deepEqual(
    state.v2Snapshot.bets.map((b) => [b.betId, b.modelProjection, b.pick]),
    v2PreProps,
    'V2 pre-game bet projections and picks must remain 100% unmodified'
  );
  assert.deepEqual(
    state.v2Snapshot.fantasy.map((f) => [f.projId, f.pprProj]),
    v2PreFant,
    'V2 pre-game fantasy PPR projections must remain 100% unmodified'
  );

  // 14 completed games graded; MNF PIT@JAX stays SCHEDULED
  assert.equal(state.v1Snapshot.scorecard.gradedGamesCount, 14);
  assert.equal(state.v2Snapshot.scorecard.gradedGamesCount, 14);
  const mnfGame = state.v2Snapshot.schedule.find((g) => g.gameId === '2026_14_PIT_JAX');
  assert.equal(mnfGame.status, 'SCHEDULED');

  // V2 beats V1 substantially on Kelly P&L, Brier, and MAE
  assert.ok(state.v2Snapshot.scorecard.kellyUnitsPnl > state.v1Snapshot.scorecard.kellyUnitsPnl);
  assert.ok(state.v2Snapshot.scorecard.avgBrierScore < state.v1Snapshot.scorecard.avgBrierScore);
  assert.ok(
    state.runningTakeaways.some((t) => t.takeawayId === 'tk-w14-sun-prop-over-bias-skew'),
    'Must append Sunday Week 14 post-game takeaways to running ledger'
  );
});
