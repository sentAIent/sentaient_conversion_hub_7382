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

const auditMod = loadTs('src/lib/quant/defenseInjuryAuditEngine.ts');

test('Full-season defense injury audit returns all 18 Week 17 opposing defenses sorted by severity', () => {
  const res = auditMod.buildFullSeasonDefenseInjuryAudit();
  assert.equal(res.week, 17);
  assert.equal(res.defenses.length, 18);
  for (let i = 1; i < res.defenses.length; i += 1) {
    assert.ok(
      res.defenses[i - 1].severityScore >= res.defenses[i].severityScore,
      `Expected defenses sorted descending by severityScore at index ${i}`
    );
  }
  assert.ok(res.summary.criticalCount >= 5);
  assert.ok(res.summary.severeCount >= 5);
  assert.ok(res.summary.totalStarDefOut >= 18);
});

test('All major 2026 full-season star defensive IR/PUP/OUT players are flagged isStar=true', () => {
  const res = auditMod.buildFullSeasonDefenseInjuryAudit();
  const starNames = new Set(
    res.defenses.flatMap((d) => d.starDefInjuries.map((i) => i.playerName))
  );
  const requiredStars = [
    'Aidan Hutchinson',
    'Vita Vea',
    'Antoine Winfield Jr.',
    'Josiah Trotter',
    'Zack Baun',
    'Jonathan Greenard',
    'Sauce Gardner',
    'Grover Stewart',
    'Zach Sieler',
    'DaRon Bland',
    'Tremaine Edmunds',
    'Daron Payne',
    'Harold Landry III',
    'Mike Green',
    'Kyle Hamilton',
    'Marlon Humphrey',
    'Daiyan Henley',
    'Maxx Crosby',
  ];
  for (const name of requiredStars) {
    assert.ok(starNames.has(name), `Missing required star defensive injury: ${name}`);
  }
});

test('Player-targeted lookup resolves opposing defenses cleanly', () => {
  const res = auditMod.buildFullSeasonDefenseInjuryAudit({
    players: ["D'Andre Swift", 'Blake Corum', 'Shedeur Sanders'],
  });
  const teams = new Set(res.defenses.map((d) => d.team));
  assert.ok(teams.has('DET'));
  assert.ok(teams.has('TB'));
  assert.ok(teams.has('IND'));
});

test('starsOnly filter strips non-star defensive rotation entries and preserves stars', () => {
  const res = auditMod.buildFullSeasonDefenseInjuryAudit({
    teams: ['TB', 'BAL'],
    starsOnly: true,
  });
  assert.equal(res.defenses.length, 2);
  for (const d of res.defenses) {
    assert.equal(d.otherDefInjuries.length, 0);
    assert.ok(d.starDefInjuries.length >= 3);
    assert.ok(d.offenseCascades.every((c) => c.isStar));
  }
});

test('Public defense audit output contains zero /admin internal calibration leaks', () => {
  const serialized = JSON.stringify(auditMod.buildFullSeasonDefenseInjuryAudit());
  assert.ok(!serialized.includes('/admin'));
  assert.ok(!serialized.includes('shadowWeight'));
  assert.ok(!serialized.includes('calibrationDelta'));
});
