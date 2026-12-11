import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

async function loadWalkForwardModules() {
  const govSrc = fs.readFileSync(path.join(rootDir, 'src/lib/quant/modelGovernanceEngine.ts'), 'utf8');
  const govJs = ts.transpileModule(govSrc, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const govUrl = `data:text/javascript;base64,${Buffer.from(govJs, 'utf8').toString('base64')}`;

  const wfSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/blindWalkForwardEngine.ts'), 'utf8')
    .replace('./modelGovernanceEngine', govUrl);
  const wfJs = ts.transpileModule(wfSrc, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const wfUrl = `data:text/javascript;base64,${Buffer.from(wfJs, 'utf8').toString('base64')}`;

  return {
    gov: await import(govUrl),
    wf: await import(wfUrl),
  };
}

test('Zero-Lookahead Proof: Mutating Sealed Outcomes Never Alters Blind Prediction Hashes', async () => {
  const { wf } = await loadWalkForwardModules();
  const baselineReport = wf.runFullBlindWalkForwardReplay();

  const { sealedVault } = wf.generateWeeks1To13EnvelopesAndVault();
  const wildlyMutatedVault = {};
  for (const [gameId, outcome] of Object.entries(sealedVault)) {
    wildlyMutatedVault[gameId] = {
      ...outcome,
      actualAwayScore: 55,
      actualHomeScore: 0,
      closingSpreadHome: -24.5,
      closingTotal: 71.5,
    };
  }

  const mutatedReport = wf.runFullBlindWalkForwardReplay({
    sealedVaultOverride: wildlyMutatedVault,
  });

  assert.equal(baselineReport.baselineWeekly.length, 13);
  for (let i = 0; i < 13; i += 1) {
    assert.equal(
      baselineReport.baselineWeekly[i].blindPredictionHash,
      mutatedReport.baselineWeekly[i].blindPredictionHash,
      `Week ${i + 1} blind SHA-256 hash leaked future outcomes!`
    );
  }
});

test('Weeks 1-13 Blind Walk-Forward Coverage, Accuracy & 6-Gate Model Calibration', async () => {
  const { wf } = await loadWalkForwardModules();
  const report = wf.runFullBlindWalkForwardReplay();

  assert.equal(report.totalWeeks, 13);
  assert.equal(report.totalGamesReplayed, 78);
  assert.equal(report.calibrationSummary.totalBetsGraded, 390);
  assert.equal(report.calibrationSummary.totalFantasyProjections, 156);

  const cs = report.calibrationSummary;
  assert.ok(cs.brierAfter < cs.brierBefore, `Expected Brier improvement (${cs.brierBefore} -> ${cs.brierAfter})`);
  assert.ok(cs.fantasyMaeAfter < cs.fantasyMaeBefore, `Expected Fantasy MAE improvement (${cs.fantasyMaeBefore} -> ${cs.fantasyMaeAfter})`);

  assert.ok(report.featureDiagnostics.length === 12);
  assert.ok(
    report.governanceEvaluation.maxRelativeShiftPct <= 15.0,
    `Bounded shift violated: ${report.governanceEvaluation.maxRelativeShiftPct}%`
  );
  assert.equal(
    report.governanceEvaluation.approved,
    true,
    `Expected calibrated model to satisfy all 6 governance gates, verdict=${report.governanceEvaluation.verdict}`
  );
  assert.ok(report.pairedStats.pValue < 0.05, `Expected p < 0.05, got ${report.pairedStats.pValue}`);
  assert.ok(report.pairedStats.ci95Low > 0, `Expected CI95 low > 0, got ${report.pairedStats.ci95Low}`);
});
