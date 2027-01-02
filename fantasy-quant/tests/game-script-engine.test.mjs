import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const fqRoot = path.resolve(new URL('..', import.meta.url).pathname);
const ts = require(path.join(fqRoot, 'node_modules/typescript'));

const cache = new Map();
function loadTs(relPath) {
  const abs = path.isAbsolute(relPath) ? relPath : path.join(fqRoot, relPath);
  if (cache.has(abs)) return cache.get(abs);
  const src = fs.readFileSync(abs, 'utf8');
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  cache.set(abs, mod.exports);
  const req = (spec) => {
    if (spec.startsWith('.') || spec.startsWith('@/')) {
      const base = spec.startsWith('@/')
        ? path.join(fqRoot, 'src', spec.slice(2))
        : path.resolve(path.dirname(abs), spec);
      for (const cand of [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), base]) {
        if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return loadTs(cand);
      }
    }
    return require(spec);
  };
  new Function('require', 'module', 'exports', outputText)(req, mod, mod.exports);
  cache.set(abs, mod.exports);
  return mod.exports;
}

const gsMod = loadTs('src/lib/quant/gameScriptEngine.ts');
const analyzerMod = loadTs('src/lib/maya/onDemandTargetAnalyzer.ts');

test('Week 17 game-script board covers all 16 games with exact implied-total math', () => {
  const board = gsMod.buildWeek17GameScriptBoard();
  assert.equal(board.week, 17);
  assert.equal(board.games.length, 16);
  for (const g of board.games) {
    assert.ok(
      Math.abs(g.awayImpliedPts + g.homeImpliedPts - g.vegasTotal) < 0.05,
      `Implied total mismatch on ${g.matchupLabel}`
    );
    assert.ok(
      Math.abs(g.homeImpliedPts - g.awayImpliedPts - -g.vegasSpreadHome) < 0.05,
      `Implied spread mismatch on ${g.matchupLabel}`
    );
  }
});

test('Key Week 17 Vegas game scripts classify NYG@DAL, BAL@CIN, DEN@NE, and PHI@SF accurately', () => {
  const dalGame = gsMod.getGameScriptById('2026_17_NYG_DAL');
  assert.equal(dalGame.homeScript.scriptArchetype, 'SHOOTOUT_COMPETITIVE');
  assert.equal(dalGame.homeImpliedPts, 28.5);
  assert.equal(dalGame.awayImpliedPts, 25);
  assert.ok(dalGame.homeScript.qbScriptGrade.startsWith('A'));

  const cinGame = gsMod.getGameScriptById('2026_17_BAL_CIN');
  assert.equal(cinGame.homeScript.scriptArchetype, 'BLOWOUT_FAVORITE_RUN_CLOCK');
  assert.equal(cinGame.homeImpliedPts, 31.75);
  assert.ok(cinGame.homeScript.rushRateShiftPct > 0);

  const denGame = gsMod.getGameScriptById('2026_17_DEN_NE');
  assert.equal(denGame.awayScript.scriptArchetype, 'LOW_TOTAL_GRIND');
  assert.ok(denGame.awayImpliedPts <= 21);

  const sfGame = gsMod.getGameScriptById('2026_17_PHI_SF');
  assert.equal(sfGame.homeScript.scriptArchetype, 'WEATHER_BLOWOUT_RUN');
  assert.equal(sfGame.homeScript.fourthQuarterRestRisk, 'HIGH');
});

test('On-demand PLAYER_SET analysis attaches Vegas gameScript profiles & table column with zero /admin leaks', () => {
  const rep = analyzerMod.runOnDemandTargetAnalysis({
    mode: 'PLAYER_SET',
    playerNames: ['Rashee Rice', 'Pat Bryant', 'Chase Brown'],
    scoringFormat: 'PPR',
  });
  assert.equal(rep.analyzedPlayers.length, 3);
  for (const p of rep.analyzedPlayers) {
    assert.ok(p.gameScript && p.gameScript.ownImpliedPts > 0, `Missing gameScript on ${p.playerName}`);
  }
  const decisionTable = rep.tables.find((t) => t.id === 'player_set_ranking_table');
  assert.ok(decisionTable.columns.some((c) => c.key === 'vegasScript'));
  const serialized = JSON.stringify(rep);
  assert.ok(!serialized.includes('/admin'));
  assert.ok(!serialized.includes('shadowWeight'));
});
