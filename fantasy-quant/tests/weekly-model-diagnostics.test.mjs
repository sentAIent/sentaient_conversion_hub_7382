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

async function loadDiagModules() {
  const govUrl = compileToDataUrl(
    fs.readFileSync(path.join(rootDir, 'src/lib/quant/modelGovernanceEngine.ts'), 'utf8')
  );
  const compUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/adminComparisonLedgerEngine.ts'), 'utf8')
      .replace('./modelGovernanceEngine', govUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
  );
  const w15Url = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/week15MultiModelEngine.ts'), 'utf8')
      .replace('./modelGovernanceEngine', govUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
      .replace(/from '\.\/adminComparisonLedgerEngine';/, `from '${compUrl}';`)
  );
  const diagUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/weeklyModelDiagnosticEngine.ts'), 'utf8')
      .replace(/import type \{[^}]+\} from '\.\/modelGovernanceEngine';/s, '')
      .replace(/import type \{[^}]+\} from '\.\/week15MultiModelEngine';/s, '')
      .replace(/import type \{[^}]+\} from '\.\/autonomousWeeklyEngine';/s, '')
  );

  return {
    gov: await import(govUrl),
    w15: await import(w15Url),
    diag: await import(diagUrl),
  };
}

test('Week 15 Automated Diagnostic Computes Vegas Benchmarks, Detects All Holes & Bounds Shadow Shifts', async () => {
  const { gov, w15, diag } = await loadDiagModules();
  const state = w15.buildWeek15MultiModelState();
  w15.applyVerifiedWeek15CompletedScores(state);

  const baseWeights = gov.INITIAL_SHADOW_CHALLENGER.weights;
  const report = diag.runWeeklyModelDiagnostics({
    season: 2026,
    week: 15,
    displayWeekLabel: 'Week 15',
    modelVersion: gov.V3_CALIBRATED_MODEL.version,
    baseWeights,
    week15State: state,
    historicalGradedBets: 40,
    historicalCompletedGames: 15,
    nowIso: '2026-12-21T17:30:00Z',
  });

  assert.equal(report.gradedGamesCount, 15);
  assert.equal(report.totalGamesCount, 16);
  assert.equal(report.vegasBenchmark.totalBeatVegasCount, 10);
  assert.equal(report.vegasBenchmark.spreadBeatVegasCount, 5);
  assert.ok(report.vegasBenchmark.totalMaeModel < report.vegasBenchmark.totalMaeVegas);
  assert.ok(report.vegasBenchmark.spreadMaeModel > report.vegasBenchmark.spreadMaeVegas);

  const recIds = report.recommendations.map((r) => r.recommendationId);
  assert.ok(recIds.includes('W15_SPREAD_MARKET_DOUBLE_COUNTING'));
  assert.ok(recIds.includes('W15_ML_SPREAD_INCONSISTENCY_LEAK'));
  assert.ok(recIds.includes('W15_TOTALS_ALPHA_UNDERUTILIZATION'));
  assert.ok(recIds.includes('W15_LATE_SCRATCH_PREKICK_REPRICE'));
  assert.ok(recIds.includes('W15_PROP_BOXSCORE_INGESTION_GAP'));

  // Governance anti-churn lock must hold on small cumulative sample
  assert.equal(report.governanceGuardrail.allowImmediateChampionChange, false);

  // Every proposed shadow weight shift must stay strictly within ±15% relative delta
  for (const key of Object.keys(baseWeights)) {
    const oldVal = baseWeights[key];
    const newVal = report.proposedShadowWeights[key];
    const relShift = oldVal === 0 ? 0 : Math.abs(newVal - oldVal) / Math.abs(oldVal);
    assert.ok(
      relShift <= 0.1501,
      `Weight ${key} shifted by ${(relShift * 100).toFixed(2)}% (> 15% governance bound)`
    );
  }
});

test('Anti-Churn Guardrail Unlocks Promotion Eligibility Only After Full Sample Threshold', async () => {
  const { gov, w15, diag } = await loadDiagModules();
  const state = w15.buildWeek15MultiModelState();
  w15.applyVerifiedWeek15CompletedScores(state);

  const eligible = diag.runWeeklyModelDiagnostics({
    season: 2026,
    week: 15,
    modelVersion: gov.V3_CALIBRATED_MODEL.version,
    baseWeights: gov.INITIAL_SHADOW_CHALLENGER.weights,
    week15State: state,
    historicalGradedBets: 120,
    historicalCompletedGames: 30,
  });

  assert.equal(eligible.governanceGuardrail.allowImmediateChampionChange, true);
  assert.equal(eligible.governanceGuardrail.verdictLabel, 'ELIGIBLE_FOR_6_GATE_PROMOTION');
});

test('Automated Diagnostic Runs Dynamically on Future Autonomous Week Slates (Week 16)', async () => {
  const { gov, diag } = await loadDiagModules();

  const autoSlate = {
    slateKey: '2026_W16',
    season: 2026,
    seasonType: 2,
    week: 16,
    displayWeekLabel: 'Week 16',
    modelVersion: gov.V3_CALIBRATED_MODEL.version,
    generatedAtIso: '2026-12-23T12:00:00Z',
    lastSyncedAtIso: '2026-12-28T12:00:00Z',
    source: 'ESPN_LIVE',
    sealedPreGameHash: 'abc123def4567890',
    games: [
      {
        gameId: '2026_16_KC_DEN',
        season: 2026,
        week: 16,
        matchupLabel: 'KC @ DEN',
        awayTeam: 'KC',
        homeTeam: 'DEN',
        slot: 'SUN_LATE',
        kickoffIso: '2026-12-27T21:25:00Z',
        kickoffLabel: 'Sun Dec 27 · 4:25 PM ET',
        venue: 'Empower Field',
        isDome: false,
        vegasSpreadHome: 3.0,
        vegasTotal: 42.5,
        homeMoneyline: 135,
        awayMoneyline: -155,
        v3FairSpreadHome: 1.2,
        v3FairTotal: 40.0,
        spreadPick: 'DEN +3',
        spreadEdgePct: 2.1,
        spreadKellyUnits: 1.1,
        spreadProb: 0.545,
        totalPick: 'UNDER 42.5',
        totalEdgePct: 2.8,
        totalKellyUnits: 1.2,
        totalProb: 0.56,
        mlPick: 'PASS',
        mlEdgePct: 0.5,
        mlKellyUnits: 0,
        mlProb: 0.44,
        dcSchemeSummary: 'DEN Vance Joseph vs KC Steve Spagnuolo',
        sealedPreGame: true,
        sealedAtIso: '2026-12-27T18:00:00Z',
        status: 'FINAL',
        actualAwayScore: 17,
        actualHomeScore: 16,
        spreadOutcome: 'WIN',
        totalOutcome: 'WIN',
        mlOutcome: null,
        gamePnlUnits: 2.09,
        brierSum: 0.58,
        gradedMarketCount: 3,
      },
    ],
    scorecard: {
      totalGames: 1,
      finalGames: 1,
      pendingGames: 0,
      activePlaysCount: 2,
      wins: 2,
      losses: 0,
      pushes: 0,
      totalKellyRisked: 2.3,
      totalPnlUnits: 2.09,
      roiPct: 90.87,
      avgBrierScore: 0.1933,
      allGamesFinal: true,
      readyForNextWeekRollover: true,
    },
  };

  const w16Diag = diag.runWeeklyModelDiagnostics({
    season: 2026,
    week: 16,
    modelVersion: gov.V3_CALIBRATED_MODEL.version,
    baseWeights: gov.INITIAL_SHADOW_CHALLENGER.weights,
    autonomousSlate: autoSlate,
  });

  assert.equal(w16Diag.reportId, 'diag-2026-w16');
  assert.equal(w16Diag.gradedGamesCount, 1);
  assert.equal(w16Diag.vegasBenchmark.totalBeatVegasCount, 1);
  assert.equal(w16Diag.vegasBenchmark.spreadBeatVegasCount, 1);
});

test('Weekly Diagnostic Migration, Crons & Store Integration Are Wired', () => {
  assert.ok(
    fs.existsSync(
      path.join(rootDir, 'supabase/migrations/20261221000002_weekly_model_diagnostics.sql')
    )
  );
  const storeTxt = fs.readFileSync(
    path.join(rootDir, 'src/lib/quant/quantLedgerStore.ts'),
    'utf8'
  );
  assert.ok(
    storeTxt.includes('generateAndRecordWeeklyDiagnostic') &&
      storeTxt.includes('getWeeklyDiagnosticReports') &&
      storeTxt.includes('quant_weekly_model_diagnostics')
  );
  const reconTxt = fs.readFileSync(
    path.join(rootDir, 'src/app/api/cron/post-game-reconciliation/route.ts'),
    'utf8'
  );
  assert.ok(reconTxt.includes('generateAndRecordWeeklyDiagnostic'));
  const reviewTxt = fs.readFileSync(
    path.join(rootDir, 'src/app/api/cron/post-game-review/route.ts'),
    'utf8'
  );
  assert.ok(reviewTxt.includes('weeklyDiagnostic'));
});
