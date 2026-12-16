import * as THREE from 'three';
import {
  AVATAR_STAGE_LIGHTING_PRESETS,
  normalizeLightingPresetId,
  type AvatarLightingPresetId,
} from './avatar-presence';

/**
 * Generates an offline/CSP-safe procedural studio PMREM environment map
 * producing natural eye catchlights, sculpted skin roll-off, and garment sheen.
 */
export function createStudioEnvironmentTexture(
  gl: THREE.WebGLRenderer,
  presetId: AvatarLightingPresetId = 'studio'
): THREE.Texture | null {
  if (!gl) return null;
  const preset = AVATAR_STAGE_LIGHTING_PRESETS[normalizeLightingPresetId(presetId)];
  const pmrem = new THREE.PMREMGenerator(gl);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(preset.stageBottom);

  const addPanel = (
    w: number,
    h: number,
    pos: [number, number, number],
    lookAtPos: [number, number, number],
    hex: string,
    intensity: number
  ) => {
    const geom = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAtPos[0], lookAtPos[1], lookAtPos[2]);
    envScene.add(mesh);
  };

  // Warm beauty key softbox (produces upper-right eye catchlight)
  addPanel(5.5, 4.2, [4.2, 3.8, 5.2], [0, 1.1, 0], preset.keyColor, 2.35);
  // Secondary soft fill reflector card (upper-left catchlight)
  addPanel(4.8, 4.2, [-4.8, 2.2, 4.2], [0, 1.1, 0], preset.fillColor, 1.35);
  // Crisp hair & shoulder rim strip from behind
  addPanel(7.5, 2.4, [0, 4.5, -5.2], [0, 1.2, 0], preset.rimColor, 2.1);
  // Overhead diffusion dome
  addPanel(9, 9, [0, 7.0, 0], [0, 0, 0], preset.hemiSky, 0.95);
  // Ground bounce card
  addPanel(10, 10, [0, -4.0, 0], [0, 0, 0], preset.hemiGround, 0.45);

  let envRT: THREE.WebGLRenderTarget | null = null;
  try {
    envRT = pmrem.fromScene(envScene, 0.035);
    return envRT.texture;
  } catch {
    return null;
  } finally {
    envScene.traverse((obj: any) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
    pmrem.dispose();
  }
}

/**
 * Enhances PBR material response (specular corneal catchlights, skin smoothness, fabric sheen)
 * across VRM and GLB avatars so PMREM studio lighting reads lifelike.
 */
export function applyPhysicalPortraitMaterialPass(
  root: THREE.Object3D | null | undefined,
  envIntensity = 0.92
): void {
  if (!root) return;
  root.traverse((obj: any) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m: any) => {
      if (!m) return;
      const label = `${m.name || ''} ${obj.name || ''}`.toLowerCase();
      const isEye = /(eye|iris|pupil|cornea)/.test(label) && !label.includes('brow') && !label.includes('lash');
      const isHair = /(hair|wig|brow|lash|beard|opacity)/.test(label);
      const isSkin = /(_body|skin|face|head|flesh|dds)/.test(label) && !isHair && !isEye;
      if ('envMapIntensity' in m) {
        if (isEye) {
          m.envMapIntensity = Math.max(1.85, envIntensity * 2.1);
          if ('roughness' in m) m.roughness = Math.min(m.roughness ?? 0.12, 0.05);
          if ('metalness' in m) m.metalness = 0.0;
        } else if (isSkin) {
          m.envMapIntensity = envIntensity * 0.62;
          if ('roughness' in m) m.roughness = 0.58;
          if ('metalness' in m) m.metalness = 0.02;
          if (m.emissive && m.emissive.r === 0 && m.emissive.g === 0 && m.emissive.b === 0) {
            m.emissive.set('#2a120c');
            m.emissiveIntensity = 0.055;
          }
        } else if (isHair) {
          m.envMapIntensity = envIntensity * 1.05;
          if ('roughness' in m) m.roughness = Math.min(m.roughness ?? 0.5, 0.42);
        } else {
          m.envMapIntensity = envIntensity * 0.78;
        }
        m.needsUpdate = true;
      }
    });
  });
}

/**
 * Generates a soft radial ground contact shadow texture for anchoring standing avatars.
 */
export function createContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
  grad.addColorStop(0.45, 'rgba(2, 6, 23, 0.36)');
  grad.addColorStop(0.8, 'rgba(2, 6, 23, 0.08)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
