import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  DEFAULT_ARENA_BOUNDS,
  buildStarfighterGeometry,
  clampDelta,
  computeArenaReturnForce,
} from '../src/pages/demo3d/worlds/interstellarHelpers.js';
import {
  CREATE_CLAUSES_META,
  EVAL_CLAUSES_META,
  computeCreationPhaseState,
  computeEvaluationPhaseState,
} from '../src/pages/demo3d/worlds/legalEagleHelpers.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('buildStarfighterGeometry returns valid non-empty geometries with finite positions and unit normals', () => {
  for (const type of ['interceptor', 'viper', 'bulwark']) {
    const geo = buildStarfighterGeometry(type);
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');

    assert.ok(pos && pos.count > 24, `${type} should have >24 vertices`);
    assert.ok(norm && norm.count === pos.count, `${type} should have matching normals`);

    for (let i = 0; i < pos.count; i += 1) {
      assert.equal(Number.isFinite(pos.getX(i)), true);
      assert.equal(Number.isFinite(pos.getY(i)), true);
      assert.equal(Number.isFinite(pos.getZ(i)), true);

      const nLen = Math.hypot(norm.getX(i), norm.getY(i), norm.getZ(i));
      assert.ok(Math.abs(nLen - 1) < 0.01, `${type} normal ${i} length should be ~1, got ${nLen}`);
    }

    geo.dispose();
  }
});

test('computeArenaReturnForce returns zero inside arena and steers inward from all 6 boundaries', () => {
  const b = DEFAULT_ARENA_BOUNDS;
  const inside = computeArenaReturnForce({ x: 0, y: -40, z: 0 }, null, b);
  assert.deepEqual(inside, { x: 0, y: 0, z: 0 });

  assert.ok(computeArenaReturnForce({ x: b.minX - 50, y: 0, z: 0 }, null, b).x > 0);
  assert.ok(computeArenaReturnForce({ x: b.maxX + 50, y: 0, z: 0 }, null, b).x < 0);
  assert.ok(computeArenaReturnForce({ x: 0, y: b.minY - 50, z: 0 }, null, b).y > 0);
  assert.ok(computeArenaReturnForce({ x: 0, y: b.maxY + 50, z: 0 }, null, b).y < 0);
  assert.ok(computeArenaReturnForce({ x: 0, y: 0, z: b.minZ - 50 }, null, b).z > 0);
  assert.ok(computeArenaReturnForce({ x: 0, y: 0, z: b.maxZ + 50 }, null, b).z < 0);
});

test('clampDelta protects physics against large frame spikes and invalid inputs', () => {
  assert.equal(clampDelta(0.016), 0.016);
  assert.equal(clampDelta(2.5), 0.05);
  assert.equal(clampDelta(-0.1), 0);
  assert.equal(clampDelta(Number.NaN), 0);
});

test('computeEvaluationPhaseState covers full audit lifecycle and remediates flagged clauses', () => {
  const scan = computeEvaluationPhaseState(0.18);
  assert.equal(scan.stage, 'scanning');
  assert.ok(scan.scanProgress > 0 && scan.scanProgress < 1);
  assert.equal(scan.clauseStates.length, EVAL_CLAUSES_META.length);

  const flag = computeEvaluationPhaseState(0.55);
  assert.equal(flag.stage, 'flagging');
  assert.equal(flag.clauseStates[1].status, 'risk');
  assert.equal(flag.clauseStates[3].status, 'warn');

  const remediating = computeEvaluationPhaseState(0.74);
  assert.equal(remediating.stage, 'remediating');
  assert.ok(remediating.remediationProgress > 0 && remediating.remediationProgress < 1);

  const approved = computeEvaluationPhaseState(0.84);
  assert.equal(approved.stage, 'approved');
  assert.equal(approved.gaugeProgress, 1);
  assert.equal(approved.clauseStates[1].remediated, true);
  assert.equal(approved.clauseStates[3].remediated, true);
  assert.equal(approved.clauseStates[1].status, 'pass');
  assert.ok(approved.sealOpacity > 0.5);

  const archiving = computeEvaluationPhaseState(0.95);
  assert.equal(archiving.stage, 'archiving');
  assert.ok(archiving.docOffsetY > 0);
  assert.ok(archiving.docOpacity < 1);
});

test('computeCreationPhaseState covers drafting, monotonic signing, executed seal, and dispatch', () => {
  const bp = computeCreationPhaseState(0.08);
  assert.equal(bp.stage, 'blueprint');
  assert.equal(bp.clauses.length, CREATE_CLAUSES_META.length);
  assert.equal(bp.stylusVisible, false);

  const draft = computeCreationPhaseState(0.35);
  assert.equal(draft.stage, 'drafting');
  assert.equal(draft.stylusVisible, true);
  assert.ok(draft.clauses[0].flyProgress === 1);
  assert.ok(draft.clauses[4].flyProgress === 0);

  const signStart = computeCreationPhaseState(0.66);
  const signMid = computeCreationPhaseState(0.71);
  const signEnd = computeCreationPhaseState(0.76);
  assert.equal(signStart.stage, 'signing');
  assert.ok(signStart.signatureProgress < signMid.signatureProgress);
  assert.ok(signMid.signatureProgress < signEnd.signatureProgress);

  const exec = computeCreationPhaseState(0.83);
  assert.equal(exec.stage, 'executed');
  assert.equal(exec.signatureProgress, 1);
  assert.ok(exec.sealOpacity > 0.5);

  const disp = computeCreationPhaseState(0.95);
  assert.equal(disp.stage, 'dispatching');
  assert.ok(disp.docOffsetY > 0);
});

test('Interstellar and LegalEagle sources avoid inline JSX geometries, useFrame clones, and leak-prone undisposed resources', () => {
  const interstellarSrc = fs.readFileSync(
    path.join(ROOT, 'src/pages/demo3d/worlds/Interstellar.jsx'),
    'utf8'
  );
  const legalSrc = fs.readFileSync(
    path.join(ROOT, 'src/pages/demo3d/worlds/LegalEagle.jsx'),
    'utf8'
  );

  // No inline new THREE.SphereGeometry inside JSX args
  assert.equal(interstellarSrc.includes('args={[new THREE.SphereGeometry'), false);

  // Verify no .clone() calls exist inside useFrame body of Interstellar.jsx
  const useFrameBlocks = interstellarSrc.split('useFrame(').slice(1);
  for (const block of useFrameBlocks) {
    const body = block.slice(0, 6000);
    // Only check up to closing of useFrame (heuristic: stop at "return (")
    const runtimeBody = body.split('return (')[0];
    assert.equal(runtimeBody.includes('.clone()'), false);
  }

  // Disposal present in both worlds
  assert.equal(interstellarSrc.includes('.dispose()'), true);
  assert.equal(legalSrc.includes('.dispose()'), true);
});
