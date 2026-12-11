import * as THREE from 'three';
import { findNormalizedBone } from './avatar-pose-utils';

export type LimbChainId = 'leftArm' | 'rightArm' | 'leftLeg' | 'rightLeg';
export type AvatarDragTargetId = LimbChainId | 'head';

export const LIMB_DISPLAY_LABELS: Record<LimbChainId, string> = {
  leftArm: 'Left Arm',
  rightArm: 'Right Arm',
  leftLeg: 'Left Leg',
  rightLeg: 'Right Leg',
};

export const HEAD_DISPLAY_LABEL = 'Head';

export interface HeadPoseAngles {
  yawRad: number;
  pitchRad: number;
  rollRad?: number;
}

export interface HeadAnatomicalState {
  yawDeg: number;
  pitchDeg: number;
  rollDeg: number;
  maxDownDegAtYaw: number;
  withinAnatomicalLimits: boolean;
}

export interface ResolvedHeadRig {
  head: THREE.Object3D;
  neck: THREE.Object3D | null;
  anchor: THREE.Object3D;
  headRestQuat: THREE.Quaternion;
  neckRestQuat: THREE.Quaternion | null;
  headRestInAnchor: THREE.Quaternion;
  anchorLeft: THREE.Vector3;
  anchorUp: THREE.Vector3;
  anchorForward: THREE.Vector3;
  headRadius: number;
  currentPose: { yawRad: number; pitchRad: number; rollRad: number };
}

export interface AvatarCollisionCapsule {
  id: string;
  kind: 'torso' | 'pelvis' | 'neck' | 'head' | 'limb';
  chainId?: LimbChainId;
  a: THREE.Vector3;
  b: THREE.Vector3;
  radius: number;
}

export interface AvatarBodyColliders {
  basis: { worldLeft: THREE.Vector3; worldUp: THREE.Vector3; worldForward: THREE.Vector3 };
  torsoCapsules: AvatarCollisionCapsule[];
  headCapsules: AvatarCollisionCapsule[];
  limbCapsules: Partial<Record<LimbChainId, AvatarCollisionCapsule[]>>;
  floorY: number;
  scales: {
    torsoHeight: number;
    shoulderSpan: number;
    hipSpan: number;
  };
}

export interface LimbCollisionContext {
  root?: THREE.Object3D | null;
  chains?: Partial<Record<LimbChainId, ResolvedLimbChain>>;
  headRig?: ResolvedHeadRig | null;
  vrm?: any;
}

export interface LimbCollisionReport {
  maxPenetration: number;
  floorPenetration: number;
  worstNormal: THREE.Vector3;
  worstSegment: 'upper' | 'lower' | 'distal';
  worstColliderId: string | null;
  isCollisionFree: boolean;
}

export interface LimbRestFrame {
  isLeg: boolean;
  isLeft: boolean;
  upperRestQuat: THREE.Quaternion;
  lowerRestQuat: THREE.Quaternion;
  parentLeft: THREE.Vector3;
  parentUp: THREE.Vector3;
  parentForward: THREE.Vector3;
  upperRestDirInParent: THREE.Vector3;
  lowerRestDirInUpper: THREE.Vector3;
  restLowerFlexionRad: number;
  restLowerSideBendRad: number;
  upperLength: number;
  lowerLength: number;
}

export interface ResolvedLimbChain {
  id: LimbChainId;
  label: string;
  upper: THREE.Object3D;
  lower: THREE.Object3D;
  end: THREE.Object3D;
  rest?: LimbRestFrame;
}

export interface LimbAnatomicalState {
  upperFlexionDeg: number;
  upperAbductionDeg: number;
  upperAxialTwistDeg: number;
  coneViolationDeg: number;
  lowerFlexionDeg: number;
  lowerSideBendDeg: number;
  lowerSideBendDeltaDeg: number;
  lowerAxialTwistDeg: number;
  withinAnatomicalLimits: boolean;
}

const DEG = Math.PI / 180;

export const LIMB_ANATOMICAL_LIMITS = {
  leg: {
    maxFlexionRad: 95 * DEG,
    maxExtensionRad: 18 * DEG,
    maxAbductionRad: 38 * DEG,
    maxAdductionRad: 4 * DEG,
    maxInternalTwistRad: 2 * DEG,
    maxExternalTwistRad: 6 * DEG,
    minKneeFlexionRad: 0,
    maxKneeFlexionRad: 118 * DEG,
  },
  arm: {
    maxFlexionRad: 160 * DEG,
    maxExtensionRad: 45 * DEG,
    maxAbductionRad: 160 * DEG,
    maxAdductionRad: 22 * DEG,
    maxForwardAdductionRad: 42 * DEG,
    maxInternalTwistRad: 45 * DEG,
    maxExternalTwistRad: 50 * DEG,
    minElbowFlexionRad: 0,
    maxElbowFlexionRad: 145 * DEG,
  },
} as const;

export const HEAD_ANATOMICAL_LIMITS = {
  maxYawRad: 65 * DEG,
  maxPitchUpRad: 42 * DEG,
  maxPitchDownRad: 38 * DEG,
  maxPitchDownAtMaxYawRad: 28 * DEG,
  maxRollRad: 22 * DEG,
  neckYawShare: 0.35,
  neckPitchShare: 0.35,
  neckRollShare: 0.4,
} as const;

export type LimbRestPoseMap = Partial<
  Record<LimbChainId, { upper: THREE.Quaternion; lower: THREE.Quaternion }>
>;

export interface LimbPickResult {
  chainId: AvatarDragTargetId;
  part: 'upper' | 'lower' | 'head';
  anchorWorldPos: THREE.Vector3;
  distance: number;
}

const GLB_CHAIN_DEFS: Array<{
  id: LimbChainId;
  upper: string[];
  lower: string[];
  end: string[];
}> = [
  {
    id: 'leftArm',
    upper: ['Bip01 L UpperArm', 'Bip01_L_UpperArm', 'mixamorig:LeftArm', 'mixamorigLeftArm', 'LeftArm'],
    lower: ['Bip01 L Forearm', 'Bip01_L_Forearm', 'mixamorig:LeftForeArm', 'mixamorigLeftForeArm', 'LeftForeArm'],
    end: ['Bip01 L Hand', 'Bip01_L_Hand', 'mixamorig:LeftHand', 'mixamorigLeftHand', 'LeftHand'],
  },
  {
    id: 'rightArm',
    upper: ['Bip01 R UpperArm', 'Bip01_R_UpperArm', 'mixamorig:RightArm', 'mixamorigRightArm', 'RightArm'],
    lower: ['Bip01 R Forearm', 'Bip01_R_Forearm', 'mixamorig:RightForeArm', 'mixamorigRightForeArm', 'RightForeArm'],
    end: ['Bip01 R Hand', 'Bip01_R_Hand', 'mixamorig:RightHand', 'mixamorigRightHand', 'RightHand'],
  },
  {
    id: 'leftLeg',
    upper: ['Bip01 L Thigh', 'Bip01_L_Thigh', 'mixamorig:LeftUpLeg', 'mixamorigLeftUpLeg', 'LeftUpLeg'],
    lower: ['Bip01 L Calf', 'Bip01_L_Calf', 'mixamorig:LeftLeg', 'mixamorigLeftLeg', 'LeftLeg'],
    end: ['Bip01 L Foot', 'Bip01_L_Foot', 'mixamorig:LeftFoot', 'mixamorigLeftFoot', 'LeftFoot'],
  },
  {
    id: 'rightLeg',
    upper: ['Bip01 R Thigh', 'Bip01_R_Thigh', 'mixamorig:RightUpLeg', 'mixamorigRightUpLeg', 'RightUpLeg'],
    lower: ['Bip01 R Calf', 'Bip01_R_Calf', 'mixamorig:RightLeg', 'mixamorigRightLeg', 'RightLeg'],
    end: ['Bip01 R Foot', 'Bip01_R_Foot', 'mixamorig:RightFoot', 'mixamorigRightFoot', 'RightFoot'],
  },
];

const VRM_CHAIN_DEFS: Array<{
  id: LimbChainId;
  upper: string;
  lower: string;
  end: string;
}> = [
  { id: 'leftArm', upper: 'leftUpperArm', lower: 'leftLowerArm', end: 'leftHand' },
  { id: 'rightArm', upper: 'rightUpperArm', lower: 'rightLowerArm', end: 'rightHand' },
  { id: 'leftLeg', upper: 'leftUpperLeg', lower: 'leftLowerLeg', end: 'leftFoot' },
  { id: 'rightLeg', upper: 'rightUpperLeg', lower: 'rightLowerLeg', end: 'rightFoot' },
];

/**
 * Computes character left/up/forward axes in world space from resolved chains.
 */
function computeCharacterWorldBasis(
  chains: Partial<Record<LimbChainId, ResolvedLimbChain>>
): { worldLeft: THREE.Vector3; worldUp: THREE.Vector3; worldForward: THREE.Vector3 } {
  const worldUp = new THREE.Vector3(0, 1, 0);
  const worldLeft = new THREE.Vector3(1, 0, 0);

  const leftRef = chains.leftLeg?.upper || chains.leftArm?.upper;
  const rightRef = chains.rightLeg?.upper || chains.rightArm?.upper;
  if (leftRef && rightRef) {
    const pL = new THREE.Vector3();
    const pR = new THREE.Vector3();
    leftRef.getWorldPosition(pL);
    rightRef.getWorldPosition(pR);
    const diff = pL.sub(pR);
    diff.addScaledVector(worldUp, -diff.dot(worldUp));
    if (diff.lengthSq() > 1e-6) {
      worldLeft.copy(diff.normalize());
    }
  }

  const worldForward = new THREE.Vector3().crossVectors(worldLeft, worldUp);
  if (worldForward.lengthSq() < 1e-6) {
    worldForward.set(0, 0, 1);
  } else {
    worldForward.normalize();
  }

  return { worldLeft, worldUp, worldForward };
}

function buildLimbRestFrame(
  chain: ResolvedLimbChain,
  basis: { worldLeft: THREE.Vector3; worldUp: THREE.Vector3; worldForward: THREE.Vector3 }
): LimbRestFrame | undefined {
  if (!chain.upper.parent) return undefined;
  chain.upper.updateMatrixWorld(true);

  const parentWorldQ = new THREE.Quaternion();
  const upperWorldQ = new THREE.Quaternion();
  chain.upper.parent.getWorldQuaternion(parentWorldQ);
  chain.upper.getWorldQuaternion(upperWorldQ);

  const invParentQ = parentWorldQ.clone().invert();
  const invUpperQ = upperWorldQ.clone().invert();

  const wUpper = new THREE.Vector3();
  const wLower = new THREE.Vector3();
  const wEnd = new THREE.Vector3();
  chain.upper.getWorldPosition(wUpper);
  chain.lower.getWorldPosition(wLower);
  chain.end.getWorldPosition(wEnd);

  const upperDelta = wLower.clone().sub(wUpper);
  const lowerDelta = wEnd.clone().sub(wLower);
  const upperLength = Math.max(1e-4, upperDelta.length());
  const lowerLength = Math.max(1e-4, lowerDelta.length());

  const upperRestDirWorld = upperDelta.divideScalar(upperLength);
  const lowerRestDirWorld = lowerDelta.divideScalar(lowerLength);

  const isLeg = chain.id === 'leftLeg' || chain.id === 'rightLeg';
  const isLeft = chain.id === 'leftLeg' || chain.id === 'leftArm';

  const rawFlexDir = isLeg ? basis.worldForward.clone().negate() : basis.worldForward.clone();
  rawFlexDir.addScaledVector(upperRestDirWorld, -rawFlexDir.dot(upperRestDirWorld));
  if (rawFlexDir.lengthSq() < 1e-8) {
    rawFlexDir.crossVectors(basis.worldLeft, upperRestDirWorld);
  }
  rawFlexDir.normalize();

  const restHingeAxisWorld = new THREE.Vector3().crossVectors(upperRestDirWorld, rawFlexDir);
  if (restHingeAxisWorld.lengthSq() < 1e-8) {
    restHingeAxisWorld.copy(basis.worldLeft);
  } else {
    restHingeAxisWorld.normalize();
  }

  const restLowerFlexionRad = Math.atan2(
    lowerRestDirWorld.dot(rawFlexDir),
    lowerRestDirWorld.dot(upperRestDirWorld)
  );
  const restLowerSideBendRad = Math.asin(
    THREE.MathUtils.clamp(lowerRestDirWorld.dot(restHingeAxisWorld), -1, 1)
  );

  return {
    isLeg,
    isLeft,
    upperRestQuat: chain.upper.quaternion.clone(),
    lowerRestQuat: chain.lower.quaternion.clone(),
    parentLeft: basis.worldLeft.clone().applyQuaternion(invParentQ).normalize(),
    parentUp: basis.worldUp.clone().applyQuaternion(invParentQ).normalize(),
    parentForward: basis.worldForward.clone().applyQuaternion(invParentQ).normalize(),
    upperRestDirInParent: upperRestDirWorld.clone().applyQuaternion(invParentQ).normalize(),
    lowerRestDirInUpper: lowerRestDirWorld.clone().applyQuaternion(invUpperQ).normalize(),
    restLowerFlexionRad,
    restLowerSideBendRad,
    upperLength,
    lowerLength,
  };
}

function attachLimbRestFrames(
  result: Partial<Record<LimbChainId, ResolvedLimbChain>>,
  root?: THREE.Object3D | null
): void {
  root?.updateMatrixWorld(true);
  const basis = computeCharacterWorldBasis(result);
  (Object.keys(result) as LimbChainId[]).forEach((id) => {
    const c = result[id];
    if (!c) return;
    c.rest = buildLimbRestFrame(c, basis);
  });
}

function ensureLimbRestFrame(chain: ResolvedLimbChain): LimbRestFrame | undefined {
  if (chain.rest) return chain.rest;
  const basis = {
    worldLeft: new THREE.Vector3(1, 0, 0),
    worldUp: new THREE.Vector3(0, 1, 0),
    worldForward: new THREE.Vector3(0, 0, 1),
  };
  chain.rest = buildLimbRestFrame(chain, basis);
  return chain.rest;
}

/**
 * Resolves draggable 2-bone arm & leg chains across VRM, Rocketbox, VALID, and Mixamo rigs.
 */
export function resolveAvatarLimbChains(
  root: THREE.Object3D | null | undefined,
  vrm?: any
): Partial<Record<LimbChainId, ResolvedLimbChain>> {
  const result: Partial<Record<LimbChainId, ResolvedLimbChain>> = {};

  if (vrm?.humanoid) {
    for (const def of VRM_CHAIN_DEFS) {
      const upper = vrm.humanoid.getNormalizedBoneNode(def.upper);
      const lower = vrm.humanoid.getNormalizedBoneNode(def.lower);
      const end = vrm.humanoid.getNormalizedBoneNode(def.end);
      if (upper && lower && end) {
        result[def.id] = {
          id: def.id,
          label: LIMB_DISPLAY_LABELS[def.id],
          upper,
          lower,
          end,
        };
      }
    }
    if (Object.keys(result).length > 0) {
      attachLimbRestFrames(result, root || vrm.scene);
      return result;
    }
  }

  if (!root) return result;
  for (const def of GLB_CHAIN_DEFS) {
    const upper = findNormalizedBone(root, def.upper);
    const lower = findNormalizedBone(root, def.lower);
    const end = findNormalizedBone(root, def.end);
    if (upper && lower && end) {
      result[def.id] = {
        id: def.id,
        label: LIMB_DISPLAY_LABELS[def.id],
        upper,
        lower,
        end,
      };
    }
  }
  attachLimbRestFrames(result, root);
  return result;
}

export function captureLimbRestPoses(
  chains: Partial<Record<LimbChainId, ResolvedLimbChain>>
): LimbRestPoseMap {
  const snapshot: LimbRestPoseMap = {};
  (Object.keys(chains) as LimbChainId[]).forEach((id) => {
    const c = chains[id];
    if (!c) return;
    snapshot[id] = {
      upper: c.upper.quaternion.clone(),
      lower: c.lower.quaternion.clone(),
    };
  });
  return snapshot;
}

export function restoreLimbRestPoses(
  chains: Partial<Record<LimbChainId, ResolvedLimbChain>>,
  restPoses: LimbRestPoseMap
): void {
  let rootObj: THREE.Object3D | null = null;
  for (const id of Object.keys(chains) as LimbChainId[]) {
    const c = chains[id];
    const pose = restPoses[id];
    if (!c || !pose) continue;
    c.upper.quaternion.copy(pose.upper);
    c.lower.quaternion.copy(pose.lower);
    c.upper.updateMatrixWorld(true);
    let p: THREE.Object3D | null = c.upper;
    while (p?.parent) p = p.parent;
    rootObj = p;
  }
  rootObj?.updateMatrixWorld(true);
}

function pointToSegmentDistance2D(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): { dist: number; t: number } {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) {
    return { dist: Math.hypot(px - ax, py - ay), t: 0 };
  }
  const t = THREE.MathUtils.clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
  const cx = ax + dx * t;
  const cy = ay + dy * t;
  return { dist: Math.hypot(px - cx, py - cy), t };
}

/**
 * Picks the nearest arm or leg segment in normalized device coordinates ([-1, 1]).
 */
export function pickLimbFromNdc(
  chains: Partial<Record<LimbChainId, ResolvedLimbChain>>,
  camera: THREE.Camera | null | undefined,
  ndcX: number,
  ndcY: number,
  maxNdcDist: number = 0.22,
  headRig?: ResolvedHeadRig | null
): LimbPickResult | null {
  if (!camera) return null;
  camera.updateMatrixWorld();

  let best: LimbPickResult | null = null;
  const wUpper = new THREE.Vector3();
  const wLower = new THREE.Vector3();
  const wEnd = new THREE.Vector3();
  const pUpper = new THREE.Vector3();
  const pLower = new THREE.Vector3();
  const pEnd = new THREE.Vector3();

  for (const id of Object.keys(chains) as LimbChainId[]) {
    const chain = chains[id];
    if (!chain) continue;

    chain.upper.updateMatrixWorld(true);
    chain.upper.getWorldPosition(wUpper);
    chain.lower.getWorldPosition(wLower);
    chain.end.getWorldPosition(wEnd);

    pUpper.copy(wUpper).project(camera);
    pLower.copy(wLower).project(camera);
    pEnd.copy(wEnd).project(camera);

    const upperVisible = pUpper.z >= -1 && pUpper.z <= 1;
    const lowerVisible = pLower.z >= -1 && pLower.z <= 1;
    const endVisible = pEnd.z >= -1 && pEnd.z <= 1;

    if (lowerVisible && endVisible) {
      const seg = pointToSegmentDistance2D(ndcX, ndcY, pLower.x, pLower.y, pEnd.x, pEnd.y);
      const weightedDist = seg.dist * 0.9;
      if (weightedDist <= maxNdcDist && (!best || weightedDist < best.distance)) {
        best = {
          chainId: id,
          part: 'lower',
          anchorWorldPos: wLower.clone().lerp(wEnd, seg.t),
          distance: weightedDist,
        };
      }
    }

    if (upperVisible && lowerVisible) {
      const seg = pointToSegmentDistance2D(ndcX, ndcY, pUpper.x, pUpper.y, pLower.x, pLower.y);
      if (seg.dist <= maxNdcDist && (!best || seg.dist < best.distance)) {
        best = {
          chainId: id,
          part: 'upper',
          anchorWorldPos: wUpper.clone().lerp(wLower, seg.t),
          distance: seg.dist,
        };
      }
    }
  }

  if (headRig?.head) {
    headRig.head.updateMatrixWorld(true);
    headRig.anchor.updateMatrixWorld(true);
    const anchorQ = new THREE.Quaternion();
    headRig.anchor.getWorldQuaternion(anchorQ);
    const charUp = headRig.anchorUp.clone().applyQuaternion(anchorQ).normalize();
    const headBase = new THREE.Vector3();
    headRig.head.getWorldPosition(headBase);
    const headCrown = headBase.clone().addScaledVector(charUp, headRig.headRadius * 1.45);
    const pHeadBase = headBase.clone().project(camera);
    const pHeadCrown = headCrown.clone().project(camera);
    if (pHeadBase.z >= -1 && pHeadBase.z <= 1 && pHeadCrown.z >= -1 && pHeadCrown.z <= 1) {
      const seg = pointToSegmentDistance2D(ndcX, ndcY, pHeadBase.x, pHeadBase.y, pHeadCrown.x, pHeadCrown.y);
      const headNdcRadius = Math.max(0.05, Math.hypot(pHeadCrown.x - pHeadBase.x, pHeadCrown.y - pHeadBase.y) * 0.6);
      const effectiveDist = Math.max(0, seg.dist - headNdcRadius * 0.45) * 0.88;
      const headPickMax = Math.max(maxNdcDist, headNdcRadius * 1.35);
      if (seg.dist <= headPickMax && (!best || effectiveDist < best.distance)) {
        best = {
          chainId: 'head',
          part: 'head',
          anchorWorldPos: headBase.clone().lerp(headCrown, seg.t),
          distance: effectiveDist,
        };
      }
    }
  }

  return best;
}

function shortestArcQuaternion(
  fromUnit: THREE.Vector3,
  toUnit: THREE.Vector3,
  fallbackAxis: THREE.Vector3
): THREE.Quaternion {
  const dot = THREE.MathUtils.clamp(fromUnit.dot(toUnit), -1, 1);
  if (dot > 0.999999) {
    return new THREE.Quaternion();
  }
  if (dot < -0.999999) {
    const ortho = fallbackAxis.clone().addScaledVector(fromUnit, -fallbackAxis.dot(fromUnit));
    if (ortho.lengthSq() < 1e-8) {
      const alt = Math.abs(fromUnit.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
      ortho.copy(alt).addScaledVector(fromUnit, -alt.dot(fromUnit));
    }
    ortho.normalize();
    return new THREE.Quaternion().setFromAxisAngle(ortho, Math.PI);
  }
  const axis = new THREE.Vector3().crossVectors(fromUnit, toUnit).normalize();
  const angle = Math.acos(dot);
  return new THREE.Quaternion().setFromAxisAngle(axis, angle);
}

function computeEllipticalConeMaxTheta(cFwd: number, cOut: number, isLeg: boolean): number {
  const horizLen = Math.hypot(cFwd, cOut);
  const limits = isLeg ? LIMB_ANATOMICAL_LIMITS.leg : LIMB_ANATOMICAL_LIMITS.arm;
  if (horizLen < 1e-6) {
    return limits.maxFlexionRad;
  }
  const phi = Math.atan2(cOut, cFwd);
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const ax = cosPhi >= 0 ? limits.maxFlexionRad : limits.maxExtensionRad;
  let ay: number;
  if (sinPhi >= 0) {
    ay = limits.maxAbductionRad;
  } else if (isLeg) {
    ay = limits.maxAdductionRad;
  } else {
    const fwdBlend = THREE.MathUtils.clamp(cosPhi / 0.65, 0, 1);
    ay = THREE.MathUtils.lerp(
      LIMB_ANATOMICAL_LIMITS.arm.maxAdductionRad,
      LIMB_ANATOMICAL_LIMITS.arm.maxForwardAdductionRad,
      fwdBlend
    );
  }
  const invSq = Math.hypot(cosPhi / Math.max(1e-4, ax), sinPhi / Math.max(1e-4, ay));
  return invSq > 1e-6 ? Math.min(Math.PI * 0.99, 1 / invSq) : 0;
}

function clampDirectionToEllipticalCone(
  dirUnit: THREE.Vector3,
  charDown: THREE.Vector3,
  charForward: THREE.Vector3,
  charOutward: THREE.Vector3,
  isLeg: boolean
): THREE.Vector3 {
  const cDown = dirUnit.dot(charDown);
  const cFwd = dirUnit.dot(charForward);
  const cOut = dirUnit.dot(charOutward);
  const theta = Math.acos(THREE.MathUtils.clamp(cDown, -1, 1));
  const horizLen = Math.hypot(cFwd, cOut);

  if (horizLen < 1e-6) {
    if (cDown >= 0) return charDown.clone();
    // Straight overhead: swing forward along sagittal plane rather than backward
    const maxF = isLeg ? LIMB_ANATOMICAL_LIMITS.leg.maxFlexionRad : LIMB_ANATOMICAL_LIMITS.arm.maxFlexionRad;
    return charDown
      .clone()
      .multiplyScalar(Math.cos(maxF))
      .addScaledVector(charForward, Math.sin(maxF))
      .normalize();
  }

  const phi = Math.atan2(cOut, cFwd);
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const thetaMax = computeEllipticalConeMaxTheta(cFwd, cOut, isLeg);
  const clampedTheta = Math.min(theta, thetaMax);

  const tangent = charForward.clone().multiplyScalar(cosPhi).addScaledVector(charOutward, sinPhi).normalize();
  return charDown
    .clone()
    .multiplyScalar(Math.cos(clampedTheta))
    .addScaledVector(tangent, Math.sin(clampedTheta))
    .normalize();
}

function getLowerFlexRange(isLeg: boolean): { min: number; max: number } {
  return isLeg
    ? { min: LIMB_ANATOMICAL_LIMITS.leg.minKneeFlexionRad, max: LIMB_ANATOMICAL_LIMITS.leg.maxKneeFlexionRad }
    : { min: LIMB_ANATOMICAL_LIMITS.arm.minElbowFlexionRad, max: LIMB_ANATOMICAL_LIMITS.arm.maxElbowFlexionRad };
}

function buildZeroTwistAnatomicalSwing(
  upperRestDirWorld: THREE.Vector3,
  uDir: THREE.Vector3,
  charForward: THREE.Vector3,
  charUp: THREE.Vector3,
  charLeft: THREE.Vector3
): THREE.Quaternion {
  const qSwing = shortestArcQuaternion(upperRestDirWorld, uDir, charLeft);
  const landedFwd = charForward.clone().applyQuaternion(qSwing);
  landedFwd.addScaledVector(uDir, -landedFwd.dot(uDir));
  if (landedFwd.lengthSq() < 1e-8) {
    return qSwing;
  }
  landedFwd.normalize();

  const cFwd = uDir.dot(charForward);
  const baseRef =
    cFwd > 0
      ? charForward
          .clone()
          .multiplyScalar(Math.max(0.05, 1 - 0.7 * Math.max(0, cFwd - 0.3)))
          .addScaledVector(charUp, cFwd * 0.9)
      : charForward.clone();
  baseRef.addScaledVector(uDir, -baseRef.dot(uDir));
  if (baseRef.lengthSq() < 1e-8) {
    return qSwing;
  }
  baseRef.normalize();

  const qCounterRoll = shortestArcQuaternion(landedFwd, baseRef, uDir);
  return qCounterRoll.multiply(qSwing).normalize();
}

function applyUpperAndLowerAnatomicalPose(
  chain: ResolvedLimbChain,
  rest: LimbRestFrame,
  parentWorldQ: THREE.Quaternion,
  uDir: THREE.Vector3,
  axialTwistRad: number,
  lowerFlexionRad: number
): void {
  const invParentQ = parentWorldQ.clone().invert();
  const upperRestDirWorld = rest.upperRestDirInParent.clone().applyQuaternion(parentWorldQ).normalize();
  const charForward = rest.parentForward.clone().applyQuaternion(parentWorldQ).normalize();
  const charUp = rest.parentUp.clone().applyQuaternion(parentWorldQ).normalize();
  const charLeft = rest.parentLeft.clone().applyQuaternion(parentWorldQ).normalize();

  const qSwing = buildZeroTwistAnatomicalSwing(upperRestDirWorld, uDir, charForward, charUp, charLeft);
  const qTwist =
    Math.abs(axialTwistRad) > 1e-6
      ? new THREE.Quaternion().setFromAxisAngle(uDir, axialTwistRad)
      : new THREE.Quaternion();
  const qUpperDeltaWorld = qTwist.clone().multiply(qSwing).normalize();

  const localUpperDelta = invParentQ.clone().multiply(qUpperDeltaWorld).multiply(parentWorldQ);
  chain.upper.quaternion.copy(localUpperDelta).multiply(rest.upperRestQuat).normalize();
  chain.upper.updateMatrixWorld(true);

  const rawFlexDir = (rest.isLeg ? charForward.clone().negate() : charForward.clone()).applyQuaternion(qUpperDeltaWorld);
  rawFlexDir.addScaledVector(uDir, -rawFlexDir.dot(uDir));
  if (rawFlexDir.lengthSq() < 1e-8) {
    rawFlexDir.crossVectors(charLeft, uDir);
  }
  const flexDir = rawFlexDir.normalize();
  const hingeAxisWorld = new THREE.Vector3().crossVectors(uDir, flexDir);
  if (hingeAxisWorld.lengthSq() < 1e-8) {
    hingeAxisWorld.copy(charLeft);
  } else {
    hingeAxisWorld.normalize();
  }

  const range = getLowerFlexRange(rest.isLeg);
  const clampedFlexion = THREE.MathUtils.clamp(lowerFlexionRad, range.min, range.max);
  const deltaBend = clampedFlexion - rest.restLowerFlexionRad;

  const qHingeWorld =
    Math.abs(deltaBend) > 1e-6
      ? new THREE.Quaternion().setFromAxisAngle(hingeAxisWorld, deltaBend)
      : new THREE.Quaternion();

  const upperWorldQ = new THREE.Quaternion();
  chain.upper.getWorldQuaternion(upperWorldQ);
  const invUpperQ = upperWorldQ.clone().invert();
  const localLowerDelta = invUpperQ.multiply(qHingeWorld).multiply(upperWorldQ);
  chain.lower.quaternion.copy(localLowerDelta).multiply(rest.lowerRestQuat).normalize();
  chain.upper.updateMatrixWorld(true);
}

function getCollisionRadiiForChain(
  chainId: LimbChainId,
  scales: { torsoHeight: number; shoulderSpan: number; hipSpan: number }
): { upperR: number; lowerR: number; endR: number } {
  const isLeg = chainId === 'leftLeg' || chainId === 'rightLeg';
  const shoulderHalf = scales.shoulderSpan * 0.5;
  const hipHalf = scales.hipSpan * 0.5;
  if (isLeg) {
    const upperR = THREE.MathUtils.clamp(hipHalf * 0.58, 0.032, scales.torsoHeight * 0.14);
    return {
      upperR,
      lowerR: upperR * 0.76,
      endR: upperR * 0.62,
    };
  }
  const upperR = THREE.MathUtils.clamp(shoulderHalf * 0.22, 0.02, scales.torsoHeight * 0.085);
  return {
    upperR,
    lowerR: upperR * 0.8,
    endR: upperR * 0.68,
  };
}

function computeDistalSegmentEnd(
  chain: ResolvedLimbChain,
  wLower: THREE.Vector3,
  wEnd: THREE.Vector3,
  basis: { worldLeft: THREE.Vector3; worldUp: THREE.Vector3; worldForward: THREE.Vector3 }
): THREE.Vector3 {
  const L2 = Math.max(1e-4, wLower.distanceTo(wEnd));
  const isLeg = chain.id === 'leftLeg' || chain.id === 'rightLeg';
  if (isLeg) {
    return wEnd
      .clone()
      .addScaledVector(basis.worldForward, L2 * 0.22)
      .addScaledVector(basis.worldUp, -L2 * 0.08);
  }
  const lowerDir = wEnd.clone().sub(wLower).normalize();
  return wEnd.clone().addScaledVector(lowerDir, L2 * 0.34);
}

function closestPointOnSegment3D(
  p: THREE.Vector3,
  a: THREE.Vector3,
  b: THREE.Vector3
): THREE.Vector3 {
  const ab = b.clone().sub(a);
  const lenSq = ab.lengthSq();
  if (lenSq < 1e-10) return a.clone();
  const t = THREE.MathUtils.clamp(p.clone().sub(a).dot(ab) / lenSq, 0, 1);
  return a.clone().addScaledVector(ab, t);
}

function closestPointsBetweenSegments3D(
  p1: THREE.Vector3,
  q1: THREE.Vector3,
  p2: THREE.Vector3,
  q2: THREE.Vector3
): { c1: THREE.Vector3; c2: THREE.Vector3; distSq: number } {
  const d1 = q1.clone().sub(p1);
  const d2 = q2.clone().sub(p2);
  const r = p1.clone().sub(p2);
  const a = d1.dot(d1);
  const e = d2.dot(d2);
  const f = d2.dot(r);

  let s = 0;
  let t = 0;
  if (a <= 1e-10 && e <= 1e-10) {
    return { c1: p1.clone(), c2: p2.clone(), distSq: p1.distanceToSquared(p2) };
  }
  if (a <= 1e-10) {
    t = THREE.MathUtils.clamp(f / e, 0, 1);
  } else {
    const c = d1.dot(r);
    if (e <= 1e-10) {
      s = THREE.MathUtils.clamp(-c / a, 0, 1);
    } else {
      const b = d1.dot(d2);
      const denom = a * e - b * b;
      s = denom !== 0 ? THREE.MathUtils.clamp((b * f - c * e) / denom, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = THREE.MathUtils.clamp(-c / a, 0, 1);
      } else if (t > 1) {
        t = 1;
        s = THREE.MathUtils.clamp((b - c) / a, 0, 1);
      }
    }
  }
  const c1 = p1.clone().addScaledVector(d1, s);
  const c2 = p2.clone().addScaledVector(d2, t);
  return { c1, c2, distSq: c1.distanceToSquared(c2) };
}

function getRootAncestor(obj: THREE.Object3D | null | undefined): THREE.Object3D | null {
  if (!obj) return null;
  let cur: THREE.Object3D = obj;
  while (cur.parent && !cur.userData?.__isPhysicsRootBoundary) {
    if ((cur.parent as any).isScene) break;
    cur = cur.parent;
  }
  return cur;
}

function isDescendantOf(node: THREE.Object3D, ancestor: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = node.parent;
  while (cur) {
    if (cur === ancestor) return true;
    cur = cur.parent;
  }
  return false;
}

function resolveCollisionContext(
  chain: ResolvedLimbChain,
  explicitContext?: LimbCollisionContext
): { root: THREE.Object3D | null; chains: Partial<Record<LimbChainId, ResolvedLimbChain>>; headRig: ResolvedHeadRig | null } {
  const root = explicitContext?.root ?? getRootAncestor(chain.upper);
  if (explicitContext?.chains) {
    return {
      root,
      chains: explicitContext.chains,
      headRig: explicitContext.headRig ?? null,
    };
  }
  if (!root) {
    return {
      root: null,
      chains: { [chain.id]: chain },
      headRig: explicitContext?.headRig ?? null,
    };
  }
  const cache = root.userData?.__avatarPhysicsCache;
  if (cache && cache.chains?.[chain.id]?.upper === chain.upper) {
    return {
      root,
      chains: cache.chains,
      headRig: explicitContext?.headRig ?? cache.headRig ?? null,
    };
  }
  const resolvedChains = resolveAvatarLimbChains(root, explicitContext?.vrm);
  resolvedChains[chain.id] = chain;
  const resolvedHead = explicitContext?.headRig ?? resolveAvatarHeadRig(root, explicitContext?.vrm, resolvedChains);
  if (root.userData) {
    root.userData.__avatarPhysicsCache = { chains: resolvedChains, headRig: resolvedHead };
  }
  return {
    root,
    chains: resolvedChains,
    headRig: resolvedHead,
  };
}

/**
 * Resolves anatomically aligned Head + Neck bones across VRM, Rocketbox, VALID, Mixamo, and Robot rigs.
 */
export function resolveAvatarHeadRig(
  root: THREE.Object3D | null | undefined,
  vrm?: any,
  chains?: Partial<Record<LimbChainId, ResolvedLimbChain>>
): ResolvedHeadRig | null {
  let head: THREE.Object3D | null = null;
  let neck: THREE.Object3D | null = null;

  if (vrm?.humanoid) {
    head = vrm.humanoid.getNormalizedBoneNode('head') || null;
    neck = vrm.humanoid.getNormalizedBoneNode('neck') || null;
  }
  if (!head && root) {
    head =
      findNormalizedBone(root, ['Bip01 Head', 'Bip01_Head', 'mixamorig:Head', 'mixamorigHead', 'Head', 'Head_1']) ||
      null;
  }
  if (!neck && root) {
    neck =
      findNormalizedBone(root, ['Bip01 Neck', 'Bip01_Neck', 'mixamorig:Neck', 'mixamorigNeck', 'Neck']) || null;
  }
  if (!head || !head.parent) return null;

  if (neck && (neck === head || !neck.parent || !isDescendantOf(head, neck))) {
    neck = null;
  }

  const anchor = neck?.parent || head.parent;
  anchor.updateMatrixWorld(true);
  head.updateMatrixWorld(true);

  const effectiveChains = chains && Object.keys(chains).length > 0 ? chains : root ? resolveAvatarLimbChains(root, vrm) : {};
  const basis = computeCharacterWorldBasis(effectiveChains);

  const anchorWorldQ = new THREE.Quaternion();
  const headWorldQ = new THREE.Quaternion();
  anchor.getWorldQuaternion(anchorWorldQ);
  head.getWorldQuaternion(headWorldQ);
  const invAnchorQ = anchorWorldQ.clone().invert();

  let headRadius = 0.11;
  const lShoulder = effectiveChains.leftArm?.upper;
  const rShoulder = effectiveChains.rightArm?.upper;
  if (lShoulder && rShoulder) {
    const pL = new THREE.Vector3();
    const pR = new THREE.Vector3();
    lShoulder.getWorldPosition(pL);
    rShoulder.getWorldPosition(pR);
    const span = pL.distanceTo(pR);
    if (span > 0.05) {
      headRadius = THREE.MathUtils.clamp(span * 0.28, 0.075, 0.35);
    }
  } else if (neck) {
    const pNeck = new THREE.Vector3();
    const pHead = new THREE.Vector3();
    neck.getWorldPosition(pNeck);
    head.getWorldPosition(pHead);
    const nh = pNeck.distanceTo(pHead);
    if (nh > 0.02) headRadius = THREE.MathUtils.clamp(nh * 1.15, 0.075, 0.35);
  }

  return {
    head,
    neck,
    anchor,
    headRestQuat: head.quaternion.clone().normalize(),
    neckRestQuat: neck ? neck.quaternion.clone().normalize() : null,
    headRestInAnchor: invAnchorQ.clone().multiply(headWorldQ).normalize(),
    anchorLeft: basis.worldLeft.clone().applyQuaternion(invAnchorQ).normalize(),
    anchorUp: basis.worldUp.clone().applyQuaternion(invAnchorQ).normalize(),
    anchorForward: basis.worldForward.clone().applyQuaternion(invAnchorQ).normalize(),
    headRadius,
    currentPose: { yawRad: 0, pitchRad: 0, rollRad: 0 },
  };
}

/**
 * Clamps head yaw, pitch (coupled down-range at extreme yaw), and roll to human cervical ROM.
 */
export function clampHeadPoseAngles(pose: HeadPoseAngles): {
  yawRad: number;
  pitchRad: number;
  rollRad: number;
} {
  const yawRad = THREE.MathUtils.clamp(
    pose.yawRad || 0,
    -HEAD_ANATOMICAL_LIMITS.maxYawRad,
    HEAD_ANATOMICAL_LIMITS.maxYawRad
  );
  const yawRatio = Math.min(1, Math.abs(yawRad) / HEAD_ANATOMICAL_LIMITS.maxYawRad);
  const maxDown = THREE.MathUtils.lerp(
    HEAD_ANATOMICAL_LIMITS.maxPitchDownRad,
    HEAD_ANATOMICAL_LIMITS.maxPitchDownAtMaxYawRad,
    yawRatio
  );
  const pitchRad = THREE.MathUtils.clamp(
    pose.pitchRad || 0,
    -HEAD_ANATOMICAL_LIMITS.maxPitchUpRad,
    maxDown
  );
  const rollRad = THREE.MathUtils.clamp(
    pose.rollRad || 0,
    -HEAD_ANATOMICAL_LIMITS.maxRollRad,
    HEAD_ANATOMICAL_LIMITS.maxRollRad
  );
  return { yawRad, pitchRad, rollRad };
}

/**
 * Applies anatomically clamped head yaw, pitch (up/down), and roll distributed across neck & head.
 */
export function applyAnatomicalHeadPose(
  headRig: ResolvedHeadRig | null | undefined,
  pose: HeadPoseAngles
): { yawRad: number; pitchRad: number; rollRad: number } | null {
  if (!headRig || !headRig.head.parent || !headRig.anchor) return null;
  const clamped = clampHeadPoseAngles(pose);

  headRig.anchor.updateMatrixWorld(true);
  const anchorWorldQ = new THREE.Quaternion();
  headRig.anchor.getWorldQuaternion(anchorWorldQ);
  const invAnchorQ = anchorWorldQ.clone().invert();

  const charLeft = headRig.anchorLeft.clone().applyQuaternion(anchorWorldQ).normalize();
  const charUp = headRig.anchorUp.clone().applyQuaternion(anchorWorldQ).normalize();
  const charForward = headRig.anchorForward.clone().applyQuaternion(anchorWorldQ).normalize();

  const buildWorldYxz = (y: number, p: number, r: number) => {
    const qY = new THREE.Quaternion().setFromAxisAngle(charUp, y);
    const qP = new THREE.Quaternion().setFromAxisAngle(charLeft, p);
    const qR = new THREE.Quaternion().setFromAxisAngle(charForward, r);
    return qY.multiply(qP).multiply(qR).normalize();
  };

  if (headRig.neck && headRig.neckRestQuat && headRig.neck.parent === headRig.anchor) {
    const qNeckWorld = buildWorldYxz(
      clamped.yawRad * HEAD_ANATOMICAL_LIMITS.neckYawShare,
      clamped.pitchRad * HEAD_ANATOMICAL_LIMITS.neckPitchShare,
      clamped.rollRad * HEAD_ANATOMICAL_LIMITS.neckRollShare
    );
    const neckLocalDelta = invAnchorQ.clone().multiply(qNeckWorld).multiply(anchorWorldQ);
    headRig.neck.quaternion.copy(neckLocalDelta).multiply(headRig.neckRestQuat).normalize();
    headRig.neck.updateMatrixWorld(true);
  } else if (headRig.neck && headRig.neckRestQuat) {
    headRig.neck.quaternion.copy(headRig.neckRestQuat);
    headRig.neck.updateMatrixWorld(true);
  }

  const qTotalWorld = buildWorldYxz(clamped.yawRad, clamped.pitchRad, clamped.rollRad);
  const expectedRestWorld = anchorWorldQ.clone().multiply(headRig.headRestInAnchor).normalize();
  const desiredHeadWorld = qTotalWorld.multiply(expectedRestWorld).normalize();

  headRig.head.parent.updateMatrixWorld(true);
  const headParentWorldQ = new THREE.Quaternion();
  headRig.head.parent.getWorldQuaternion(headParentWorldQ);
  headRig.head.quaternion.copy(headParentWorldQ.invert().multiply(desiredHeadWorld)).normalize();
  headRig.head.updateMatrixWorld(true);

  headRig.currentPose = { ...clamped };
  return clamped;
}

/**
 * Maps pointer NDC drag deltas from a drag-start head pose into clamped yaw + look-up/down pitch.
 */
export function solveHeadDragPose(
  headRig: ResolvedHeadRig | null | undefined,
  startYawRad: number,
  startPitchRad: number,
  deltaNdcX: number,
  deltaNdcY: number,
  sensitivity: number = 1.85
): { yawRad: number; pitchRad: number; rollRad: number } | null {
  if (!headRig) return null;
  if (!Number.isFinite(deltaNdcX) || !Number.isFinite(deltaNdcY)) return null;
  const yawRad = startYawRad + deltaNdcX * sensitivity;
  const pitchRad = startPitchRad - deltaNdcY * (sensitivity * 0.85);
  return applyAnatomicalHeadPose(headRig, {
    yawRad,
    pitchRad,
    rollRad: (headRig.currentPose?.rollRad ?? 0) * 0.5,
  });
}

export function restoreHeadRestPose(headRig: ResolvedHeadRig | null | undefined): void {
  if (!headRig) return;
  if (headRig.neck && headRig.neckRestQuat) {
    headRig.neck.quaternion.copy(headRig.neckRestQuat);
    headRig.neck.updateMatrixWorld(true);
  }
  headRig.head.quaternion.copy(headRig.headRestQuat);
  headRig.head.updateMatrixWorld(true);
  headRig.currentPose = { yawRad: 0, pitchRad: 0, rollRad: 0 };
}

/**
 * Measures live world-space head yaw/pitch/roll relative to torso anchor and checks cervical limits.
 */
export function measureHeadAnatomicalState(
  headRig: ResolvedHeadRig | null | undefined
): HeadAnatomicalState | null {
  if (!headRig || !headRig.head || !headRig.anchor) return null;
  headRig.anchor.updateMatrixWorld(true);
  headRig.head.updateMatrixWorld(true);

  const anchorWorldQ = new THREE.Quaternion();
  const headWorldQ = new THREE.Quaternion();
  headRig.anchor.getWorldQuaternion(anchorWorldQ);
  headRig.head.getWorldQuaternion(headWorldQ);

  const charLeft = headRig.anchorLeft.clone().applyQuaternion(anchorWorldQ).normalize();
  const charUp = headRig.anchorUp.clone().applyQuaternion(anchorWorldQ).normalize();
  const charForward = headRig.anchorForward.clone().applyQuaternion(anchorWorldQ).normalize();

  const expectedRestWorld = anchorWorldQ.clone().multiply(headRig.headRestInAnchor).normalize();
  const qDeltaWorld = headWorldQ.clone().multiply(expectedRestWorld.invert()).normalize();

  const basisMat = new THREE.Matrix4().makeBasis(charLeft, charUp, charForward);
  const qBasis = new THREE.Quaternion().setFromRotationMatrix(basisMat);
  const qInBasis = qBasis.clone().invert().multiply(qDeltaWorld).multiply(qBasis).normalize();

  const euler = new THREE.Euler().setFromQuaternion(qInBasis, 'YXZ');
  const yawDeg = THREE.MathUtils.radToDeg(euler.y);
  const pitchDeg = THREE.MathUtils.radToDeg(euler.x);
  const rollDeg = THREE.MathUtils.radToDeg(euler.z);

  const maxYawDeg = THREE.MathUtils.radToDeg(HEAD_ANATOMICAL_LIMITS.maxYawRad);
  const yawRatio = Math.min(1, Math.abs(euler.y) / HEAD_ANATOMICAL_LIMITS.maxYawRad);
  const maxDownDegAtYaw = THREE.MathUtils.radToDeg(
    THREE.MathUtils.lerp(
      HEAD_ANATOMICAL_LIMITS.maxPitchDownRad,
      HEAD_ANATOMICAL_LIMITS.maxPitchDownAtMaxYawRad,
      yawRatio
    )
  );
  const maxUpDeg = THREE.MathUtils.radToDeg(HEAD_ANATOMICAL_LIMITS.maxPitchUpRad);
  const maxRollDeg = THREE.MathUtils.radToDeg(HEAD_ANATOMICAL_LIMITS.maxRollRad);

  const withinAnatomicalLimits =
    Math.abs(yawDeg) <= maxYawDeg + 1.5 &&
    pitchDeg >= -(maxUpDeg + 1.5) &&
    pitchDeg <= maxDownDegAtYaw + 1.5 &&
    Math.abs(rollDeg) <= maxRollDeg + 1.5;

  return {
    yawDeg,
    pitchDeg,
    rollDeg,
    maxDownDegAtYaw,
    withinAnatomicalLimits,
  };
}

/**
 * Builds proportional 3D anatomical collision capsules & floor plane for torso, pelvis, neck, head, and limbs.
 */
export function buildAvatarBodyColliders(
  root: THREE.Object3D | null | undefined,
  chains: Partial<Record<LimbChainId, ResolvedLimbChain>>,
  headRig?: ResolvedHeadRig | null,
  vrm?: any
): AvatarBodyColliders {
  root?.updateMatrixWorld(true);
  const basis = computeCharacterWorldBasis(chains);

  const pLShoulder = new THREE.Vector3();
  const pRShoulder = new THREE.Vector3();
  const pLHip = new THREE.Vector3();
  const pRHip = new THREE.Vector3();
  const pLFoot = new THREE.Vector3();
  const pRFoot = new THREE.Vector3();

  const hasShoulders = Boolean(chains.leftArm?.upper && chains.rightArm?.upper);
  const hasHips = Boolean(chains.leftLeg?.upper && chains.rightLeg?.upper);
  if (hasShoulders) {
    chains.leftArm!.upper.getWorldPosition(pLShoulder);
    chains.rightArm!.upper.getWorldPosition(pRShoulder);
  }
  if (hasHips) {
    chains.leftLeg!.upper.getWorldPosition(pLHip);
    chains.rightLeg!.upper.getWorldPosition(pRHip);
  }

  const hipMid = hasHips
    ? pLHip.clone().add(pRHip).multiplyScalar(0.5)
    : hasShoulders
    ? pLShoulder.clone().add(pRShoulder).multiplyScalar(0.5).addScaledVector(basis.worldUp, -0.5)
    : new THREE.Vector3(0, 0.9, 0);

  const shoulderMid = hasShoulders
    ? pLShoulder.clone().add(pRShoulder).multiplyScalar(0.5)
    : hipMid.clone().addScaledVector(basis.worldUp, 0.5);

  const torsoHeight = Math.max(0.28, shoulderMid.distanceTo(hipMid));
  const shoulderSpan = hasShoulders ? Math.max(0.14, pLShoulder.distanceTo(pRShoulder)) : torsoHeight * 0.56;
  const hipSpan = hasHips ? Math.max(0.11, pLHip.distanceTo(pRHip)) : torsoHeight * 0.34;
  const scales = { torsoHeight, shoulderSpan, hipSpan };

  const shoulderHalf = shoulderSpan * 0.5;
  const hipHalf = hipSpan * 0.5;
  const leftArmR = getCollisionRadiiForChain('leftArm', scales).upperR;
  const leftLegR = getCollisionRadiiForChain('leftLeg', scales).upperR;

  const spineRadius = THREE.MathUtils.clamp(
    Math.min(shoulderHalf - leftArmR - 0.015, torsoHeight * 0.24),
    torsoHeight * 0.09,
    torsoHeight * 0.24
  );
  const pelvisRadius = THREE.MathUtils.clamp(
    Math.min(hipHalf * 0.72, torsoHeight * 0.2),
    torsoHeight * 0.08,
    torsoHeight * 0.22
  );

  const chestLower = hipMid.clone().addScaledVector(basis.worldUp, torsoHeight * 0.22);
  const chestUpper = shoulderMid.clone().addScaledVector(basis.worldUp, -torsoHeight * 0.06);
  const chestFrontDepth = Math.min(spineRadius * 0.42, torsoHeight * 0.09);
  const chestBackDepth = Math.min(spineRadius * 0.32, torsoHeight * 0.07);

  const pelvisCenter = hipMid.clone().addScaledVector(basis.worldUp, torsoHeight * 0.07);
  const pelvisSideSpan = Math.max(0.02, hipHalf - pelvisRadius * 0.65);

  const torsoCapsules: AvatarCollisionCapsule[] = [
    {
      id: 'torso_core',
      kind: 'torso',
      a: chestLower.clone(),
      b: chestUpper.clone(),
      radius: spineRadius,
    },
    {
      id: 'torso_front',
      kind: 'torso',
      a: chestLower.clone().addScaledVector(basis.worldForward, chestFrontDepth),
      b: chestUpper.clone().addScaledVector(basis.worldForward, chestFrontDepth * 0.9),
      radius: spineRadius * 0.88,
    },
    {
      id: 'torso_back',
      kind: 'torso',
      a: chestLower.clone().addScaledVector(basis.worldForward, -chestBackDepth),
      b: chestUpper.clone().addScaledVector(basis.worldForward, -chestBackDepth * 0.9),
      radius: spineRadius * 0.85,
    },
    {
      id: 'pelvis',
      kind: 'pelvis',
      a: pelvisCenter.clone().addScaledVector(basis.worldLeft, -pelvisSideSpan),
      b: pelvisCenter.clone().addScaledVector(basis.worldLeft, pelvisSideSpan),
      radius: pelvisRadius,
    },
  ];

  const headCapsules: AvatarCollisionCapsule[] = [];
  const headObj =
    headRig?.head ||
    (vrm?.humanoid?.getNormalizedBoneNode?.('head') ??
      findNormalizedBone(root, ['Bip01 Head', 'Bip01_Head', 'mixamorig:Head', 'mixamorigHead', 'Head', 'Head_1']));
  const neckObj =
    headRig?.neck ||
    (vrm?.humanoid?.getNormalizedBoneNode?.('neck') ??
      findNormalizedBone(root, ['Bip01 Neck', 'Bip01_Neck', 'mixamorig:Neck', 'mixamorigNeck', 'Neck']));

  const headRadius = headRig?.headRadius ?? THREE.MathUtils.clamp(shoulderHalf * 0.56, torsoHeight * 0.14, torsoHeight * 0.24);
  const neckBase = neckObj ? new THREE.Vector3() : shoulderMid.clone().addScaledVector(basis.worldUp, torsoHeight * 0.06);
  if (neckObj) neckObj.getWorldPosition(neckBase);

  if (headObj) {
    const headBase = new THREE.Vector3();
    headObj.getWorldPosition(headBase);
    let headUp = basis.worldUp.clone();
    if (headRig) {
      headRig.anchor.updateMatrixWorld(true);
      const headWorldQ = new THREE.Quaternion();
      const anchorWorldQ = new THREE.Quaternion();
      headObj.getWorldQuaternion(headWorldQ);
      headRig.anchor.getWorldQuaternion(anchorWorldQ);
      const expectedRestWorld = anchorWorldQ.clone().multiply(headRig.headRestInAnchor).normalize();
      const qDelta = headWorldQ.clone().multiply(expectedRestWorld.invert()).normalize();
      headUp = basis.worldUp.clone().applyQuaternion(qDelta).normalize();
    }
    const neckR = THREE.MathUtils.clamp(headRadius * 0.52, torsoHeight * 0.06, headRadius * 0.65);
    headCapsules.push({
      id: 'neck',
      kind: 'neck',
      a: shoulderMid.clone().addScaledVector(basis.worldUp, torsoHeight * 0.03),
      b: headBase.clone(),
      radius: neckR,
    });
    headCapsules.push({
      id: 'head',
      kind: 'head',
      a: headBase.clone().addScaledVector(headUp, headRadius * 0.35),
      b: headBase.clone().addScaledVector(headUp, headRadius * 1.05),
      radius: headRadius,
    });
  }

  let floorY = hipMid.y - torsoHeight * 1.95;
  if (root?.userData && typeof root.userData.__avatarPhysicsFloorLocalY === 'number') {
    const pFloorLocal = new THREE.Vector3(0, root.userData.__avatarPhysicsFloorLocalY, 0);
    pFloorLocal.applyMatrix4(root.matrixWorld);
    floorY = pFloorLocal.y;
  } else {
    let minAnkleY = Infinity;
    let footSoleMargin = leftLegR * 1.1;
    if (chains.leftLeg?.end) {
      chains.leftLeg.end.getWorldPosition(pLFoot);
      minAnkleY = Math.min(minAnkleY, pLFoot.y);
      footSoleMargin = Math.max(footSoleMargin, (chains.leftLeg.rest?.lowerLength ?? torsoHeight * 0.8) * 0.14);
    }
    if (chains.rightLeg?.end) {
      chains.rightLeg.end.getWorldPosition(pRFoot);
      minAnkleY = Math.min(minAnkleY, pRFoot.y);
      footSoleMargin = Math.max(footSoleMargin, (chains.rightLeg.rest?.lowerLength ?? torsoHeight * 0.8) * 0.14);
    }
    if (Number.isFinite(minAnkleY)) {
      floorY = minAnkleY - footSoleMargin;
    }
    if (root?.userData) {
      const invRoot = root.matrixWorld.clone().invert();
      const localFloor = new THREE.Vector3(0, floorY, 0).applyMatrix4(invRoot);
      root.userData.__avatarPhysicsFloorLocalY = localFloor.y;
    }
  }

  const limbCapsules: Partial<Record<LimbChainId, AvatarCollisionCapsule[]>> = {};
  (Object.keys(chains) as LimbChainId[]).forEach((id) => {
    const c = chains[id];
    if (!c) return;
    c.upper.updateMatrixWorld(true);
    const wUpper = new THREE.Vector3();
    const wLower = new THREE.Vector3();
    const wEnd = new THREE.Vector3();
    c.upper.getWorldPosition(wUpper);
    c.lower.getWorldPosition(wLower);
    c.end.getWorldPosition(wEnd);
    const wTip = computeDistalSegmentEnd(c, wLower, wEnd, basis);
    const r = getCollisionRadiiForChain(id, scales);
    const upperStart = wUpper.clone().lerp(wLower, 0.36);

    limbCapsules[id] = [
      { id: `${id}_upper`, kind: 'limb', chainId: id, a: upperStart, b: wLower.clone(), radius: r.upperR },
      { id: `${id}_lower`, kind: 'limb', chainId: id, a: wLower.clone(), b: wEnd.clone(), radius: r.lowerR },
      { id: `${id}_distal`, kind: 'limb', chainId: id, a: wEnd.clone(), b: wTip, radius: r.endR },
    ];
  });

  return {
    basis,
    torsoCapsules,
    headCapsules,
    limbCapsules,
    floorY,
    scales,
  };
}

function measureLimbAgainstColliders(
  chain: ResolvedLimbChain,
  colliders: AvatarBodyColliders
): LimbCollisionReport {
  chain.upper.updateMatrixWorld(true);
  const wUpper = new THREE.Vector3();
  const wLower = new THREE.Vector3();
  const wEnd = new THREE.Vector3();
  chain.upper.getWorldPosition(wUpper);
  chain.lower.getWorldPosition(wLower);
  chain.end.getWorldPosition(wEnd);
  const wTip = computeDistalSegmentEnd(chain, wLower, wEnd, colliders.basis);
  const radii = getCollisionRadiiForChain(chain.id, colliders.scales);

  const isLeg = chain.id === 'leftLeg' || chain.id === 'rightLeg';
  const isLeft = chain.id === 'leftArm' || chain.id === 'leftLeg';
  const charOutward = isLeft ? colliders.basis.worldLeft : colliders.basis.worldLeft.clone().negate();

  const segments: Array<{
    name: 'upper' | 'lower' | 'distal';
    a: THREE.Vector3;
    b: THREE.Vector3;
    radius: number;
  }> = [
    { name: 'upper', a: wUpper.clone().lerp(wLower, 0.42), b: wLower.clone(), radius: radii.upperR },
    { name: 'lower', a: wLower.clone(), b: wEnd.clone(), radius: radii.lowerR },
    { name: 'distal', a: wEnd.clone(), b: wTip, radius: radii.endR },
  ];

  const targets: AvatarCollisionCapsule[] = [...colliders.torsoCapsules, ...colliders.headCapsules];
  (Object.keys(colliders.limbCapsules) as LimbChainId[]).forEach((otherId) => {
    if (otherId === chain.id) return;
    const caps = colliders.limbCapsules[otherId];
    if (caps) targets.push(...caps);
  });

  let maxPenetration = 0;
  let worstNormal = charOutward.clone().addScaledVector(colliders.basis.worldForward, 0.5).normalize();
  let worstSegment: 'upper' | 'lower' | 'distal' = 'lower';
  let worstColliderId: string | null = null;

  for (const seg of segments) {
    for (const cap of targets) {
      if (isLeg && seg.name === 'upper' && cap.id === 'pelvis') continue;
      if (!isLeg && seg.name === 'upper' && cap.id === 'neck') continue;
      const { c1, c2, distSq } = closestPointsBetweenSegments3D(seg.a, seg.b, cap.a, cap.b);
      const minSep = seg.radius + cap.radius;
      const dist = Math.sqrt(distSq);
      const pen = minSep - dist;
      if (pen > maxPenetration) {
        maxPenetration = pen;
        worstSegment = seg.name;
        worstColliderId = cap.id;
        if (dist > 1e-6) {
          worstNormal = c1.clone().sub(c2).divideScalar(dist);
        } else {
          worstNormal = charOutward.clone().addScaledVector(colliders.basis.worldForward, 0.6).normalize();
        }
      }
    }
  }

  let floorPenetration = 0;
  for (const seg of segments) {
    const minY = Math.min(seg.a.y, seg.b.y) - seg.radius * 0.5;
    const pen = colliders.floorY - minY;
    if (pen > floorPenetration) {
      floorPenetration = pen;
      if (pen > maxPenetration) {
        worstSegment = seg.name;
        worstColliderId = 'floor';
        worstNormal = colliders.basis.worldUp.clone();
      }
    }
  }

  const combinedPen = Math.max(maxPenetration, floorPenetration);
  return {
    maxPenetration,
    floorPenetration,
    worstNormal,
    worstSegment,
    worstColliderId,
    isCollisionFree: combinedPen <= 0.002,
  };
}

/**
 * Measures self-collision & floor clearance for a limb against the entire avatar body and opposite limbs.
 */
export function measureLimbCollisionClearance(
  chain: ResolvedLimbChain | null | undefined,
  collisionContext?: LimbCollisionContext
): LimbCollisionReport | null {
  if (!chain || !chain.upper.parent) return null;
  const ctx = resolveCollisionContext(chain, collisionContext);
  const colliders = buildAvatarBodyColliders(ctx.root, ctx.chains, ctx.headRig, collisionContext?.vrm);
  return measureLimbAgainstColliders(chain, colliders);
}

function projectTargetOutsideColliders(
  targetWorld: THREE.Vector3,
  chain: ResolvedLimbChain,
  colliders: AvatarBodyColliders
): THREE.Vector3 {
  const safe = targetWorld.clone();
  const isLeg = chain.id === 'leftLeg' || chain.id === 'rightLeg';
  const isLeft = chain.id === 'leftArm' || chain.id === 'leftLeg';
  const charOutward = isLeft ? colliders.basis.worldLeft : colliders.basis.worldLeft.clone().negate();
  const charForward = colliders.basis.worldForward;
  const charUp = colliders.basis.worldUp;
  const endR = getCollisionRadiiForChain(chain.id, colliders.scales).endR;

  const wEnd = new THREE.Vector3();
  chain.end.getWorldPosition(wEnd);
  const hipOrShoulder = new THREE.Vector3();
  chain.upper.getWorldPosition(hipOrShoulder);
  const endInFront = wEnd.clone().sub(hipOrShoulder).dot(charForward) >= -0.04;

  const activeCaps: AvatarCollisionCapsule[] = [...colliders.torsoCapsules, ...colliders.headCapsules];
  (Object.keys(colliders.limbCapsules) as LimbChainId[]).forEach((otherId) => {
    if (otherId === chain.id) return;
    const caps = colliders.limbCapsules[otherId];
    if (caps) activeCaps.push(...caps);
  });

  for (let pass = 0; pass < 4; pass++) {
    for (const cap of activeCaps) {
      const closest = closestPointOnSegment3D(safe, cap.a, cap.b);
      const minSep = cap.radius + endR + 0.008;
      const diff = safe.clone().sub(closest);
      const dist = diff.length();
      if (dist < minSep) {
        let normal =
          dist > 1e-6
            ? diff.divideScalar(dist)
            : charOutward.clone().addScaledVector(charForward, 0.7).normalize();
        if (
          !isLeg &&
          (cap.kind === 'torso' || cap.kind === 'pelvis') &&
          endInFront &&
          normal.dot(charForward) < -0.08
        ) {
          normal = normal
            .clone()
            .addScaledVector(charForward, 1.35 * Math.abs(normal.dot(charForward)) + 0.35)
            .addScaledVector(charOutward, 0.25)
            .normalize();
        }
        safe.copy(closest).addScaledVector(normal, minSep);
      }
    }
    const minWorldY = colliders.floorY + endR * 0.75;
    if (safe.y < minWorldY) {
      safe.addScaledVector(charUp, minWorldY - safe.y);
    }
  }
  return safe;
}

function getLimbCurrentPoseParams(
  chain: ResolvedLimbChain,
  _rest: LimbRestFrame
): { uDir: THREE.Vector3; axialTwistRad: number; lowerFlexionRad: number } | null {
  const state = measureLimbAnatomicalState(chain);
  if (!state) return null;
  chain.upper.updateMatrixWorld(true);
  const wUpper = new THREE.Vector3();
  const wLower = new THREE.Vector3();
  chain.upper.getWorldPosition(wUpper);
  chain.lower.getWorldPosition(wLower);
  const uDelta = wLower.clone().sub(wUpper);
  if (uDelta.lengthSq() < 1e-8) return null;
  return {
    uDir: uDelta.normalize(),
    axialTwistRad: state.upperAxialTwistDeg * DEG,
    lowerFlexionRad: state.lowerFlexionDeg * DEG,
  };
}

function solveCollisionFreeCandidatePose(
  chain: ResolvedLimbChain,
  rest: LimbRestFrame,
  parentWorldQ: THREE.Quaternion,
  colliders: AvatarBodyColliders,
  initialPose: { uDir: THREE.Vector3; axialTwistRad: number; lowerFlexionRad: number },
  safeBaseline: { uDir: THREE.Vector3; axialTwistRad: number; lowerFlexionRad: number },
  targetWorld: THREE.Vector3
): { uDir: THREE.Vector3; axialTwistRad: number; lowerFlexionRad: number } {
  const charLeft = rest.parentLeft.clone().applyQuaternion(parentWorldQ).normalize();
  const charUp = rest.parentUp.clone().applyQuaternion(parentWorldQ).normalize();
  const charForward = rest.parentForward.clone().applyQuaternion(parentWorldQ).normalize();
  const charDown = charUp.clone().negate();
  const charOutward = rest.isLeft ? charLeft.clone() : charLeft.clone().negate();
  const flexRange = getLowerFlexRange(rest.isLeg);
  const limits = rest.isLeg ? LIMB_ANATOMICAL_LIMITS.leg : LIMB_ANATOMICAL_LIMITS.arm;
  const minTwist = rest.isLeft ? -limits.maxExternalTwistRad : -limits.maxInternalTwistRad;
  const maxTwist = rest.isLeft ? limits.maxInternalTwistRad : limits.maxExternalTwistRad;

  const evaluate = (uRaw: THREE.Vector3, twistRaw: number, flexRaw: number) => {
    const uClamped = clampDirectionToEllipticalCone(uRaw, charDown, charForward, charOutward, rest.isLeg);
    const twistClamped = THREE.MathUtils.clamp(twistRaw, minTwist, maxTwist);
    const flexClamped = THREE.MathUtils.clamp(flexRaw, flexRange.min, flexRange.max);
    applyUpperAndLowerAnatomicalPose(chain, rest, parentWorldQ, uClamped, twistClamped, flexClamped);
    const report = measureLimbAgainstColliders(chain, colliders);
    const pen = Math.max(report.maxPenetration, report.floorPenetration);
    const endPos = new THREE.Vector3();
    chain.end.getWorldPosition(endPos);
    const targetDist = endPos.distanceTo(targetWorld);
    return {
      uDir: uClamped,
      axialTwistRad: twistClamped,
      lowerFlexionRad: flexClamped,
      report,
      pen,
      targetDist,
    };
  };

  let cur = evaluate(initialPose.uDir, initialPose.axialTwistRad, initialPose.lowerFlexionRad);
  if (cur.pen <= 0.0015) return cur;

  for (let iter = 0; iter < 16 && cur.pen > 0.0015; iter++) {
    const norm = cur.report.worstNormal;
    const pushPerp = norm.clone().addScaledVector(cur.uDir, -norm.dot(cur.uDir));
    if (pushPerp.lengthSq() < 1e-6) {
      pushPerp.copy(charOutward).addScaledVector(cur.uDir, -charOutward.dot(cur.uDir));
    }
    pushPerp.normalize();

    const stepAng = THREE.MathUtils.clamp((cur.pen / Math.max(0.15, rest.upperLength)) * 1.4, 0.06, 0.34);
    const outwardSwing = charOutward.clone().addScaledVector(cur.uDir, -charOutward.dot(cur.uDir)).normalize();
    const forwardSwing = charForward.clone().addScaledVector(cur.uDir, -charForward.dot(cur.uDir)).normalize();
    const upSwing = charUp.clone().addScaledVector(cur.uDir, -charUp.dot(cur.uDir));
    if (upSwing.lengthSq() > 1e-6) upSwing.normalize();

    const uCandidates: THREE.Vector3[] = [
      cur.uDir,
      cur.uDir.clone().addScaledVector(pushPerp, stepAng).normalize(),
      cur.uDir.clone().addScaledVector(pushPerp, stepAng * 1.8).normalize(),
      cur.uDir.clone().addScaledVector(outwardSwing, stepAng * 1.1).normalize(),
    ];
    if (!rest.isLeg) {
      uCandidates.push(
        cur.uDir.clone().addScaledVector(forwardSwing, stepAng * 1.1).addScaledVector(outwardSwing, stepAng * 0.5).normalize()
      );
    }
    if (cur.report.floorPenetration > 0.0015 && upSwing.lengthSq() > 1e-6) {
      uCandidates.push(cur.uDir.clone().addScaledVector(upSwing, stepAng * 1.6).normalize());
    }

    const flexCandidates = [
      cur.lowerFlexionRad,
      cur.lowerFlexionRad - 0.18,
      cur.lowerFlexionRad + 0.18,
      cur.lowerFlexionRad * 0.6,
    ];
    const twistCandidates = rest.isLeg
      ? [cur.axialTwistRad]
      : [cur.axialTwistRad, cur.axialTwistRad + 0.22, cur.axialTwistRad - 0.22];

    let best = cur;
    let bestScore = cur.pen * 60 + cur.targetDist;

    for (const uc of uCandidates) {
      for (const fc of flexCandidates) {
        const res = evaluate(uc, cur.axialTwistRad, fc);
        const score = res.pen * 60 + res.targetDist;
        if (score + 1e-5 < bestScore) {
          bestScore = score;
          best = res;
        }
      }
    }
    for (const tc of twistCandidates) {
      if (tc === cur.axialTwistRad) continue;
      const res = evaluate(best.uDir, tc, best.lowerFlexionRad);
      const score = res.pen * 60 + res.targetDist;
      if (score + 1e-5 < bestScore) {
        bestScore = score;
        best = res;
      }
    }

    if (best === cur) break;
    cur = best;
  }

  if (cur.pen > 0.002) {
    let low = 0;
    let high = 1;
    let bestSafe = evaluate(safeBaseline.uDir, safeBaseline.axialTwistRad, safeBaseline.lowerFlexionRad);
    for (let step = 0; step < 10; step++) {
      const mid = (low + high) * 0.5;
      const uMid = safeBaseline.uDir.clone().lerp(cur.uDir, mid).normalize();
      const tMid = THREE.MathUtils.lerp(safeBaseline.axialTwistRad, cur.axialTwistRad, mid);
      const fMid = THREE.MathUtils.lerp(safeBaseline.lowerFlexionRad, cur.lowerFlexionRad, mid);
      const probe = evaluate(uMid, tMid, fMid);
      if (probe.pen <= 0.002) {
        bestSafe = probe;
        low = mid;
      } else {
        high = mid;
      }
    }
    return bestSafe;
  }

  return cur;
}

/**
 * Rotates a bone around its shortest world arc so its child `tip` points toward `targetWorldPos`.
 */
export function aimBoneTowardWorldPoint(
  bone: THREE.Object3D | null | undefined,
  tip: THREE.Object3D | null | undefined,
  targetWorldPos: THREE.Vector3,
  weight: number = 1.0,
  maxStepRad: number = 0.65
): boolean {
  if (!bone || !bone.parent || !tip) return false;
  bone.updateMatrixWorld(true);

  const boneWorld = new THREE.Vector3();
  const tipWorld = new THREE.Vector3();
  bone.getWorldPosition(boneWorld);
  tip.getWorldPosition(tipWorld);

  const vCur = tipWorld.clone().sub(boneWorld);
  const vTar = targetWorldPos.clone().sub(boneWorld);
  if (vCur.lengthSq() < 1e-6 || vTar.lengthSq() < 1e-6) return false;

  vCur.normalize();
  vTar.normalize();

  const dot = THREE.MathUtils.clamp(vCur.dot(vTar), -1, 1);
  if (dot > 0.99985) return false;

  const axis = new THREE.Vector3().crossVectors(vCur, vTar);
  if (axis.lengthSq() < 1e-8) {
    axis.set(0, 0, 1);
  } else {
    axis.normalize();
  }

  const angle = Math.min(Math.acos(dot), maxStepRad) * THREE.MathUtils.clamp(weight, 0, 1);
  if (angle < 1e-4) return false;

  const parentWorldQ = new THREE.Quaternion();
  bone.parent.getWorldQuaternion(parentWorldQ);

  const worldDeltaQ = new THREE.Quaternion().setFromAxisAngle(axis, angle);
  const localDeltaQ = parentWorldQ.clone().invert().multiply(worldDeltaQ).multiply(parentWorldQ);
  bone.quaternion.premultiply(localDeltaQ).normalize();
  bone.updateMatrixWorld(true);
  return true;
}

/**
 * Solves anatomically constrained 2-bone Swing-Twist + 1-DOF Hinge IK toward `targetWorldPos`.
 * Prevents hyperextension, sideways knee/elbow bending, cross-body clipping, and unnatural axial twist.
 */
export function solveLimbDragTarget(
  chain: ResolvedLimbChain | null | undefined,
  targetWorldPos: THREE.Vector3,
  part: 'upper' | 'lower' = 'lower',
  _iterations: number = 4,
  collisionContext?: LimbCollisionContext
): boolean {
  if (!chain || !chain.upper.parent) return false;
  if (
    !Number.isFinite(targetWorldPos.x) ||
    !Number.isFinite(targetWorldPos.y) ||
    !Number.isFinite(targetWorldPos.z)
  ) {
    return false;
  }

  const rest = ensureLimbRestFrame(chain);
  if (!rest) return false;

  const prevUpperQ = chain.upper.quaternion.clone();
  const prevLowerQ = chain.lower.quaternion.clone();

  const ctx = resolveCollisionContext(chain, collisionContext);
  const colliders = buildAvatarBodyColliders(ctx.root, ctx.chains, ctx.headRig, collisionContext?.vrm);

  chain.upper.parent.updateMatrixWorld(true);
  chain.upper.updateMatrixWorld(true);

  const parentWorldQ = new THREE.Quaternion();
  chain.upper.parent.getWorldQuaternion(parentWorldQ);

  const charLeft = rest.parentLeft.clone().applyQuaternion(parentWorldQ).normalize();
  const charUp = rest.parentUp.clone().applyQuaternion(parentWorldQ).normalize();
  const charForward = rest.parentForward.clone().applyQuaternion(parentWorldQ).normalize();
  const charDown = charUp.clone().negate();
  const charOutward = rest.isLeft ? charLeft.clone() : charLeft.clone().negate();

  const flexRange = getLowerFlexRange(rest.isLeg);
  const restPoseParams = {
    uDir: rest.upperRestDirInParent.clone().applyQuaternion(parentWorldQ).normalize(),
    axialTwistRad: 0,
    lowerFlexionRad: THREE.MathUtils.clamp(rest.restLowerFlexionRad, flexRange.min, flexRange.max),
  };
  const prevCollision = measureLimbAgainstColliders(chain, colliders);
  const prevParams = getLimbCurrentPoseParams(chain, rest);
  const safeBaseline = prevCollision.isCollisionFree && prevParams ? prevParams : restPoseParams;

  const safeTarget = projectTargetOutsideColliders(targetWorldPos, chain, colliders);

  const wUpper = new THREE.Vector3();
  const wLower = new THREE.Vector3();
  const wEnd = new THREE.Vector3();
  chain.upper.getWorldPosition(wUpper);
  chain.lower.getWorldPosition(wLower);
  chain.end.getWorldPosition(wEnd);

  const L1 = Math.max(1e-4, wUpper.distanceTo(wLower));
  const L2 = Math.max(1e-4, wLower.distanceTo(wEnd));

  const toTarget = safeTarget.clone().sub(wUpper);
  const rawDist = toTarget.length();
  if (rawDist < 1e-5) return false;
  const tDir = toTarget.clone().divideScalar(rawDist);

  if (part === 'upper') {
    const currentState = measureLimbAnatomicalState(chain);
    const preservedFlex = THREE.MathUtils.clamp(
      (currentState?.lowerFlexionDeg ?? 0) * DEG,
      flexRange.min,
      flexRange.max
    );
    const uDir = clampDirectionToEllipticalCone(tDir, charDown, charForward, charOutward, rest.isLeg);
    const solved = solveCollisionFreeCandidatePose(
      chain,
      rest,
      parentWorldQ,
      colliders,
      { uDir, axialTwistRad: 0, lowerFlexionRad: preservedFlex },
      safeBaseline,
      safeTarget
    );
    applyUpperAndLowerAnatomicalPose(chain, rest, parentWorldQ, solved.uDir, solved.axialTwistRad, solved.lowerFlexionRad);
    return (
      chain.upper.quaternion.angleTo(prevUpperQ) > 1e-5 ||
      chain.lower.quaternion.angleTo(prevLowerQ) > 1e-5
    );
  }

  const maxReach = (L1 + L2) * 0.996;
  const minReach = Math.max(Math.abs(L1 - L2) + 0.02 * (L1 + L2), (L1 + L2) * 0.25);
  const d = THREE.MathUtils.clamp(rawDist, minReach, maxReach);

  const cosAlpha = THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / Math.max(1e-6, 2 * L1 * d), -1, 1);
  const alpha = Math.acos(cosAlpha);

  const poleHint = rest.isLeg
    ? charForward
        .clone()
        .addScaledVector(charUp, 0.25 * Math.max(0, tDir.dot(charForward)))
        .addScaledVector(charOutward, 0.08)
    : charForward
        .clone()
        .multiplyScalar(-0.75)
        .addScaledVector(charOutward, 0.55)
        .addScaledVector(charDown, 0.35);

  const polePerp = poleHint.clone().addScaledVector(tDir, -poleHint.dot(tDir));
  if (polePerp.lengthSq() < 1e-6) {
    polePerp.copy(charOutward).addScaledVector(tDir, -charOutward.dot(tDir));
    if (polePerp.lengthSq() < 1e-6) {
      polePerp.copy(charUp).addScaledVector(tDir, -charUp.dot(tDir));
    }
  }
  polePerp.normalize();

  const uDirRaw = tDir
    .clone()
    .multiplyScalar(Math.cos(alpha))
    .addScaledVector(polePerp, Math.sin(alpha))
    .normalize();

  const uDir = clampDirectionToEllipticalCone(uDirRaw, charDown, charForward, charOutward, rest.isLeg);

  const upperRestDirWorld = rest.upperRestDirInParent.clone().applyQuaternion(parentWorldQ).normalize();
  const qSwing = buildZeroTwistAnatomicalSwing(upperRestDirWorld, uDir, charForward, charUp, charLeft);
  const rawFlex0 = (rest.isLeg ? charForward.clone().negate() : charForward.clone()).applyQuaternion(qSwing);
  rawFlex0.addScaledVector(uDir, -rawFlex0.dot(uDir));
  if (rawFlex0.lengthSq() < 1e-8) {
    rawFlex0.crossVectors(charLeft, uDir);
  }
  const flexDir0 = rawFlex0.normalize();

  const jointPos = wUpper.clone().addScaledVector(uDir, L1);
  const jointToTarget = safeTarget.clone().sub(jointPos);
  const targetPerp = jointToTarget.clone().addScaledVector(uDir, -jointToTarget.dot(uDir));

  let axialTwistRad = 0;
  const perpLen = targetPerp.length();
  const uOutward = uDir.dot(charOutward);
  const uForward = uDir.dot(charForward);
  if (perpLen > L2 * 0.12 && (!rest.isLeg || (uOutward > 0.05 && uForward > 0.05))) {
    const targetPerpUnit = targetPerp.clone().divideScalar(perpLen);
    const cosT = THREE.MathUtils.clamp(flexDir0.dot(targetPerpUnit), -1, 1);
    const sinT = uDir.dot(new THREE.Vector3().crossVectors(flexDir0, targetPerpUnit));
    const antiHyperWeight = THREE.MathUtils.smoothstep(cosT, rest.isLeg ? 0.25 : -0.15, rest.isLeg ? 0.65 : 0.25);
    if (antiHyperWeight > 1e-4) {
      const rawTwist = Math.atan2(sinT, cosT) * antiHyperWeight;
      const outwardSign = rest.isLeft ? -1 : 1;
      const limits = rest.isLeg ? LIMB_ANATOMICAL_LIMITS.leg : LIMB_ANATOMICAL_LIMITS.arm;
      if (rawTwist * outwardSign >= 0) {
        const clampedAbs = Math.min(Math.abs(rawTwist), limits.maxExternalTwistRad);
        axialTwistRad = Math.sign(rawTwist) * clampedAbs;
      } else if (!rest.isLeg) {
        const clampedAbs = Math.min(Math.abs(rawTwist), limits.maxInternalTwistRad);
        axialTwistRad = Math.sign(rawTwist) * clampedAbs;
      }
    }
  }

  const flexDir = flexDir0.clone().applyAxisAngle(uDir, axialTwistRad);
  flexDir.addScaledVector(uDir, -flexDir.dot(uDir)).normalize();

  const ikBend = Math.PI - Math.acos(THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - d * d) / Math.max(1e-6, 2 * L1 * L2), -1, 1));
  const rawBend = Math.atan2(jointToTarget.dot(flexDir), jointToTarget.dot(uDir));
  let lowerFlexionRad = THREE.MathUtils.clamp(rawBend, flexRange.min, flexRange.max);

  if (rest.isLeg) {
    const atFullReach = rawDist >= (L1 + L2) * 0.94;
    if (atFullReach && tDir.dot(charForward) > -0.2) {
      lowerFlexionRad = Math.min(lowerFlexionRad, ikBend);
    }
    if (uOutward < -0.02) {
      lowerFlexionRad = Math.min(lowerFlexionRad, Math.max(ikBend, 25 * DEG));
    }
  }

  const solved = solveCollisionFreeCandidatePose(
    chain,
    rest,
    parentWorldQ,
    colliders,
    { uDir, axialTwistRad, lowerFlexionRad },
    safeBaseline,
    safeTarget
  );
  applyUpperAndLowerAnatomicalPose(chain, rest, parentWorldQ, solved.uDir, solved.axialTwistRad, solved.lowerFlexionRad);
  return (
    chain.upper.quaternion.angleTo(prevUpperQ) > 1e-5 ||
    chain.lower.quaternion.angleTo(prevLowerQ) > 1e-5
  );
}

/**
 * Applies a rig-agnostic anatomical leg pose with self-collision & floor clearance enforcement.
 */
export function applyAnatomicalLegPose(
  chain: ResolvedLimbChain | null | undefined,
  pose: { flexionRad?: number; abductionRad?: number; kneeFlexionRad?: number },
  collisionContext?: LimbCollisionContext
): boolean {
  if (!chain || !chain.upper.parent) return false;
  const rest = ensureLimbRestFrame(chain);
  if (!rest || !rest.isLeg) return false;

  chain.upper.parent.updateMatrixWorld(true);
  const parentWorldQ = new THREE.Quaternion();
  chain.upper.parent.getWorldQuaternion(parentWorldQ);

  const charLeft = rest.parentLeft.clone().applyQuaternion(parentWorldQ).normalize();
  const charUp = rest.parentUp.clone().applyQuaternion(parentWorldQ).normalize();
  const charForward = rest.parentForward.clone().applyQuaternion(parentWorldQ).normalize();
  const charDown = charUp.clone().negate();
  const charOutward = rest.isLeft ? charLeft.clone() : charLeft.clone().negate();

  const flexRad = pose.flexionRad ?? 0;
  const abdRad = pose.abductionRad ?? 0;
  const kneeRad = THREE.MathUtils.clamp(
    pose.kneeFlexionRad ?? 0,
    LIMB_ANATOMICAL_LIMITS.leg.minKneeFlexionRad,
    LIMB_ANATOMICAL_LIMITS.leg.maxKneeFlexionRad
  );

  const desiredDir = charDown
    .clone()
    .multiplyScalar(Math.cos(flexRad) * Math.cos(abdRad))
    .addScaledVector(charForward, Math.sin(flexRad) * Math.cos(abdRad))
    .addScaledVector(charOutward, Math.sin(abdRad))
    .normalize();

  const uDir = clampDirectionToEllipticalCone(desiredDir, charDown, charForward, charOutward, true);
  applyUpperAndLowerAnatomicalPose(chain, rest, parentWorldQ, uDir, 0, kneeRad);

  if (collisionContext) {
    const ctx = resolveCollisionContext(chain, collisionContext);
    const colliders = buildAvatarBodyColliders(ctx.root, ctx.chains, ctx.headRig, collisionContext.vrm);
    const check = measureLimbAgainstColliders(chain, colliders);
    if (!check.isCollisionFree) {
      const wEnd = new THREE.Vector3();
      chain.end.getWorldPosition(wEnd);
      const restPose = {
        uDir: rest.upperRestDirInParent.clone().applyQuaternion(parentWorldQ).normalize(),
        axialTwistRad: 0,
        lowerFlexionRad: THREE.MathUtils.clamp(rest.restLowerFlexionRad, 0, LIMB_ANATOMICAL_LIMITS.leg.maxKneeFlexionRad),
      };
      const solved = solveCollisionFreeCandidatePose(
        chain,
        rest,
        parentWorldQ,
        colliders,
        { uDir, axialTwistRad: 0, lowerFlexionRad: kneeRad },
        restPose,
        wEnd
      );
      applyUpperAndLowerAnatomicalPose(chain, rest, parentWorldQ, solved.uDir, solved.axialTwistRad, solved.lowerFlexionRad);
    }
  }
  return true;
}

/**
 * Applies a rig-agnostic anatomical arm pose with strict self-collision protection.
 */
export function applyAnatomicalArmPose(
  chain: ResolvedLimbChain | null | undefined,
  pose: { flexionRad?: number; abductionRad?: number; axialTwistRad?: number; elbowFlexionRad?: number },
  collisionContext?: LimbCollisionContext
): boolean {
  if (!chain || !chain.upper.parent) return false;
  const rest = ensureLimbRestFrame(chain);
  if (!rest || rest.isLeg) return false;

  chain.upper.parent.updateMatrixWorld(true);
  const parentWorldQ = new THREE.Quaternion();
  chain.upper.parent.getWorldQuaternion(parentWorldQ);

  const charLeft = rest.parentLeft.clone().applyQuaternion(parentWorldQ).normalize();
  const charUp = rest.parentUp.clone().applyQuaternion(parentWorldQ).normalize();
  const charForward = rest.parentForward.clone().applyQuaternion(parentWorldQ).normalize();
  const charDown = charUp.clone().negate();
  const charOutward = rest.isLeft ? charLeft.clone() : charLeft.clone().negate();

  const flexRad = pose.flexionRad ?? 0;
  const abdRad = pose.abductionRad ?? 0;
  const limits = LIMB_ANATOMICAL_LIMITS.arm;
  const minTwist = rest.isLeft ? -limits.maxExternalTwistRad : -limits.maxInternalTwistRad;
  const maxTwist = rest.isLeft ? limits.maxInternalTwistRad : limits.maxExternalTwistRad;
  const twistRad = THREE.MathUtils.clamp(pose.axialTwistRad ?? 0, minTwist, maxTwist);
  const elbowRad = THREE.MathUtils.clamp(
    pose.elbowFlexionRad ?? 0,
    limits.minElbowFlexionRad,
    limits.maxElbowFlexionRad
  );

  const desiredDir = charDown
    .clone()
    .multiplyScalar(Math.cos(flexRad) * Math.cos(abdRad))
    .addScaledVector(charForward, Math.sin(flexRad) * Math.cos(abdRad))
    .addScaledVector(charOutward, Math.sin(abdRad))
    .normalize();

  const uDir = clampDirectionToEllipticalCone(desiredDir, charDown, charForward, charOutward, false);
  applyUpperAndLowerAnatomicalPose(chain, rest, parentWorldQ, uDir, twistRad, elbowRad);

  const ctx = resolveCollisionContext(chain, collisionContext);
  const colliders = buildAvatarBodyColliders(ctx.root, ctx.chains, ctx.headRig, collisionContext?.vrm);
  const check = measureLimbAgainstColliders(chain, colliders);
  if (!check.isCollisionFree) {
    const wEnd = new THREE.Vector3();
    chain.end.getWorldPosition(wEnd);
    const restPose = {
      uDir: rest.upperRestDirInParent.clone().applyQuaternion(parentWorldQ).normalize(),
      axialTwistRad: 0,
      lowerFlexionRad: THREE.MathUtils.clamp(rest.restLowerFlexionRad, 0, limits.maxElbowFlexionRad),
    };
    const solved = solveCollisionFreeCandidatePose(
      chain,
      rest,
      parentWorldQ,
      colliders,
      { uDir, axialTwistRad: twistRad, lowerFlexionRad: elbowRad },
      restPose,
      wEnd
    );
    applyUpperAndLowerAnatomicalPose(chain, rest, parentWorldQ, solved.uDir, solved.axialTwistRad, solved.lowerFlexionRad);
  }
  return true;
}

function wrapSignedAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function extractTwistDegAroundAxis(deltaQuat: THREE.Quaternion, axisUnit: THREE.Vector3): number {
  const proj = deltaQuat.x * axisUnit.x + deltaQuat.y * axisUnit.y + deltaQuat.z * axisUnit.z;
  const twistRad = wrapSignedAngle(2 * Math.atan2(proj, deltaQuat.w));
  return THREE.MathUtils.radToDeg(twistRad);
}

/**
 * Measures live world-space anatomical angles and verifies whether the limb is within joint limits.
 */
export function measureLimbAnatomicalState(
  chain: ResolvedLimbChain | null | undefined
): LimbAnatomicalState | null {
  if (!chain || !chain.upper.parent) return null;
  const rest = ensureLimbRestFrame(chain);
  if (!rest) return null;

  chain.upper.parent.updateMatrixWorld(true);
  chain.upper.updateMatrixWorld(true);

  const parentWorldQ = new THREE.Quaternion();
  const upperWorldQ = new THREE.Quaternion();
  const lowerWorldQ = new THREE.Quaternion();
  chain.upper.parent.getWorldQuaternion(parentWorldQ);
  chain.upper.getWorldQuaternion(upperWorldQ);
  chain.lower.getWorldQuaternion(lowerWorldQ);

  const wUpper = new THREE.Vector3();
  const wLower = new THREE.Vector3();
  const wEnd = new THREE.Vector3();
  chain.upper.getWorldPosition(wUpper);
  chain.lower.getWorldPosition(wLower);
  chain.end.getWorldPosition(wEnd);

  const uDelta = wLower.clone().sub(wUpper);
  const lDelta = wEnd.clone().sub(wLower);
  if (uDelta.lengthSq() < 1e-8 || lDelta.lengthSq() < 1e-8) return null;
  const uDir = uDelta.normalize();
  const lDir = lDelta.normalize();

  const charLeft = rest.parentLeft.clone().applyQuaternion(parentWorldQ).normalize();
  const charUp = rest.parentUp.clone().applyQuaternion(parentWorldQ).normalize();
  const charForward = rest.parentForward.clone().applyQuaternion(parentWorldQ).normalize();
  const charDown = charUp.clone().negate();
  const charOutward = rest.isLeft ? charLeft.clone() : charLeft.clone().negate();

  const cDown = uDir.dot(charDown);
  const cFwd = uDir.dot(charForward);
  const cOut = uDir.dot(charOutward);

  const upperFlexionDeg = THREE.MathUtils.radToDeg(Math.atan2(cFwd, cDown));
  const upperAbductionDeg = THREE.MathUtils.radToDeg(Math.atan2(cOut, Math.hypot(cDown, cFwd)));
  const thetaRad = Math.acos(THREE.MathUtils.clamp(cDown, -1, 1));
  const thetaMaxRad = computeEllipticalConeMaxTheta(cFwd, cOut, rest.isLeg);
  const coneViolationDeg = THREE.MathUtils.radToDeg(Math.max(0, thetaRad - thetaMaxRad));

  const upperWorldRestQ = parentWorldQ.clone().multiply(rest.upperRestQuat);
  const qUpperDeltaWorld = upperWorldQ.clone().multiply(upperWorldRestQ.clone().invert()).normalize();

  const upperRestDirWorld = rest.upperRestDirInParent.clone().applyQuaternion(parentWorldQ).normalize();
  const qSwing = buildZeroTwistAnatomicalSwing(upperRestDirWorld, uDir, charForward, charUp, charLeft);
  const qTwistOnly = qUpperDeltaWorld.clone().multiply(qSwing.clone().invert()).normalize();
  const upperAxialTwistDeg = extractTwistDegAroundAxis(qTwistOnly, uDir);

  const rawFlexDir = (rest.isLeg ? charForward.clone().negate() : charForward.clone()).applyQuaternion(qUpperDeltaWorld);
  rawFlexDir.addScaledVector(uDir, -rawFlexDir.dot(uDir));
  if (rawFlexDir.lengthSq() < 1e-8) {
    rawFlexDir.crossVectors(charLeft, uDir);
  }
  const flexDir = rawFlexDir.normalize();
  const hingeAxisWorld = new THREE.Vector3().crossVectors(uDir, flexDir);
  if (hingeAxisWorld.lengthSq() < 1e-8) {
    hingeAxisWorld.copy(charLeft);
  } else {
    hingeAxisWorld.normalize();
  }

  const lowerFlexionDeg = THREE.MathUtils.radToDeg(Math.atan2(lDir.dot(flexDir), lDir.dot(uDir)));
  const lowerSideBendDeg = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(lDir.dot(hingeAxisWorld), -1, 1)));
  const lowerSideBendDeltaDeg = lowerSideBendDeg - THREE.MathUtils.radToDeg(rest.restLowerSideBendRad);

  const lowerWorldBaselineQ = upperWorldQ.clone().multiply(rest.lowerRestQuat);
  const qLowerDeltaWorld = lowerWorldQ.clone().multiply(lowerWorldBaselineQ.clone().invert()).normalize();
  const hingeProj =
    qLowerDeltaWorld.x * hingeAxisWorld.x +
    qLowerDeltaWorld.y * hingeAxisWorld.y +
    qLowerDeltaWorld.z * hingeAxisWorld.z;
  const qPureHinge = new THREE.Quaternion(
    hingeAxisWorld.x * hingeProj,
    hingeAxisWorld.y * hingeProj,
    hingeAxisWorld.z * hingeProj,
    qLowerDeltaWorld.w
  );
  if (qPureHinge.lengthSq() > 1e-8) {
    qPureHinge.normalize();
  } else {
    qPureHinge.identity();
  }
  const qNonHinge = qLowerDeltaWorld.clone().multiply(qPureHinge.clone().invert()).normalize();
  const lowerAxialTwistDeg = extractTwistDegAroundAxis(qNonHinge, lDir);

  const limits = rest.isLeg ? LIMB_ANATOMICAL_LIMITS.leg : LIMB_ANATOMICAL_LIMITS.arm;
  const maxTwistDeg = THREE.MathUtils.radToDeg(Math.max(limits.maxInternalTwistRad, limits.maxExternalTwistRad)) + 2.0;
  const maxFlexDeg = THREE.MathUtils.radToDeg(rest.isLeg ? LIMB_ANATOMICAL_LIMITS.leg.maxKneeFlexionRad : LIMB_ANATOMICAL_LIMITS.arm.maxElbowFlexionRad) + 2.0;

  const withinAnatomicalLimits =
    lowerFlexionDeg >= -1.5 &&
    lowerFlexionDeg <= maxFlexDeg &&
    Math.abs(lowerSideBendDeltaDeg) <= 2.5 &&
    Math.abs(lowerAxialTwistDeg) <= 2.5 &&
    Math.abs(upperAxialTwistDeg) <= maxTwistDeg &&
    coneViolationDeg <= 2.0;

  return {
    upperFlexionDeg,
    upperAbductionDeg,
    upperAxialTwistDeg,
    coneViolationDeg,
    lowerFlexionDeg,
    lowerSideBendDeg,
    lowerSideBendDeltaDeg,
    lowerAxialTwistDeg,
    withinAnatomicalLimits,
  };
}
