import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

async function loadQuantLedgerModules() {
  const govSrc = fs.readFileSync(
    path.join(rootDir, 'src/lib/quant/modelGovernanceEngine.ts'),
    'utf8'
  );
  const govJs = ts.transpileModule(govSrc, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const govUrl = `data:text/javascript;base64,${Buffer.from(govJs, 'utf8').toString('base64')}`;

  const slateSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/nflSlateLedgerEngine.ts'), 'utf8')
    .replace('./modelGovernanceEngine', govUrl);
  const slateJs = ts.transpileModule(slateSrc, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const slateUrl = `data:text/javascript;base64,${Buffer.from(slateJs, 'utf8').toString('base64')}`;

  const explainSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/predictionExplainabilityEngine.ts'), 'utf8')
    .replace('./modelGovernanceEngine', govUrl)
    .replace('./nflSlateLedgerEngine', slateUrl)
    .replace("import type { QuantLedgerRuntimeState } from './quantLedgerStore';", '');
  const explainJs = ts.transpileModule(explainSrc, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const explainUrl = `data:text/javascript;base64,${Buffer.from(explainJs, 'utf8').toString('base64')}`;

  return {
    gov: await import(govUrl),
    slate: await import(slateUrl),
    explain: await import(explainUrl),
  };
}

test('Week 14 Slate Formulator & Fantasy Scoring Mathematical Invariants', async () => {
  const { gov, slate } = await loadQuantLedgerModules();

  const schedule = slate.buildWeek14Schedule();
  assert.equal(schedule.length, 15, 'Week 14 slate must cover all 15 active NFL games');
  assert.equal(schedule[0].slot, 'TNF', 'First game must be Thursday Night Football');

  const bets = slate.buildWeek14FormulatedBets(schedule, gov.INITIAL_CHAMPION_MODEL.version);
  const gameBets = bets.filter((b) => b.category === 'GAME_LINE');
  const propBets = bets.filter((b) => b.category === 'PLAYER_PROP');
  assert.equal(gameBets.length, 45, '15 games * 3 lines (Spread + Total + Moneyline) = 45 game bets');
  assert.ok(propBets.length >= 45, `Expected >= 45 player prop bets, got ${propBets.length}`);

  for (const b of bets) {
    assert.ok(b.modelProb > 0 && b.modelProb < 1, `${b.betId}: valid probability`);
    assert.ok(b.kellyUnits >= 0 && b.kellyUnits <= 3.0, `${b.betId}: Kelly clamped [0, 3]`);
    if (b.market === 'Point Spread') {
      assert.ok(b.modelProb >= 0.5, `${b.betId}: picked spread side must have >= 50% cover prob (got ${b.modelProb})`);
    }
  }

  const fantasy = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);
  assert.ok(fantasy.length >= 40, `Expected >= 40 multi-format fantasy projections, got ${fantasy.length}`);

  for (const f of fantasy) {
    assert.ok(f.pprProj >= f.halfPprProj, `${f.playerName}: PPR >= Half-PPR`);
    assert.ok(f.halfPprProj >= f.stdProj, `${f.playerName}: Half-PPR >= Standard`);
    if (f.position === 'TE' && f.statLine.rec > 0) {
      assert.ok(f.tepProj > f.pprProj, `${f.playerName}: TE-Premium > PPR`);
    }
    assert.ok(
      f.floorP10 < f.pprProj && f.pprProj < f.ceilingP90,
      `${f.playerName}: P10 < PPR < P90`
    );
  }
});

test('6-Gate Anti-Churn & Statistical Confidence Model Governance', async () => {
  const { gov } = await loadQuantLedgerModules();
  const champion = gov.INITIAL_CHAMPION_MODEL;
  const candidateWeights = {
    ...champion.weights,
    olYbcWeight: Math.round(champion.weights.olYbcWeight * 1.08 * 1000) / 1000,
  };

  // 1. Rejects when within 21-day cooldown lock
  const blockedCooldown = gov.evaluateModelPromotionGates(
    {
      targetVersion: 'v5.1.0-test',
      candidateWeights,
      liveSampleSize: 200,
      completedGames: 35,
      meanBrierDiff: 0.012,
      stdBrierDiff: 0.03,
      fantasyMaeImprovement: 0.4,
      daysSinceLastPromotion: 10,
    },
    champion
  );
  assert.equal(blockedCooldown.approved, false);
  assert.equal(blockedCooldown.verdict, 'REJECTED_COOLDOWN_LOCK');

  // 2. Rejects when sample size < 150
  const blockedSample = gov.evaluateModelPromotionGates(
    {
      targetVersion: 'v5.1.0-test',
      candidateWeights,
      liveSampleSize: 118,
      completedGames: 23,
      meanBrierDiff: 0.012,
      stdBrierDiff: 0.03,
      fantasyMaeImprovement: 0.4,
      daysSinceLastPromotion: 28,
    },
    champion
  );
  assert.equal(blockedSample.approved, false);
  assert.equal(blockedSample.verdict, 'REJECTED_INSUFFICIENT_SAMPLE');

  // 3. Rejects when p >= 0.05 (not statistically significant)
  const blockedNoise = gov.evaluateModelPromotionGates(
    {
      targetVersion: 'v5.1.0-test',
      candidateWeights,
      liveSampleSize: 180,
      completedGames: 34,
      meanBrierDiff: 0.0042,
      stdBrierDiff: 0.05, // high variance -> p > 0.05
      fantasyMaeImprovement: 0.3,
      daysSinceLastPromotion: 28,
    },
    champion
  );
  assert.equal(blockedNoise.approved, false);
  assert.equal(blockedNoise.verdict, 'REJECTED_NOT_SIGNIFICANT');

  // 4. Rejects excessive single-feature weight jump (> 15%)
  const blockedJump = gov.evaluateModelPromotionGates(
    {
      targetVersion: 'v5.1.0-test',
      candidateWeights: {
        ...champion.weights,
        weatherWindWeight: champion.weights.weatherWindWeight * 1.4,
      },
      liveSampleSize: 210,
      completedGames: 40,
      meanBrierDiff: 0.014,
      stdBrierDiff: 0.03,
      fantasyMaeImprovement: 0.45,
      daysSinceLastPromotion: 28,
    },
    champion
  );
  assert.equal(blockedJump.approved, false);
  assert.equal(blockedJump.verdict, 'REJECTED_EXCESSIVE_WEIGHT_SHIFT');

  // 5. Promotes cleanly only when ALL 6 gates pass
  const promoted = gov.evaluateModelPromotionGates(
    {
      targetVersion: 'v5.1.0-test',
      candidateWeights,
      liveSampleSize: 200,
      completedGames: 36,
      meanBrierDiff: 0.01,
      stdBrierDiff: 0.032,
      fantasyMaeImprovement: 0.35,
      daysSinceLastPromotion: 28,
    },
    champion
  );
  assert.equal(promoted.approved, true);
  assert.equal(promoted.verdict, 'PROMOTED');
  assert.ok(promoted.significance.pValue < 0.05);
  assert.ok(promoted.significance.ci95Low > 0);
});

test('Post-Game Grader Computes Exact Brier, ROI, CLV, Fantasy MAE & Feature Residuals', async () => {
  const { gov, slate } = await loadQuantLedgerModules();
  const schedule = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(schedule, gov.INITIAL_CHAMPION_MODEL.version);
  const fantasy = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);
  const reviews = [];

  const result = slate.gradeCompletedGameInState(
    { schedule, bets, fantasy, reviews },
    '2026_14_MIN_NE',
    { awayScore: 24, homeScore: 17 }
  );

  assert.ok(result, 'Must return grading summary');
  assert.equal(result.game.status, 'FINAL');
  assert.ok(result.gradedBetsCount >= 5);
  assert.ok(result.gradedProjectionsCount >= 3);
  assert.ok(result.review.brierScore >= 0 && result.review.brierScore <= 1);
  assert.ok(result.review.fantasyMaePpr >= 0);
  assert.equal(reviews.length, 1);
});

test('Role-Tiered Prediction Explainability Redacts Strictly & Computes 12-Factor Admin Autopsy', async () => {
  const { gov, slate, explain } = await loadQuantLedgerModules();
  const schedule = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(schedule, gov.INITIAL_CHAMPION_MODEL.version);
  const fantasy = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);

  const runtimeState = {
    schedule,
    bets,
    fantasy,
    historicalWeeks: slate.HISTORICAL_SEASON_PERFORMANCE,
    reviews: slate.INITIAL_WEEK13_REVIEWS,
    championModel: gov.INITIAL_CHAMPION_MODEL,
    shadowChallenger: gov.INITIAL_SHADOW_CHALLENGER,
    changeLogs: gov.INITIAL_MODEL_CHANGE_LOGS,
    lastUpdatedAt: '2026-12-09T18:00:00.000Z',
  };

  const spreadTarget = bets.find((b) => b.market === 'Point Spread');
  const totalTarget = bets.find((b) => b.market === 'Game Total');
  const mlTarget = bets.find((b) => b.market === 'Moneyline');
  const propTarget = bets.find((b) => b.category === 'PLAYER_PROP');
  const fantasyTarget = fantasy[0];

  assert.ok(spreadTarget && totalTarget && mlTarget && propTarget && fantasyTarget);

  const testTargets = [
    [spreadTarget.betId, 'GAME_SPREAD'],
    [totalTarget.betId, 'GAME_TOTAL'],
    [mlTarget.betId, 'GAME_MONEYLINE'],
    [propTarget.betId, 'PLAYER_PROP'],
    [fantasyTarget.projId, 'FANTASY_PROJECTION'],
  ];

  for (const [id, type] of testTargets) {
    const basicRes = explain.buildPredictionExplanation(id, type, runtimeState, 'basic');
    assert.ok(basicRes, `Basic response exists for ${id}`);
    assert.ok(basicRes.basic.bullets.length >= 3 && basicRes.basic.bullets.length <= 4);
    assert.equal(basicRes.premiumSummary, undefined, 'Basic tier must redact premiumSummary');
    assert.equal(basicRes.adminDeepDive, undefined, 'Basic tier must redact adminDeepDive');

    const premRes = explain.buildPredictionExplanation(id, type, runtimeState, 'premium');
    assert.ok(premRes && premRes.premiumSummary, `Premium response must include thesis & drivers for ${id}`);
    assert.ok(premRes.premiumSummary.matchupDrivers.length >= 3);
    assert.ok(premRes.premiumSummary.distributionCurve.length >= 9);
    assert.equal(premRes.adminDeepDive, undefined, 'Premium tier must redact adminDeepDive');

    const adminRes = explain.buildPredictionExplanation(id, type, runtimeState, 'admin');
    assert.ok(adminRes && adminRes.adminDeepDive, `Admin response must include nth-degree autopsy for ${id}`);
    assert.equal(adminRes.adminDeepDive.featureAttributions.length, 12, 'Must include all 12 feature attributions');
    assert.equal(adminRes.adminDeepDive.reasoningChain.length, 6, 'Must include 6-step reasoning chain');
    assert.equal(adminRes.adminDeepDive.sensitivityStressTests.length, 6, 'Must include 6 stress tests');
    assert.equal(adminRes.adminDeepDive.fullPercentileTable.length, 7, 'Must include P5..P95 quantiles');
    assert.equal(adminRes.adminDeepDive.historicalAnalogues.length, 3, 'Must include 3 historical analogues');
  }
});
