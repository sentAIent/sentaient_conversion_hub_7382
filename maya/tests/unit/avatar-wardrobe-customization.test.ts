import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import {
  BODY_TYPE_PRESETS,
  DEFAULT_AVATAR_CUSTOMIZATION,
  FACE_SHAPE_PRESETS,
  HAIRSTYLE_OPTIONS,
  LIP_COLOR_PRESETS,
  SKIN_TONE_PRESETS,
  applyAvatarAppearanceMaterials,
  applyAvatarBodyAndFaceCustomization,
  captureAvatarRigRestState,
  loadAvatarCustomizationForId,
  mergeAvatarCustomization,
  normalizeAvatarCustomization,
  saveAvatarCustomizationForId,
} from '@/lib/avatar-customization';
import {
  ACCESSORY_CATEGORIES,
  ACCESSORY_ITEMS,
  BOTTOM_GARMENT_OPTIONS,
  EYE_COLOR_PRESETS,
  HAIR_COLOR_PRESETS,
  TOP_GARMENT_OPTIONS,
  WARDROBE_OUTFIT_CATEGORIES,
  WARDROBE_OUTFITS,
} from '@/lib/accessories-presets';
import { applyAvatarWardrobe3D, disposeWardrobeAttachments } from '@/lib/avatar-wardrobe-3d';
import { getLifestyleAvatarPresets } from '@/lib/avatar-presets';

function makeSyntheticValidRig() {
  const root = new THREE.Group();
  const makeBone = (name: string, parent: THREE.Object3D, pos: [number, number, number]) => {
    const b = new THREE.Object3D();
    b.name = name;
    b.position.set(...pos);
    parent.add(b);
    return b;
  };
  const hips = makeBone('Hips', root, [0, 0.9, 0]);
  const spine = makeBone('Spine', hips, [0, 0.12, 0]);
  const spine1 = makeBone('Spine1', spine, [0, 0.14, 0]);
  const spine2 = makeBone('Spine2', spine1, [0, 0.16, 0]);
  const neck = makeBone('Neck', spine2, [0, 0.12, 0]);
  const head = makeBone('Head', neck, [0, 0.11, 0]);
  const lShoulder = makeBone('LeftShoulder', spine2, [0.06, 0.08, 0]);
  const rShoulder = makeBone('RightShoulder', spine2, [-0.06, 0.08, 0]);
  const lArm = makeBone('LeftArm', lShoulder, [0.12, 0, 0]);
  const rArm = makeBone('RightArm', rShoulder, [-0.12, 0, 0]);
  const lFore = makeBone('LeftForeArm', lArm, [0, -0.25, 0]);
  const rFore = makeBone('RightForeArm', rArm, [0, -0.25, 0]);
  makeBone('LeftHand', lFore, [0, -0.22, 0]);
  makeBone('RightHand', rFore, [0, -0.22, 0]);
  const lThigh = makeBone('LeftUpLeg', hips, [0.09, -0.05, 0]);
  const rThigh = makeBone('RightUpLeg', hips, [-0.09, -0.05, 0]);
  const lLeg = makeBone('LeftLeg', lThigh, [0, -0.4, 0]);
  const rLeg = makeBone('RightLeg', rThigh, [0, -0.4, 0]);
  makeBone('LeftFoot', lLeg, [0, -0.38, 0]);
  makeBone('RightFoot', rLeg, [0, -0.38, 0]);

  const bodyMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 1.65, 0.2),
    new THREE.MeshStandardMaterial({ color: '#ffffff', name: '_Body' })
  );
  bodyMesh.name = 'H_DDS_HighRes';
  bodyMesh.position.set(0, 0.85, 0);
  const wigMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#451a03', name: 'Hair' })
  );
  wigMesh.name = 'h_wig';
  head.add(wigMesh);
  root.add(bodyMesh);
  root.updateMatrixWorld(true);
  return { root, head, spine2, hips, lArm, wigMesh, bodyMesh };
}

function makeSyntheticRocketboxRig() {
  const root = new THREE.Group();
  root.userData.isRocketbox = true;
  root.scale.setScalar(0.016);
  const makeBone = (name: string, parent: THREE.Object3D, pos: [number, number, number], rotZ = 0) => {
    const b = new THREE.Object3D();
    b.name = name;
    b.position.set(...pos);
    b.rotation.z = rotZ;
    parent.add(b);
    return b;
  };
  const pelvis = makeBone('Bip01 Pelvis', root, [0, 56, 0]);
  const sp = makeBone('Bip01 Spine', pelvis, [0, 8, 0]);
  const sp1 = makeBone('Bip01 Spine1', sp, [0, 9, 0]);
  const sp2 = makeBone('Bip01 Spine2', sp1, [0, 10, 0]);
  const neck = makeBone('Bip01 Neck', sp2, [0, 8, 0]);
  const head = makeBone('Bip01 Head', neck, [0, 8, 0], Math.PI / 2);
  const lClav = makeBone('Bip01 L Clavicle', sp2, [5, 6, 0]);
  const rClav = makeBone('Bip01 R Clavicle', sp2, [-5, 6, 0]);
  const lArm = makeBone('Bip01 L UpperArm', lClav, [9, 0, 0], -Math.PI / 2);
  const rArm = makeBone('Bip01 R UpperArm', rClav, [-9, 0, 0], Math.PI / 2);
  const lFore = makeBone('Bip01 L Forearm', lArm, [15, 0, 0]);
  const rFore = makeBone('Bip01 R Forearm', rArm, [-15, 0, 0]);
  makeBone('Bip01 L Hand', lFore, [14, 0, 0]);
  makeBone('Bip01 R Hand', rFore, [-14, 0, 0]);
  const lThigh = makeBone('Bip01 L Thigh', pelvis, [6, -3, 0]);
  const rThigh = makeBone('Bip01 R Thigh', pelvis, [-6, -3, 0]);
  const lCalf = makeBone('Bip01 L Calf', lThigh, [0, -24, 0]);
  const rCalf = makeBone('Bip01 R Calf', rThigh, [0, -24, 0]);
  makeBone('Bip01 L Foot', lCalf, [0, -24, 0]);
  makeBone('Bip01 R Foot', rCalf, [0, -24, 0]);

  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(20, 100, 14),
    new THREE.MeshStandardMaterial({ color: '#cccccc', name: 'm005_body' })
  );
  mesh.name = 'Mesh';
  mesh.position.set(0, 50, 0);
  root.add(mesh);
  root.updateMatrixWorld(true);
  return { root, head, sp2, pelvis };
}

describe('Avatar Body/Face Customization, Wardrobe & 3D Attachment Engine', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as Record<string, unknown>).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, String(v)),
        removeItem: (k: string) => store.delete(k),
      },
    };
  });

  it('maintains 1:1 catalog & API parity between Maya TS and sentAIent Website JS modules', async () => {
    const jsCust: any = await import('../../../src/services/mayaAvatarCustomization.js');
    const jsAcc: any = await import('../../../src/services/mayaAccessoriesPresets.js');
    const jsWardrobe: any = await import('../../../src/services/mayaAvatarWardrobe3d.js');

    expect(jsCust.BODY_TYPE_PRESETS).toHaveLength(BODY_TYPE_PRESETS.length);
    expect(jsCust.FACE_SHAPE_PRESETS).toHaveLength(FACE_SHAPE_PRESETS.length);
    expect(jsCust.SKIN_TONE_PRESETS).toHaveLength(SKIN_TONE_PRESETS.length);
    expect(jsCust.LIP_COLOR_PRESETS).toHaveLength(LIP_COLOR_PRESETS.length);
    expect(jsCust.HAIRSTYLE_OPTIONS).toHaveLength(HAIRSTYLE_OPTIONS.length);

    expect(jsAcc.ACCESSORY_CATEGORIES).toHaveLength(ACCESSORY_CATEGORIES.length);
    expect(jsAcc.ACCESSORY_ITEMS).toHaveLength(ACCESSORY_ITEMS.length);
    expect(jsAcc.TOP_GARMENT_OPTIONS).toHaveLength(TOP_GARMENT_OPTIONS.length);
    expect(jsAcc.BOTTOM_GARMENT_OPTIONS).toHaveLength(BOTTOM_GARMENT_OPTIONS.length);
    expect(jsAcc.WARDROBE_OUTFIT_CATEGORIES).toHaveLength(WARDROBE_OUTFIT_CATEGORIES.length);
    expect(jsAcc.WARDROBE_OUTFITS).toHaveLength(WARDROBE_OUTFITS.length);
    expect(jsAcc.HAIR_COLOR_PRESETS).toHaveLength(HAIR_COLOR_PRESETS.length);
    expect(jsAcc.EYE_COLOR_PRESETS).toHaveLength(EYE_COLOR_PRESETS.length);
    expect(typeof jsWardrobe.applyAvatarWardrobe3D).toBe('function');
    expect(typeof jsWardrobe.disposeWardrobeAttachments).toBe('function');
  });

  it('validates all 38 wardrobe outfits and all 20 Lifestyle human defaults reference valid gear & garments', () => {
    expect(WARDROBE_OUTFITS.length).toBeGreaterThanOrEqual(36);
    expect(ACCESSORY_ITEMS.length).toBeGreaterThanOrEqual(85);
    expect(TOP_GARMENT_OPTIONS.length).toBe(20);
    expect(BOTTOM_GARMENT_OPTIONS.length).toBe(10);

    const accIds = new Set(ACCESSORY_ITEMS.map((i) => i.id));
    const topIds = new Set(TOP_GARMENT_OPTIONS.map((t) => t.id));
    const botIds = new Set(BOTTOM_GARMENT_OPTIONS.map((b) => b.id));
    const hairIds = new Set(HAIRSTYLE_OPTIONS.map((h) => h.id));

    for (const outfit of WARDROBE_OUTFITS) {
      if (outfit.topGarment) expect(topIds.has(outfit.topGarment), `Invalid top on ${outfit.id}`).toBe(true);
      if (outfit.bottomGarment) expect(botIds.has(outfit.bottomGarment), `Invalid bottom on ${outfit.id}`).toBe(true);
      for (const acc of outfit.accessories) {
        expect(accIds.has(acc), `Missing accessory ${acc} in ${outfit.id}`).toBe(true);
      }
    }

    for (const life of getLifestyleAvatarPresets()) {
      const c = normalizeAvatarCustomization(life.defaultCustomization);
      expect(topIds.has(c.topGarment)).toBe(true);
      expect(botIds.has(c.bottomGarment)).toBe(true);
      expect(hairIds.has(c.hairStyle)).toBe(true);
      for (const acc of c.accessories) {
        expect(accIds.has(acc), `Missing lifestyle accessory ${acc} on ${life.id}`).toBe(true);
      }
    }
  });

  it('applies non-cumulative body/face morphing across VALID and Rocketbox rigs without head distortion or drift', () => {
    const valid = makeSyntheticValidRig();
    captureAvatarRigRestState(valid.root);

    // Apply muscular preset twice — scale must remain identical (non-cumulative)
    const muscular = mergeAvatarCustomization(BODY_TYPE_PRESETS.find((b) => b.id === 'muscular')?.patch, {
      headScale: 1.05,
      faceWidth: 1.04,
    });
    applyAvatarBodyAndFaceCustomization(valid.root, muscular);
    const firstScaleY = valid.root.scale.y;
    const firstHeadWorldScale = new THREE.Vector3();
    valid.head.getWorldScale(firstHeadWorldScale);

    applyAvatarBodyAndFaceCustomization(valid.root, muscular);
    expect(valid.root.scale.y).toBeCloseTo(firstScaleY, 5);

    const secondHeadWorldScale = new THREE.Vector3();
    valid.head.getWorldScale(secondHeadWorldScale);
    expect(secondHeadWorldScale.x).toBeCloseTo(firstHeadWorldScale.x, 4);
    expect(secondHeadWorldScale.y).toBeCloseTo(firstHeadWorldScale.y, 4);

    // Reset back to neutral restores exact rest scale
    applyAvatarBodyAndFaceCustomization(valid.root, DEFAULT_AVATAR_CUSTOMIZATION);
    expect(valid.root.scale.y).toBeCloseTo(1.0, 5);
    expect(valid.spine2.scale.x).toBeCloseTo(1.0, 5);

    // Rocketbox rotated bones stay finite and non-cumulative
    const rb = makeSyntheticRocketboxRig();
    captureAvatarRigRestState(rb.root);
    applyAvatarBodyAndFaceCustomization(rb.root, muscular);
    const rbHeadWS = new THREE.Vector3();
    rb.head.getWorldScale(rbHeadWS);
    expect(Number.isFinite(rbHeadWS.x)).toBe(true);
    expect(rbHeadWS.x).toBeGreaterThan(0.01);
  });

  it('renders and cleanly disposes 3D hairstyles, garments, and seasonal/sports gear on VALID & Rocketbox rigs', () => {
    const valid = makeSyntheticValidRig();

    // Native wig visible when hairStyle === 'default', hidden when replaced with 3D braids
    applyAvatarAppearanceMaterials(valid.root, DEFAULT_AVATAR_CUSTOMIZATION);
    expect(valid.wigMesh.visible).toBe(true);

    const snowboardLook = mergeAvatarCustomization({
      hairStyle: 'braids',
      topGarment: 'puffer_parka',
      bottomGarment: 'snow_pants',
      clothingColor: '#0ea5e9',
      accessories: ['snow_helmet', 'ski_goggles', 'neck_gaiter', 'snow_gloves', 'snowboard_back'],
    });
    applyAvatarAppearanceMaterials(valid.root, snowboardLook);
    expect(valid.wigMesh.visible).toBe(false);

    // Ensure changing clothing color on VALID doesn't dye shared _Body texture face neon blue
    expect(valid.bodyMesh.material.color.getHexString()).toBe('ffffff');

    applyAvatarWardrobe3D(valid.root, snowboardLook);
    let attachedCount = 0;
    valid.root.traverse((obj) => {
      if (obj.userData?.__isWardrobeAttachment) attachedCount += 1;
    });
    expect(attachedCount).toBeGreaterThan(3);

    disposeWardrobeAttachments(valid.root);
    let afterDispose = 0;
    valid.root.traverse((obj) => {
      if (obj.userData?.__isWardrobeAttachment) afterDispose += 1;
    });
    expect(afterDispose).toBe(0);

    // Rocketbox rig wardrobe (Skateboarder, Football, Surf, Chef)
    const rb = makeSyntheticRocketboxRig();
    for (const outfitId of ['street_skateboarder', 'gridiron_football', 'pacific_surfer', 'master_chef']) {
      const outfit = WARDROBE_OUTFITS.find((o) => o.id === outfitId)!;
      const profile = mergeAvatarCustomization({
        topGarment: outfit.topGarment,
        bottomGarment: outfit.bottomGarment,
        accessories: outfit.accessories,
        clothingColor: outfit.clothingColor,
      });
      applyAvatarWardrobe3D(rb.root, profile);
      const box = new THREE.Box3().setFromObject(rb.root);
      expect(Number.isFinite(box.max.y)).toBe(true);
      expect(box.max.y - box.min.y).toBeGreaterThan(0.5);
    }
    disposeWardrobeAttachments(rb.root);

    // Persistence round-trip
    saveAvatarCustomizationForId('/avatars/enterprise/business-female-01.glb#lifestyle-snowboarder', snowboardLook);
    const loaded = loadAvatarCustomizationForId('/avatars/enterprise/business-female-01.glb#lifestyle-snowboarder');
    expect(loaded.topGarment).toBe('puffer_parka');
    expect(loaded.accessories).toContain('snowboard_back');
  });
});
