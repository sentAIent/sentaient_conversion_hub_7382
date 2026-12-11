import * as THREE from "three";

export const VRM_REST_UPPER_ARM_Z = 1.38; // ~79 deg downward from T-pose (clean resting arms at sides)
export const GLB_TARGET_ARM_DOWN_RAD = 1.43; // ~82 deg downward from horizontal

/**
 * Rotates an upper-arm bone around world Z so the limb rests naturally down by the avatar's side.
 * Handles rotated parent bones (e.g. Bip01 Clavicle) and mirrored-X rigs via world-space vector measurement.
 */
export function relaxArmBoneToSide(
  upperArm: THREE.Object3D | null | undefined,
  childBone: THREE.Object3D | null | undefined,
  targetDownAngleRad: number = GLB_TARGET_ARM_DOWN_RAD
): boolean {
  if (!upperArm || !upperArm.parent || !childBone) return false;

  upperArm.updateMatrixWorld(true);
  const p0 = new THREE.Vector3();
  const p1 = new THREE.Vector3();
  upperArm.getWorldPosition(p0);
  childBone.getWorldPosition(p1);

  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  if (Math.hypot(dx, dy) < 0.0001) return false;

  const currentDownAngle = Math.atan2(-dy, Math.max(0.0001, Math.abs(dx)));
  const deltaDown = targetDownAngleRad - currentDownAngle;
  if (deltaDown <= 0.03) return false;

  const zSign = dx >= 0 ? -1 : 1;
  const pWorldQ = new THREE.Quaternion();
  upperArm.parent.getWorldQuaternion(pWorldQ);

  const worldDeltaQ = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 0, 1),
    zSign * deltaDown
  );
  const localDelta = pWorldQ.clone().invert().multiply(worldDeltaQ).multiply(pWorldQ);
  upperArm.quaternion.premultiply(localDelta);
  upperArm.updateMatrixWorld(true);
  return true;
}

const ARM_PAIR_NAMES: Array<{ upper: string[]; child: string[] }> = [
  {
    upper: ["Bip01 L UpperArm", "Bip01_L_UpperArm"],
    child: ["Bip01 L Forearm", "Bip01_L_Forearm", "Bip01 L Hand", "Bip01_L_Hand"],
  },
  {
    upper: ["Bip01 R UpperArm", "Bip01_R_UpperArm"],
    child: ["Bip01 R Forearm", "Bip01_R_Forearm", "Bip01 R Hand", "Bip01_R_Hand"],
  },
  {
    upper: ["mixamorig:LeftArm", "mixamorigLeftArm", "LeftArm"],
    child: ["mixamorig:LeftForeArm", "mixamorigLeftForeArm", "LeftForeArm", "mixamorig:LeftHand", "mixamorigLeftHand", "LeftHand"],
  },
  {
    upper: ["mixamorig:RightArm", "mixamorigRightArm", "RightArm"],
    child: ["mixamorig:RightForeArm", "mixamorigRightForeArm", "RightForeArm", "mixamorig:RightHand", "mixamorigRightHand", "RightHand"],
  },
];

/**
 * Normalizes bone names so Three.js PropertyBinding.sanitizeNodeName conversions
 * (spaces -> underscores, colons stripped) still resolve consistently across GLB/VRM parsers.
 */
export function normalizeBoneName(name: string): string {
  return String(name || "").toLowerCase().replace(/[\s_:-]/g, "");
}

/**
 * Finds the first descendant matching any candidate bone name, trying exact lookup first
 * and falling back to normalized (space/underscore/colon/case-insensitive) traversal.
 */
export function findNormalizedBone(
  root: THREE.Object3D | null | undefined,
  candidateNames: string[]
): THREE.Object3D | undefined {
  if (!root || !candidateNames.length) return undefined;
  for (const name of candidateNames) {
    const exact = root.getObjectByName(name);
    if (exact) return exact;
  }
  const targets = new Set(candidateNames.map(normalizeBoneName).filter(Boolean));
  let matched: THREE.Object3D | undefined;
  root.traverse((obj) => {
    if (matched) return;
    if (targets.has(normalizeBoneName(obj.name))) {
      matched = obj;
    }
  });
  return matched;
}

/**
 * Detects whether a parsed GLTF scene uses a Microsoft Rocketbox Bip01 skeleton.
 */
export function isRocketboxRig(root: THREE.Object3D | null | undefined): boolean {
  return Boolean(
    findNormalizedBone(root, [
      "Bip01 Head",
      "Bip01_Head",
      "Bip01 L UpperArm",
      "Bip01_L_UpperArm",
      "Bip01 R UpperArm",
      "Bip01_R_UpperArm",
    ])
  );
}

/**
 * Detects whether a parsed GLTF scene uses a UCF/Google VALID avatar rig (`h_expressions.*` morphs).
 */
export function isValidAvatarRig(root: THREE.Object3D | null | undefined): boolean {
  if (!root) return false;
  let found = false;
  root.traverse((obj: any) => {
    if (found) return;
    if (obj.isMesh && obj.morphTargetDictionary) {
      const dict = obj.morphTargetDictionary;
      if (
        dict["h_expressions.MouthOpen_h"] !== undefined ||
        dict["h_expressions.AE_AA_h"] !== undefined ||
        dict["h_expressions.ReyeClose_h"] !== undefined
      ) {
        found = true;
      }
    }
  });
  return found;
}

/**
 * Applies slight natural elbow bend & returns Spine2 base quaternion on VALID avatars.
 */
export function applyValidNaturalPosture(root: THREE.Object3D): {
  spine2?: THREE.Object3D;
  spine2BaseQuat?: THREE.Quaternion;
} {
  const applyForearmCurve = (bone: THREE.Object3D | undefined, angleRad: number) => {
    if (!bone || !bone.parent) return;
    const pWorldQ = new THREE.Quaternion();
    bone.parent.getWorldQuaternion(pWorldQ);
    const worldDeltaQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), angleRad);
    const localDelta = pWorldQ.clone().invert().multiply(worldDeltaQ).multiply(pWorldQ);
    bone.quaternion.premultiply(localDelta);
    bone.updateMatrixWorld(true);
  };
  applyForearmCurve(findNormalizedBone(root, ["LeftForeArm"]), 0.06);
  applyForearmCurve(findNormalizedBone(root, ["RightForeArm"]), 0.06);
  const spine2 = findNormalizedBone(root, ["Spine2"]);
  return {
    spine2,
    spine2BaseQuat: spine2 ? spine2.quaternion.clone() : undefined,
  };
}

/**
 * Applies slight natural elbow bend & returns Spine2 base quaternion on Rocketbox avatars.
 */
export function applyRocketboxNaturalPosture(root: THREE.Object3D): {
  spine2?: THREE.Object3D;
  spine2BaseQuat?: THREE.Quaternion;
} {
  const applyForearmCurve = (bone: THREE.Object3D | undefined, angleRad: number) => {
    if (!bone || !bone.parent) return;
    const pWorldQ = new THREE.Quaternion();
    bone.parent.getWorldQuaternion(pWorldQ);
    const worldDeltaQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), angleRad);
    const localDelta = pWorldQ.clone().invert().multiply(worldDeltaQ).multiply(pWorldQ);
    bone.quaternion.premultiply(localDelta);
    bone.updateMatrixWorld(true);
  };
  applyForearmCurve(findNormalizedBone(root, ["Bip01 L Forearm", "Bip01_L_Forearm"]), 0.06);
  applyForearmCurve(findNormalizedBone(root, ["Bip01 R Forearm", "Bip01_R_Forearm"]), 0.06);
  const spine2 = findNormalizedBone(root, ["Bip01 Spine2", "Bip01_Spine2"]);
  return {
    spine2,
    spine2BaseQuat: spine2 ? spine2.quaternion.clone() : undefined,
  };
}

function findFirstBone(root: THREE.Object3D, names: string[]): THREE.Object3D | undefined {
  return findNormalizedBone(root, names);
}

/**
 * Lowers left & right arms on any humanoid GLB skeleton (Rocketbox Bip01, Mixamo, custom twins)
 * so arms hang naturally at the avatar's sides by default.
 */
export function relaxGlbArmsToSides(
  root: THREE.Object3D,
  targetDownAngleRad: number = GLB_TARGET_ARM_DOWN_RAD
): boolean {
  root.updateMatrixWorld(true);
  let modified = false;
  for (const pair of ARM_PAIR_NAMES) {
    const upper = findFirstBone(root, pair.upper);
    const child = findFirstBone(root, pair.child);
    if (relaxArmBoneToSide(upper, child, targetDownAngleRad)) {
      modified = true;
    }
  }
  return modified;
}
