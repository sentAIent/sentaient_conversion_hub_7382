import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { AVATAR_PRESET_OPTIONS } from '@/lib/avatar-presets';
import { applyAvatarWardrobe3D as applyWardrobeTs } from '@/lib/avatar-wardrobe-3d';
import {
  PROCEDURAL_AVATAR_IDS as TS_PROC_IDS,
  buildProceduralCharacter as buildProcTs,
  disposeProceduralCharacter as disposeProcTs,
  updateProceduralCharacterFrame as updateProcTs,
} from '@/lib/procedural-characters';
import { MAYA_AVATAR_PRESETS } from '../../../src/services/mayaEngine.js';
import { applyAvatarWardrobe3D as applyWardrobeJs } from '../../../src/services/mayaAvatarWardrobe3d.js';
import {
  PROCEDURAL_AVATAR_IDS as JS_PROC_IDS,
  buildProceduralCharacter as buildProcJs,
  disposeProceduralCharacter as disposeProcJs,
  updateProceduralCharacterFrame as updateProcJs,
} from '../../../src/services/mayaProceduralCharacters.js';

function ensureLoaderPolyfills() {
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
}

async function loadNormalizedModel(relPath: string): Promise<THREE.Object3D> {
  ensureLoaderPolyfills();
  const abs = path.resolve(process.cwd(), '..', relPath);
  const buf = fs.readFileSync(abs);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await new Promise<any>((res, rej) => loader.parse(ab, '', res, rej));
  const root = gltf.scene as THREE.Object3D;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const h = box.max.y - box.min.y;
  if (h > 0.01) {
    root.scale.setScalar(1.62 / h);
    root.updateMatrixWorld(true);
  }
  return root;
}

function getWorldPos(obj: THREE.Object3D | null | undefined): THREE.Vector3 {
  const v = new THREE.Vector3();
  if (obj) obj.getWorldPosition(v);
  return v;
}

describe('Character Roster Hygiene, Real Thumbnail Coverage, Procedural Characters & Wardrobe Anatomy', () => {
  it('purges Kai (realistic-soldier) and plastic Marcus (realistic-male) from both JS & TS rosters', () => {
    for (const [label, list] of [
      ['TS AVATAR_PRESET_OPTIONS', AVATAR_PRESET_OPTIONS],
      ['JS MAYA_AVATAR_PRESETS', MAYA_AVATAR_PRESETS],
    ] as const) {
      for (const p of list as Array<{ id: string; name: string; subtitle?: string }>) {
        expect(p.id, `${label} must not contain realistic-soldier`).not.toContain('realistic-soldier');
        expect(p.id, `${label} must not contain realistic-male`).not.toContain('realistic-male');
        expect(p.name, `${label} must not contain Kai`).not.toMatch(/\bKai\s*\(/i);
        expect(p.name, `${label} must not contain plastic Marcus`).not.toMatch(/Marcus\s*\((?:Photorealistic|Realistic)/i);
        expect(p.subtitle || '', `${label} must not contain military/soldier`).not.toMatch(/soldier|military/i);
      }
      // Executive Marcus Cole CFO remains intact
      expect((list as Array<{ id: string; name: string }>).some((p) => p.id === '/avatars/enterprise/business-male-04.glb' && p.name.includes('Marcus Cole'))).toBe(true);
    }
  });

  it('provides diverse categories including Robots (4), Species (4), Anime (7), Executives (11), Everyday & Active (20)', () => {
    expect(AVATAR_PRESET_OPTIONS).toHaveLength(49);
    expect(AVATAR_PRESET_OPTIONS.filter((p) => p.styleCategory === 'professional')).toHaveLength(11);
    expect(AVATAR_PRESET_OPTIONS.filter((p) => p.styleCategory === 'lifestyle')).toHaveLength(20);
    expect(AVATAR_PRESET_OPTIONS.filter((p) => p.styleCategory === 'robot')).toHaveLength(4);
    expect(AVATAR_PRESET_OPTIONS.filter((p) => p.styleCategory === 'species')).toHaveLength(4);
    expect(AVATAR_PRESET_OPTIONS.filter((p) => p.styleCategory === 'anime')).toHaveLength(7);
    expect(AVATAR_PRESET_OPTIONS.filter((p) => p.styleCategory === 'hologram-orb' || p.styleCategory === 'sculpture')).toHaveLength(3);
  });

  it('verifies every avatar preset has a real thumbnail file on disk in both public/ and maya/public/', () => {
    const mayaPub = path.resolve(process.cwd(), 'public');
    const rootPub = path.resolve(process.cwd(), '..', 'public');
    for (const p of AVATAR_PRESET_OPTIONS) {
      expect(p.thumbnailUrl, `Missing thumbnailUrl for ${p.id}`).toBeTruthy();
      const rel = String(p.thumbnailUrl).split('?')[0].replace(/^\//, '');
      expect(fs.existsSync(path.join(mayaPub, rel)), `Missing maya/public/${rel}`).toBe(true);
      expect(fs.existsSync(path.join(rootPub, rel)), `Missing public/${rel}`).toBe(true);
      expect(fs.statSync(path.join(rootPub, rel)).size, `Blank thumbnail ${rel}`).toBeGreaterThan(2000);
    }
  });

  it('places glasses squarely on eye line (far above mouth) and hoops on earlobes across Rocketbox & VALID rigs (JS + TS)', async () => {
    const cases = [
      { file: 'public/avatars/enterprise/business-male-06.glb', name: 'Samir Patel (Rocketbox)' },
      { file: 'public/avatars/enterprise/business-female-04.glb', name: 'Maya Alvarez (Rocketbox)' },
      { file: 'public/avatars/enterprise/business-female-01.glb', name: 'Victoria Vance (VALID)' },
    ];

    for (const c of cases) {
      for (const [implLabel, applyFn] of [
        ['TS', applyWardrobeTs],
        ['JS', applyWardrobeJs],
      ] as const) {
        const root = await loadNormalizedModel(c.file);
        applyFn(root, { accessories: ['glasses', 'gold_hoops'], hairStyle: 'default', topGarment: 'none', bottomGarment: 'none' });
        root.updateMatrixWorld(true);

        const lEye = root.getObjectByName('Bip01_LEye') || root.getObjectByName('LeftEye');
        const jaw = root.getObjectByName('Bip01_MJaw');
        expect(lEye, `${c.name} should expose an eye bone`).toBeTruthy();
        const eyeY = getWorldPos(lEye).y;

        const rimL = root.getObjectByName('acc_glasses_rim_L');
        const rimR = root.getObjectByName('acc_glasses_rim_R');
        const templeL = root.getObjectByName('acc_glasses_temple_L');
        const bridge = root.getObjectByName('acc_glasses_bridge');
        expect(rimL && rimR && templeL && bridge, `${implLabel} ${c.name} missing calibrated glasses parts`).toBeTruthy();

        const rimLY = getWorldPos(rimL).y;
        expect(Math.abs(rimLY - eyeY), `${implLabel} ${c.name} glasses Y=${rimLY.toFixed(3)} vs eyeY=${eyeY.toFixed(3)}`).toBeLessThan(0.014);
        if (jaw) {
          const jawY = getWorldPos(jaw).y;
          expect(rimLY - jawY, `${implLabel} ${c.name} glasses must sit > 40mm above jaw`).toBeGreaterThan(0.04);
        }

        const hoopL = root.getObjectByName('acc_hoop_L');
        const hoopR = root.getObjectByName('acc_hoop_R');
        expect(hoopL && hoopR, `${implLabel} ${c.name} missing earrings`).toBeTruthy();
        const hoopLPos = getWorldPos(hoopL);
        const hoopRPos = getWorldPos(hoopR);
        expect(Math.abs(hoopLPos.x), `${implLabel} ${c.name} hoop X should sit snug on ear`).toBeGreaterThan(0.065);
        expect(Math.abs(hoopLPos.x), `${implLabel} ${c.name} hoop X should not float far off head`).toBeLessThan(0.090);
        expect(Math.abs(hoopRPos.x)).toBeGreaterThan(0.065);
        expect(Math.abs(hoopRPos.x)).toBeLessThan(0.090);
        expect(Math.abs(hoopLPos.y - (eyeY - 0.032))).toBeLessThan(0.020);
      }
    }
  });

  it('constructs and animates all 9 non-military procedural characters cleanly without NaN (JS + TS)', () => {
    expect([...TS_PROC_IDS]).toEqual([...JS_PROC_IDS]);
    expect(TS_PROC_IDS).toHaveLength(9);

    for (const id of TS_PROC_IDS) {
      for (const [buildFn, updateFn, disposeFn] of [
        [buildProcTs, updateProcTs, disposeProcTs],
        [buildProcJs, updateProcJs, disposeProcJs],
      ] as const) {
        const built = buildFn(id);
        expect(built.group.children.length).toBeGreaterThan(0);
        for (const emotion of ['neutral', 'happy', 'surprised', 'thinking', 'love']) {
          updateFn(built.refs, { time: 1.25, isSpeaking: true, energy: 0.72, emotion, blinkVal: 0.2, gazeX: 0.3, gazeY: -0.2 });
          expect(Number.isFinite(built.group.position.y)).toBe(true);
        }
        disposeFn(built.group);
      }
    }
  });

  it('ensures zero executive-suit clones: all 20 Everyday & Active avatars use unique non-suit GLBs and thumbnails (JS + TS parity)', () => {
    const mayaPub = path.resolve(process.cwd(), 'public');
    const rootPub = path.resolve(process.cwd(), '..', 'public');
    const proTs = AVATAR_PRESET_OPTIONS.filter((p) => p.styleCategory === 'professional');
    const lifeTs = AVATAR_PRESET_OPTIONS.filter((p) => p.styleCategory === 'lifestyle');
    const lifeJs = (MAYA_AVATAR_PRESETS as Array<any>).filter((p) => p.category === 'lifestyle');

    expect(lifeTs).toHaveLength(20);
    expect(lifeJs).toHaveLength(20);

    const proBasePaths = new Set(proTs.map((p) => p.id.split('#')[0].split('?')[0]));
    const proThumbs = new Set(proTs.map((p) => String(p.thumbnailUrl || '').split('?')[0]));
    const seenLifeGlbs = new Set<string>();
    const seenLifeThumbs = new Set<string>();

    for (const p of lifeTs) {
      const basePath = p.id.split('#')[0].split('?')[0];
      const thumbPath = String(p.thumbnailUrl || '').split('?')[0];

      // Zero overlap with any professional executive GLB or thumbnail
      expect(proBasePaths.has(basePath), `${p.id} must not clone a professional GLB`).toBe(false);
      expect(proThumbs.has(thumbPath), `${p.id} must not reuse a professional thumbnail`).toBe(false);
      expect(basePath, `${p.id} must live in /avatars/everyday/`).toMatch(/^\/avatars\/everyday\/everyday-[a-z]+\.glb$/);

      // Zero duplicate GLBs or thumbnails across Everyday & Active
      expect(seenLifeGlbs.has(basePath), `Duplicate everyday GLB ${basePath}`).toBe(false);
      expect(seenLifeThumbs.has(thumbPath), `Duplicate everyday thumbnail ${thumbPath}`).toBe(false);
      seenLifeGlbs.add(basePath);
      seenLifeThumbs.add(thumbPath);

      // Real non-empty GLB with valid glTF magic header in both public/ and maya/public/
      const relGlb = basePath.replace(/^\//, '');
      const rootGlb = path.join(rootPub, relGlb);
      const mayaGlb = path.join(mayaPub, relGlb);
      expect(fs.existsSync(rootGlb), `Missing ${rootGlb}`).toBe(true);
      expect(fs.existsSync(mayaGlb), `Missing ${mayaGlb}`).toBe(true);
      const stat = fs.statSync(rootGlb);
      expect(stat.size, `${relGlb} too small`).toBeGreaterThan(500_000);
      const header = fs.readFileSync(rootGlb).subarray(0, 4).toString('ascii');
      expect(header, `${relGlb} invalid glTF magic header`).toBe('glTF');

      // 1:1 parity with JS roster
      const jsMatch = lifeJs.find((j) => j.id === p.id);
      expect(jsMatch, `Missing JS parity for ${p.id}`).toBeTruthy();
      expect(jsMatch.rigType).toBe(p.rigType);
      expect(jsMatch.thumbnailUrl).toBe(p.thumbnailUrl);
    }
  });

  it('keeps Customize, Avatar, and Settings menus docked beside/below a live avatar preview without covering the stage', async () => {
    const mayaDisplaySrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/maya-display.tsx'),
      'utf8'
    );
    expect(mayaDisplaySrc).toContain('data-testid="maya-docked-studio-pane"');
    expect(mayaDisplaySrc).toContain('data-testid="maya-live-avatar-stage"');
    expect(mayaDisplaySrc).not.toContain('absolute bottom-3 left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-xl');
    expect(mayaDisplaySrc).not.toContain('absolute bottom-3 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-lg');

    const settingsSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/settings-panel.tsx'),
      'utf8'
    );
    expect(settingsSrc).toContain('data-testid="maya-settings-drawer-shell"');
    expect(settingsSrc).toContain('lg:justify-end');

    const conciergeSrc = fs.readFileSync(
      path.resolve(process.cwd(), '../src/components/ecosystem/AskMayaConcierge.jsx'),
      'utf8'
    );
    expect(conciergeSrc).toContain('renderDrawerExternally={true}');
    expect(conciergeSrc).toContain('<ProminentAvatarDrawerPanel');

    const { computeMayaLayoutMetrics } = await import(
      '../../../src/hooks/useAdaptiveMayaLayout.js'
    );
    const compactMetrics = computeMayaLayoutMetrics({
      width: 400,
      height: 480,
      expanded: false,
      hasActivePanel: true,
    });
    expect(compactMetrics.hideStageForTinyHeight).toBe(false);
    expect(compactMetrics.stageHeight).toBeGreaterThanOrEqual(130);
  });
});
