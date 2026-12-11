import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

async function loadAnalyticsEngine() {
  const tsPath = path.join(rootDir, 'src/lib/quant/footballAnalyticsEngine.ts');
  const source = fs.readFileSync(tsPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const dataUrl = `data:text/javascript;base64,${Buffer.from(transpiled.outputText, 'utf8').toString('base64')}`;
  return import(dataUrl);
}

test('Football Analytics Engine: Pure mathematical helper invariants', async () => {
  const engine = await loadAnalyticsEngine();

  assert.equal(engine.computeYacOverExpected(648, 472), 176);
  assert.equal(engine.computeYacOverExpected(310.4, 325.1), -14.7);

  const split = engine.computeRushingCreationSplit(400, 600);
  assert.equal(split.totalYards, 1000);
  assert.equal(split.olCreationSharePct, 40);
  assert.equal(split.rbCreationSharePct, 60);

  assert.equal(engine.computeCpoe(71.8, 66.2), 5.6);

  const delta = engine.computeRelativeTargetAccuracy(73.5, 71.8, 4.3, 5.6);
  assert.equal(delta.accuracyDeltaVsOverall, 1.7);
  assert.equal(delta.cpoeDeltaVsOverall, -1.3);

  const olGrade = engine.computeCompositeOlGrade({
    passBlockWinRatePct: 68.4,
    runBlockWinRatePct: 74.8,
    avgYardsBeforeContact: 2.84,
    pressureRateAllowedPct: 19.2,
    stuffedRunRatePct: 11.2,
  });
  assert.ok(olGrade >= 85 && olGrade <= 99.9, `Expected elite OL grade in [85, 99.9], got ${olGrade}`);
});

test('Football Analytics Engine: Dataset completeness & statistical accounting invariants', async () => {
  const engine = await loadAnalyticsEngine();
  const payload = engine.getFootballAnalyticsPayload();

  assert.ok(payload.receiving.length >= 12, 'Should expose >= 12 WR/TE receiving rows');
  assert.ok(payload.rushing.length >= 10, 'Should expose >= 10 RB rushing rows');
  assert.ok(payload.oline.length >= 12, 'Should expose >= 12 NFL O-Line trench rows');
  assert.ok(payload.qb.length >= 10, 'Should expose >= 10 QB accuracy rows');

  // Receiving invariants: YACOE = yac - expectedYac
  for (const r of payload.receiving) {
    assert.ok(r.receptions <= r.targets, `${r.name}: receptions <= targets`);
    assert.ok(Math.abs(r.yacOverExpected - (r.yac - r.expectedYac)) <= 0.2, `${r.name}: YACOE identity`);
    assert.ok(r.yprr > 0 && r.adot > 0, `${r.name}: positive YPRR & aDOT`);
  }

  // Rushing invariants: YBC + YACo === rushingYards and OL + RB shares sum to ~100%
  for (const rb of payload.rushing) {
    assert.equal(
      rb.yardsBeforeContact + rb.yardsAfterContact,
      rb.rushingYards,
      `${rb.name}: YBC + YACo must equal total rushingYards`
    );
    const shareSum = rb.olCreationSharePct + rb.rbCreationSharePct;
    assert.ok(
      Math.abs(shareSum - 100) <= 0.2,
      `${rb.name}: OL (${rb.olCreationSharePct}%) + RB (${rb.rbCreationSharePct}%) creation share must sum to 100%`
    );
  }

  // QB invariants: WR + TE + RB targets === attempts, targetSharePct sums to ~100%, weighted Comp% matches overall
  for (const qb of payload.qb) {
    const wr = qb.byTargetGroup.WR;
    const te = qb.byTargetGroup.TE;
    const rb = qb.byTargetGroup.RB;

    assert.equal(
      wr.targets + te.targets + rb.targets,
      qb.attempts,
      `${qb.name}: WR + TE + RB targets must equal total attempts`
    );
    assert.equal(
      wr.completions + te.completions + rb.completions,
      qb.completions,
      `${qb.name}: WR + TE + RB completions must equal total completions`
    );

    const targetShareSum = wr.targetSharePct + te.targetSharePct + rb.targetSharePct;
    assert.ok(
      Math.abs(targetShareSum - 100) <= 0.3,
      `${qb.name}: target shares must sum to ~100% (got ${targetShareSum})`
    );

    const weightedCompPct =
      ((wr.targets * wr.completionPct + te.targets * te.completionPct + rb.targets * rb.completionPct) /
        qb.attempts);
    assert.ok(
      Math.abs(weightedCompPct - qb.completionPct) <= 0.3,
      `${qb.name}: weighted positional Comp% (${weightedCompPct}) must match overall (${qb.completionPct})`
    );
  }

  // Filtering checks
  const cinOnly = engine.getFootballAnalyticsPayload({ team: 'CIN' });
  assert.ok(cinOnly.receiving.every((r) => r.team === 'CIN'));
  assert.ok(cinOnly.qb.every((q) => q.team === 'CIN'));
});

async function loadHistoricalEngine() {
  const analyticsSource = fs.readFileSync(
    path.join(rootDir, 'src/lib/quant/footballAnalyticsEngine.ts'),
    'utf8'
  );
  const analyticsJs = ts.transpileModule(analyticsSource, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const analyticsUrl = `data:text/javascript;base64,${Buffer.from(analyticsJs, 'utf8').toString('base64')}`;

  const histSource = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/footballHistoricalEngine.ts'), 'utf8')
    .replace('./footballAnalyticsEngine', analyticsUrl);
  const histJs = ts.transpileModule(histSource, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const histUrl = `data:text/javascript;base64,${Buffer.from(histJs, 'utf8').toString('base64')}`;

  return {
    analytics: await import(analyticsUrl),
    historical: await import(histUrl),
  };
}

test('Historical Analytics Engine: Rolling averages, OLS slopes, 44 entities & 2026 reconciliation', async () => {
  const { analytics, historical } = await loadHistoricalEngine();

  // Pure time-series helpers
  assert.deepEqual(historical.computeRollingAverage([2, 4, 6, 8, 10], 4), [2, 3, 4, 5, 7]);
  assert.equal(historical.computeLinearSlope([1, 2, 3, 4]), 1);
  assert.equal(historical.computeStdDev([10, 10, 10]), 0);
  assert.equal(historical.computeZScore(14, 10, 2), 2);

  const payload = analytics.getFootballAnalyticsPayload();
  const bundle = historical.buildHistoricalAnalyticsBundle(payload);
  const profiles = Object.values(bundle.profilesById);

  // All 12 + 10 + 12 + 10 = 44 entities must have historical coverage
  assert.equal(profiles.length, 44, `Expected 44 historical profiles, got ${profiles.length}`);

  for (const prof of profiles) {
    assert.equal(prof.seasons.length, 4, `${prof.name} must have 4 seasons (2023-2026)`);
    assert.deepEqual(
      prof.seasons.map((s) => s.season),
      [2023, 2024, 2025, 2026],
      `${prof.name} seasons must be ordered 2023..2026`
    );
    assert.equal(prof.weekly.length, 12, `${prof.name} must have 12 weekly logs`);
    assert.equal(prof.radarPercentiles.length, 6, `${prof.name} must have 6 radar axes`);

    // Verify 4-week rolling averages match raw values on primary weekly series
    const firstKey = Object.keys(prof.weekly[0].metrics)[0];
    const expectedRolling = historical.computeRollingAverage(
      prof.weekly.map((w) => w.metrics[firstKey]),
      4
    );
    prof.weekly.forEach((w, idx) => {
      assert.equal(
        w.rolling4w[firstKey],
        expectedRolling[idx],
        `${prof.name} week ${w.week} rolling4w[${firstKey}] mismatch`
      );
    });
  }

  // Spot check 2026 season reconciliation against live 2026 payload
  const chase = payload.receiving.find((r) => r.playerId === 'rec-chase');
  assert.equal(bundle.profilesById['rec-chase'].seasons[3].primary, chase.yacOverExpected);
  const barkley = payload.rushing.find((r) => r.playerId === 'rush-barkley');
  assert.equal(bundle.profilesById['rush-barkley'].seasons[3].primary, barkley.yacoPerAtt);
  const phiOl = payload.oline.find((o) => o.team === 'PHI');
  assert.equal(bundle.profilesById['ol-PHI'].seasons[3].primary, phiOl.avgYardsBeforeContact);
  const burrow = payload.qb.find((q) => q.playerId === 'qb-burrow');
  assert.equal(bundle.profilesById['qb-burrow'].seasons[3].primary, burrow.cpoe);

  // Recommended historical signals blueprint checks
  assert.ok(bundle.recommendedSignals.length >= 16, 'Expected >= 16 recommended historical signals');
  for (const cat of ['receiving', 'rushing', 'oline', 'qb']) {
    assert.ok(
      bundle.recommendedSignals.some((s) => s.category === cat),
      `Recommended signals must cover category ${cat}`
    );
  }
});
