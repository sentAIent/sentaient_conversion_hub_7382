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
