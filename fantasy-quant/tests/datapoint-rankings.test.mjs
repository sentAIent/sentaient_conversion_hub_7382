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

async function loadRankingModules() {
  const rankUrl = compileToDataUrl(
    fs.readFileSync(path.join(rootDir, 'src/lib/quant/dataPointRankingEngine.ts'), 'utf8')
  );
  const faUrl = compileToDataUrl(
    fs.readFileSync(path.join(rootDir, 'src/lib/quant/footballAnalyticsEngine.ts'), 'utf8')
  );
  return {
    rk: await import(rankUrl),
    fa: await import(faUrl),
  };
}

test('Competition Ranking, Tie-Handling, Polarity & Percentile Formula Invariants', async () => {
  const { rk } = await loadRankingModules();

  // Higher is better with ties [100, 90, 90, 80] -> Ranks [1, 2, 2, 4]
  const highRes = rk.computeMetricRankings([100, 90, 90, 80], true);
  assert.deepEqual(
    highRes.map((r) => r.rank),
    [1, 2, 2, 4]
  );
  assert.equal(highRes[0].percentile, 100);
  assert.equal(highRes[1].percentile, 67);
  assert.equal(highRes[3].percentile, 0);

  // Lower is better (e.g. Drop Rate %, Pressure Allowed %) with nulls preserved cleanly
  const lowRes = rk.computeMetricRankings([4.2, 1.5, null, 8.9], false);
  assert.equal(lowRes[2], null);
  assert.equal(lowRes[1].rank, 1);
  assert.equal(lowRes[1].total, 3);
  assert.equal(lowRes[1].percentile, 100);
  assert.equal(lowRes[0].rank, 2);
  assert.equal(lowRes[0].percentile, 50);
  assert.equal(lowRes[3].rank, 3);
  assert.equal(lowRes[3].percentile, 0);

  // Single valid value N=1
  const single = rk.computeMetricRankings([22.5], true);
  assert.equal(single[0].rank, 1);
  assert.equal(single[0].total, 1);
  assert.equal(single[0].percentile, 100);
  assert.equal(rk.formatRankLabel(single[0], 'both'), '#1/1 · 100th%');
  assert.equal(rk.formatRankLabel(single[0], 'absolute'), '#1/1');
  assert.equal(rk.formatRankLabel(single[0], 'percentile'), '100th%');
  assert.equal(rk.formatRankLabel(single[0], 'off'), '');
});

test('All 4 Ranking Toggle Scopes Work Immutably (Individual, Category, Displayed, Global All)', async () => {
  const { rk } = await loadRankingModules();

  assert.ok(rk.DATA_POINT_RANK_CATALOG.length >= 75, 'Catalog must cover all core metrics across 7 categories');
  assert.equal(rk.RANKING_CATEGORIES.length, 7);

  let state = rk.createDefaultRankingState();
  assert.equal(rk.summarizeMetricModes(state, rk.DATA_POINT_RANK_CATALOG.map((m) => m.id)), 'off');

  // 1. Individual data point toggle
  const afterSingle = rk.applyScopeMode(state, ['rec_yprr'], 'percentile');
  assert.equal(state.rec_yprr, 'off', 'Must remain immutable');
  assert.equal(afterSingle.rec_yprr, 'percentile');
  assert.equal(afterSingle.rec_yacoe, 'off');

  // 2. Category toggle
  const afterCat = rk.applyCategoryMode(afterSingle, 'oline', 'both');
  assert.equal(rk.summarizeMetricModes(afterCat, rk.getCategoryMetricIds('oline')), 'both');
  assert.equal(afterCat.rec_yprr, 'percentile');
  assert.equal(afterCat.rush_yacoPerAtt, 'off');

  // 3. All Displayed toggle (does not mutate off-screen categories)
  const displayedSubset = ['fant_ppr', 'fant_halfPpr', 'bet_edgePct'];
  const afterDisplayed = rk.applyScopeMode(afterCat, displayedSubset, 'absolute');
  assert.equal(rk.summarizeMetricModes(afterDisplayed, displayedSubset), 'absolute');
  assert.equal(afterDisplayed.fant_std, 'off', 'Non-displayed metric must stay untouched');
  assert.equal(rk.summarizeMetricModes(afterDisplayed, ['fant_ppr', 'fant_std']), 'mixed');

  // 4. All Global Data Points toggle
  const afterAll = rk.applyAllMode(afterDisplayed, 'both');
  const allIds = rk.DATA_POINT_RANK_CATALOG.map((m) => m.id);
  assert.equal(rk.summarizeMetricModes(afterAll, allIds), 'both');

  const backOff = rk.applyAllMode(afterAll, 'off');
  assert.equal(rk.summarizeMetricModes(backOff, allIds), 'off');
});

test('Football Analytics Dataset Polarity & Ranking Accuracy Across Real Telemetry', async () => {
  const { rk, fa } = await loadRankingModules();
  const payload = fa.getFootballAnalyticsPayload();

  const olRanks = rk.computeDatasetRankingLookup(payload.oline, [
    { metricId: 'ol_ybc', accessor: (o) => o.avgYardsBeforeContact },
    { metricId: 'ol_pressureAllowed', accessor: (o) => o.pressureRateAllowedPct },
  ]);

  const bestYbcVal = Math.max(...payload.oline.map((o) => o.avgYardsBeforeContact));
  const bestYbcIdx = payload.oline.findIndex((o) => o.avgYardsBeforeContact === bestYbcVal);
  assert.equal(olRanks.ol_ybc[bestYbcIdx].rank, 1);

  const lowestPresVal = Math.min(...payload.oline.map((o) => o.pressureRateAllowedPct));
  const lowestPresIdx = payload.oline.findIndex((o) => o.pressureRateAllowedPct === lowestPresVal);
  assert.equal(olRanks.ol_pressureAllowed[lowestPresIdx].rank, 1, 'Lower pressure allowed must rank #1');
});
