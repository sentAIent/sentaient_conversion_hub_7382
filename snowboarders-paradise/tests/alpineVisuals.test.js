// Automated Unit Tests: Alpine Cinema Visuals Engine
// Validates: Red Bull / Travis Rice / Shredders presets, zone merging, mode cycling, ridged mountain geometry.

const assert = require('assert');
const fs = require('fs');
const path = require('path');

// Dynamic ESM import wrapper for Node CommonJS test runner
async function loadModule() {
  return import('../services/alpineVisuals.js');
}

async function runTests() {
  console.log('--- Starting Alpine Visuals Test Suite ---');
  const visuals = await loadModule();
  let passed = 0;
  let total = 0;

  function test(name, fn) {
    total++;
    try {
      fn();
      console.log(`  PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`  FAIL: ${name}`);
      console.error(err);
      process.exitCode = 1;
    }
  }

  test('All 5 cinema presets exist with physically bounded parameters', () => {
    const requiredModes = ['RED_BULL_CINEMA', 'BLUEBIRD_4K', 'ALPENGLOW', 'STORM_NOIR', 'NIGHT'];
    requiredModes.forEach((mode) => {
      const p = visuals.CINEMA_PRESETS[mode];
      assert(p, `Missing preset ${mode}`);
      assert(Array.isArray(p.sunPosition) && p.sunPosition.length === 3, `${mode} sunPosition must be vec3`);
      assert(p.sunIntensity > 0 && p.sunIntensity <= 4.0, `${mode} sunIntensity out of bounds`);
      assert(p.fogDensity > 0 && p.fogDensity < 0.01, `${mode} fogDensity out of bounds`);
      assert(p.exposure >= 0.7 && p.exposure <= 1.5, `${mode} exposure out of bounds`);
      assert(p.vignetteDarkness >= 0 && p.vignetteDarkness <= 0.7, `${mode} vignette should stay crisp, not muddy`);
      assert(p.sparkleIntensity >= 0 && p.sparkleIntensity <= 1.2, `${mode} sparkleIntensity out of bounds`);
    });
  });

  test('Legacy DAY mode maps cleanly to RED_BULL_CINEMA', () => {
    assert.strictEqual(visuals.normalizeCinemaMode('DAY'), 'RED_BULL_CINEMA');
    assert.strictEqual(visuals.normalizeCinemaMode('unknown_mode'), 'RED_BULL_CINEMA');
    assert.strictEqual(visuals.normalizeCinemaMode('ALPENGLOW'), 'ALPENGLOW');
  });

  test('getNextCinemaMode cycles cleanly through all 5 presets and wraps around', () => {
    let cur = 'RED_BULL_CINEMA';
    const seen = [cur];
    for (let i = 0; i < 4; i++) {
      cur = visuals.getNextCinemaMode(cur);
      seen.push(cur);
    }
    assert.strictEqual(new Set(seen).size, 5, 'Should visit all 5 distinct cinema modes');
    assert.strictEqual(visuals.getNextCinemaMode(cur), 'RED_BULL_CINEMA', 'Should wrap back to RED_BULL_CINEMA');
  });

  test('getCinemaPreset merges zoneConfig without mutating base preset', () => {
    const baseColor = visuals.CINEMA_PRESETS.RED_BULL_CINEMA.backscatterColor;
    const merged = visuals.getCinemaPreset('RED_BULL_CINEMA', {
      iceTint: '#0ea5e9',
      rockDark: '#111827',
    });
    assert.strictEqual(merged.backscatterColor, '#0ea5e9');
    assert.strictEqual(merged.rockTint, '#111827');
    assert.strictEqual(visuals.CINEMA_PRESETS.RED_BULL_CINEMA.backscatterColor, baseColor);
  });

  test('Texture factories return null safely in headless Node (no document)', () => {
    assert.strictEqual(visuals.createSnowNormalTexture(), null);
    assert.strictEqual(visuals.createSnowRoughnessTexture(), null);
    assert.strictEqual(visuals.createPowderSpriteTexture(), null);
  });

  test('buildRidgedMountainGeometry generates valid positions, normals, and vertex colors', () => {
    const geo = visuals.buildRidgedMountainGeometry(2200, 1400, 1200, 3);
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const col = geo.attributes.color;
    assert(pos && pos.count > 400, 'Expected detailed alpine massif geometry');
    assert(norm && norm.count === pos.count, 'Normals must match vertex count');
    assert(col && col.count === pos.count, 'Vertex colors must match vertex count');

    let maxY = 0;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      assert(Number.isFinite(y) && y >= 0, 'All massif heights must be finite and >= 0');
      if (y > maxY) maxY = y;
    }
    assert(maxY > 500, `Expected towering mountain peak > 500, got ${maxY}`);
  });

  console.log(`\nAlpine Visuals Tests Completed: ${passed}/${total} Passed.`);
  if (passed === total) console.log('ALL ALPINE VISUALS TESTS PASSED PERFECTLY!\n');
}

runTests().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
