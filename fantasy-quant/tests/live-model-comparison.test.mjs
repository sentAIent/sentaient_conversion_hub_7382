import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

function transpileToDataUrl(filePath, replacements = []) {
  let src = fs.readFileSync(filePath, 'utf8');
  for (const [pattern, target] of replacements) {
    src = src.replace(pattern, target);
  }
  const compiled = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  return `data:text/javascript;base64,${Buffer.from(compiled, 'utf8').toString('base64')}`;
}

async function loadModules() {
  const govUrl = transpileToDataUrl(
    path.join(rootDir, 'src/lib/quant/modelGovernanceEngine.ts')
  );
  const slateUrl = transpileToDataUrl(
    path.join(rootDir, 'src/lib/quant/nflSlateLedgerEngine.ts'),
    [['./modelGovernanceEngine', govUrl]]
  );
  const liveUrl = transpileToDataUrl(
    path.join(rootDir, 'src/lib/quant/liveModelComparisonEngine.ts'),
    [[/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '']]
  );

  return {
    gov: await import(govUrl),
    slate: await import(slateUrl),
    live: await import(liveUrl),
  };
}

test('Live Comparison Column Catalog & Presets Cover All 4 Domains With Valid IDs', async () => {
  const { live } = await loadModules();
  const domains = ['game_bets', 'player_props', 'fantasy_projections', 'football_stats'];

  for (const domain of domains) {
    const cols = live.COMPARISON_COLUMN_CATALOG[domain];
    assert.ok(Array.isArray(cols) && cols.length >= 6, `${domain} must expose >= 6 selectable columns`);
    const validIds = new Set(cols.map((c) => c.id));

    for (const [presetKey, preset] of Object.entries(live.COMPARISON_PRESETS)) {
      const presetCols = preset.columnsByDomain[domain];
      assert.ok(Array.isArray(presetCols) && presetCols.length >= 3, `${presetKey}.${domain} must define columns`);
      for (const colId of presetCols) {
        assert.ok(validIds.has(colId), `Preset ${presetKey}.${domain} references unknown column '${colId}'`);
      }
    }
  }
});

test('Fantasy Scoring Formula & Monotonic Live Pace Shrinkage Invariants', async () => {
  const { live } = await loadModules();

  const qb = live.computeFantasyScoringFromStats(
    { passYds: 250, passTds: 2, ints: 1, rushYds: 20, rushTds: 0, targets: 0, rec: 0, recYds: 0, recTds: 0 },
    'QB'
  );
  // 250*0.04 (10) + 2*4 (8) - 2 + 20*0.1 (2) = 18.0 std/ppr; 6pt PassTD = 22.0
  assert.equal(qb.std, 18.0);
  assert.equal(qb.ppr, 18.0);
  assert.equal(qb.pass6, 22.0);

  const te = live.computeFantasyScoringFromStats(
    { passYds: 0, passTds: 0, ints: 0, rushYds: 0, rushTds: 0, targets: 8, rec: 6, recYds: 70, recTds: 1 },
    'TE'
  );
  // std = 7 + 6 = 13.0, halfPpr = 16.0, ppr = 19.0, tep = 19.0 + 3.0 = 22.0
  assert.equal(te.std, 13.0);
  assert.equal(te.halfPpr, 16.0);
  assert.equal(te.ppr, 19.0);
  assert.equal(te.tep, 22.0);

  // Live pace invariants
  assert.equal(live.computeLivePace(0, 0, 18.5), 18.5);
  assert.equal(live.computeLivePace(21.4, 100, 18.5), 21.4);
  const p50Low = live.computeLivePace(6, 50, 18.0);
  const p50High = live.computeLivePace(14, 50, 18.0);
  assert.ok(p50High > p50Low, 'Pace must strictly increase with higher accrued actuals');
  assert.ok(p50High >= 14, 'Pace must never fall below already-accrued live total');
});

test('Week 14 Real Slate + Graded TNF & Synthetic In-Progress Live Comparisons', async () => {
  const { gov, slate, live } = await loadModules();
  const schedule = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(schedule, gov.INITIAL_CHAMPION_MODEL.version);
  const fantasy = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);

  // Grade TNF just as quantLedgerStore does
  slate.gradeCompletedGameInState(
    { schedule, bets, fantasy, reviews: [] },
    '2026_14_MIN_NE',
    {
      awayScore: 10,
      homeScore: 9,
      playerActuals: {
        'Justin Jefferson': { propValue: 83, ppr: 15.3 },
        'Aaron Jones': { propValue: 34, ppr: 7.7 },
        'Tommy DeVito': { propValue: 163, ppr: 2.8 },
      },
    }
  );

  // Simulate an active IN_PROGRESS Sunday game
  const houGame = schedule.find((g) => g.gameId === '2026_14_HOU_WAS');
  assert.ok(houGame);
  houGame.status = 'IN_PROGRESS';
  houGame.actualAwayScore = 17;
  houGame.actualHomeScore = 14;

  const payload = await live.buildLiveModelComparisonPayload(schedule, bets, fantasy, {
    skipNetwork: true,
  });

  assert.equal(payload.ok, true);
  assert.equal(payload.summaryStats.finalGamesCount, 1);
  assert.equal(payload.summaryStats.liveGamesCount, 1);

  const tnfGame = payload.gamesById['2026_14_MIN_NE'];
  assert.equal(tnfGame.clockState, 'FINAL');
  assert.equal(tnfGame.liveCombinedTotal, 19);

  // Justin Jefferson graded TNF actuals present
  const jjFant = Object.values(payload.fantasyComparisons).find(
    (f) => f.playerName === 'Justin Jefferson'
  );
  assert.ok(jjFant);
  assert.equal(jjFant.clockState, 'FINAL');
  assert.equal(jjFant.livePpr, 15.3);

  // Synthetic IN_PROGRESS prop evaluation (both Over and Under branches)
  const overComp = live.computePropBetLiveComparison(
    {
      betId: 'test-over',
      season: 2026,
      week: 14,
      gameId: '2026_14_HOU_WAS',
      kickoffIso: houGame.kickoffIso,
      category: 'PLAYER_PROP',
      market: 'Receiving Yards',
      playerName: 'Nico Collins',
      position: 'WR',
      team: 'HOU',
      opponent: 'WAS',
      pick: 'Over 78.5 Rec Yds',
      sportsbookLine: 78.5,
      oddsAmerican: -110,
      modelProjection: 88.2,
      modelStdDev: 24.0,
      modelProb: 0.62,
      impliedProb: 0.524,
      edgePct: 9.6,
      kellyUnits: 1.2,
      confidenceTier: 'ELITE',
      modelVersion: 'v5.0.0-quant-gov',
      status: 'PENDING',
      closingLine: null,
      actualValue: null,
      outcome: null,
      profitUnits: null,
      clvPct: null,
      brierError: null,
      featureDrivers: {},
    },
    payload.gamesById['2026_14_HOU_WAS'],
    {
      playerName: 'Nico Collins',
      team: 'HOU',
      gameId: '2026_14_HOU_WAS',
      clockState: 'IN_PROGRESS',
      elapsedPct: 50,
      clockLabel: 'HALFTIME',
      passComp: 0,
      passAtt: 0,
      statLine: { passYds: 0, passTds: 0, ints: 0, rushYds: 0, rushTds: 0, targets: 6, rec: 5, recYds: 84, recTds: 1 },
      fantasyActual: { ppr: 19.4, halfPpr: 16.9, std: 14.4, tep: 19.4, pass6: 19.4 },
      fantasyPace: { ppr: 28.0, halfPpr: 24.0, std: 20.0, tep: 28.0, pass6: 28.0 },
      source: 'ESPN_BOX_SCORE',
    }
  );
  assert.equal(overComp.liveActual, 84);
  assert.equal(overComp.liveStatus, 'CASHED');
  assert.ok(overComp.deltaVsLine > 0);
});
