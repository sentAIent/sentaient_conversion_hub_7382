import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  AVATAR_FACIAL_EXPRESSIONS,
  applyFacialExpressionToGlbMesh,
  normalizeExpressionId,
} from '@/lib/avatar-expressions';
import {
  HEAD_ANATOMICAL_LIMITS,
  LIMB_ANATOMICAL_LIMITS,
  applyAnatomicalArmPose,
  applyAnatomicalHeadPose,
  applyAnatomicalLegPose,
  captureLimbRestPoses,
  measureHeadAnatomicalState,
  measureLimbAnatomicalState,
  measureLimbCollisionClearance,
  pickLimbFromNdc,
  resolveAvatarHeadRig,
  resolveAvatarLimbChains,
  restoreHeadRestPose,
  restoreLimbRestPoses,
  solveHeadDragPose,
  solveLimbDragTarget,
  type LimbChainId,
  type ResolvedLimbChain,
} from '@/lib/avatar-limb-drag';
import {
  HEAD_ANATOMICAL_LIMITS as WIDGET_HEAD_ANATOMICAL_LIMITS,
  LIMB_ANATOMICAL_LIMITS as WIDGET_LIMB_ANATOMICAL_LIMITS,
  applyAnatomicalHeadPose as widgetApplyAnatomicalHeadPose,
  applyAnatomicalLegPose as widgetApplyAnatomicalLegPose,
  measureHeadAnatomicalState as widgetMeasureHeadAnatomicalState,
  measureLimbAnatomicalState as widgetMeasureLimbAnatomicalState,
  measureLimbCollisionClearance as widgetMeasureLimbCollisionClearance,
  pickLimbFromNdc as widgetPickLimbFromNdc,
  resolveAvatarHeadRig as widgetResolveAvatarHeadRig,
  resolveAvatarLimbChains as widgetResolveAvatarLimbChains,
  solveHeadDragPose as widgetSolveHeadDragPose,
  solveLimbDragTarget as widgetSolveLimbDragTarget,
} from '../../../src/services/mayaAvatarControls.js';
import { GLB_TARGET_ARM_DOWN_RAD, relaxGlbArmsToSides } from '@/lib/avatar-pose-utils';

async function loadRealGlb(relPath: string): Promise<THREE.Object3D> {
  const g = globalThis as Record<string, any>;
  if (!g.self) g.self = g;
  if (!g.createImageBitmap) g.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
  if (!g.Image) {
    g.Image = class {
      height = 0;
      onload?: () => void;
      set src(_v: string) {
        setTimeout(() => {
          this.height = 1;
          this.onload?.();
        }, 0);
      }
    };
  }
  await MeshoptDecoder.ready;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const absPath = path.resolve(process.cwd(), relPath);
  const buf = fs.readFileSync(absPath);
  const ab = Uint8Array.from(buf).buffer;
  const gltf = await new Promise<any>((resolve, reject) => loader.parse(ab, '', resolve, reject));
  return gltf.scene;
}

describe('Avatar Facial Expressions & Right-Click Limb Dragging', () => {
  beforeAll(async () => {
    await MeshoptDecoder.ready;
  });

  it('exposes all 12 distinct emoji facial expressions and normalizes IDs safely', () => {
    expect(AVATAR_FACIAL_EXPRESSIONS).toHaveLength(12);
    const ids = new Set(AVATAR_FACIAL_EXPRESSIONS.map((e) => e.id));
    const emojis = new Set(AVATAR_FACIAL_EXPRESSIONS.map((e) => e.emoji));
    expect(ids.size).toBe(12);
    expect(emojis.size).toBe(12);

    for (const expected of [
      'neutral',
      'happy',
      'laughing',
      'surprised',
      'thinking',
      'empathetic',
      'sad',
      'angry',
      'wink',
      'kiss',
      'disgusted',
      'playful',
    ]) {
      expect(ids.has(expected as any)).toBe(true);
    }

    expect(normalizeExpressionId('talking')).toBe('neutral');
    expect(normalizeExpressionId('WINK')).toBe('wink');
    expect(normalizeExpressionId('unknown_mood')).toBe('neutral');
  });

  it('engages and clears morph targets across all expressions on real Rocketbox GLB (CEO)', async () => {
    const root = await loadRealGlb('public/avatars/enterprise/business-male-ceo.glb');
    const morphMeshes: THREE.Mesh[] = [];
    root.traverse((o: any) => {
      if (o.isMesh && o.morphTargetDictionary && o.morphTargetInfluences) {
        morphMeshes.push(o);
      }
    });
    expect(morphMeshes.length).toBeGreaterThan(0);

    const primaryMesh = morphMeshes.find((m) => m.morphTargetDictionary?.AK_25_JawOpen !== undefined)!;
    expect(primaryMesh).toBeTruthy();
    const dict = primaryMesh.morphTargetDictionary!;
    const inf = primaryMesh.morphTargetInfluences!;

    const applyFor = (emotion: string) => {
      applyFacialExpressionToGlbMesh(primaryMesh, emotion, {
        isSpeaking: false,
        talkValue: 0,
        blinkVal: 0,
        smileStrength: 0.3,
        lerpAlpha: 1,
      });
    };

    applyFor('angry');
    expect(inf[dict.AK_01_BrowDownLeft]).toBeGreaterThan(0.7);
    expect(inf[dict.AK_30_MouthFrownLeft]).toBeGreaterThan(0.4);

    applyFor('wink');
    expect(inf[dict.AK_10_EyeBlinkRight]).toBe(1);
    expect(inf[dict.AK_09_EyeBlinkLeft]).toBe(0);
    expect(inf[dict.AK_01_BrowDownLeft]).toBe(0);

    applyFor('kiss');
    expect(inf[dict.AK_38_MouthPucker]).toBeGreaterThan(0.75);

    applyFor('disgusted');
    expect(inf[dict.AK_50_NoseSneerLeft]).toBeGreaterThan(0.7);
    expect(inf[dict.AK_38_MouthPucker]).toBe(0);

    applyFor('playful');
    expect(inf[dict.AK_52_TongueOut]).toBeGreaterThan(0.75);
    expect(inf[dict.AK_10_EyeBlinkRight]).toBe(1);

    applyFor('happy');
    expect(inf[dict.AK_44_MouthSmileLeft]).toBeGreaterThan(0.45);
    expect(inf[dict.AK_52_TongueOut]).toBe(0);

    applyFor('sad');
    expect(inf[dict.AK_30_MouthFrownLeft]).toBeGreaterThan(0.6);

    applyFor('surprised');
    expect(inf[dict.AK_21_EyeWideLeft]).toBeGreaterThan(0.6);
    expect(inf[dict.AK_25_JawOpen]).toBeGreaterThan(0.4);

    applyFor('neutral');
    expect(inf[dict.AK_21_EyeWideLeft]).toBe(0);
    expect(inf[dict.AK_30_MouthFrownLeft]).toBe(0);
    expect(inf[dict.AK_01_BrowDownLeft]).toBe(0);
  });

  it('engages and clears h_expressions.* morph targets across expressions on real VALID GLB (Victoria)', async () => {
    const root = await loadRealGlb('public/avatars/enterprise/business-female-01.glb');
    const headMesh = root.getObjectByName('H_DDS_HighRes') as THREE.Mesh;
    const tongueTeethMesh = root.getObjectByName('h_TeethDown') as THREE.Mesh;
    expect(headMesh?.morphTargetDictionary).toBeTruthy();
    expect(tongueTeethMesh?.morphTargetDictionary).toBeTruthy();
    const dict = headMesh.morphTargetDictionary!;
    const inf = headMesh.morphTargetInfluences!;
    const tDict = tongueTeethMesh.morphTargetDictionary!;
    const tInf = tongueTeethMesh.morphTargetInfluences!;

    const applyFor = (emotion: string) => {
      for (const m of [headMesh, tongueTeethMesh]) {
        applyFacialExpressionToGlbMesh(m, emotion, {
          isSpeaking: false,
          talkValue: 0,
          blinkVal: 0,
          smileStrength: 0.3,
          lerpAlpha: 1,
        });
      }
    };

    applyFor('angry');
    expect(inf[dict['h_expressions.RbrowDown_h']]).toBeGreaterThan(0.75);

    applyFor('kiss');
    expect(inf[dict['h_expressions.Kiss_h']]).toBeGreaterThan(0.8);
    expect(inf[dict['h_expressions.RbrowDown_h']]).toBe(0);

    applyFor('disgusted');
    expect(inf[dict['h_expressions.Rdisgust_h']]).toBeGreaterThan(0.75);

    applyFor('wink');
    expect(inf[dict['h_expressions.ReyeClose_h']]).toBe(1);
    expect(inf[dict['h_expressions.LeyeClose_h']]).toBe(0);

    applyFor('laughing');
    expect(inf[dict['h_expressions.RsmileOpen_h']]).toBeGreaterThan(0.65);

    applyFor('sad');
    expect(inf[dict['h_expressions.Rsad_h']]).toBeGreaterThan(0.6);

    applyFor('playful');
    expect(tInf[tDict['OutMiddle_tg_h']]).toBeGreaterThan(0.75);
    expect(inf[dict['h_expressions.RsmileOpen_h']]).toBeGreaterThan(0.35);
    expect(inf[dict['h_expressions.ReyeClose_h']]).toBe(1);

    applyFor('neutral');
    expect(tInf[tDict['OutMiddle_tg_h']]).toBe(0);
    expect(inf[dict['h_expressions.Rsad_h']]).toBe(0);
    expect(inf[dict['h_expressions.Rdisgust_h']]).toBe(0);
  });

  it('resolves all 4 arm/leg chains, picks by screen NDC, drags toward target, and restores rest pose on Rocketbox & VALID GLBs', async () => {
    for (const rel of [
      'public/avatars/enterprise/business-male-ceo.glb',
      'public/avatars/enterprise/business-female-01.glb',
    ]) {
      const root = await loadRealGlb(rel);
      relaxGlbArmsToSides(root, GLB_TARGET_ARM_DOWN_RAD);
      root.updateMatrixWorld(true);

      const chains = resolveAvatarLimbChains(root);
      expect(Object.keys(chains).sort()).toEqual(['leftArm', 'leftLeg', 'rightArm', 'rightLeg']);
      const restPoses = captureLimbRestPoses(chains);

      const cam = new THREE.PerspectiveCamera(36, 1, 0.1, 20);
      cam.position.set(0, 1.0, 3.0);
      cam.lookAt(0, 0.9, 0);
      cam.updateMatrixWorld();

      // Test rightArm dragging toward a forward/upward target
      const rArm = chains.rightArm!;
      const handWorld = new THREE.Vector3();
      rArm.end.getWorldPosition(handWorld);
      const handNdc = handWorld.clone().project(cam);

      const pickedArm = pickLimbFromNdc(chains, cam, handNdc.x, handNdc.y, 0.25);
      expect(pickedArm?.chainId).toBe('rightArm');
      expect(pickedArm?.part).toBe('lower');

      const armTarget = handWorld.clone().add(new THREE.Vector3(-0.22, 0.35, 0.28));
      const distBeforeArm = handWorld.distanceTo(armTarget);
      expect(solveLimbDragTarget(rArm, armTarget, 'lower', 6)).toBe(true);
      const handAfter = new THREE.Vector3();
      rArm.end.getWorldPosition(handAfter);
      expect(handAfter.distanceTo(armTarget)).toBeLessThan(distBeforeArm * 0.65);

      // Test leftLeg dragging outward/forward
      const lLeg = chains.leftLeg!;
      const footWorld = new THREE.Vector3();
      lLeg.end.getWorldPosition(footWorld);
      const footNdc = footWorld.clone().project(cam);
      const pickedLeg = pickLimbFromNdc(chains, cam, footNdc.x, footNdc.y, 0.25);
      expect(pickedLeg?.chainId).toBe('leftLeg');

      const legTarget = footWorld.clone().add(new THREE.Vector3(0.24, 0.22, 0.24));
      const distBeforeLeg = footWorld.distanceTo(legTarget);
      expect(solveLimbDragTarget(lLeg, legTarget, 'lower', 6)).toBe(true);
      const footAfter = new THREE.Vector3();
      lLeg.end.getWorldPosition(footAfter);
      expect(footAfter.distanceTo(legTarget)).toBeLessThan(distBeforeLeg * 0.65);

      // Verify exact pose reset
      restoreLimbRestPoses(chains, restPoses);
      expect(rArm.upper.quaternion.equals(restPoses.rightArm!.upper)).toBe(true);
      expect(rArm.lower.quaternion.equals(restPoses.rightArm!.lower)).toBe(true);
      expect(lLeg.upper.quaternion.equals(restPoses.leftLeg!.upper)).toBe(true);
      expect(lLeg.lower.quaternion.equals(restPoses.leftLeg!.lower)).toBe(true);
    }
  });

  it('enforces strict anatomical joint limits and zero accumulated twist across Rocketbox, VALID, Mixamo, and VRM rigs', async () => {
    function buildSyntheticVrmRig() {
      const root = new THREE.Group();
      const hips = new THREE.Object3D();
      root.add(hips);
      const mkChain = (x: number, isLeg: boolean) => {
        const upper = new THREE.Object3D();
        upper.position.set(x, isLeg ? 0.9 : 1.4, 0);
        hips.add(upper);
        const lower = new THREE.Object3D();
        lower.position.set(0, isLeg ? -0.42 : -0.28, 0);
        upper.add(lower);
        const end = new THREE.Object3D();
        end.position.set(0, isLeg ? -0.42 : -0.26, 0);
        lower.add(end);
        return { upper, lower, end };
      };
      const bones: Record<string, THREE.Object3D> = {};
      const la = mkChain(0.18, false);
      bones.leftUpperArm = la.upper;
      bones.leftLowerArm = la.lower;
      bones.leftHand = la.end;
      const ra = mkChain(-0.18, false);
      bones.rightUpperArm = ra.upper;
      bones.rightLowerArm = ra.lower;
      bones.rightHand = ra.end;
      const ll = mkChain(0.1, true);
      bones.leftUpperLeg = ll.upper;
      bones.leftLowerLeg = ll.lower;
      bones.leftFoot = ll.end;
      const rl = mkChain(-0.1, true);
      bones.rightUpperLeg = rl.upper;
      bones.rightLowerLeg = rl.lower;
      bones.rightFoot = rl.end;
      root.updateMatrixWorld(true);
      return {
        scene: root,
        humanoid: { getNormalizedBoneNode: (n: string) => bones[n] || null },
      };
    }

    const assertAnatomical = (chain: ResolvedLimbChain, isLeg: boolean) => {
      const state = measureLimbAnatomicalState(chain)!;
      expect(state).toBeTruthy();
      expect(Number.isFinite(chain.upper.quaternion.x)).toBe(true);
      expect(Number.isFinite(chain.lower.quaternion.x)).toBe(true);
      expect(state.withinAnatomicalLimits).toBe(true);
      expect(state.coneViolationDeg).toBeLessThanOrEqual(2.0);
      expect(Math.abs(state.lowerSideBendDeltaDeg)).toBeLessThanOrEqual(2.5);
      expect(Math.abs(state.lowerAxialTwistDeg)).toBeLessThanOrEqual(2.5);
      if (isLeg) {
        expect(state.lowerFlexionDeg).toBeGreaterThanOrEqual(-1.5);
        expect(state.lowerFlexionDeg).toBeLessThanOrEqual(132.0);
        expect(Math.abs(state.upperAxialTwistDeg)).toBeLessThanOrEqual(14.0);
        expect(state.upperFlexionDeg).toBeGreaterThanOrEqual(-24.5);
        expect(state.upperFlexionDeg).toBeLessThanOrEqual(107.5);
        expect(state.upperAbductionDeg).toBeGreaterThanOrEqual(-14.5);
        expect(state.upperAbductionDeg).toBeLessThanOrEqual(47.5);
      } else {
        expect(state.lowerFlexionDeg).toBeGreaterThanOrEqual(-1.5);
        expect(state.lowerFlexionDeg).toBeLessThanOrEqual(147.0);
        expect(Math.abs(state.upperAxialTwistDeg)).toBeLessThanOrEqual(52.0);
      }
    };

    const rigs: Array<{ label: string; root: THREE.Object3D; vrm?: any }> = [
      { label: 'Rocketbox CEO', root: await loadRealGlb('public/avatars/enterprise/business-male-ceo.glb') },
      { label: 'VALID Victoria', root: await loadRealGlb('public/avatars/enterprise/business-female-01.glb') },
      { label: 'Mixamo CyberXbot', root: await loadRealGlb('public/avatars/cyber-xbot.glb') },
    ];
    const synthVrm = buildSyntheticVrmRig();
    rigs.push({ label: 'Synthetic VRM', root: synthVrm.scene, vrm: synthVrm });

    for (const rig of rigs) {
      if (!rig.vrm) {
        relaxGlbArmsToSides(rig.root, GLB_TARGET_ARM_DOWN_RAD);
      }
      rig.root.updateMatrixWorld(true);
      const chains = resolveAvatarLimbChains(rig.root, rig.vrm);
      expect(Object.keys(chains).sort(), rig.label).toEqual(['leftArm', 'leftLeg', 'rightArm', 'rightLeg']);
      const restPoses = captureLimbRestPoses(chains);

      for (const legId of ['leftLeg', 'rightLeg'] as LimbChainId[]) {
        const chain = chains[legId]!;
        const hipPos = new THREE.Vector3();
        chain.upper.getWorldPosition(hipPos);
        const inwardX = legId === 'leftLeg' ? -1.2 : 1.2;
        const outwardX = legId === 'leftLeg' ? 1.5 : -1.5;

        const extremeTargets = [
          hipPos.clone().add(new THREE.Vector3(0, -0.3, -1.2)), // Behind the back
          hipPos.clone().add(new THREE.Vector3(inwardX, -0.3, 0.05)), // Straight across opposite leg
          hipPos.clone().add(new THREE.Vector3(0, 1.6, 0.01)), // Straight overhead
          hipPos.clone().add(new THREE.Vector3(0, -0.75, 0.45)), // Pushing knee forward into hyperextension
          hipPos.clone().add(new THREE.Vector3(outwardX, -0.3, 0)), // Extreme sideways split
        ];

        // Plus 3 full 360-degree circular sweeps around the hip to test zero twist accumulation (holonomy)
        for (let step = 0; step < 72; step++) {
          const theta = (step / 24) * Math.PI * 2;
          extremeTargets.push(
            hipPos.clone().add(new THREE.Vector3(Math.cos(theta) * 0.7, Math.sin(theta) * 0.7 - 0.1, Math.sin(theta * 0.5) * 0.5))
          );
        }

        for (const target of extremeTargets) {
          solveLimbDragTarget(chain, target, 'lower', 5);
          assertAnatomical(chain, true);
          solveLimbDragTarget(chain, target, 'upper', 5);
          assertAnatomical(chain, true);
        }
      }

      for (const armId of ['leftArm', 'rightArm'] as LimbChainId[]) {
        const chain = chains[armId]!;
        const shoulderPos = new THREE.Vector3();
        chain.upper.getWorldPosition(shoulderPos);
        const acrossX = armId === 'leftArm' ? -1.0 : 1.0;

        const armTargets = [
          shoulderPos.clone().add(new THREE.Vector3(0, -0.2, -1.2)), // Straight behind back
          shoulderPos.clone().add(new THREE.Vector3(acrossX, -0.1, 0.3)), // Across chest
          shoulderPos.clone().add(new THREE.Vector3(0, 1.2, 0.1)), // Overhead
          shoulderPos.clone().add(new THREE.Vector3(0, -0.5, -0.6)), // Elbow hyperextension push
        ];
        for (let step = 0; step < 72; step++) {
          const theta = (step / 24) * Math.PI * 2;
          armTargets.push(
            shoulderPos.clone().add(new THREE.Vector3(Math.cos(theta) * 0.6, Math.sin(theta) * 0.6, Math.cos(theta * 2) * 0.4))
          );
        }

        for (const target of armTargets) {
          solveLimbDragTarget(chain, target, 'lower', 5);
          assertAnatomical(chain, false);
        }
      }

      restoreLimbRestPoses(chains, restPoses);
    }
  });

  it('applies non-twisting sitting GLB leg pose and maintains 1:1 Maya/Website anatomical IK parity', async () => {
    expect(WIDGET_LIMB_ANATOMICAL_LIMITS).toEqual(LIMB_ANATOMICAL_LIMITS);

    for (const rel of [
      'public/avatars/enterprise/business-male-ceo.glb',
      'public/avatars/enterprise/business-female-01.glb',
    ]) {
      const mayaRoot = await loadRealGlb(rel);
      const widgetRoot = await loadRealGlb(rel);
      relaxGlbArmsToSides(mayaRoot, GLB_TARGET_ARM_DOWN_RAD);
      relaxGlbArmsToSides(widgetRoot, GLB_TARGET_ARM_DOWN_RAD);

      const mayaChains = resolveAvatarLimbChains(mayaRoot);
      const widgetChains = widgetResolveAvatarLimbChains(widgetRoot) as Partial<
        Record<LimbChainId, ResolvedLimbChain>
      >;

      // Test sitting leg pose on GLB
      expect(
        applyAnatomicalLegPose(mayaChains.leftLeg, { flexionRad: 1.38, abductionRad: 0.12, kneeFlexionRad: 1.42 })
      ).toBe(true);
      expect(
        widgetApplyAnatomicalLegPose(widgetChains.leftLeg, { flexionRad: 1.38, abductionRad: 0.12, kneeFlexionRad: 1.42 })
      ).toBe(true);

      const mayaSitState = measureLimbAnatomicalState(mayaChains.leftLeg)!;
      const widgetSitState = widgetMeasureLimbAnatomicalState(widgetChains.leftLeg)!;
      expect(mayaSitState.withinAnatomicalLimits).toBe(true);
      expect(mayaSitState.upperFlexionDeg).toBeGreaterThan(72);
      expect(mayaSitState.lowerFlexionDeg).toBeGreaterThan(75);
      expect(Math.abs(mayaSitState.upperAxialTwistDeg)).toBeLessThan(2.0);
      expect(Math.abs(mayaSitState.lowerSideBendDeltaDeg)).toBeLessThan(2.0);
      expect(widgetSitState.upperFlexionDeg).toBeCloseTo(mayaSitState.upperFlexionDeg, 3);
      expect(widgetSitState.lowerFlexionDeg).toBeCloseTo(mayaSitState.lowerFlexionDeg, 3);

      // Test identical drag target outputs between Maya TS and Website JS
      const rHipPos = new THREE.Vector3();
      mayaChains.rightLeg!.upper.getWorldPosition(rHipPos);
      const dragTargets = [
        rHipPos.clone().add(new THREE.Vector3(-0.35, -0.45, 0.4)),
        rHipPos.clone().add(new THREE.Vector3(0.9, -0.3, -0.9)),
        rHipPos.clone().add(new THREE.Vector3(-0.15, 0.25, 0.5)),
      ];
      for (const target of dragTargets) {
        solveLimbDragTarget(mayaChains.rightLeg, target, 'lower', 5);
        widgetSolveLimbDragTarget(widgetChains.rightLeg, target, 'lower', 5);
        const mState = measureLimbAnatomicalState(mayaChains.rightLeg)!;
        const wState = widgetMeasureLimbAnatomicalState(widgetChains.rightLeg)!;
        expect(mState.withinAnatomicalLimits).toBe(true);
        expect(wState.withinAnatomicalLimits).toBe(true);
        expect(wState.upperFlexionDeg).toBeCloseTo(mState.upperFlexionDeg, 3);
        expect(wState.lowerFlexionDeg).toBeCloseTo(mState.lowerFlexionDeg, 3);
        expect(wState.upperAxialTwistDeg).toBeCloseTo(mState.upperAxialTwistDeg, 3);
      }
    }
  });

  it('supports anatomical head yaw & up/down pitch dragging with cervical clamping and exact rest reset across all rigs', async () => {
    function buildFullSyntheticVrmRig() {
      const root = new THREE.Group();
      const hips = new THREE.Object3D();
      hips.position.set(0, 0.9, 0);
      root.add(hips);
      const chest = new THREE.Object3D();
      chest.position.set(0, 0.45, 0);
      hips.add(chest);
      const neck = new THREE.Object3D();
      neck.position.set(0, 0.17, 0);
      chest.add(neck);
      const head = new THREE.Object3D();
      head.position.set(0, 0.08, 0);
      neck.add(head);

      const mkArm = (x: number) => {
        const upper = new THREE.Object3D();
        upper.position.set(x, 0.14, 0);
        chest.add(upper);
        const lower = new THREE.Object3D();
        lower.position.set(0, -0.28, 0);
        upper.add(lower);
        const end = new THREE.Object3D();
        end.position.set(0, -0.26, 0);
        lower.add(end);
        return { upper, lower, end };
      };
      const mkLeg = (x: number) => {
        const upper = new THREE.Object3D();
        upper.position.set(x, 0, 0);
        hips.add(upper);
        const lower = new THREE.Object3D();
        lower.position.set(0, -0.42, 0);
        upper.add(lower);
        const end = new THREE.Object3D();
        end.position.set(0, -0.42, 0);
        lower.add(end);
        return { upper, lower, end };
      };
      const la = mkArm(0.2);
      const ra = mkArm(-0.2);
      const ll = mkLeg(0.1);
      const rl = mkLeg(-0.1);
      const bones: Record<string, THREE.Object3D> = {
        hips,
        chest,
        neck,
        head,
        leftUpperArm: la.upper,
        leftLowerArm: la.lower,
        leftHand: la.end,
        rightUpperArm: ra.upper,
        rightLowerArm: ra.lower,
        rightHand: ra.end,
        leftUpperLeg: ll.upper,
        leftLowerLeg: ll.lower,
        leftFoot: ll.end,
        rightUpperLeg: rl.upper,
        rightLowerLeg: rl.lower,
        rightFoot: rl.end,
      };
      root.updateMatrixWorld(true);
      return {
        scene: root,
        humanoid: { getNormalizedBoneNode: (n: string) => bones[n] || null },
      };
    }

    const synthVrm = buildFullSyntheticVrmRig();
    const rigs: Array<{ label: string; root: THREE.Object3D; vrm?: any }> = [
      { label: 'Rocketbox CEO', root: await loadRealGlb('public/avatars/enterprise/business-male-ceo.glb') },
      { label: 'VALID Victoria', root: await loadRealGlb('public/avatars/enterprise/business-female-01.glb') },
      { label: 'Mixamo CyberXbot', root: await loadRealGlb('public/avatars/cyber-xbot.glb') },
      { label: 'Mixamo Michelle', root: await loadRealGlb('public/avatars/realistic-michelle.glb') },
      { label: 'Synthetic VRM', root: synthVrm.scene, vrm: synthVrm },
    ];

    const cam = new THREE.PerspectiveCamera(36, 1, 0.1, 20);
    cam.position.set(0, 1.35, 2.4);
    cam.lookAt(0, 1.35, 0);
    cam.updateMatrixWorld();

    for (const rig of rigs) {
      if (!rig.vrm) relaxGlbArmsToSides(rig.root, GLB_TARGET_ARM_DOWN_RAD);
      rig.root.updateMatrixWorld(true);

      const chains = resolveAvatarLimbChains(rig.root, rig.vrm);
      const headRig = resolveAvatarHeadRig(rig.root, rig.vrm, chains)!;
      expect(headRig, rig.label).toBeTruthy();

      const headPos = new THREE.Vector3();
      headRig.head.getWorldPosition(headPos);
      const headNdc = headPos.clone().add(new THREE.Vector3(0, headRig.headRadius * 0.6, 0)).project(cam);
      const picked = pickLimbFromNdc(chains, cam, headNdc.x, headNdc.y, 0.24, headRig);
      expect(picked?.chainId, rig.label).toBe('head');
      expect(picked?.part, rig.label).toBe('head');

      // Drag right -> positive yaw; drag up -> look up (negative pitch, world gaze +Y); drag down -> look down (+pitch, world gaze -Y)
      const neckRestSnapshot = headRig.neckRestQuat?.clone();
      solveHeadDragPose(headRig, 0, 0, 0.45, 0.35);
      const rightUpState = measureHeadAnatomicalState(headRig)!;
      expect(rightUpState.withinAnatomicalLimits, rig.label).toBe(true);
      expect(rightUpState.yawDeg, rig.label).toBeGreaterThan(25);
      expect(rightUpState.pitchDeg, rig.label).toBeLessThan(-15);
      if (headRig.neck && neckRestSnapshot) {
        expect(headRig.neck.quaternion.angleTo(neckRestSnapshot), rig.label).toBeGreaterThan(0.05);
      }

      solveHeadDragPose(headRig, 0, 0, -0.45, -0.4);
      const leftDownState = measureHeadAnatomicalState(headRig)!;
      expect(leftDownState.withinAnatomicalLimits, rig.label).toBe(true);
      expect(leftDownState.yawDeg, rig.label).toBeLessThan(-25);
      expect(leftDownState.pitchDeg, rig.label).toBeGreaterThan(15);

      // Extreme drags in all directions clamp strictly inside cervical ROM
      for (const [dx, dy] of [
        [6, 0],
        [-6, 0],
        [0, 6],
        [0, -6],
        [5, -5],
        [-5, 5],
      ]) {
        solveHeadDragPose(headRig, 0, 0, dx, dy);
        const ext = measureHeadAnatomicalState(headRig)!;
        expect(ext.withinAnatomicalLimits, `${rig.label} (${dx},${dy})`).toBe(true);
        expect(Math.abs(ext.yawDeg)).toBeLessThanOrEqual(
          THREE.MathUtils.radToDeg(HEAD_ANATOMICAL_LIMITS.maxYawRad) + 1.5
        );
        expect(ext.pitchDeg).toBeGreaterThanOrEqual(
          -(THREE.MathUtils.radToDeg(HEAD_ANATOMICAL_LIMITS.maxPitchUpRad) + 1.5)
        );
        expect(ext.pitchDeg).toBeLessThanOrEqual(ext.maxDownDegAtYaw + 1.5);
      }

      restoreHeadRestPose(headRig);
      const restored = measureHeadAnatomicalState(headRig)!;
      expect(Math.abs(restored.yawDeg)).toBeLessThan(0.1);
      expect(Math.abs(restored.pitchDeg)).toBeLessThan(0.1);
      expect(headRig.head.quaternion.angleTo(headRig.headRestQuat)).toBeLessThan(1e-5);
    }
  });

  it('prevents hands, arms, feet, and legs from passing through torso, head, opposite limbs, or floor across all rigs', async () => {
    const rigs: Array<{ label: string; root: THREE.Object3D }> = [
      { label: 'Rocketbox CEO', root: await loadRealGlb('public/avatars/enterprise/business-male-ceo.glb') },
      { label: 'VALID Victoria', root: await loadRealGlb('public/avatars/enterprise/business-female-01.glb') },
      { label: 'Mixamo CyberXbot', root: await loadRealGlb('public/avatars/cyber-xbot.glb') },
      { label: 'Mixamo Michelle', root: await loadRealGlb('public/avatars/realistic-michelle.glb') },
    ];

    for (const rig of rigs) {
      relaxGlbArmsToSides(rig.root, GLB_TARGET_ARM_DOWN_RAD);
      rig.root.updateMatrixWorld(true);
      const chains = resolveAvatarLimbChains(rig.root);
      const headRig = resolveAvatarHeadRig(rig.root, null, chains);
      const restPoses = captureLimbRestPoses(chains);
      const ctx = { root: rig.root, chains, headRig };

      // 1. Resting posture must have zero false self-collisions
      for (const id of ['leftArm', 'rightArm', 'leftLeg', 'rightLeg'] as LimbChainId[]) {
        const restClearance = measureLimbCollisionClearance(chains[id], ctx)!;
        expect(restClearance.maxPenetration, `${rig.label} rest ${id}`).toBeLessThanOrEqual(0.002);
        expect(restClearance.floorPenetration, `${rig.label} rest floor ${id}`).toBeLessThanOrEqual(0.002);
        expect(restClearance.isCollisionFree, `${rig.label} rest free ${id}`).toBe(true);
      }

      const lShoulder = new THREE.Vector3();
      const rShoulder = new THREE.Vector3();
      const lHip = new THREE.Vector3();
      const rHip = new THREE.Vector3();
      const headPos = new THREE.Vector3();
      chains.leftArm!.upper.getWorldPosition(lShoulder);
      chains.rightArm!.upper.getWorldPosition(rShoulder);
      chains.leftLeg!.upper.getWorldPosition(lHip);
      chains.rightLeg!.upper.getWorldPosition(rHip);
      headRig!.head.getWorldPosition(headPos);
      const shoulderMid = lShoulder.clone().add(rShoulder).multiplyScalar(0.5);
      const hipMid = lHip.clone().add(rHip).multiplyScalar(0.5);
      const chestCenter = shoulderMid.clone().lerp(hipMid, 0.35);
      const abdomenCenter = shoulderMid.clone().lerp(hipMid, 0.7);
      const neckCenter = shoulderMid.clone().lerp(headPos, 0.5);

      // 2. Drag arms aggressively INTO chest, abdomen, pelvis, head, neck, opposite shoulder, and behind back
      for (const armId of ['leftArm', 'rightArm'] as LimbChainId[]) {
        const oppShoulder = armId === 'leftArm' ? rShoulder : lShoulder;
        const armAttackTargets = [
          chestCenter,
          abdomenCenter,
          hipMid,
          neckCenter,
          headPos,
          headPos.clone().add(new THREE.Vector3(0, 0.08, 0.02)),
          oppShoulder,
          chestCenter.clone().add(new THREE.Vector3(0, 0, -0.15)),
        ];
        for (let step = 0; step < 36; step++) {
          const theta = (step / 12) * Math.PI * 2;
          armAttackTargets.push(
            chestCenter.clone().add(new THREE.Vector3(Math.cos(theta) * 0.25, Math.sin(theta) * 0.35, Math.sin(theta * 0.5) * 0.25))
          );
        }

        for (const target of armAttackTargets) {
          solveLimbDragTarget(chains[armId], target, 'lower', 5, ctx);
          const col = measureLimbCollisionClearance(chains[armId], ctx)!;
          const anat = measureLimbAnatomicalState(chains[armId])!;
          expect(anat.withinAnatomicalLimits, `${rig.label} ${armId} limits`).toBe(true);
          expect(col.maxPenetration, `${rig.label} ${armId} vs ${col.worstColliderId}`).toBeLessThanOrEqual(0.003);
          expect(col.floorPenetration, `${rig.label} ${armId} floor`).toBeLessThanOrEqual(0.003);
        }
        restoreLimbRestPoses(chains, restPoses);
      }

      // 3. Drag legs aggressively through opposite leg, up into abdomen/pelvis, and underground
      for (const legId of ['leftLeg', 'rightLeg'] as LimbChainId[]) {
        const oppChain = chains[legId === 'leftLeg' ? 'rightLeg' : 'leftLeg']!;
        const oppKnee = new THREE.Vector3();
        const oppFoot = new THREE.Vector3();
        oppChain.lower.getWorldPosition(oppKnee);
        oppChain.end.getWorldPosition(oppFoot);

        const legAttackTargets = [
          oppKnee,
          oppFoot,
          oppKnee.clone().add(new THREE.Vector3(legId === 'leftLeg' ? -0.35 : 0.35, 0.1, 0.05)),
          hipMid.clone().add(new THREE.Vector3(0, 0.15, 0)),
          abdomenCenter,
          chestCenter,
          new THREE.Vector3(0, -1.2, 0.1),
        ];

        for (const target of legAttackTargets) {
          solveLimbDragTarget(chains[legId], target, 'lower', 5, ctx);
          const col = measureLimbCollisionClearance(chains[legId], ctx)!;
          const anat = measureLimbAnatomicalState(chains[legId])!;
          expect(anat.withinAnatomicalLimits, `${rig.label} ${legId} limits`).toBe(true);
          expect(col.maxPenetration, `${rig.label} ${legId} vs ${col.worstColliderId}`).toBeLessThanOrEqual(0.003);
          expect(col.floorPenetration, `${rig.label} ${legId} floor`).toBeLessThanOrEqual(0.003);
        }
        restoreLimbRestPoses(chains, restPoses);
      }

      // 4. Simultaneous leg-to-leg and arm-to-arm collision guard
      const oppFoot = new THREE.Vector3();
      chains.leftLeg!.end.getWorldPosition(oppFoot);
      applyAnatomicalLegPose(chains.leftLeg, { flexionRad: 0.75, abductionRad: 0.05, kneeFlexionRad: 0.3 }, ctx);
      const lKneeNow = new THREE.Vector3();
      chains.leftLeg!.lower.getWorldPosition(lKneeNow);
      solveLimbDragTarget(chains.rightLeg, lKneeNow, 'lower', 5, ctx);
      const rLegVsLLeg = measureLimbCollisionClearance(chains.rightLeg, ctx)!;
      expect(rLegVsLLeg.maxPenetration, `${rig.label} rightLeg vs posed leftLeg`).toBeLessThanOrEqual(0.003);
      restoreLimbRestPoses(chains, restPoses);

      // 5. Choreographed arm gestures stay collision-free & anatomically valid
      for (const gesturePose of [
        { flexionRad: 0.72, abductionRad: 1.32, axialTwistRad: 0.45, elbowFlexionRad: 1.48 },
        { flexionRad: 0.92, abductionRad: -0.14, axialTwistRad: -0.35, elbowFlexionRad: 1.95 },
        { flexionRad: 0.12, abductionRad: 0.56, axialTwistRad: 0.35, elbowFlexionRad: 1.42 },
        { flexionRad: 0.65, abductionRad: -0.2, axialTwistRad: -0.3, elbowFlexionRad: 1.55 },
      ]) {
        applyAnatomicalArmPose(chains.rightArm, gesturePose, ctx);
        const col = measureLimbCollisionClearance(chains.rightArm, ctx)!;
        const anat = measureLimbAnatomicalState(chains.rightArm)!;
        expect(anat.withinAnatomicalLimits, `${rig.label} gesture arm limits`).toBe(true);
        expect(col.maxPenetration, `${rig.label} gesture vs ${col.worstColliderId}`).toBeLessThanOrEqual(0.003);
      }
      restoreLimbRestPoses(chains, restPoses);
    }
  });

  it('maintains 1:1 Maya TypeScript and Website JavaScript head rotation and self-collision parity', async () => {
    expect(WIDGET_HEAD_ANATOMICAL_LIMITS).toEqual(HEAD_ANATOMICAL_LIMITS);
    const cam = new THREE.PerspectiveCamera(36, 1, 0.1, 20);
    cam.position.set(0, 1.35, 2.4);
    cam.lookAt(0, 1.35, 0);
    cam.updateMatrixWorld();

    for (const rel of [
      'public/avatars/enterprise/business-male-ceo.glb',
      'public/avatars/enterprise/business-female-01.glb',
    ]) {
      const mayaRoot = await loadRealGlb(rel);
      const widgetRoot = await loadRealGlb(rel);
      relaxGlbArmsToSides(mayaRoot, GLB_TARGET_ARM_DOWN_RAD);
      relaxGlbArmsToSides(widgetRoot, GLB_TARGET_ARM_DOWN_RAD);

      const mChains = resolveAvatarLimbChains(mayaRoot);
      const wChains = widgetResolveAvatarLimbChains(widgetRoot) as Partial<Record<LimbChainId, ResolvedLimbChain>>;
      const mHead = resolveAvatarHeadRig(mayaRoot, null, mChains)!;
      const wHead = widgetResolveAvatarHeadRig(widgetRoot, null, wChains)!;

      // Head pick + solve parity
      const headPos = new THREE.Vector3();
      mHead.head.getWorldPosition(headPos);
      const hNdc = headPos.clone().add(new THREE.Vector3(0, mHead.headRadius * 0.5, 0)).project(cam);
      const mPick = pickLimbFromNdc(mChains, cam, hNdc.x, hNdc.y, 0.24, mHead);
      const wPick = (widgetPickLimbFromNdc as any)(wChains, cam, hNdc.x, hNdc.y, 0.24, wHead);
      expect(mPick?.chainId).toBe('head');
      expect(wPick?.chainId).toBe('head');

      solveHeadDragPose(mHead, 0, 0, 0.5, 0.4);
      widgetSolveHeadDragPose(wHead, 0, 0, 0.5, 0.4);
      const mHeadState = measureHeadAnatomicalState(mHead)!;
      const wHeadState = widgetMeasureHeadAnatomicalState(wHead)!;
      expect(wHeadState.yawDeg).toBeCloseTo(mHeadState.yawDeg, 3);
      expect(wHeadState.pitchDeg).toBeCloseTo(mHeadState.pitchDeg, 3);
      expect(wHeadState.rollDeg).toBeCloseTo(mHeadState.rollDeg, 3);

      applyAnatomicalHeadPose(mHead, { yawRad: -0.6, pitchRad: 0.4 });
      widgetApplyAnatomicalHeadPose(wHead, { yawRad: -0.6, pitchRad: 0.4 });
      expect(widgetMeasureHeadAnatomicalState(wHead)!.yawDeg).toBeCloseTo(measureHeadAnatomicalState(mHead)!.yawDeg, 3);

      // Adversarial chest penetration target parity
      const chestTarget = new THREE.Vector3(0, 1.25, 0);
      const mCtx = { root: mayaRoot, chains: mChains, headRig: mHead };
      const wCtx = { root: widgetRoot, chains: wChains, headRig: wHead };
      solveLimbDragTarget(mChains.rightArm, chestTarget, 'lower', 5, mCtx);
      (widgetSolveLimbDragTarget as any)(wChains.rightArm, chestTarget, 'lower', 5, wCtx);
      const mCol = measureLimbCollisionClearance(mChains.rightArm, mCtx)!;
      const wCol = widgetMeasureLimbCollisionClearance(wChains.rightArm, wCtx)!;
      expect(mCol.maxPenetration).toBeLessThanOrEqual(0.003);
      expect(wCol.maxPenetration).toBeLessThanOrEqual(0.003);
      expect(widgetMeasureLimbAnatomicalState(wChains.rightArm)!.upperFlexionDeg).toBeCloseTo(
        measureLimbAnatomicalState(mChains.rightArm)!.upperFlexionDeg,
        3
      );
      expect(widgetMeasureLimbAnatomicalState(wChains.rightArm)!.lowerFlexionDeg).toBeCloseTo(
        measureLimbAnatomicalState(mChains.rightArm)!.lowerFlexionDeg,
        3
      );
    }
  });
});
