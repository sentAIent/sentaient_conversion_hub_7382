/**
 * World-Frame Calibrated 3D Wardrobe, Hairstyles, Outerwear, Bottoms & Sports/Seasonal Gear Renderer
 * Works uniformly across VALID, Rocketbox, Wolf3D/Mixamo, VRM, and Robot skeletons without memory leaks.
 */
import * as THREE from 'three';
import {
  captureAvatarRigRestState,
  normalizeAvatarCustomization,
  type AvatarCustomizationProfile,
} from './avatar-customization';

export interface WardrobeRenderOptions {
  vrm?: any;
  baseUrl?: string;
}

function safeInv(v: number): number {
  return Math.abs(v) > 1e-4 ? 1 / v : 1;
}

function makeMat(
  colorHex: string,
  opts: {
    roughness?: number;
    metalness?: number;
    emissive?: string;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    side?: THREE.Side;
  } = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness: opts.roughness ?? 0.52,
    metalness: opts.metalness ?? 0.12,
    ...(opts.emissive ? { emissive: new THREE.Color(opts.emissive), emissiveIntensity: opts.emissiveIntensity ?? 0.6 } : {}),
    ...(opts.transparent ? { transparent: true, opacity: opts.opacity ?? 0.85 } : {}),
    ...(opts.side !== undefined ? { side: opts.side } : {}),
  });
}

function createRigCalibratedAnchor(bone: any, name: string): THREE.Group | null {
  if (!bone || !bone.add) return null;
  if (!bone.userData) bone.userData = {};

  let restWorldQuat: THREE.Quaternion = bone.userData.__restWorldQuat;
  if (!restWorldQuat && bone.getWorldQuaternion) {
    restWorldQuat = new THREE.Quaternion();
    bone.getWorldQuaternion(restWorldQuat);
    bone.userData.__restWorldQuat = restWorldQuat;
  }
  let restWorldScale: THREE.Vector3 = bone.userData.__restWorldScale;
  if (!restWorldScale && bone.getWorldScale) {
    restWorldScale = new THREE.Vector3();
    bone.getWorldScale(restWorldScale);
    bone.userData.__restWorldScale = restWorldScale;
  }

  const anchor = new THREE.Group();
  anchor.name = name;
  anchor.userData.__isWardrobeAttachment = true;
  if (restWorldQuat) {
    anchor.quaternion.copy(restWorldQuat).invert();
  }
  if (restWorldScale) {
    anchor.scale.set(safeInv(restWorldScale.x), safeInv(restWorldScale.y), safeInv(restWorldScale.z));
  }
  bone.add(anchor);
  return anchor;
}

export function disposeWardrobeAttachments(root: any): void {
  if (!root || !root.traverse) return;
  const toRemove: any[] = [];
  root.traverse((obj: any) => {
    if (obj === root) return;
    if (obj.userData?.__isWardrobeAttachment || (typeof obj.name === 'string' && obj.name.startsWith('acc_'))) {
      toRemove.push(obj);
    }
  });

  for (const grp of toRemove) {
    grp.traverse?.((child: any) => {
      if (child.geometry?.dispose) child.geometry.dispose();
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m: any) => m?.dispose?.());
      }
    });
    grp.parent?.remove?.(grp);
  }
}

function getWorldPos(obj: any): THREE.Vector3 | null {
  if (!obj || !obj.getWorldPosition) return null;
  const v = new THREE.Vector3();
  obj.getWorldPosition(v);
  return Number.isFinite(v.x) ? v : null;
}

function measureSkeletonDimensions(root: any, bones: Record<string, any>) {
  root.updateMatrixWorld?.(true);
  const box = new THREE.Box3().setFromObject(root);
  const totalH = !box.isEmpty() ? THREE.MathUtils.clamp(box.max.y - box.min.y, 0.45, 2.2) : 1.62;
  const pChest = getWorldPos(bones.spine2 || bones.spine1 || bones.spine);
  const pHips = getWorldPos(bones.hips);
  const pHead = getWorldPos(bones.head);
  const pNeck = getWorldPos(bones.neck);
  const pLArm = getWorldPos(bones.leftUpperArm);
  const pRArm = getWorldPos(bones.rightUpperArm);
  const pLFore = getWorldPos(bones.leftForeArm);
  const pRFore = getWorldPos(bones.rightForeArm);
  const pLHand = getWorldPos(bones.leftHand);
  const pRHand = getWorldPos(bones.rightHand);
  const pLThigh = getWorldPos(bones.leftUpLeg);
  const pLShin = getWorldPos(bones.leftLeg);
  const pLFoot = getWorldPos(bones.leftFoot);

  const torsoH = pChest && pHips ? THREE.MathUtils.clamp(Math.abs(pChest.y - pHips.y) * 1.15, 0.34, 0.56) : totalH * 0.28;
  const shoulderSpan =
    pLArm && pRArm ? THREE.MathUtils.clamp(pLArm.distanceTo(pRArm), 0.26, 0.48) : totalH * 0.22;
  const headR = THREE.MathUtils.clamp(totalH * 0.064, 0.086, 0.125);
  const upperArmLen = pLArm && pLFore ? THREE.MathUtils.clamp(pLArm.distanceTo(pLFore), 0.18, 0.34) : totalH * 0.16;
  const foreArmLen = pLFore && pLHand ? THREE.MathUtils.clamp(pLFore.distanceTo(pLHand), 0.16, 0.30) : totalH * 0.14;
  const thighLen = pLThigh && pLShin ? THREE.MathUtils.clamp(pLThigh.distanceTo(pLShin), 0.28, 0.50) : totalH * 0.24;
  const calfLen = pLShin && pLFoot ? THREE.MathUtils.clamp(pLShin.distanceTo(pLFoot), 0.28, 0.50) : totalH * 0.24;
  const neckLen = pHead && pNeck ? THREE.MathUtils.clamp(pHead.distanceTo(pNeck), 0.06, 0.15) : 0.1;
  const armRightSign = pRArm && pLArm && pRArm.x < pLArm.x ? -1 : 1; // right arm typically negative X when facing +Z

  return {
    totalH,
    torsoH,
    shoulderSpan,
    torsoW: shoulderSpan * 0.92,
    torsoD: shoulderSpan * 0.56,
    headR,
    upperArmLen,
    foreArmLen,
    thighLen,
    calfLen,
    neckLen,
    armRightSign,
    hasRightWrist: Boolean(pRFore && pRHand),
    boxMaxY: !box.isEmpty() ? box.max.y : totalH,
  };
}

export interface HeadAnatomyMeasurements {
  crownY: number;
  crownShift: number;
  hatBaseY: number;
  hasEyeBones: boolean;
  eyeY: number;
  eyeCenterZ: number;
  eyeHalfSpacing: number;
  eyeFrontZ: number;
  noseZ: number;
  mouthY: number;
  earX: number;
  earY: number;
  earZ: number;
}

function findFacialBone(root: any, regex: RegExp): any {
  let found: any = null;
  if (!root || !root.traverse) return null;
  root.traverse((obj: any) => {
    if (found) return;
    const name = typeof obj.name === 'string' ? obj.name : '';
    if (name && regex.test(name)) {
      found = obj;
    }
  });
  return found;
}

export function measureHeadAnatomy(
  root: any,
  bones: Record<string, any>,
  headAnchor: THREE.Group | null,
  dim: ReturnType<typeof measureSkeletonDimensions>,
  options: WardrobeRenderOptions = {}
): HeadAnatomyMeasurements {
  const hr = dim?.headR || 0.104;
  root?.updateMatrixWorld?.(true);
  headAnchor?.updateWorldMatrix?.(true, false);

  const pHead = getWorldPos(bones?.head);
  const toHeadLocal = (worldPos: THREE.Vector3 | null): THREE.Vector3 | null => {
    if (!worldPos) return null;
    if (headAnchor?.worldToLocal) {
      return headAnchor.worldToLocal(worldPos.clone());
    }
    return pHead ? worldPos.clone().sub(pHead) : worldPos.clone();
  };

  let rawCrownY =
    pHead && Number.isFinite(dim?.boxMaxY)
      ? THREE.MathUtils.clamp(dim.boxMaxY - pHead.y, hr * 1.45, hr * 2.45)
      : hr * 1.85;
  if (bones?.head?.userData) {
    if (!Number.isFinite(bones.head.userData.__restCrownY)) {
      bones.head.userData.__restCrownY = rawCrownY;
    } else {
      rawCrownY = bones.head.userData.__restCrownY;
    }
  }
  const crownY = rawCrownY;

  const leftEyeBone =
    options.vrm?.humanoid?.getNormalizedBoneNode?.('leftEye') ||
    findFacialBone(root, /^(?:bip01[_ ]*l[_ ]*eye|mixamorig:?lefteye|lefteye|j_adj_l_faceeye|l_eye|eye_l)$/i);
  const rightEyeBone =
    options.vrm?.humanoid?.getNormalizedBoneNode?.('rightEye') ||
    findFacialBone(root, /^(?:bip01[_ ]*r[_ ]*eye|mixamorig:?righteye|righteye|j_adj_r_faceeye|r_eye|eye_r)$/i);
  const browBone = findFacialBone(root, /^(?:bip01[_ ]*mmiddleeyebrow|middleeyebrow)$/i);
  const noseBone = findFacialBone(root, /^(?:bip01[_ ]*mnose|nose)$/i);
  const jawBone = findFacialBone(root, /^(?:bip01[_ ]*mjaw|jaw)$/i);

  const lEyeLocal = toHeadLocal(getWorldPos(leftEyeBone));
  const rEyeLocal = toHeadLocal(getWorldPos(rightEyeBone));
  const browLocal = toHeadLocal(getWorldPos(browBone));
  const noseLocal = toHeadLocal(getWorldPos(noseBone));
  const jawLocal = toHeadLocal(getWorldPos(jawBone));

  const hasEyeBones = Boolean(lEyeLocal && rEyeLocal);
  const eyeY = hasEyeBones ? (lEyeLocal!.y + rEyeLocal!.y) * 0.5 : crownY * 0.46;
  const eyeCenterZ = hasEyeBones ? (lEyeLocal!.z + rEyeLocal!.z) * 0.5 : hr * 0.62;
  const eyeHalfSpacing = hasEyeBones
    ? THREE.MathUtils.clamp(Math.abs(lEyeLocal!.x - rEyeLocal!.x) * 0.5, 0.024, 0.040)
    : hr * 0.30;

  let eyeFrontZ: number;
  if (browLocal) {
    eyeFrontZ = THREE.MathUtils.clamp(Math.max(eyeCenterZ + 0.028, browLocal.z + 0.008), 0.088, 0.132);
  } else if (hasEyeBones) {
    eyeFrontZ = THREE.MathUtils.clamp(Math.max(eyeCenterZ + 0.036, hr * 0.90), 0.082, 0.125);
  } else {
    eyeFrontZ = hr * 0.96;
  }

  const mouthY = jawLocal ? jawLocal.y : eyeY - 0.056;
  const earX = THREE.MathUtils.clamp(eyeHalfSpacing * 2.56, 0.068, 0.086);
  const earY = eyeY - THREE.MathUtils.clamp(crownY * 0.155, 0.024, 0.035);
  const earZ = THREE.MathUtils.clamp(eyeCenterZ - 0.072, -0.022, 0.018);
  const hatBaseY = crownY - hr * 0.68;
  const crownShift = THREE.MathUtils.clamp(crownY - hr * 1.48, -0.02, 0.10);

  return {
    crownY,
    crownShift,
    hatBaseY,
    hasEyeBones,
    eyeY,
    eyeCenterZ,
    eyeHalfSpacing,
    eyeFrontZ,
    noseZ: noseLocal ? noseLocal.z : eyeFrontZ + 0.012,
    mouthY,
    earX,
    earY,
    earZ,
  };
}

function add3DHairStyle(headAnchor: THREE.Group, hairStyle: string, hairColor: string, hr: number, accessories: string[] = []) {
  if (!hairStyle || hairStyle === 'default') return;
  const hairMat = makeMat(hairColor, { roughness: 0.72, metalness: 0.06 });
  const grp = new THREE.Group();
  grp.name = `hair_${hairStyle}`;

  if (hairStyle === 'buzz_cut' || hairStyle === 'short_crop') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(hr * (hairStyle === 'buzz_cut' ? 1.02 : 1.08), 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    cap.position.set(0, hr * 0.62, -hr * 0.08);
    grp.add(cap);
    if (hairStyle === 'short_crop') {
      const tuft = new THREE.Mesh(new THREE.BoxGeometry(hr * 1.15, hr * 0.32, hr * 0.95), hairMat);
      tuft.position.set(0, hr * 1.48, hr * 0.15);
      tuft.rotation.x = 0.2;
      grp.add(tuft);
    }
  } else if (hairStyle === 'undercut' || hairStyle === 'mohawk') {
    const isMohawk = hairStyle === 'mohawk';
    const crest = new THREE.Mesh(
      new THREE.BoxGeometry(hr * (isMohawk ? 0.34 : 0.92), hr * (isMohawk ? 0.72 : 0.48), hr * 1.75),
      hairMat
    );
    crest.position.set(0, hr * (isMohawk ? 1.65 : 1.55), -hr * 0.05);
    crest.rotation.x = 0.12;
    grp.add(crest);
    if (!isMohawk) {
      const base = new THREE.Mesh(
        new THREE.SphereGeometry(hr * 1.02, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
        hairMat
      );
      base.position.set(0, hr * 0.64, -hr * 0.08);
      grp.add(base);
    }
  } else if (hairStyle === 'side_part' || hairStyle === 'wavy_bob' || hairStyle === 'long_waves') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(hr * 1.12, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    cap.position.set(0, hr * 0.64, -hr * 0.1);
    grp.add(cap);

    const dropLen = hairStyle === 'side_part' ? hr * 1.2 : hairStyle === 'wavy_bob' ? hr * 2.15 : hr * 3.4;
    const backCurtain = new THREE.Mesh(new THREE.CylinderGeometry(hr * 1.05, hr * 1.18, dropLen, 18), hairMat);
    backCurtain.position.set(0, hr * 0.65 - dropLen * 0.45, -hr * 0.48);
    grp.add(backCurtain);

    [-1, 1].forEach((side) => {
      const lock = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.28, hr * 0.24, dropLen * 0.88, 12), hairMat);
      lock.position.set(side * hr * 0.94, hr * 0.62 - dropLen * 0.38, -hr * 0.02);
      lock.rotation.z = side * 0.08;
      grp.add(lock);
    });
  } else if (hairStyle === 'high_ponytail' || hairStyle === 'top_bun') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(hr * 1.08, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    cap.position.set(0, hr * 0.62, -hr * 0.08);
    grp.add(cap);
    if (hairStyle === 'top_bun') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.54, 18, 16), hairMat);
      bun.position.set(0, hr * 1.75, -hr * 0.35);
      grp.add(bun);
    } else {
      const tail = new THREE.Mesh(new THREE.ConeGeometry(hr * 0.44, hr * 2.3, 14), hairMat);
      tail.position.set(0, hr * 0.85, -hr * 1.15);
      tail.rotation.x = -Math.PI * 0.72;
      grp.add(tail);
    }
  } else if (hairStyle === 'afro') {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(hr * 1.56, 24, 20), hairMat);
    crown.position.set(0, hr * 0.88, -hr * 0.14);
    grp.add(crown);
  } else if (hairStyle === 'dreadlocks' || hairStyle === 'braids') {
    const accList = Array.isArray(accessories) ? accessories : [];
    const hasHelmetOrHat = accList.some((a) => /helmet|hat|beanie|cap|beret|bandana|hood|crown/i.test(String(a)));
    if (!hasHelmetOrHat) {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(hr * 1.04, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.46),
        hairMat
      );
      cap.position.set(0, hr * 0.78, -hr * 0.12);
      grp.add(cap);
    }
    const count = hairStyle === 'braids' ? 2 : 9;
    for (let i = 0; i < count; i++) {
      const angle =
        hairStyle === 'braids' ? (i === 0 ? -Math.PI * 0.18 : Math.PI * 1.18) : -Math.PI * 0.25 + (i / (count - 1)) * Math.PI * 1.5;
      const len = hairStyle === 'braids' ? hr * 2.4 : hr * 2.2;
      const strand = new THREE.Mesh(new THREE.CylinderGeometry(hr * (hairStyle === 'braids' ? 0.13 : 0.11), hr * 0.08, len, 10), hairMat);
      if (hairStyle === 'braids') {
        const side = i === 0 ? -1 : 1;
        strand.position.set(side * hr * 0.96, hr * 0.54 - len * 0.42, -hr * 0.22);
        strand.rotation.z = side * 0.12;
      } else {
        strand.position.set(Math.cos(angle) * hr * 0.96, hr * 0.52 - len * 0.42, -Math.abs(Math.sin(angle)) * hr * 0.78);
        strand.rotation.z = Math.cos(angle) * 0.14;
      }
      grp.add(strand);
    }
  }

  headAnchor.add(grp);
}

function addTopGarmentGeometry(
  chestAnchor: THREE.Group,
  lArmAnchor: THREE.Group | null,
  rArmAnchor: THREE.Group | null,
  profile: AvatarCustomizationProfile,
  dim: ReturnType<typeof measureSkeletonDimensions>
) {
  const top = profile.topGarment;
  if (!top || top === 'none') return;

  const primary = profile.clothingColor || '#1e293b';
  const secondary = profile.secondaryColor || '#f8fafc';
  const accent = profile.accentColor || '#06b6d4';

  const isGlossy = top === 'wetsuit_rashguard' || top === 'leather_moto' || top === 'space_suit';
  const mainMat = makeMat(primary, { roughness: isGlossy ? 0.28 : 0.62, metalness: top === 'space_suit' ? 0.35 : 0.08 });
  const secMat = makeMat(secondary, { roughness: 0.5, metalness: 0.1 });
  const accMat = makeMat(accent, { roughness: 0.35, metalness: 0.25 });

  const w = dim.torsoW;
  const h = dim.torsoH;
  const d = dim.torsoD;

  // Center torso shell over chest/mid-torso so it wraps snugly without inflating like a sphere
  const shellThickness = top === 'puffer_parka' || top === 'football_pads' ? 1.18 : top === 'athletic_tank' ? 1.03 : 1.09;
  const bodyY = -h * 0.22;

  if (top === 'puffer_parka') {
    for (let ring = 0; ring < 4; ring++) {
      const baffle = new THREE.Mesh(
        new THREE.CylinderGeometry(w * (0.56 - ring * 0.01), w * (0.55 - ring * 0.01), h * 0.24, 18),
        ring === 1 ? secMat : mainMat
      );
      baffle.scale.set(1, 1, d / w);
      baffle.position.set(0, bodyY + h * (0.34 - ring * 0.23), 0);
      chestAnchor.add(baffle);
    }
    const collar = new THREE.Mesh(new THREE.TorusGeometry(w * 0.34, 0.036, 10, 24), secMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, h * 0.26, 0);
    chestAnchor.add(collar);
  } else if (top === 'football_pads') {
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.6, w * 0.46, h * 0.92, 16), mainMat);
    torso.scale.set(1, 1, d / w);
    torso.position.set(0, bodyY, 0);
    chestAnchor.add(torso);
    [-1, 1].forEach((side) => {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, h * 0.22, d * 1.18), secMat);
      pad.position.set(side * w * 0.46, h * 0.16, 0);
      pad.rotation.z = -side * 0.16;
      chestAnchor.add(pad);
    });
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w * 0.54, 0.025, d * 1.08), accMat);
    stripe.position.set(0, bodyY + h * 0.12, 0);
    chestAnchor.add(stripe);
  } else if (top === 'trench_coat' || top === 'lab_coat' || top === 'medieval_cloak') {
    const coatH = top === 'medieval_cloak' ? h * 1.45 : h * 1.32;
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.54, w * 0.66, coatH, 18, 1, true), mainMat);
    coat.material.side = THREE.DoubleSide;
    coat.scale.set(1, 1, (d * 1.08) / w);
    coat.position.set(0, bodyY - coatH * 0.16, 0);
    chestAnchor.add(coat);

    if (top === 'trench_coat') {
      const belt = new THREE.Mesh(new THREE.TorusGeometry(w * 0.53, 0.018, 8, 24), secMat);
      belt.rotation.x = Math.PI / 2;
      belt.scale.set(1, (d * 1.08) / w, 1);
      belt.position.set(0, bodyY - h * 0.2, 0);
      chestAnchor.add(belt);
    } else if (top === 'medieval_cloak') {
      const cape = new THREE.Mesh(new THREE.BoxGeometry(w * 1.06, coatH * 0.95, 0.024), accMat);
      cape.position.set(0, bodyY - coatH * 0.15, -d * 0.55);
      cape.rotation.x = 0.08;
      chestAnchor.add(cape);
    }
  } else {
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.53 * shellThickness, w * 0.47 * shellThickness, h * 0.96, 18),
      mainMat
    );
    shell.scale.set(1, 1, d / w);
    shell.position.set(0, bodyY, 0);
    chestAnchor.add(shell);

    if (top === 'sports_jersey' || top === 'varsity_jacket' || top === 'safety_vest') {
      const chestBand = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, h * 0.15, d * 1.08), secMat);
      chestBand.position.set(0, bodyY + h * 0.06, 0);
      chestAnchor.add(chestBand);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.022, d * 1.09), accMat);
      trim.position.set(0, bodyY - h * 0.05, 0);
      chestAnchor.add(trim);
    } else if (top === 'hoodie') {
      const hood = new THREE.Mesh(new THREE.TorusGeometry(w * 0.36, 0.045, 10, 22), mainMat);
      hood.rotation.x = Math.PI / 2 - 0.3;
      hood.position.set(0, h * 0.24, -d * 0.25);
      chestAnchor.add(hood);
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(w * 0.54, h * 0.22, 0.03), secMat);
      pocket.position.set(0, bodyY - h * 0.28, d * 0.52);
      chestAnchor.add(pocket);
    } else if (top === 'leather_moto' || top === 'tuxedo_jacket') {
      [-1, 1].forEach((side) => {
        const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.055, h * 0.5, 0.024), secMat);
        lapel.position.set(side * 0.055, bodyY + h * 0.14, d * 0.51);
        lapel.rotation.z = side * 0.24;
        chestAnchor.add(lapel);
      });
    } else if (top === 'chef_coat_apron') {
      const apron = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, h * 0.72, 0.02), secMat);
      apron.position.set(0, bodyY - h * 0.18, d * 0.53);
      chestAnchor.add(apron);
    } else if (top === 'space_suit') {
      const chestPack = new THREE.Mesh(new THREE.BoxGeometry(w * 0.52, h * 0.38, 0.065), secMat);
      chestPack.position.set(0, bodyY + h * 0.1, d * 0.55);
      const coreBtn = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.072), accMat);
      coreBtn.position.set(0, bodyY + h * 0.1, d * 0.55);
      chestAnchor.add(chestPack, coreBtn);
    }
  }

  // Sleeves on upper arms for long-sleeve garments
  const hasLongSleeves = !['sports_jersey', 'athletic_tank', 'utility_vest', 'safety_vest', 'resort_shirt'].includes(top);
  if (hasLongSleeves) {
    const sleeveMat = top === 'varsity_jacket' ? secMat : mainMat;
    const radiusTop = top === 'puffer_parka' ? 0.074 : 0.062;
    [lArmAnchor, rArmAnchor].forEach((armA) => {
      if (!armA) return;
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(radiusTop, radiusTop * 0.85, dim.upperArmLen * 0.92, 12),
        sleeveMat
      );
      sleeve.position.set(0, -dim.upperArmLen * 0.45, 0);
      armA.add(sleeve);
    });
  }
}

function addBottomGarmentGeometry(
  hipsAnchor: THREE.Group | null,
  lThighAnchor: THREE.Group | null,
  rThighAnchor: THREE.Group | null,
  lCalfAnchor: THREE.Group | null,
  rCalfAnchor: THREE.Group | null,
  lFootAnchor: THREE.Group | null,
  rFootAnchor: THREE.Group | null,
  profile: AvatarCustomizationProfile,
  dim: ReturnType<typeof measureSkeletonDimensions>
) {
  const bottom = profile.bottomGarment;
  if (!bottom || bottom === 'none') return;

  const isDarkDenim = bottom === 'denim_jeans';
  const col = isDarkDenim ? '#1e3a8a' : profile.secondaryColor || '#1e293b';
  const accCol = profile.accentColor || '#f97316';
  const legMat = makeMat(col, { roughness: bottom === 'wetsuit_legs' ? 0.3 : 0.7 });
  const accMat = makeMat(accCol, { roughness: 0.4 });
  const bootMat = makeMat('#1c1917', { roughness: 0.45, metalness: 0.15 });

  if (hipsAnchor) {
    const waistBand = new THREE.Mesh(
      new THREE.CylinderGeometry(dim.torsoW * 0.48, dim.torsoW * 0.5, 0.09, 16),
      legMat
    );
    waistBand.scale.set(1, 1, dim.torsoD / dim.torsoW);
    hipsAnchor.add(waistBand);
  }

  const thighR = bottom === 'snow_pants' || bottom === 'skate_cargo' ? 0.105 : 0.088;
  const thighRatio = bottom === 'athletic_shorts' || bottom === 'soccer_shinguards' ? 0.56 : 0.94;

  [lThighAnchor, rThighAnchor].forEach((thA) => {
    if (!thA) return;
    const legWrap = new THREE.Mesh(
      new THREE.CylinderGeometry(thighR, thighR * 0.88, dim.thighLen * thighRatio, 14),
      legMat
    );
    legWrap.position.set(0, -dim.thighLen * thighRatio * 0.48, 0);
    thA.add(legWrap);
    if (bottom === 'skate_cargo') {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.12, 0.09), accMat);
      pocket.position.set(thA === lThighAnchor ? 0.09 : -0.09, -dim.thighLen * 0.48, 0);
      thA.add(pocket);
    }
  });

  if (bottom === 'snow_pants' || bottom === 'skate_cargo' || bottom === 'denim_jeans' || bottom === 'wetsuit_legs' || bottom === 'formal_trousers' || bottom === 'western_chaps') {
    const calfR = bottom === 'snow_pants' || bottom === 'skate_cargo' ? 0.092 : 0.072;
    [lCalfAnchor, rCalfAnchor].forEach((cfA) => {
      if (!cfA) return;
      const shinWrap = new THREE.Mesh(
        new THREE.CylinderGeometry(calfR, calfR * 0.85, dim.calfLen * 0.88, 12),
        bottom === 'western_chaps' ? makeMat('#78350f', { roughness: 0.6 }) : legMat
      );
      shinWrap.position.set(0, -dim.calfLen * 0.44, 0);
      cfA.add(shinWrap);
    });
  } else if (bottom === 'soccer_shinguards' || bottom === 'hiking_boots_gaiters') {
    [lCalfAnchor, rCalfAnchor].forEach((cfA) => {
      if (!cfA) return;
      const guard = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.062, dim.calfLen * 0.58, 12),
        bottom === 'soccer_shinguards' ? accMat : makeMat('#44403c')
      );
      guard.position.set(0, -dim.calfLen * 0.55, 0.015);
      cfA.add(guard);
    });
  }

  if (bottom === 'snow_pants' || bottom === 'hiking_boots_gaiters' || bottom === 'western_chaps' || bottom === 'skate_cargo') {
    [lFootAnchor, rFootAnchor].forEach((ftA) => {
      if (!ftA) return;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.24), bootMat);
      boot.position.set(0, 0.01, 0.04);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.116, 0.025, 0.25), accMat);
      sole.position.set(0, -0.028, 0.04);
      ftA.add(boot, sole);
    });
  }
}

export function applyAvatarWardrobe3D(
  root: any,
  rawProfile?: Partial<AvatarCustomizationProfile> | null,
  options: WardrobeRenderOptions = {}
): void {
  if (!root) return;
  disposeWardrobeAttachments(root);

  const p = normalizeAvatarCustomization(rawProfile);
  const bones = captureAvatarRigRestState(root, options.vrm);
  const dim = measureSkeletonDimensions(root, bones);

  const headBone = bones.head;
  const neckBone = bones.neck || bones.spine2 || headBone;
  const chestBone = bones.spine2 || bones.spine1 || bones.spine || neckBone;
  const hipsBone = bones.hips || bones.spine;
  const lArmBone = bones.leftUpperArm;
  const rArmBone = bones.rightUpperArm;
  const lForeBone = bones.leftForeArm;
  const rForeBone = bones.rightForeArm;
  const lHandBone = bones.leftHand;
  const rHandBone = bones.rightHand;
  const lThighBone = bones.leftUpLeg;
  const rThighBone = bones.rightUpLeg;
  const lCalfBone = bones.leftLeg;
  const rCalfBone = bones.rightLeg;
  const lFootBone = bones.leftFoot;
  const rFootBone = bones.rightFoot;
  const leftRingBone =
    options.vrm?.humanoid?.getNormalizedBoneNode?.('leftRingProximal') ||
    options.vrm?.humanoid?.getNormalizedBoneNode?.('leftHand') ||
    lHandBone;

  const headA = headBone ? createRigCalibratedAnchor(headBone, 'wardrobe_head') : null;
  const neckA = neckBone ? createRigCalibratedAnchor(neckBone, 'wardrobe_neck') : null;
  const chestA = chestBone ? createRigCalibratedAnchor(chestBone, 'wardrobe_chest') : null;
  const hipsA = hipsBone ? createRigCalibratedAnchor(hipsBone, 'wardrobe_hips') : null;
  const lArmA = lArmBone ? createRigCalibratedAnchor(lArmBone, 'wardrobe_l_arm') : null;
  const rArmA = rArmBone ? createRigCalibratedAnchor(rArmBone, 'wardrobe_r_arm') : null;
  const lForeA = lForeBone ? createRigCalibratedAnchor(lForeBone, 'wardrobe_l_fore') : null;
  const rForeA = rForeBone ? createRigCalibratedAnchor(rForeBone, 'wardrobe_r_fore') : null;
  const lHandA = lHandBone ? createRigCalibratedAnchor(lHandBone, 'wardrobe_l_hand') : null;
  const rHandA = rHandBone ? createRigCalibratedAnchor(rHandBone, 'wardrobe_r_hand') : null;
  const ringA = leftRingBone ? createRigCalibratedAnchor(leftRingBone, 'wardrobe_ring') : null;
  const lThighA = lThighBone ? createRigCalibratedAnchor(lThighBone, 'wardrobe_l_thigh') : null;
  const rThighA = rThighBone ? createRigCalibratedAnchor(rThighBone, 'wardrobe_r_thigh') : null;
  const lCalfA = lCalfBone ? createRigCalibratedAnchor(lCalfBone, 'wardrobe_l_calf') : null;
  const rCalfA = rCalfBone ? createRigCalibratedAnchor(rCalfBone, 'wardrobe_r_calf') : null;
  const lFootA = lFootBone ? createRigCalibratedAnchor(lFootBone, 'wardrobe_l_foot') : null;
  const rFootA = rFootBone ? createRigCalibratedAnchor(rFootBone, 'wardrobe_r_foot') : null;

  const hr = dim.headR;
  const hairCol = p.hairColor || '#3b2618';
  const mainCol = p.clothingColor || '#0ea5e9';
  const accCol = p.accentColor || '#06b6d4';
  const accSet = new Set(p.accessories || []);

  const anatomy = headA ? measureHeadAnatomy(root, bones, headA, dim, options) : null;
  const crownShift = anatomy ? anatomy.crownShift : 0;

  // 1. Sculpted 3D Hairstyle
  if (headA && p.hairStyle && p.hairStyle !== 'default') {
    add3DHairStyle(headA, p.hairStyle, hairCol, hr, p.accessories);
    const addedHair = headA.getObjectByName(`hair_${p.hairStyle}`);
    if (addedHair) addedHair.position.y += crownShift;
  }

  // 2. Sculpted 3D Outerwear & Tops
  if (chestA && p.topGarment !== 'none') {
    addTopGarmentGeometry(chestA, lArmA, rArmA, p, dim);
  }

  // 3. Sculpted 3D Bottoms & Boots
  if (p.bottomGarment !== 'none') {
    addBottomGarmentGeometry(hipsA, lThighA, rThighA, lCalfA, rCalfA, lFootA, rFootA, p, dim);
  }

  // 4. All Headwear, Helmets, Masks, Eyewear & Facial Hair
  if (headA && anatomy) {
    const hatGroup = new THREE.Group();
    hatGroup.name = 'acc_headwear';
    hatGroup.position.y = crownShift;
    headA.add(hatGroup);

    // Hats & Helmets
    if (accSet.has('top_hat')) {
      const m = makeMat('#0f172a', { roughness: 0.35 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(hr * 1.48, hr * 1.48, 0.012, 28), m);
      brim.position.set(0, hr * 1.12, 0);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.96, hr * 0.92, hr * 1.32, 28), m);
      crown.position.set(0, hr * 1.78, 0);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.95, hr * 0.94, 0.025, 28), makeMat('#b91c1c'));
      band.position.set(0, hr * 1.24, 0);
      hatGroup.add(brim, crown, band);
    }
    if (accSet.has('fedora_hat')) {
      const m = makeMat('#1f2937', { roughness: 0.78 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(hr * 1.42, hr * 1.42, 0.01, 28), m);
      brim.position.set(0, hr * 1.05, 0.01);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.84, hr * 0.98, hr * 0.84, 24), m);
      crown.position.set(0, hr * 1.44, 0);
      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.96, hr * 0.98, 0.024, 24), makeMat('#0f172a'));
      ribbon.position.set(0, hr * 1.15, 0);
      hatGroup.add(brim, crown, ribbon);
    }
    if (accSet.has('beanie_hat') || accSet.has('santa_hat')) {
      const isSanta = accSet.has('santa_hat');
      const m = makeMat(isSanta ? '#dc2626' : mainCol, { roughness: 0.85 });
      const dome = new THREE.Mesh(
        isSanta ? new THREE.ConeGeometry(hr * 1.14, hr * 2.2, 20) : new THREE.SphereGeometry(hr * 1.16, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
        m
      );
      dome.position.set(0, isSanta ? hr * 1.75 : hr * 0.72, -hr * 0.08);
      if (isSanta) dome.rotation.x = -0.25;
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(hr * 1.08, 0.026, 10, 28), isSanta ? makeMat('#f8fafc') : m);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0, hr * 0.78, -hr * 0.06);
      hatGroup.add(dome, cuff);
      if (isSanta) {
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), makeMat('#f8fafc'));
        pom.position.set(0, hr * 2.75, -hr * 0.38);
        hatGroup.add(pom);
      }
    }
    if (accSet.has('baseball_cap') || accSet.has('backwards_cap')) {
      const backwards = accSet.has('backwards_cap');
      const m = makeMat(mainCol, { roughness: 0.65 });
      const crown = new THREE.Mesh(new THREE.SphereGeometry(hr * 1.14, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.54), m);
      crown.position.set(0, hr * 0.7, -hr * 0.05);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(hr * 1.05, hr * 1.05, 0.01, 20, 1, false, -Math.PI * 0.45, Math.PI * 0.9), m);
      brim.position.set(0, hr * 0.74, backwards ? -hr * 0.52 : hr * 0.52);
      brim.rotation.y = backwards ? Math.PI : 0;
      const patch = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.028, 0.01), makeMat(accCol));
      patch.position.set(0, hr * 1.06, backwards ? -hr * 1.08 : hr * 1.08);
      hatGroup.add(crown, brim, patch);
    }
    if (accSet.has('bucket_hat') || accSet.has('straw_sun_hat') || accSet.has('boonie_hat') || accSet.has('cowboy_hat')) {
      const isStraw = accSet.has('straw_sun_hat');
      const isCowboy = accSet.has('cowboy_hat');
      const col = isStraw ? '#eab308' : isCowboy ? '#78350f' : accSet.has('boonie_hat') ? '#4d7c0f' : mainCol;
      const hatMat = makeMat(col, { roughness: 0.8 });
      const brimR = isStraw ? hr * 2.15 : isCowboy ? hr * 1.75 : hr * 1.55;
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(brimR, brimR, 0.012, 28), hatMat);
      brim.position.set(0, hr * 0.96, 0);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.92, hr * 1.06, hr * 0.78, 22), hatMat);
      crown.position.set(0, hr * 1.35, 0);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(hr * 1.06, hr * 1.07, 0.024, 22), makeMat(isStraw ? '#f43f5e' : '#1c1917'));
      band.position.set(0, hr * 1.06, 0);
      hatGroup.add(brim, crown, band);
    }
    if (accSet.has('beret_hat')) {
      const m = makeMat('#7f1d1d', { roughness: 0.85 });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(hr * 1.32, hr * 1.1, 0.055, 22), m);
      disc.position.set(hr * 0.16, hr * 1.05, -0.02);
      disc.rotation.z = -0.25;
      hatGroup.add(disc);
    }
    if (accSet.has('fur_trapper_hat')) {
      const m = makeMat(mainCol, { roughness: 0.8 });
      const furMat = makeMat('#d6d3d1', { roughness: 0.95 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(hr * 1.18, 20, 14), m);
      dome.scale.set(1.05, 0.88, 1.08);
      dome.position.set(0, hr * 0.85, -0.01);
      hatGroup.add(dome);
      [-1, 1].forEach((side) => {
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.036, hr * 1.35, hr * 0.65), furMat);
        flap.position.set(side * hr * 1.16, hr * 0.18, 0);
        hatGroup.add(flap);
      });
    }
    if (accSet.has('snow_helmet') || accSet.has('skate_helmet') || accSet.has('aero_bike_helmet') || accSet.has('safety_hard_hat')) {
      const isBike = accSet.has('aero_bike_helmet');
      const isHard = accSet.has('safety_hard_hat');
      const shellCol = isHard ? '#facc15' : mainCol;
      const shellMat = makeMat(shellCol, { roughness: 0.42, metalness: 0.14 });
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(hr * (isHard ? 1.15 : 1.12), 24, 18, 0, Math.PI * 2, 0, Math.PI * (isHard ? 0.5 : 0.52)),
        shellMat
      );
      shell.scale.set(1.01, isBike ? 0.9 : 0.96, isBike ? 1.2 : 1.04);
      shell.position.set(0, hr * 0.80, isBike ? -hr * 0.16 : -hr * 0.04);
      hatGroup.add(shell);
      if (isHard) {
        const bill = new THREE.Mesh(new THREE.BoxGeometry(hr * 1.22, 0.014, hr * 0.62), shellMat);
        bill.position.set(0, hr * 0.74, hr * 1.06);
        hatGroup.add(bill);
      } else {
        const stripe = new THREE.Mesh(
          new THREE.TorusGeometry(hr * 1.11, 0.012, 8, 28, Math.PI * 0.85),
          makeMat(accCol, { roughness: 0.35 })
        );
        stripe.rotation.y = Math.PI / 2;
        stripe.rotation.z = Math.PI * 0.08;
        stripe.position.set(0, hr * 0.80, -hr * 0.04);
        hatGroup.add(stripe);
      }
    }
    if (accSet.has('football_helmet')) {
      const shellMat = makeMat(mainCol, { roughness: 0.18, metalness: 0.35 });
      const cageMat = makeMat('#e2e8f0', { roughness: 0.25, metalness: 0.85 });
      const shell = new THREE.Mesh(new THREE.SphereGeometry(hr * 1.3, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.7), shellMat);
      shell.position.set(0, hr * 0.56, -hr * 0.06);
      const barTop = new THREE.Mesh(new THREE.TorusGeometry(hr * 1.05, 0.01, 8, 22, Math.PI * 0.82), cageMat);
      barTop.rotation.x = Math.PI / 2;
      barTop.position.set(0, hr * 0.18, hr * 0.22);
      const barBot = new THREE.Mesh(new THREE.TorusGeometry(hr * 1.02, 0.01, 8, 22, Math.PI * 0.82), cageMat);
      barBot.rotation.x = Math.PI / 2;
      barBot.position.set(0, -hr * 0.14, hr * 0.22);
      hatGroup.add(shell, barTop, barBot);
    }
    if (accSet.has('space_helmet')) {
      const shellMat = makeMat('#f8fafc', { roughness: 0.18, metalness: 0.35 });
      const goldVisor = makeMat('#f59e0b', { roughness: 0.08, metalness: 0.92, emissive: '#b45309', emissiveIntensity: 0.25 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(hr * 1.55, 24, 20), shellMat);
      dome.position.set(0, hr * 0.38, -hr * 0.05);
      const visor = new THREE.Mesh(new THREE.SphereGeometry(hr * 1.46, 24, 18, -Math.PI * 0.38, Math.PI * 0.76, Math.PI * 0.22, Math.PI * 0.45), goldVisor);
      visor.rotation.y = Math.PI / 2;
      visor.position.set(0, hr * 0.4, hr * 0.16);
      hatGroup.add(dome, visor);
    }
    if (accSet.has('chef_toque')) {
      const m = makeMat('#ffffff', { roughness: 0.7 });
      const band = new THREE.Mesh(new THREE.CylinderGeometry(hr * 1.06, hr * 1.02, hr * 0.75, 22), m);
      band.position.set(0, hr * 1.38, 0);
      const puff = new THREE.Mesh(new THREE.SphereGeometry(hr * 1.24, 20, 16), m);
      puff.scale.set(1, 0.78, 1);
      puff.position.set(0, hr * 1.98, 0);
      hatGroup.add(band, puff);
    }
    if (accSet.has('royal_crown') || accSet.has('tiara')) {
      const isCrown = accSet.has('royal_crown');
      const m = makeMat(isCrown ? '#f59e0b' : '#e2e8f0', { roughness: 0.14, metalness: 0.95 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(hr * (isCrown ? 1.0 : 0.92), 0.012, 10, 32), m);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, hr * 0.96, 0.01);
      hatGroup.add(ring);
      const spikes = isCrown ? 6 : 5;
      for (let i = 0; i < spikes; i++) {
        const ang = isCrown ? (i / spikes) * Math.PI * 2 : -Math.PI * 0.35 + (i / (spikes - 1)) * Math.PI * 0.7;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.016, isCrown ? 0.06 : 0.04, 6), m);
        cone.position.set(Math.sin(ang) * hr * 0.96, hr * 1.18, Math.cos(ang) * hr * 0.96);
        hatGroup.add(cone);
      }
    }
    if (accSet.has('wizard_hat') || accSet.has('viking_helmet') || accSet.has('pirate_hat')) {
      const isViking = accSet.has('viking_helmet');
      const m = makeMat(isViking ? '#64748b' : '#312e81', { roughness: isViking ? 0.3 : 0.75, metalness: isViking ? 0.8 : 0.1 });
      if (isViking) {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(hr * 1.18, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), m);
        dome.position.set(0, hr * 0.75, 0);
        hatGroup.add(dome);
        [-1, 1].forEach((side) => {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.025, hr * 1.1, 10), makeMat('#fef3c7'));
          horn.position.set(side * hr * 1.15, hr * 1.18, 0);
          horn.rotation.z = -side * 0.85;
          hatGroup.add(horn);
        });
      } else {
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(hr * 1.7, hr * 1.7, 0.012, 24), m);
        brim.position.set(0, hr * 0.98, 0);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(hr * 1.0, accSet.has('wizard_hat') ? hr * 2.5 : hr * 1.1, 20), m);
        cone.position.set(0, hr * (accSet.has('wizard_hat') ? 2.15 : 1.5), 0);
        hatGroup.add(brim, cone);
      }
    }
    if (accSet.has('flower_crown')) {
      const cols = ['#f43f5e', '#f59e0b', '#ec4899', '#22d3ee', '#a855f7'];
      for (let i = 0; i < 9; i++) {
        const ang = (i / 9) * Math.PI * 2;
        const blossom = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), makeMat(cols[i % cols.length], { roughness: 0.5 }));
        blossom.position.set(Math.sin(ang) * hr * 1.08, hr * 0.85, Math.cos(ang) * hr * 1.08);
        hatGroup.add(blossom);
      }
    }

    // Eyewear, Goggles & Visors
    if (accSet.has('ski_goggles') || accSet.has('cyber_visor') || accSet.has('sport_wrap_shades') || accSet.has('vr_headset') || accSet.has('snorkel_mask')) {
      const isSki = accSet.has('ski_goggles');
      const isVR = accSet.has('vr_headset');
      const isSnorkel = accSet.has('snorkel_mask');
      const lensMat = makeMat(
        isSki ? '#f97316' : isVR ? '#0f172a' : isSnorkel ? '#7dd3fc' : '#06b6d4',
        {
          roughness: 0.12,
          metalness: isVR ? 0.45 : 0.78,
          emissive: accSet.has('cyber_visor') ? '#0891b2' : isSki ? '#ea580c' : undefined,
          emissiveIntensity: 0.35,
          transparent: true,
          opacity: isSki ? 0.92 : isSnorkel ? 0.55 : 0.85,
        }
      );
      const frameMat = makeMat('#0f172a', { roughness: 0.45 });
      const shieldY = isSki ? anatomy.crownY - 0.035 : anatomy.eyeY;
      const shieldZ = anatomy.eyeFrontZ + (isVR ? 0.014 : 0.004);
      const shield = new THREE.Mesh(
        new THREE.BoxGeometry(hr * (isSki ? 1.38 : 1.56), hr * (isVR ? 0.62 : isSki ? 0.34 : 0.42), hr * (isVR ? 0.48 : 0.12)),
        lensMat
      );
      shield.position.set(0, shieldY, shieldZ);
      if (isSki) shield.rotation.x = -0.22;
      const strap = new THREE.Mesh(new THREE.TorusGeometry(anatomy.earX + 0.008, 0.010, 8, 28), frameMat);
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, shieldY, anatomy.earZ);
      headA.add(shield, strap);
      if (isSnorkel) {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, hr * 2.2, 10), makeMat('#facc15'));
        tube.position.set(anatomy.earX + 0.025, anatomy.eyeY + hr * 0.55, anatomy.earZ + 0.02);
        headA.add(tube);
      }
    }
    if (accSet.has('glasses') || accSet.has('aviator_shades') || accSet.has('matrix_sunglasses') || accSet.has('retro_round_shades') || accSet.has('steampunk_goggles') || accSet.has('monocle')) {
      const isDark = accSet.has('aviator_shades') || accSet.has('matrix_sunglasses');
      const isAmber = accSet.has('retro_round_shades');
      const isBrass = accSet.has('steampunk_goggles');
      const isPlainGlasses = accSet.has('glasses');
      const rimMat = makeMat(isBrass || accSet.has('monocle') ? '#d97706' : '#18181b', { metalness: 0.88, roughness: 0.18 });
      const glassMat = makeMat(
        isDark ? '#020617' : isAmber ? '#f59e0b' : isBrass ? '#10b981' : '#e0f2fe',
        { metalness: isDark ? 0.9 : 0.15, roughness: 0.08, transparent: true, opacity: isDark ? 0.9 : isPlainGlasses ? 0.28 : 0.45 }
      );
      const eyewearGrp = new THREE.Group();
      eyewearGrp.name = 'acc_eyewear';
      eyewearGrp.userData.eyeY = anatomy.eyeY;
      eyewearGrp.userData.mouthY = anatomy.mouthY;

      const lensCenterX = anatomy.eyeHalfSpacing * 1.04;
      const lensR = accSet.has('matrix_sunglasses')
        ? THREE.MathUtils.clamp(anatomy.eyeHalfSpacing * 0.62, 0.016, 0.020)
        : THREE.MathUtils.clamp(anatomy.eyeHalfSpacing * 0.72, 0.018, 0.023);
      const rimTube = isPlainGlasses ? 0.0024 : 0.0032;

      const sides = accSet.has('monocle') ? [1] : [-1, 1];
      sides.forEach((side) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(lensR, rimTube, 10, 28), rimMat);
        rim.name = side > 0 ? 'acc_glasses_rim_L' : 'acc_glasses_rim_R';
        rim.position.set(side * lensCenterX, anatomy.eyeY, anatomy.eyeFrontZ);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(lensR * 0.96, 24), glassMat);
        lens.name = side > 0 ? 'acc_glasses_lens_L' : 'acc_glasses_lens_R';
        lens.position.set(side * lensCenterX, anatomy.eyeY, anatomy.eyeFrontZ - 0.001);
        eyewearGrp.add(rim, lens);

        if (!accSet.has('monocle')) {
          const start = new THREE.Vector3(side * (lensCenterX + lensR), anatomy.eyeY + 0.002, anatomy.eyeFrontZ);
          const end = new THREE.Vector3(side * (anatomy.earX + 0.003), anatomy.earY + 0.026, anatomy.earZ);
          const dir = end.clone().sub(start);
          const armLen = dir.length();
          if (armLen > 0.01) {
            const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0014, armLen, 8), rimMat);
            arm.name = side > 0 ? 'acc_glasses_temple_L' : 'acc_glasses_temple_R';
            arm.position.copy(start).add(end).multiplyScalar(0.5);
            arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
            eyewearGrp.add(arm);
          }
        }
      });
      if (!accSet.has('monocle')) {
        const bridgeSpan = Math.max(0.008, (lensCenterX - lensR) * 2 + 0.004);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.0032, 0.0036), rimMat);
        bridge.name = 'acc_glasses_bridge';
        bridge.position.set(0, anatomy.eyeY + 0.003, anatomy.eyeFrontZ);
        eyewearGrp.add(bridge);
      }
      headA.add(eyewearGrp);
    }
    if (accSet.has('tennis_visor') || accSet.has('golf_visor')) {
      const m = makeMat(accSet.has('golf_visor') ? '#ffffff' : mainCol, { roughness: 0.6 });
      const band = new THREE.Mesh(new THREE.TorusGeometry(hr * 1.06, 0.022, 8, 26), m);
      band.rotation.x = Math.PI / 2;
      band.position.set(0, anatomy.hatBaseY, anatomy.earZ);
      const bill = new THREE.Mesh(new THREE.CylinderGeometry(hr * 1.15, hr * 1.15, 0.01, 18, 1, false, -Math.PI * 0.42, Math.PI * 0.84), m);
      bill.position.set(0, anatomy.hatBaseY - 0.002, anatomy.eyeFrontZ - 0.035);
      headA.add(band, bill);
    }
    if (accSet.has('sweat_headband')) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(anatomy.earX + 0.012, 0.018, 8, 28), makeMat(accCol, { roughness: 0.9 }));
      band.rotation.x = Math.PI / 2;
      band.position.set(0, anatomy.hatBaseY, anatomy.earZ);
      headA.add(band);
    }

    // Masks & Wraps
    if (accSet.has('oni_mask') || accSet.has('stealth_mask') || accSet.has('gas_mask') || accSet.has('cyber_respirator') || accSet.has('ninja_veil') || accSet.has('masquerade_mask')) {
      const isUpper = accSet.has('masquerade_mask');
      const m = makeMat(accSet.has('oni_mask') ? '#991b1b' : '#0f172a', { roughness: 0.4, metalness: 0.4 });
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(hr * 1.25, hr * (isUpper ? 0.46 : 0.62), hr * 0.42),
        m
      );
      plate.position.set(0, isUpper ? anatomy.eyeY : anatomy.mouthY, anatomy.eyeFrontZ - 0.012);
      headA.add(plate);
      if (accSet.has('gas_mask')) {
        [-1, 1].forEach((side) => {
          const can = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.045, 12), makeMat('#334155'));
          can.rotation.x = Math.PI / 2;
          can.position.set(side * hr * 0.48, anatomy.mouthY - 0.004, anatomy.eyeFrontZ + 0.008);
          headA.add(can);
        });
      }
    }

    // Facial Hair
    const fStyle = accSet.has('rugged_beard')
      ? 'rugged_beard'
      : accSet.has('facial_full_beard') || p.facialHairStyle === 'full_beard' || p.facialHairStyle === 'rugged_beard'
      ? (p.facialHairStyle === 'rugged_beard' ? 'rugged_beard' : 'full_beard')
      : accSet.has('facial_stubble') || p.facialHairStyle === 'stubble'
      ? 'stubble'
      : accSet.has('facial_goatee') || p.facialHairStyle === 'goatee'
      ? 'goatee'
      : accSet.has('facial_mustache') || p.facialHairStyle === 'mustache'
      ? 'mustache'
      : accSet.has('facial_chinstrap') || p.facialHairStyle === 'chinstrap'
      ? 'chinstrap'
      : 'none';

    if (fStyle !== 'none') {
      const fCol = p.facialHairColor || hairCol;
      const fMat = makeMat(fCol, { roughness: 0.88 });
      const mY = anatomy.mouthY;
      const fZ = anatomy.eyeFrontZ;
      if (fStyle === 'full_beard' || fStyle === 'rugged_beard') {
        const drop = fStyle === 'rugged_beard' ? 0.068 : 0.040;
        const jaw = new THREE.Mesh(new THREE.TorusGeometry(anatomy.earX * 0.88, fStyle === 'rugged_beard' ? 0.032 : 0.022, 10, 26, Math.PI * 0.9), fMat);
        jaw.rotation.x = Math.PI / 2 + 0.35;
        jaw.position.set(0, mY - 0.015, anatomy.earZ + 0.04);
        const chin = new THREE.Mesh(new THREE.SphereGeometry(drop, 14, 14), fMat);
        chin.position.set(0, mY - 0.036, fZ - 0.012);
        const stache = new THREE.Mesh(new THREE.BoxGeometry(hr * 0.56, 0.014, 0.018), fMat);
        stache.position.set(0, mY + 0.012, fZ - 0.004);
        headA.add(jaw, chin, stache);
      } else if (fStyle === 'stubble' || fStyle === 'chinstrap') {
        const jaw = new THREE.Mesh(new THREE.TorusGeometry(anatomy.earX * 0.86, 0.011, 8, 24, Math.PI * 0.85), fMat);
        jaw.rotation.x = Math.PI / 2 + 0.35;
        jaw.position.set(0, mY - 0.016, anatomy.earZ + 0.038);
        headA.add(jaw);
      } else if (fStyle === 'goatee') {
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.048, 12), fMat);
        tuft.rotation.x = Math.PI;
        tuft.position.set(0, mY - 0.032, fZ - 0.008);
        const stache = new THREE.Mesh(new THREE.BoxGeometry(hr * 0.44, 0.011, 0.016), fMat);
        stache.position.set(0, mY + 0.012, fZ - 0.004);
        headA.add(tuft, stache);
      } else if (fStyle === 'mustache') {
        [-1, 1].forEach((side) => {
          const wing = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0055, 8, 14, Math.PI * 0.6), fMat);
          wing.position.set(side * 0.018, mY + 0.012, fZ - 0.003);
          wing.rotation.z = side * 0.45;
          headA.add(wing);
        });
      }
    }

    // Earrings & Ear Adornments
    if (accSet.has('silver_hoops') || accSet.has('gold_hoops')) {
      const m = makeMat(accSet.has('gold_hoops') ? '#f59e0b' : '#e2e8f0', { metalness: 0.95, roughness: 0.12 });
      const earGrp = new THREE.Group();
      earGrp.name = 'acc_earrings';
      earGrp.userData.earX = anatomy.earX;
      earGrp.userData.earY = anatomy.earY;
      [-1, 1].forEach((side) => {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.010, 0.0022, 10, 22), m);
        hoop.name = side > 0 ? 'acc_hoop_L' : 'acc_hoop_R';
        hoop.rotation.y = Math.PI / 2;
        hoop.position.set(side * anatomy.earX, anatomy.earY - 0.006, anatomy.earZ);
        earGrp.add(hoop);
      });
      headA.add(earGrp);
    }
    if (accSet.has('diamond_studs') || accSet.has('cyber_studs') || accSet.has('crystal_dangle')) {
      const col = accSet.has('cyber_studs') ? '#06b6d4' : accSet.has('crystal_dangle') ? '#10b981' : '#e0f2fe';
      const m = makeMat(col, { emissive: col, emissiveIntensity: 0.9 });
      const studGrp = new THREE.Group();
      studGrp.name = 'acc_ear_studs';
      [-1, 1].forEach((side) => {
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.0045, 0), m);
        gem.position.set(side * anatomy.earX, anatomy.earY, anatomy.earZ + 0.002);
        studGrp.add(gem);
      });
      headA.add(studGrp);
    }
    if (accSet.has('elf_ears')) {
      const m = makeMat(p.skinTone || '#fed7aa', { roughness: 0.6 });
      [-1, 1].forEach((side) => {
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.052, 8), m);
        tip.position.set(side * (anatomy.earX + 0.006), anatomy.earY + 0.022, anatomy.earZ - 0.008);
        tip.rotation.z = -side * 0.65;
        headA.add(tip);
      });
    }

    // Headphones, Earmuffs, Pilot Headset, Halo, Laurel, Cat Ears
    if (accSet.has('studio_headphones') || accSet.has('ear_muffs') || accSet.has('pilot_headset')) {
      const bandCol = accSet.has('ear_muffs') ? accCol : '#1e293b';
      const padMat = makeMat(bandCol, { roughness: 0.4 });
      const arcR = anatomy.earX + 0.018;
      const arc = new THREE.Mesh(new THREE.TorusGeometry(arcR, 0.012, 10, 28, Math.PI), padMat);
      arc.position.set(0, anatomy.earY + 0.022, anatomy.earZ);
      const liftY = anatomy.crownY + 0.015 - (anatomy.earY + 0.022 + arcR);
      if (Math.abs(liftY) > 0.005) {
        arc.scale.y = Math.max(0.85, (anatomy.crownY + 0.015 - (anatomy.earY + 0.022)) / arcR);
      }
      headA.add(arc);
      [-1, 1].forEach((side) => {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.024, 16), padMat);
        cup.rotation.z = Math.PI / 2;
        cup.position.set(side * (anatomy.earX + 0.012), anatomy.earY + 0.018, anatomy.earZ);
        headA.add(cup);
      });
      if (accSet.has('pilot_headset')) {
        const boom = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.007, anatomy.eyeFrontZ * 0.85), makeMat('#0f172a'));
        boom.position.set(anatomy.earX * 0.82, anatomy.mouthY + 0.005, anatomy.earZ + anatomy.eyeFrontZ * 0.45);
        boom.rotation.y = -0.45;
        headA.add(boom);
      }
    }
    if (accSet.has('angelic_halo') || accSet.has('laurel_wreath')) {
      const m = makeMat('#fbbf24', { emissive: '#f59e0b', emissiveIntensity: 1.2, metalness: 0.7 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(hr * 1.0, 0.012, 12, 32), m);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, accSet.has('angelic_halo') ? anatomy.crownY + 0.065 : anatomy.hatBaseY + 0.015, anatomy.earZ);
      headA.add(ring);
    }
    if (accSet.has('cat_ears')) {
      const m = makeMat(accCol, { emissive: accCol, emissiveIntensity: 0.9 });
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.072, 4), m);
        ear.position.set(side * anatomy.earX * 0.78, anatomy.crownY - 0.005, anatomy.earZ + 0.005);
        ear.rotation.z = -side * 0.25;
        headA.add(ear);
      });
    }
  }

  // 5. Necklaces, Ties, Scarves, Stethoscope, Camera, Lei, Bandana, Towel
  if (neckA) {
    const ny = neckA === headA ? -hr * 1.15 : 0;
    if (accSet.has('knit_scarf') || accSet.has('neck_gaiter')) {
      const isGaiter = accSet.has('neck_gaiter');
      const scarfMat = makeMat(isGaiter ? '#334155' : accCol, { roughness: 0.9 });
      const loop = new THREE.Mesh(
        new THREE.TorusGeometry(isGaiter ? 0.095 : 0.105, isGaiter ? 0.018 : 0.026, 12, 28),
        scarfMat
      );
      loop.rotation.x = Math.PI / 2;
      loop.position.set(0, ny - 0.025, 0.008);
      neckA.add(loop);
      if (accSet.has('knit_scarf')) {
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.26, 0.025), scarfMat);
        tail.position.set(0.035, ny - 0.15, 0.105);
        tail.rotation.z = -0.1;
        neckA.add(tail);
      }
    }
    if (accSet.has('floral_lei')) {
      const leiCols = ['#f43f5e', '#fbbf24', '#f472b6', '#22d3ee', '#f97316'];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), makeMat(leiCols[i % leiCols.length]));
        f.position.set(Math.cos(a) * 0.12, ny - 0.02 + Math.sin(a) * 0.02, Math.sin(a) * 0.12);
        neckA.add(f);
      }
    }
    if (accSet.has('shell_necklace') || accSet.has('pearl_necklace') || accSet.has('gold_cuban_chain') || accSet.has('silver_rope_chain') || accSet.has('christian_cross_necklace') || accSet.has('cyber_choker') || accSet.has('amulet_talisman')) {
      const isGold = accSet.has('gold_cuban_chain') || accSet.has('christian_cross_necklace');
      const cCol = isGold ? '#f59e0b' : accSet.has('cyber_choker') ? '#06b6d4' : '#f8fafc';
      const m = makeMat(cCol, { metalness: isGold ? 0.92 : 0.6, roughness: 0.2 });
      const chain = new THREE.Mesh(new THREE.TorusGeometry(0.105, accSet.has('gold_cuban_chain') ? 0.01 : 0.005, 10, 32), m);
      chain.rotation.x = Math.PI / 2 + 0.3;
      chain.position.set(0, ny, 0.015);
      neckA.add(chain);
      if (accSet.has('christian_cross_necklace')) {
        const v = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.044, 0.005), m);
        v.position.set(0, ny - 0.075, 0.088);
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.008, 0.005), m);
        h.position.set(0, ny - 0.064, 0.088);
        neckA.add(v, h);
      }
    }
    if (accSet.has('bow_tie') || accSet.has('neck_tie') || accSet.has('western_bandana')) {
      const tMat = makeMat(accSet.has('western_bandana') ? '#dc2626' : accCol, { roughness: 0.45 });
      if (accSet.has('bow_tie')) {
        [-1, 1].forEach((side) => {
          const wing = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.045, 4), tMat);
          wing.rotation.z = side * (Math.PI / 2);
          wing.position.set(side * 0.022, ny - 0.02, 0.095);
          neckA.add(wing);
        });
      } else {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.055, accSet.has('western_bandana') ? 0.14 : 0.24, 0.015), tMat);
        blade.position.set(0, ny - 0.12, 0.105);
        neckA.add(blade);
      }
    }
    if (accSet.has('stethoscope')) {
      const tubeMat = makeMat('#0f172a', { roughness: 0.4 });
      const metalMat = makeMat('#cbd5e1', { metalness: 0.9, roughness: 0.15 });
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.008, 8, 26), tubeMat);
      loop.rotation.x = Math.PI / 2;
      loop.position.set(0, ny + 0.01, 0.01);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 16), metalMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(0.05, ny - 0.12, 0.12);
      neckA.add(loop, disc);
    }
    if (accSet.has('camera_neck') || accSet.has('binoculars_neck')) {
      const m = makeMat('#18181b', { roughness: 0.35 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.075, 0.055), m);
      body.position.set(0, ny - 0.16, 0.14);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.06, 16), makeMat('#334155', { metalness: 0.6 }));
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, ny - 0.16, 0.18);
      neckA.add(body, lens);
    }
    if (accSet.has('gym_towel')) {
      const towelMat = makeMat('#f8fafc', { roughness: 0.9 });
      [-1, 1].forEach((side) => {
        const drape = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.34, 0.022), towelMat);
        drape.position.set(side * 0.08, ny - 0.14, 0.085);
        neckA.add(drape);
      });
    }
  }

  // 6. Back-Slung Boards, Backpacks, Guitars, Rackets, Jetpack & Crossbody
  if (chestA) {
    const backZ = -(dim.torsoD * 0.56 + 0.055);
    if (accSet.has('snowboard_back')) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.38, 0.024), makeMat(mainCol, { roughness: 0.3, metalness: 0.18 }));
      board.position.set(0, -0.08, backZ);
      board.rotation.z = -0.35;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.004), makeMat(accCol, { roughness: 0.35 }));
      stripe.position.set(0, -0.08, backZ - 0.015);
      stripe.rotation.z = -0.35;
      chestA.add(board, stripe);
    }
    if (accSet.has('skateboard_back')) {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.78, 0.02), makeMat('#78350f', { roughness: 0.5 }));
      deck.position.set(0, -0.1, backZ - 0.01);
      deck.rotation.z = 0.28;
      const wheelMat = makeMat(accCol, { roughness: 0.35 });
      [0.24, -0.24].forEach((ty) => {
        [-0.08, 0.08].forEach((tx) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.032, 12), wheelMat);
          w.rotation.z = Math.PI / 2;
          const v = new THREE.Vector3(tx, ty, -0.035).applyAxisAngle(new THREE.Vector3(0, 0, 1), 0.28);
          w.position.set(v.x, -0.1 + v.y, backZ + v.z);
          chestA.add(w);
        });
      });
      chestA.add(deck);
    }
    if (accSet.has('surfboard_back')) {
      const surf = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.24, 1.55, 16), makeMat('#38bdf8', { roughness: 0.15 }));
      surf.scale.set(1.0, 1.0, 0.12);
      surf.position.set(0, -0.02, backZ);
      surf.rotation.z = -0.22;
      chestA.add(surf);
    }
    if (accSet.has('tennis_racket_back') || accSet.has('baseball_bat_back')) {
      const isRacket = accSet.has('tennis_racket_back');
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, isRacket ? 0.45 : 0.85, 12), makeMat('#0f172a', { metalness: 0.5 }));
      handle.position.set(0.05, -0.05, backZ);
      handle.rotation.z = 0.48;
      chestA.add(handle);
      if (isRacket) {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 8, 24), makeMat(accCol));
        hoop.position.set(-0.08, 0.22, backZ);
        chestA.add(hoop);
      }
    }
    if (accSet.has('electric_guitar_back')) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.045), makeMat('#b91c1c', { roughness: 0.22, metalness: 0.3 }));
      body.position.set(-0.06, -0.22, backZ);
      body.rotation.z = 0.45;
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.58, 0.028), makeMat('#d97706'));
      neck.position.set(0.14, 0.18, backZ);
      neck.rotation.z = 0.45;
      chestA.add(body, neck);
    }
    if (accSet.has('hiking_backpack') || accSet.has('hydration_pack') || accSet.has('jetpack_back')) {
      const isJet = accSet.has('jetpack_back');
      const isHydr = accSet.has('hydration_pack');
      const packW = isHydr ? 0.22 : 0.3;
      const packH = isHydr ? 0.34 : 0.42;
      const pack = new THREE.Mesh(new THREE.BoxGeometry(packW, packH, 0.14), makeMat(isJet ? '#cbd5e1' : mainCol, { roughness: isJet ? 0.25 : 0.7, metalness: isJet ? 0.8 : 0.1 }));
      pack.position.set(0, -0.14, backZ - 0.04);
      chestA.add(pack);
      if (isJet) {
        [-0.09, 0.09].forEach((tx) => {
          const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.36, 14), makeMat('#334155', { metalness: 0.85 }));
          thruster.position.set(tx, -0.18, backZ - 0.06);
          chestA.add(thruster);
        });
      }
    }
    if (accSet.has('cape_cloak')) {
      const cloak = new THREE.Mesh(new THREE.BoxGeometry(dim.torsoW * 1.15, dim.torsoH * 1.55, 0.02), makeMat(mainCol, { roughness: 0.7 }));
      cloak.position.set(0, -dim.torsoH * 0.48, backZ + 0.02);
      cloak.rotation.x = 0.08;
      chestA.add(cloak);
    }
    if (accSet.has('crossbody_bag') || accSet.has('messenger_bag')) {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(dim.torsoW * 0.56, 0.015, 8, 28), makeMat('#18181b'));
      strap.scale.set(1.0, 1.35, 0.72);
      strap.rotation.z = 0.65;
      strap.position.set(0, -0.15, 0);
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.07), makeMat('#78350f', { roughness: 0.6 }));
      pouch.position.set(-dim.torsoW * 0.44, -dim.torsoH * 0.42, 0.06);
      chestA.add(strap, pouch);
    }
  }

  // 7. Arms, Hands, Knees & Props
  if (lArmA) {
    if (accSet.has('arm_sleeve')) {
      const slv = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.046, dim.upperArmLen * 0.9, 12), makeMat(mainCol));
      slv.position.set(0, -dim.upperArmLen * 0.45, 0);
      lArmA.add(slv);
    }
    if (accSet.has('captain_armband')) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.055, 14), makeMat('#facc15'));
      band.position.set(0, -dim.upperArmLen * 0.42, 0);
      lArmA.add(band);
    }
  }
  if (lForeA && (accSet.has('terry_wristbands') || accSet.has('wrist_guards') || accSet.has('fitness_watch'))) {
    if (accSet.has('fitness_watch')) {
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.024, 12), makeMat('#0f172a'));
      strap.position.set(0, -dim.foreArmLen * 0.85, 0);
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.026, 0.015), makeMat('#22d3ee', { emissive: '#0891b2' }));
      face.position.set(0, -dim.foreArmLen * 0.85, 0.04);
      lForeA.add(strap, face);
    } else {
      [lForeA, rForeA].forEach((fa) => {
        if (!fa) return;
        const wb = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.042, 0.06, 12), makeMat(accCol));
        wb.position.set(0, -dim.foreArmLen * 0.82, 0);
        fa.add(wb);
      });
    }
  }
  if (accSet.has('boxing_gloves') || accSet.has('snow_gloves')) {
    const gMat = makeMat(accSet.has('boxing_gloves') ? '#dc2626' : '#0f172a', { roughness: 0.35 });
    [lHandA, rHandA].forEach((ha) => {
      if (!ha) return;
      const glove = new THREE.Mesh(new THREE.SphereGeometry(accSet.has('boxing_gloves') ? 0.078 : 0.055, 14, 12), gMat);
      glove.position.set(0, -0.04, 0);
      ha.add(glove);
    });
  }
  if (rHandA && accSet.has('basketball_prop')) {
    const bball = new THREE.Mesh(new THREE.SphereGeometry(0.118, 20, 16), makeMat('#ea580c', { roughness: 0.65 }));
    bball.position.set(-0.08, -0.06, 0.06);
    rHandA.add(bball);
  }
  if (lHandA && accSet.has('soccer_ball_prop')) {
    const sball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 1), makeMat('#f8fafc', { roughness: 0.4 }));
    sball.position.set(0.08, -0.06, 0.05);
    lHandA.add(sball);
  }
  if (rHandA && (accSet.has('ski_poles') || accSet.has('trekking_pole'))) {
    const hands = accSet.has('ski_poles') ? [lHandA, rHandA] : [rHandA];
    hands.forEach((ha) => {
      if (!ha) return;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.15, 8), makeMat('#0f172a', { metalness: 0.7 }));
      pole.position.set(0, -0.45, 0.08);
      pole.rotation.x = 0.2;
      ha.add(pole);
    });
  }
  if (rHandA && accSet.has('rain_umbrella')) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.78, 8), makeMat('#1c1917'));
    shaft.position.set(0, 0.25, 0.14);
    shaft.rotation.x = 0.18;
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.22, 16), makeMat(mainCol, { roughness: 0.4 }));
    canopy.position.set(0, 0.65, 0.22);
    rHandA.add(shaft, canopy);
  }
  if (accSet.has('knee_pads')) {
    const kpMat = makeMat('#0f172a', { roughness: 0.35 });
    [lCalfA, rCalfA].forEach((ca) => {
      if (!ca) return;
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.074, 12, 10), kpMat);
      pad.scale.set(0.95, 1.15, 0.75);
      pad.position.set(0, 0, 0.055);
      ca.add(pad);
    });
  }
  if (ringA && (accSet.has('diamond_engagement_ring') || accSet.has('wedding_band_platinum') || accSet.has('wedding_band_gold'))) {
    const rMat = makeMat(accSet.has('wedding_band_gold') ? '#f59e0b' : '#f1f5f9', { metalness: 0.96, roughness: 0.08 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 8, 20), rMat);
    band.position.set(0, -0.02, 0);
    ringA.add(band);
    if (accSet.has('diamond_engagement_ring')) {
      const dia = new THREE.Mesh(new THREE.OctahedronGeometry(0.007, 0), makeMat('#e0f2fe', { emissive: '#bae6fd', emissiveIntensity: 0.7 }));
      dia.position.set(0, -0.02, 0.016);
      ringA.add(dia);
    }
  }
}
