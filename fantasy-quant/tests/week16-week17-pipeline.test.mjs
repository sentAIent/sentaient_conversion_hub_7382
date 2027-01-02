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
  const weatherUrl = compileToDataUrl(
    fs.readFileSync(path.join(rootDir, 'src/lib/quant/stadiumWeatherEngine.ts'), 'utf8')
  );
  const autoUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/autonomousWeeklyEngine.ts'), 'utf8')
      .replace('./modelGovernanceEngine', govUrl)
      .replace('./adminComparisonLedgerEngine', compUrl)
      .replace('./stadiumWeatherEngine', weatherUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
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
    auto: await import(autoUrl),
    diag: await import(diagUrl),
  };
}

test('Week 15 MNF Final (NE 23, KC 20) Completes Week 15 at 16/16 FINAL Without Mutating Sealed Lines', async () => {
  const { w15 } = await loadModules();
  const state = w15.buildWeek15MultiModelState();
  const mnfBetPre = state.models.v3.bets.find(
    (b) => b.gameId === '2026_15_NE_KC' && b.market === 'Point Spread'
  );
  assert.ok(mnfBetPre);
  const sealedProj = mnfBetPre.modelProjection;

  w15.applyVerifiedWeek15CompletedScores(state);
  assert.equal(state.summaryByModel.v3.scorecard.gradedGamesCount, 15);
  w15.applyVerifiedWeek15MnfActual(state);
  assert.equal(state.summaryByModel.v3.scorecard.gradedGamesCount, 16);

  const mnfGame = state.gameComparisons.find((g) => g.gameId === '2026_15_NE_KC');
  assert.equal(mnfGame?.status, 'FINAL');
  assert.equal(mnfGame?.actualAwayScore, 23);
  assert.equal(mnfGame?.actualHomeScore, 20);
  assert.equal(mnfBetPre.modelProjection, sealedProj);
});

test('Week 16 Settled Slate (16/16 FINAL) Captures Historic 14-2 Under Week & Feeds Diagnostics', async () => {
  const { gov, auto, diag } = await loadModules();
  const w16 = auto.buildVerifiedWeek16SettledSlate(gov.V3_CALIBRATED_MODEL.version);

  assert.equal(w16.slateKey, '2026_W16');
  assert.equal(w16.scorecard.totalGames, 16);
  assert.equal(w16.scorecard.finalGames, 16);
  assert.equal(w16.scorecard.allGamesFinal, true);
  assert.equal(w16.scorecard.readyForNextWeekRollover, true);
  assert.equal(w16.sealedPreGameHash.length, 16);

  const unders = w16.games.filter((g) => g.actualAwayScore + g.actualHomeScore < g.vegasTotal).length;
  assert.equal(unders, 13, `Expected 13/16 Week 16 games to go UNDER closing total, got ${unders}`);

  const w16Diag = diag.runWeeklyModelDiagnostics({
    season: 2026,
    week: 16,
    modelVersion: gov.V3_CALIBRATED_MODEL.version,
    baseWeights: gov.INITIAL_SHADOW_CHALLENGER.weights,
    autonomousSlate: w16,
  });
  assert.equal(w16Diag.gradedGamesCount, 16);
  assert.equal(w16Diag.totalGamesCount, 16);
  assert.ok(w16Diag.recommendations.length >= 1);
});

test('Week 17 Live Slate Includes All 16 Games With Verified Dec 29 Injury Reports', async () => {
  const { gov, auto } = await loadModules();
  const w17 = auto.buildVerifiedWeek17LiveSlate(gov.V3_CALIBRATED_MODEL.version);

  assert.equal(w17.slateKey, '2026_W17');
  assert.equal(w17.scorecard.totalGames, 16);
  assert.equal(w17.scorecard.finalGames, 0);

  const tnf = w17.games.find((g) => g.gameId === '2026_17_BAL_CIN');
  assert.ok(tnf?.injurySummary?.includes('Lamar Jackson OUT/IR'));
  const nygDal = w17.games.find((g) => g.gameId === '2026_17_NYG_DAL');
  assert.ok(nygDal?.injurySummary?.includes('J.J. McCarthy OUT'));
  const wasJax = w17.games.find((g) => g.gameId === '2026_17_WAS_JAX');
  assert.ok(wasJax?.injurySummary?.includes('Trevor Lawrence cleared'));

  for (const g of w17.games) {
    assert.equal(g.status, 'SCHEDULED');
    assert.equal(g.actualAwayScore, null);
    assert.equal(g.actualHomeScore, null);
  }
});

test('Public Autonomous Week Slate Strictly Redacts Internal Diagnostics & Thresholds', async () => {
  const { gov, auto } = await loadModules();
  const w17 = auto.buildVerifiedWeek17LiveSlate(gov.V3_CALIBRATED_MODEL.version);
  const pub = auto.buildPublicAutonomousWeekSlate(w17);
  const serialized = JSON.stringify(pub);

  for (const forbidden of [
    'PASS (',
    'brierSum',
    'gamePnlUnits',
    'dcSchemeSummary',
    'modelVersion',
    'sealedPreGameHash',
  ]) {
    assert.ok(!serialized.includes(forbidden), `Public weekly payload leaked forbidden marker: ${forbidden}`);
  }
  assert.equal(pub.games.length, 16);
});
