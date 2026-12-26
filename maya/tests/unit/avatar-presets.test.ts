import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  AVATAR_PRESET_OPTIONS,
  getAvatarPresetById,
  getLifestyleAvatarPresets,
  getProfessionalAvatarPresets,
} from '@/lib/avatar-presets';
import {
  GLB_TARGET_ARM_DOWN_RAD,
  VRM_REST_UPPER_ARM_Z,
  findNormalizedBone,
  isRocketboxRig,
  isValidAvatarRig,
  relaxGlbArmsToSides,
} from '@/lib/avatar-pose-utils';
import { WARDROBE_OUTFITS } from '@/lib/accessories-presets';
import {
  LIVE_AVATAR_PROVIDERS,
  createLiveAvatarSession,
  loadLiveAvatarConfig,
  saveLiveAvatarConfig,
} from '@/lib/photorealistic-avatar-engine';

describe('Professional & Enterprise Avatar Presets', () => {
  beforeEach(() => {
    if (typeof window === 'undefined') {
      const store = new Map<string, string>();
      (globalThis as Record<string, unknown>).window = {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => {
            store.set(k, String(v));
          },
          removeItem: (k: string) => {
            store.delete(k);
          },
        },
      };
    }
  });

  it('exposes all 11 genuine professional & enterprise avatars plus 20 Everyday & Lifestyle humans', () => {
    const enterprisePresets = getProfessionalAvatarPresets();
    expect(enterprisePresets).toHaveLength(11);
    const lifestylePresets = getLifestyleAvatarPresets();
    expect(lifestylePresets).toHaveLength(20);
    expect(AVATAR_PRESET_OPTIONS.length).toBe(49);

    const ids = enterprisePresets.map((p) => p.id);
    expect(ids).toContain('/avatars/enterprise/business-male-ceo.glb');
    expect(ids).toContain('/avatars/enterprise/business-female-01.glb');
    expect(ids).toContain('/avatars/enterprise/business-male-01.glb');
    expect(ids).toContain('/avatars/enterprise/business-female-02.glb');
    expect(ids).toContain('/avatars/enterprise/business-male-02.glb');
    expect(ids).toContain('/avatars/enterprise/business-female-03.glb');
    expect(ids).toContain('/avatars/enterprise/business-male-04.glb');
    expect(ids).toContain('/avatars/enterprise/business-female-04.glb');
    expect(ids).toContain('/avatars/enterprise/business-male-06.glb');
    expect(ids).toContain('/avatars/enterprise/business-female-05.glb');
    expect(ids).toContain('procedural://sovereign-monolith');

    for (const preset of enterprisePresets) {
      expect(preset.id).not.toContain('#enterprise-');
    }
  });

  it('verifies all 10 human enterprise GLBs (7 Rocketbox + 3 VALID), thumbnails, and MIT license exist & are valid binaries in both Maya and Website', () => {
    const mayaPublicDir = path.resolve(process.cwd(), 'public');
    const webPublicDir = path.resolve(process.cwd(), '..', 'public');

    for (const baseDir of [mayaPublicDir, webPublicDir]) {
      const licenseText = fs.readFileSync(path.join(baseDir, 'avatars/enterprise/LICENSE.md'), 'utf8');
      expect(licenseText).toContain('Microsoft Rocketbox');
      expect(licenseText).toContain('VALID Avatars');
    }

    const enterpriseHumanPresets = getProfessionalAvatarPresets().filter(
      (p) => p.rigType === 'rocketbox' || p.rigType === 'valid'
    );
    expect(enterpriseHumanPresets).toHaveLength(10);
    expect(enterpriseHumanPresets.filter((p) => p.rigType === 'rocketbox')).toHaveLength(7);
    expect(enterpriseHumanPresets.filter((p) => p.rigType === 'valid')).toHaveLength(3);

    for (const preset of enterpriseHumanPresets) {
      expect(preset.thumbnailUrl).toBeTruthy();
      expect(preset.backdropId).toBe('boardroom');
      const glbRel = preset.vrmPath.split('?')[0].replace(/^\//, '');
      const thumbRel = String(preset.thumbnailUrl).split('?')[0].replace(/^\//, '');

      for (const baseDir of [mayaPublicDir, webPublicDir]) {
        const glbPath = path.join(baseDir, glbRel);
        const thumbPath = path.join(baseDir, thumbRel);
        expect(fs.existsSync(glbPath)).toBe(true);
        expect(fs.existsSync(thumbPath)).toBe(true);

        const stats = fs.statSync(glbPath);
        expect(stats.size).toBeGreaterThan(500_000);
        const header = fs.readFileSync(glbPath).subarray(0, 4).toString('utf8');
        expect(header).toBe('glTF');
      }
    }
  });

  it('verifies every non-procedural standard avatar exists on disk in both directories', () => {
    const mayaPublicDir = path.resolve(process.cwd(), 'public');
    const webPublicDir = path.resolve(process.cwd(), '..', 'public');

    for (const preset of AVATAR_PRESET_OPTIONS) {
      if (preset.vrmPath.startsWith('procedural://')) continue;
      const cleanRel = preset.vrmPath.split('#')[0].split('?')[0].replace(/^\//, '');
      expect(fs.existsSync(path.join(mayaPublicDir, cleanRel))).toBe(true);
      expect(fs.existsSync(path.join(webPublicDir, cleanRel))).toBe(true);
    }

    expect(getAvatarPresetById('/avatars/enterprise/business-male-ceo.glb')?.name).toContain(
      'Chief Executive Officer'
    );
    expect(getAvatarPresetById('/avatars/enterprise/business-female-01.glb')?.name).toContain('Victoria Vance');
    expect(getAvatarPresetById('/avatars/enterprise/business-female-01.glb')?.name).toContain('Chief Operating Officer');
    expect(getAvatarPresetById('/avatars/enterprise/business-female-02.glb')?.name).toContain('Chief Technical Officer');
    expect(getAvatarPresetById('/avatars/enterprise/business-female-03.glb')?.name).toContain('Chief Scientist');
    expect(getAvatarPresetById('/avatars/enterprise/business-female-04.glb')?.name).toContain('Chief Marketing Officer');
    expect(getAvatarPresetById('/avatars/enterprise/business-male-02.glb')?.name).toContain('Chief Legal Counsel');
    expect(getAvatarPresetById('/avatars/enterprise/business-male-04.glb')?.name).toContain('Chief Financial Officer');
    expect(getAvatarPresetById('/avatars/enterprise/business-male-06.glb')?.name).toContain(
      'Director of Quantitative Trading & Risk Mgmt'
    );
    expect(getAvatarPresetById('/avatars/enterprise/business-female-05.glb')?.name).toContain(
      'Director of Human Resources'
    );
    expect(getAvatarPresetById('/avatars/companion.vrm')?.id).toBe('/avatars/avatar-sample-a.vrm');
    expect(getAvatarPresetById('/avatars/realistic-michelle.glb')?.id).toBe('/avatars/vrm1-sample.vrm');
    expect(getAvatarPresetById('/avatars/realistic-soldier.glb')?.id).toBe('/avatars/enterprise/business-male-01.glb');
    expect(getAvatarPresetById('/avatars/realistic-male.glb')?.id).toBe('/avatars/enterprise/business-male-04.glb');
  });

  it('supports Enterprise Photorealistic Live Avatar provider persistence & graceful fallback', async () => {
    expect(LIVE_AVATAR_PROVIDERS.map((p) => p.id)).toEqual([
      'studio_portrait',
      'simli',
      'heygen',
      'tavus',
    ]);

    saveLiveAvatarConfig({ provider: 'simli', faceId: 'demo-face-123' });
    const loaded = loadLiveAvatarConfig();
    expect(loaded.provider).toBe('simli');
    expect(loaded.faceId).toBe('demo-face-123');

    const localSession = await createLiveAvatarSession({
      provider: 'simli',
      faceId: 'demo-face-123',
      skipRemoteApi: true,
    });
    expect(localSession.ok).toBe(true);
    expect(localSession.mode).toBe('studio_portrait');
    expect(localSession.configured).toBe(false);
  });

  it('lowers T-pose, Rocketbox A-pose, and mirrored-X arms naturally to the sides', () => {
    expect(VRM_REST_UPPER_ARM_Z).toBe(1.38);

    const measureDownAngle = (upper: THREE.Object3D, child: THREE.Object3D) => {
      upper.updateMatrixWorld(true);
      const p0 = new THREE.Vector3();
      const p1 = new THREE.Vector3();
      upper.getWorldPosition(p0);
      child.getWorldPosition(p1);
      return Math.atan2(-(p1.y - p0.y), Math.max(0.0001, Math.abs(p1.x - p0.x)));
    };

    // 1. Standard T-pose Mixamo hierarchy
    const tRoot = new THREE.Group();
    const lArm = new THREE.Object3D();
    lArm.name = 'mixamorig:LeftArm';
    lArm.position.set(0.2, 1.4, 0);
    const lFore = new THREE.Object3D();
    lFore.name = 'mixamorig:LeftForeArm';
    lFore.position.set(0.3, 0, 0);
    lArm.add(lFore);
    tRoot.add(lArm);

    const rArm = new THREE.Object3D();
    rArm.name = 'mixamorig:RightArm';
    rArm.position.set(-0.2, 1.4, 0);
    const rFore = new THREE.Object3D();
    rFore.name = 'mixamorig:RightForeArm';
    rFore.position.set(-0.3, 0, 0);
    rArm.add(rFore);
    tRoot.add(rArm);

    expect(relaxGlbArmsToSides(tRoot, GLB_TARGET_ARM_DOWN_RAD)).toBe(true);
    expect(measureDownAngle(lArm, lFore)).toBeCloseTo(GLB_TARGET_ARM_DOWN_RAD, 2);
    expect(measureDownAngle(rArm, rFore)).toBeCloseTo(GLB_TARGET_ARM_DOWN_RAD, 2);

    // 2. Rotated-parent Rocketbox Bip01 A-pose (~42 deg down)
    const rbRoot = new THREE.Group();
    const rbClavicle = new THREE.Object3D();
    rbClavicle.rotation.set(0.4, 0.2, -0.35);
    const rbUpper = new THREE.Object3D();
    rbUpper.name = 'Bip01 L UpperArm';
    rbUpper.position.set(0.18, 1.38, 0);
    const rbChild = new THREE.Object3D();
    rbChild.name = 'Bip01 L Forearm';
    rbUpper.add(rbChild);
    rbClavicle.add(rbUpper);
    rbRoot.add(rbClavicle);
    // Position child ~42 deg down in world +X/-Y relative to rbUpper
    rbRoot.updateMatrixWorld(true);
    const upWorld = new THREE.Vector3();
    rbUpper.getWorldPosition(upWorld);
    rbChild.position.copy(
      rbUpper.worldToLocal(upWorld.clone().add(new THREE.Vector3(0.22, -0.2, 0)))
    );

    expect(relaxGlbArmsToSides(rbRoot, GLB_TARGET_ARM_DOWN_RAD)).toBe(true);
    expect(measureDownAngle(rbUpper, rbChild)).toBeCloseTo(GLB_TARGET_ARM_DOWN_RAD, 2);

    // 3. Mirrored-X T-pose (e.g. realistic-soldier where LeftArm extends toward -X)
    const mirrorRoot = new THREE.Group();
    const mLeft = new THREE.Object3D();
    mLeft.name = 'LeftArm';
    mLeft.position.set(-0.2, 1.45, 0);
    const mLeftChild = new THREE.Object3D();
    mLeftChild.name = 'LeftForeArm';
    mLeftChild.position.set(-0.3, 0, 0);
    mLeft.add(mLeftChild);
    mirrorRoot.add(mLeft);

    expect(relaxGlbArmsToSides(mirrorRoot, GLB_TARGET_ARM_DOWN_RAD)).toBe(true);
    expect(measureDownAngle(mLeft, mLeftChild)).toBeCloseTo(GLB_TARGET_ARM_DOWN_RAD, 2);
  });

  it('resolves sanitized Bip01 bone names and relaxes arms on real GLTFLoader-parsed Rocketbox GLBs', async () => {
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
    const angle = (a: THREE.Object3D, b: THREE.Object3D) => {
      const p0 = new THREE.Vector3();
      const p1 = new THREE.Vector3();
      a.getWorldPosition(p0);
      b.getWorldPosition(p1);
      return Math.atan2(-(p1.y - p0.y), Math.max(0.0001, Math.abs(p1.x - p0.x)));
    };

    for (const fname of ['business-male-01.glb', 'business-male-ceo.glb']) {
      const glbPath = path.resolve(process.cwd(), 'public/avatars/enterprise', fname);
      const buf = fs.readFileSync(glbPath);
      const ab = Uint8Array.from(buf).buffer;

      const gltf = await new Promise<any>((resolve, reject) => loader.parse(ab, '', resolve, reject));
      const root: THREE.Object3D = gltf.scene;

      // Three.js PropertyBinding.sanitizeNodeName turns spaces into underscores; normalized helpers must still find them
      expect(root.getObjectByName('Bip01 L UpperArm')).toBeUndefined();
      expect(isRocketboxRig(root)).toBe(true);
      expect(findNormalizedBone(root, ['Bip01 Head'])?.name).toBe('Bip01_Head');

      expect(relaxGlbArmsToSides(root, GLB_TARGET_ARM_DOWN_RAD)).toBe(true);
      root.updateMatrixWorld(true);

      const lUpper = findNormalizedBone(root, ['Bip01 L UpperArm'])!;
      const lHand = findNormalizedBone(root, ['Bip01 L Hand'])!;
      const rUpper = findNormalizedBone(root, ['Bip01 R UpperArm'])!;
      const rHand = findNormalizedBone(root, ['Bip01 R Hand'])!;
      expect(angle(lUpper, lHand)).toBeGreaterThan(1.36);
      expect(angle(rUpper, rHand)).toBeGreaterThan(1.36);
    }
  });

  it('parses replacement & new VALID executive avatars (Victoria, Elena, Nadia), relaxes arms to sides, and verifies h_expressions morphs', async () => {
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
    const angle = (a: THREE.Object3D, b: THREE.Object3D) => {
      const p0 = new THREE.Vector3();
      const p1 = new THREE.Vector3();
      a.getWorldPosition(p0);
      b.getWorldPosition(p1);
      return Math.atan2(-(p1.y - p0.y), Math.max(0.0001, Math.abs(p1.x - p0.x)));
    };

    for (const fname of ['business-female-01.glb', 'business-female-02.glb', 'business-female-05.glb']) {
      const glbPath = path.resolve(process.cwd(), 'public/avatars/enterprise', fname);
      const buf = fs.readFileSync(glbPath);
      const ab = Uint8Array.from(buf).buffer;
      const gltf = await new Promise<any>((resolve, reject) => loader.parse(ab, '', resolve, reject));
      const root: THREE.Object3D = gltf.scene;

      expect(isRocketboxRig(root)).toBe(false);
      expect(isValidAvatarRig(root)).toBe(true);
      expect(relaxGlbArmsToSides(root, GLB_TARGET_ARM_DOWN_RAD)).toBe(true);
      root.updateMatrixWorld(true);

      const lUpper = findNormalizedBone(root, ['LeftArm'])!;
      const lHand = findNormalizedBone(root, ['LeftHand'])!;
      const rUpper = findNormalizedBone(root, ['RightArm'])!;
      const rHand = findNormalizedBone(root, ['RightHand'])!;
      expect(angle(lUpper, lHand)).toBeGreaterThan(1.36);
      expect(angle(rUpper, rHand)).toBeGreaterThan(1.36);

      const headMesh = root.getObjectByName('H_DDS_HighRes') as THREE.Mesh | undefined;
      expect(headMesh?.morphTargetDictionary).toBeTruthy();
      const dict = headMesh!.morphTargetDictionary!;
      expect(dict['h_expressions.MouthOpen_h']).toBeDefined();
      expect(dict['h_expressions.AE_AA_h']).toBeDefined();
      expect(dict['h_expressions.ReyeClose_h']).toBeDefined();
      expect(dict['h_expressions.LeyeClose_h']).toBeDefined();
      expect(dict['h_expressions.RsmileClose_h']).toBeDefined();
      expect(dict['h_expressions.LsmileClose_h']).toBeDefined();
    }
  });

  it('includes the 3 enterprise wardrobe outfits and excludes legacy blocked items', () => {
    const outfitIds = WARDROBE_OUTFITS.map((o) => o.id);
    expect(outfitIds).toContain('boardroom_navy');
    expect(outfitIds).toContain('general_counsel');
    expect(outfitIds).toContain('c_suite_obsidian');

    const serialized = JSON.stringify({ AVATAR_PRESET_OPTIONS, WARDROBE_OUTFITS }).toLowerCase();
    expect(serialized).not.toContain('cloveh2o');
  });

  it('exposes 20 unique Everyday & Lifestyle human avatars with distinct everyday GLBs, zero corporate suit clones, and legacy alias support', () => {
    const lifestyle = getLifestyleAvatarPresets();
    expect(lifestyle).toHaveLength(20);
    const ids = new Set(lifestyle.map((p) => p.id));
    expect(ids.size).toBe(20);

    for (const preset of lifestyle) {
      expect(preset.styleCategory).toBe('lifestyle');
      expect(preset.id).toMatch(/^\/avatars\/everyday\/everyday-[a-z]+\.glb$/);
      expect(preset.vrmPath).toBe(preset.id);
      expect(preset.id).not.toContain('/avatars/enterprise/');
      expect(preset.id).not.toContain('business-');
      expect(preset.thumbnailUrl).toMatch(/^\/avatars\/thumbs\/everyday-[a-z]+\.png$/);
      expect(preset.isProfessional).toBeFalsy();
      expect(preset.defaultCustomization).toBeTruthy();
      expect(getAvatarPresetById(preset.id)?.id).toBe(preset.id);
      expect(getAvatarPresetById(`/maya${preset.id}`)?.id).toBe(preset.id);
    }

    expect(getAvatarPresetById('/avatars/everyday/everyday-snowboarder.glb')?.name).toContain(
      'Snowboarder'
    );
    expect(getAvatarPresetById('/avatars/everyday/everyday-skateboarder.glb')?.name).toContain(
      'Skateboarder'
    );
    // Legacy saved #lifestyle- IDs still resolve cleanly to their unique everyday GLB
    expect(getAvatarPresetById('/avatars/enterprise/business-female-01.glb#lifestyle-snowboarder')?.id).toBe(
      '/avatars/everyday/everyday-snowboarder.glb'
    );
    expect(getAvatarPresetById('/avatars/enterprise/business-male-04.glb#lifestyle-skateboarder')?.id).toBe(
      '/avatars/everyday/everyday-skateboarder.glb'
    );
  });
});
