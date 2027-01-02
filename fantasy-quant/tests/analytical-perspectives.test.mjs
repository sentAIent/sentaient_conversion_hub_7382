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

const pMod = loadTs('src/lib/quant/analyticalPerspectivesEngine.ts');
const analyzerMod = loadTs('src/lib/maya/onDemandTargetAnalyzer.ts');
const netMod = loadTs('src/lib/maya/mayaSportsNetworkEngine.ts');

test('togglePerspective is immutable and prevents disabling the last active perspective', () => {
  const solo = pMod.soloPerspective('vegas_game_scripts');
  assert.equal(solo.vegas_game_scripts, true);
  assert.equal(pMod.getActivePerspectiveIds(solo).length, 1);

  const attemptOff = pMod.togglePerspective(solo, 'vegas_game_scripts');
  assert.equal(attemptOff.vegas_game_scripts, true, 'Must keep at least 1 active perspective');
  assert.equal(pMod.getActivePerspectiveIds(attemptOff).length, 1);
  assert.notEqual(attemptOff, solo, 'Must return a new immutable object');
});

test('SOLO Vegas Game Scripts mode re-ranks players purely on Vegas implied totals & scripts', () => {
  const soloVegas = pMod.soloPerspective('vegas_game_scripts');
  const rep = analyzerMod.runOnDemandTargetAnalysis({
    mode: 'PLAYER_SET',
    playerNames: ['Chase Brown', 'Rashee Rice', 'Pat Bryant'],
    scoringFormat: 'PPR',
    perspectives: soloVegas,
  });

  assert.equal(rep.perspectiveMode, 'SOLO');
  assert.equal(rep.perspectivesSummary, 'Solo: Game Scripts');
  // CIN (31.75 implied, -11.5) & KC (25.5 implied) beat DEN (20.5 implied, 38.5 O/U) under pure Vegas Game Scripts!
  assert.equal(rep.analyzedPlayers[0].playerName, 'Chase Brown');
  assert.equal(rep.analyzedPlayers[rep.analyzedPlayers.length - 1].playerName, 'Pat Bryant');

  const cols = rep.tables.find((t) => t.id === 'player_set_ranking_table').columns.map((c) => c.key);
  assert.ok(cols.includes('vegasScript'));
  assert.ok(!cols.includes('weather'));
  assert.ok(!cols.includes('defShift'));
});

test('Disabling Vegas Game Scripts alters scores, hides vegasScript column, and labels Maya broadcast turn', () => {
  const fullRep = analyzerMod.runOnDemandTargetAnalysis({
    mode: 'PLAYER_SET',
    playerNames: ['Chase Brown', 'Rashee Rice', 'Pat Bryant'],
    scoringFormat: 'PPR',
  });
  const noVegas = { ...pMod.DEFAULT_ANALYTICAL_PERSPECTIVES, vegas_game_scripts: false };
  const noVegasRep = analyzerMod.runOnDemandTargetAnalysis({
    mode: 'PLAYER_SET',
    playerNames: ['Chase Brown', 'Rashee Rice', 'Pat Bryant'],
    scoringFormat: 'PPR',
    perspectives: noVegas,
  });

  assert.equal(fullRep.perspectiveMode, 'FULL');
  assert.equal(noVegasRep.perspectiveMode, 'CUSTOM');
  assert.equal(noVegasRep.perspectivesSummary, '6/7 (-Game Scripts)');

  const fullRice = fullRep.analyzedPlayers.find((p) => p.playerName === 'Rashee Rice').selectedFormatScore;
  const noVegasRice = noVegasRep.analyzedPlayers.find((p) => p.playerName === 'Rashee Rice').selectedFormatScore;
  assert.notEqual(fullRice, noVegasRice, 'Disabling game scripts must change calculated score');

  const cols = noVegasRep.tables.find((t) => t.id === 'player_set_ranking_table').columns.map((c) => c.key);
  assert.ok(!cols.includes('vegasScript'));
  assert.ok(cols.includes('weather'));

  const broadcast = netMod.produceMayaSportsBroadcast({
    format: 'STUDIO_PANEL',
    analysisMode: 'PLAYER_SET',
    playerNames: ['Chase Brown', 'Rashee Rice', 'Pat Bryant'],
    scoringFormat: 'PPR',
    perspectives: noVegas,
    store: { weeks: {} },
    footballPayload: { receiving: [], rushing: [], oline: [], qb: [], leaders: {} },
    isAdmin: false,
  });
  assert.ok(broadcast.turns[0].text.includes('[Lens: 6/7 (-Game Scripts)]'));
  assert.ok(!JSON.stringify(broadcast).includes('/admin'));
});

test('SOLO weather_wind and SOLO defense_injuries produce distinct valid single-lens rankings', () => {
  const weatherRep = analyzerMod.runOnDemandTargetAnalysis({
    mode: 'PLAYER_SET',
    playerNames: ['Brock Purdy', 'Dak Prescott', 'Jameis Winston'],
    scoringFormat: 'PPR',
    perspectives: pMod.soloPerspective('weather_wind'),
  });
  // Dome QBs (Prescott / Winston) must beat storm QB (Purdy) under pure weather lens!
  assert.equal(weatherRep.analyzedPlayers[weatherRep.analyzedPlayers.length - 1].playerName, 'Brock Purdy');

  const defRep = analyzerMod.runOnDemandTargetAnalysis({
    mode: 'PLAYER_SET',
    playerNames: ['Blake Corum', 'Bijan Robinson', 'Pat Bryant'],
    scoringFormat: 'PPR',
    perspectives: pMod.soloPerspective('defense_injuries'),
  });
  assert.equal(defRep.perspectiveMode, 'SOLO');
  assert.equal(defRep.perspectivesSummary, 'Solo: Def IR Shifts');
  assert.ok(defRep.analyzedPlayers.every((p) => p.selectedFormatScore > 0));
});
