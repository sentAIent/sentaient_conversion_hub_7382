import fs from 'fs';
import http from 'http';
import path from 'path';
import { spawn } from 'child_process';
import ffmpegStatic from 'ffmpeg-static';
import { REPO_ROOT } from './env.mjs';
import { generateLipSyncTrackForAudio } from './lipsync-engine.mjs';

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.wasm': 'application/wasm',
};

export function findChromeExecutable() {
  const candidates = [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);

  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function buildStageHtml({ width, height, accentHex = '#00D4FF', bgHex = '#070D1B' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  html, body { margin: 0; padding: 0; overflow: hidden; background: ${bgHex}; width: ${width}px; height: ${height}px; }
  canvas { display: block; width: ${width}px; height: ${height}px; }
</style>
<script type="importmap">
{
  "imports": {
    "three": "/three/build/three.module.js",
    "three/addons/": "/three/examples/jsm/"
  }
}
</script>
</head>
<body>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { applyPhysicalPortraitMaterialPass } from '/services/mayaAvatarLighting.js';

const W = ${width};
const H = ${height};
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
try {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
} catch {}

// Soft architectural studio backdrop radial glow (matches broadcast studio vignette)
const bgCanvas = document.createElement('canvas');
bgCanvas.width = 512;
bgCanvas.height = 512;
const bctx = bgCanvas.getContext('2d');
const grad = bctx.createRadialGradient(256, 210, 20, 256, 256, 360);
grad.addColorStop(0, '${accentHex}30');
grad.addColorStop(0.5, '#091124');
grad.addColorStop(1, '#04070f');
bctx.fillStyle = grad;
bctx.fillRect(0, 0, 512, 512);
scene.background = new THREE.CanvasTexture(bgCanvas);

const camera = new THREE.PerspectiveCamera(24, W / H, 0.05, 50);

// Calibrated 3-point studio broadcast lighting with PMREM IBL
scene.add(new THREE.HemisphereLight(0xf1f5ff, 0x1e293b, 0.62));

const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.55);
keyLight.position.set(1.8, 2.4, 2.6);
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.68);
fillLight.position.set(-2.2, 1.4, 1.9);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight('${accentHex}', 1.35);
rimLight.position.set(-0.9, 2.0, -2.1);
scene.add(rimLight);

const state = {
  root: null,
  morphMeshes: [],
  headBone: null,
  headRestQuat: null,
  spineBone: null,
  spineRestQuat: null,
  isRocketbox: false,
  isValidRig: false,
};

function normName(n) {
  return String(n || '').toLowerCase().replace(/[\\s_:-]/g, '');
}

function findBone(root, names) {
  for (const nm of names) {
    const exact = root.getObjectByName(nm);
    if (exact) return exact;
  }
  const set = new Set(names.map(normName));
  let hit = null;
  root.traverse((o) => {
    if (!hit && set.has(normName(o.name))) hit = o;
  });
  return hit;
}

function relaxArmBone(upperArm, childBone, targetDownRad = 1.44) {
  if (!upperArm || !upperArm.parent || !childBone) return;
  upperArm.updateMatrixWorld(true);
  const p0 = new THREE.Vector3();
  const p1 = new THREE.Vector3();
  upperArm.getWorldPosition(p0);
  childBone.getWorldPosition(p1);
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  if (Math.hypot(dx, dy) < 1e-4) return;
  const cur = Math.atan2(-dy, Math.max(1e-4, Math.abs(dx)));
  const delta = targetDownRad - cur;
  if (delta <= 0.03) return;
  const zSign = dx >= 0 ? -1 : 1;
  const pq = new THREE.Quaternion();
  upperArm.parent.getWorldQuaternion(pq);
  const wd = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), zSign * delta);
  const ld = pq.clone().invert().multiply(wd).multiply(pq);
  upperArm.quaternion.premultiply(ld);
  upperArm.updateMatrixWorld(true);
}

function relaxArms(root) {
  const pairs = [
    [['Bip01 L UpperArm', 'Bip01_L_UpperArm'], ['Bip01 L Forearm', 'Bip01_L_Forearm']],
    [['Bip01 R UpperArm', 'Bip01_R_UpperArm'], ['Bip01 R Forearm', 'Bip01_R_Forearm']],
    [['mixamorig:LeftArm', 'mixamorigLeftArm', 'LeftArm'], ['mixamorig:LeftForeArm', 'LeftForeArm']],
    [['mixamorig:RightArm', 'mixamorigRightArm', 'RightArm'], ['mixamorig:RightForeArm', 'RightForeArm']],
  ];
  for (const [u, c] of pairs) {
    relaxArmBone(findBone(root, u), findBone(root, c), 1.44);
  }
}

function setM(dict, inf, key, target) {
  const idx = dict[key];
  if (idx !== undefined) inf[idx] = target < 0.005 ? 0 : target;
}

function setMPair(dict, inf, k1, k2, target) {
  const key = dict[k1] !== undefined ? k1 : k2 && dict[k2] !== undefined ? k2 : null;
  if (key) inf[dict[key]] = target < 0.005 ? 0 : target;
}

window.__loadAvatar = async (glbUrl) => {
  if (state.root) {
    scene.remove(state.root);
    state.root.traverse((obj) => {
      if (obj.geometry?.dispose) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) m?.dispose?.();
      }
    });
    state.root = null;
  }
  state.morphMeshes = [];
  state.headBone = null;
  state.headRestQuat = null;
  state.spineBone = null;
  state.spineRestQuat = null;
  const loader = new GLTFLoader();
  try {
    const mod = await import('three/addons/libs/meshopt_decoder.module.js');
    if (mod?.MeshoptDecoder) loader.setMeshoptDecoder(mod.MeshoptDecoder);
  } catch {}

  const gltf = await loader.loadAsync(glbUrl);
  const root = gltf.scene || gltf.scenes[0];
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.frustumCulled = false;
      if (obj.morphTargetDictionary && obj.morphTargetInfluences) {
        state.morphMeshes.push(obj);
      }
    }
  });

  relaxArms(root);
  root.updateMatrixWorld(true);
  try { applyPhysicalPortraitMaterialPass(root, 0.92); } catch {}
  const box = new THREE.Box3().setFromObject(root);
  const c = new THREE.Vector3();
  box.getCenter(c);
  root.position.x -= c.x;
  root.position.z -= c.z;
  root.position.y -= box.min.y;
  root.updateMatrixWorld(true);

  const aligned = new THREE.Box3().setFromObject(root);
  const totalH = Math.max(0.4, aligned.max.y - aligned.min.y);
  const headBone = findBone(root, ['Bip01 Head', 'Bip01_Head', 'Head', 'mixamorig:Head', 'head']);
  const spineBone = findBone(root, ['Bip01 Spine2', 'Bip01_Spine2', 'Spine2', 'UpperChest', 'Chest']);

  state.headBone = headBone;
  state.headRestQuat = headBone ? headBone.quaternion.clone() : null;
  state.spineBone = spineBone;
  state.spineRestQuat = spineBone ? spineBone.quaternion.clone() : null;

  let faceY = totalH * 0.87;
  if (headBone) {
    const hw = new THREE.Vector3();
    headBone.getWorldPosition(hw);
    if (Number.isFinite(hw.y) && hw.y > totalH * 0.45) faceY = hw.y + Math.min(0.05, totalH * 0.03);
  }

  // Tight chest-up executive broadcast camera portrait
  const lookY = faceY - totalH * 0.032;
  const dist = Math.max(0.68, totalH * 0.44);
  camera.position.set(0.02, faceY + totalH * 0.015, dist);
  camera.lookAt(0, lookY, 0);

  scene.add(root);
  state.root = root;
  renderer.render(scene, camera);
  return { ok: true, morphMeshCount: state.morphMeshes.length, totalH, faceY };
};

window.__renderLipSyncFrame = (lip, timeSec) => {
  const isSpeaking = lip && (lip.energy > 0.03 || lip.PP > 0.25);
  const suppressOpen = !isSpeaking || lip.PP > 0.22 || lip.sil > 0.48;
  const openScale = suppressOpen ? 0 : 1;
  const blink = lip?.blink || 0;
  const emp = lip?.emphasis || 0;

  // Natural breathing + gentle executive speech head motion
  if (state.spineBone && state.spineRestQuat) {
    const breathe = Math.sin(timeSec * 1.55) * 0.012 + (isSpeaking ? lip.energy * 0.008 : 0);
    const dq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, breathe));
    state.spineBone.quaternion.copy(state.spineRestQuat).multiply(dq);
  }

  if (state.headBone && state.headRestQuat) {
    const yaw = Math.sin(timeSec * 0.75) * 0.045;
    const pitch = (isSpeaking ? Math.sin(timeSec * 4.6) * lip.energy * 0.024 - emp * 0.035 : 0) + Math.cos(timeSec * 0.9) * 0.012;
    const roll = isSpeaking ? Math.cos(timeSec * 3.1) * lip.energy * 0.015 : 0;
    const dq = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll));
    state.headBone.quaternion.copy(state.headRestQuat).multiply(dq);
  }

  for (const mesh of state.morphMeshes) {
    const dict = mesh.morphTargetDictionary;
    const inf = mesh.morphTargetInfluences;

    // 1. Microsoft Rocketbox 175 blendshape rigs
    if (dict.AK_25_JawOpen !== undefined || dict.AA_VI_10_aa !== undefined) {
      setM(dict, inf, 'AK_44_MouthSmileLeft', 0.22 + emp * 0.1);
      setM(dict, inf, 'AK_45_MouthSmileRight', 0.22 + emp * 0.1);
      setM(dict, inf, 'AK_03_BrowInnerUp', isSpeaking ? 0.08 + emp * 0.22 : 0.04);
      setM(dict, inf, 'AK_04_BrowOuterUpLeft', emp * 0.14);
      setM(dict, inf, 'AK_05_BrowOuterUpRight', emp * 0.14);
      setM(dict, inf, 'AK_07_CheekSquintLeft', 0.1 + emp * 0.08);
      setM(dict, inf, 'AK_08_CheekSquintRight', 0.1 + emp * 0.08);

      const lipJaw = suppressOpen ? 0 : Math.min(0.24, (lip.jawOpen || 0) * 0.45);
      setM(dict, inf, 'AK_25_JawOpen', lipJaw);
      setM(dict, inf, 'AK_27_MouthClose', Math.min(0.9, (lip.PP || 0) * 0.85 + (isSpeaking && lip.sil > 0.52 ? 0.35 : 0)));
      setM(dict, inf, 'AK_32_MouthFunnel', Math.min(0.65, ((lip.O || 0) * 0.45 + (lip.CH || 0) * 0.35 + (lip.RR || 0) * 0.25) * openScale));
      setM(dict, inf, 'AK_38_MouthPucker', Math.min(0.68, ((lip.U || 0) * 0.55 + (lip.O || 0) * 0.18) * openScale));
      setM(dict, inf, 'AK_40_MouthRollLower', Math.min(0.62, (lip.FF || 0) * 0.58));
      setM(dict, inf, 'AK_36_MouthPressLeft', Math.min(0.55, (lip.PP || 0) * 0.5));
      setM(dict, inf, 'AK_37_MouthPressRight', Math.min(0.55, (lip.PP || 0) * 0.5));

      setM(dict, inf, 'AA_VI_00_Sil', isSpeaking ? Math.min(0.85, (lip.sil || 0) * 0.85) : 0);
      setM(dict, inf, 'AA_VI_01_PP', Math.min(0.94, (lip.PP || 0) * 0.94));
      setM(dict, inf, 'AA_VI_02_FF', Math.min(0.68, (lip.FF || 0) * 0.72));
      setM(dict, inf, 'AA_VI_03_TH', Math.min(0.62, (lip.TH || 0) * 0.66));
      setM(dict, inf, 'AA_VI_04_DD', Math.min(0.58, (lip.DD || 0) * 0.62));
      setM(dict, inf, 'AA_VI_05_KK', Math.min(0.56, (lip.KK || 0) * 0.6));
      setM(dict, inf, 'AA_VI_06_CH', Math.min(0.62, (lip.CH || 0) * 0.66));
      setM(dict, inf, 'AA_VI_07_SS', Math.min(0.66, (lip.SS || 0) * 0.7));
      setM(dict, inf, 'AA_VI_08_nn', Math.min(0.5, (lip.DD || 0) * 0.4));
      setM(dict, inf, 'AA_VI_09_RR', Math.min(0.55, (lip.RR || 0) * 0.58));
      setM(dict, inf, 'AA_VI_10_aa', Math.min(0.66, (lip.AA || 0) * 0.68 * openScale));
      setM(dict, inf, 'AA_VI_11_E', Math.min(0.6, (lip.E || 0) * 0.62 * openScale));
      setM(dict, inf, 'AA_VI_12_I', Math.min(0.56, (lip.I || 0) * 0.58 * openScale));
      setM(dict, inf, 'AA_VI_13_O', Math.min(0.64, (lip.O || 0) * 0.66 * openScale));
      setM(dict, inf, 'AA_VI_14_U', Math.min(0.6, (lip.U || 0) * 0.62 * openScale));

      setM(dict, inf, 'AK_09_EyeBlinkLeft', blink);
      setM(dict, inf, 'AK_10_EyeBlinkRight', blink);
    }

    // 2. VALID Enterprise Executive rigs (h_expressions.* + h_teeth.*)
    if (dict['h_expressions.AE_AA_h'] !== undefined || dict['h_expressions.MouthOpen_h'] !== undefined) {
      setM(dict, inf, 'h_expressions.RsmileClose_h', 0.2 + emp * 0.08);
      setM(dict, inf, 'h_expressions.LsmileClose_h', 0.2 + emp * 0.08);
      setM(dict, inf, 'h_expressions.RbrowUp_h', isSpeaking ? 0.06 + emp * 0.16 : 0.03);
      setM(dict, inf, 'h_expressions.LbrowUp_h', isSpeaking ? 0.06 + emp * 0.16 : 0.03);

      const validOpen = suppressOpen ? 0 : Math.min(0.18, (lip.jawOpen || 0) * 0.3);
      setMPair(dict, inf, 'h_expressions.MouthOpen_h', null, validOpen);
      setMPair(dict, inf, 't_MouthOpen_h', 'h_teeth.t_MouthOpen_h', validOpen);
      setMPair(dict, inf, 'h_expressions.AE_AA_h', null, Math.min(0.58, (lip.AA || 0) * 0.6 * openScale));
      setMPair(dict, inf, 't_AE_AA_h', 'h_teeth.t_AE_AA_h', Math.min(0.58, (lip.AA || 0) * 0.6 * openScale));
      setMPair(dict, inf, 'h_expressions.AO_a_h', null, Math.min(0.44, (lip.RR || 0) * 0.46 * openScale));
      setMPair(dict, inf, 't_AO_a_h', 'h_teeth.t_AO_a_h', Math.min(0.44, (lip.RR || 0) * 0.46 * openScale));
      setMPair(dict, inf, 'h_expressions.Ax_E_h', null, Math.min(0.52, (lip.E || 0) * 0.54 * openScale));
      setMPair(dict, inf, 't_Ax_E_h', 'h_teeth.t_Ax_E_h', Math.min(0.52, (lip.E || 0) * 0.54 * openScale));
      setMPair(dict, inf, 'h_expressions.TD_I_h', null, Math.min(0.48, (lip.I || 0) * 0.5 * openScale));
      setMPair(dict, inf, 't_TD_I_h', 'h_teeth.t_TD_I_h', Math.min(0.48, (lip.I || 0) * 0.5 * openScale));
      setMPair(dict, inf, 'h_expressions.UH_OO_h', null, Math.min(0.56, (lip.O || 0) * 0.58 * openScale));
      setMPair(dict, inf, 't_UH_OO_h', 'h_teeth.t_UH_OO_h', Math.min(0.56, (lip.O || 0) * 0.58 * openScale));
      setMPair(dict, inf, 'h_expressions.UW_U_h', null, Math.min(0.52, (lip.U || 0) * 0.54 * openScale));
      setMPair(dict, inf, 't_UW_U_h', 'h_teeth.t_UW_U_h', Math.min(0.52, (lip.U || 0) * 0.54 * openScale));

      const mpb = Math.min(0.92, Math.max((lip.PP || 0) * 0.94, isSpeaking && lip.sil > 0.52 ? 0.34 : 0));
      setMPair(dict, inf, 'h_expressions.MPB_Up_h', null, mpb);
      setMPair(dict, inf, 'h_expressions.MPB_Down_h', null, mpb);
      setMPair(dict, inf, 't_MPB_h', 'h_teeth.t_MPB_h', mpb);
      setMPair(dict, inf, 'h_expressions.FV_h', null, Math.min(0.65, (lip.FF || 0) * 0.68));
      setMPair(dict, inf, 't_FV_h', 'h_teeth.t_FV_h', Math.min(0.65, (lip.FF || 0) * 0.68));
      setMPair(dict, inf, 'h_expressions.S_h', null, Math.min(0.62, ((lip.SS || 0) + (lip.TH || 0) * 0.45) * 0.65));
      setMPair(dict, inf, 't_S_h', 'h_teeth.t_S_h', Math.min(0.62, ((lip.SS || 0) + (lip.TH || 0) * 0.45) * 0.65));
      setMPair(dict, inf, 'h_expressions.SH_CH_h', null, Math.min(0.58, (lip.CH || 0) * 0.6));
      setMPair(dict, inf, 't_SH_CH_h', 'h_teeth.t_SH_CH_h', Math.min(0.58, (lip.CH || 0) * 0.6));
      setMPair(dict, inf, 'h_expressions.KG_h', null, Math.min(0.5, ((lip.KK || 0) + (lip.DD || 0) * 0.35) * 0.54));
      setMPair(dict, inf, 't_KG_h', 'h_teeth.t_KG_h', Math.min(0.5, ((lip.KK || 0) + (lip.DD || 0) * 0.35) * 0.54));
      setMPair(dict, inf, 'h_expressions.H_EST_h', null, Math.min(0.45, (lip.DD || 0) * 0.48));
      setMPair(dict, inf, 't_H_EST_h', 'h_teeth.t_H_EST_h', Math.min(0.45, (lip.DD || 0) * 0.48));

      setM(dict, inf, 'h_expressions.LeyeClose_h', blink);
      setM(dict, inf, 'h_expressions.ReyeClose_h', blink);
    }
  }

  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/jpeg', 0.92);
};
</script>
</body>
</html>`;
}

function startStaticStageServer({ stageHtml }) {
  const threeDir = path.join(REPO_ROOT, 'node_modules', 'three');
  const avatarsDir = path.join(REPO_ROOT, 'public', 'avatars');
  const servicesDir = path.join(REPO_ROOT, 'src', 'services');

  const server = http.createServer((req, res) => {
    const cleanUrl = String(req.url || '/').split('?')[0];
    if (cleanUrl === '/stage.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(stageHtml);
      return;
    }

    let filePath = null;
    if (cleanUrl.startsWith('/three/')) {
      const rel = cleanUrl.slice('/three/'.length).replace(/\.\./g, '');
      filePath = path.join(threeDir, rel);
    } else if (cleanUrl.startsWith('/avatars/')) {
      const rel = cleanUrl.slice('/avatars/'.length).replace(/\.\./g, '');
      filePath = path.join(avatarsDir, rel);
    } else if (cleanUrl.startsWith('/services/')) {
      const rel = cleanUrl.slice('/services/'.length).replace(/\.\./g, '');
      const candidate = path.join(servicesDir, rel);
      filePath = !path.extname(candidate) && fs.existsSync(`${candidate}.js`) ? `${candidate}.js` : candidate;
    }

    if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_MAP[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function encodeJpegPipeToMp4({ outPath, fps = 30, onReady }) {
  const proc = spawn(ffmpegStatic, [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-framerate', String(fps),
    '-i', 'pipe:0',
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    outPath,
  ]);

  let stderr = '';
  proc.stderr.on('data', (d) => {
    stderr += d.toString();
  });

  const donePromise = new Promise((resolve, reject) => {
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg image2pipe failed (${code}): ${stderr.slice(-400)}`));
    });
  });

  await onReady(async (buf) => {
    if (!proc.stdin.write(buf)) {
      await new Promise((r) => proc.stdin.once('drain', r));
    }
  });
  proc.stdin.end();
  await donePromise;
}

/**
 * Computes exact { x, y, w, h } overlay rectangle inside the 2x2 AI Council quadrant grid
 * so the active speaker's 3D talking GLB replaces only their tile portrait above the nameplate.
 */
export function computeCouncilAvatarRect({ width = 1920, height = 1080, seatIndex = 0 } = {}) {
  const isVertical = height > width;
  const padX = isVertical ? 56 : 76;
  const gridTop = isVertical ? 220 : 148;
  const colGap = 28;
  const rowGap = 24;
  const boxW = Math.floor((width - padX * 2 - colGap) / 2);
  const boxH = isVertical ? 440 : 280;
  const safeSeat = Math.max(0, Math.min(3, seatIndex));
  const col = safeSeat % 2;
  const row = Math.floor(safeSeat / 2);
  const boxX = padX + col * (boxW + colGap);
  const boxY = gridTop + row * (boxH + rowGap);
  const size = isVertical ? 304 : 188;
  return {
    x: boxX + Math.floor((boxW - size) / 2),
    y: boxY + (isVertical ? 24 : 16),
    w: size,
    h: size,
    boxX,
    boxY,
    boxW,
    boxH,
  };
}

/**
 * Renders multiple talking 3D GLB segments (4-Voice Council or 3-segment Podcast)
 * sequentially inside a single ephemeral WebGL server + headless Chrome session.
 */
export async function renderLocal3dLipSyncSegments({
  segments = [],
  brand,
  width = 560,
  height = 640,
  fps = 30,
  timelineOutPath = null,
}) {
  if (!Array.isArray(segments) || segments.length === 0) {
    return { rendered: false, provider: 'studio_portrait', reason: 'No segments supplied', segmentResults: [] };
  }

  const prepared = [];
  for (const seg of segments) {
    const glbRel = seg.avatar?.glbAsset || 'public/avatars/enterprise/business-female-05.glb';
    const glbFull = path.join(REPO_ROOT, glbRel);
    if (!fs.existsSync(glbFull)) {
      return { rendered: false, provider: 'studio_portrait', reason: `Missing GLB ${glbRel}`, segmentResults: [] };
    }
    const track = await generateLipSyncTrackForAudio({
      text: seg.text,
      audioPath: seg.audioPath,
      durationSec: seg.durationSec || 5,
      fps,
    });
    prepared.push({ ...seg, glbRel, track });
  }

  const totalSpeechIslands = prepared.reduce((sum, s) => sum + (s.track.speechIslandsCount || 0), 0);
  if (timelineOutPath) {
    fs.writeFileSync(
      timelineOutPath,
      JSON.stringify(
        {
          fps,
          totalSpeechIslands,
          segments: prepared.map((p, idx) => ({
            index: idx,
            speaker: p.avatar?.shortName || p.speakerName || 'Maya AI',
            glbAsset: p.glbRel,
            durationSec: p.track.durationSec,
            frameCount: p.track.frameCount,
            speechIslandsCount: p.track.speechIslandsCount,
            framesSample: p.track.frames.filter((_, fi) => fi % 5 === 0),
          })),
        },
        null,
        2
      ),
      'utf-8'
    );
  }

  let puppeteerMod;
  try {
    puppeteerMod = (await import('puppeteer')).default;
  } catch {
    try {
      puppeteerMod = (await import('puppeteer-core')).default;
    } catch (err) {
      return {
        rendered: false,
        provider: 'studio_portrait',
        reason: `Puppeteer unavailable: ${err.message}`,
        totalSpeechIslands,
        segmentResults: [],
      };
    }
  }

  const launchArgs = [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--mute-audio',
  ];

  let serverHandle = null;
  let browser = null;

  try {
    const stageHtml = buildStageHtml({
      width,
      height,
      accentHex: brand?.accentHex || '#00D4FF',
      bgHex: brand?.bgHex || '#070D1B',
    });
    serverHandle = await startStaticStageServer({ stageHtml });

    try {
      browser = await puppeteerMod.launch({
        headless: 'shell',
        args: launchArgs,
        timeout: 45000,
        protocolTimeout: 60000,
      });
    } catch {
      const chromePath = findChromeExecutable();
      browser = await puppeteerMod.launch({
        headless: 'new',
        ...(chromePath ? { executablePath: chromePath } : {}),
        args: launchArgs,
        timeout: 45000,
        protocolTimeout: 60000,
      });
    }

    const page = await browser.newPage();
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:${serverHandle.port}/stage.html`, {
      waitUntil: 'domcontentloaded',
      timeout: 20000,
    });

    let loadedGlb = null;
    const segmentResults = [];

    for (const seg of prepared) {
      const glbHttpUrl = `/${seg.glbRel.replace(/^public\//, '')}`;
      if (loadedGlb !== glbHttpUrl) {
        const loadInfo = await page.evaluate(async (url) => {
          return await window.__loadAvatar(url);
        }, glbHttpUrl);
        if (!loadInfo?.ok) {
          throw new Error(`Failed to load GLB ${seg.glbRel}`);
        }
        loadedGlb = glbHttpUrl;
      }

      fs.mkdirSync(path.dirname(seg.outPath), { recursive: true });
      await encodeJpegPipeToMp4({
        outPath: seg.outPath,
        fps,
        onReady: async (writeFrame) => {
          for (let f = 0; f < seg.track.frames.length; f += 1) {
            const frame = seg.track.frames[f];
            const timeSec = f / fps;
            const dataUrl = await page.evaluate(
              ({ lip, t }) => window.__renderLipSyncFrame(lip, t),
              { lip: frame, t: timeSec }
            );
            const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
            await writeFrame(Buffer.from(b64, 'base64'));
          }
        },
      });

      segmentResults.push({
        outPath: seg.outPath,
        glbAsset: seg.glbRel,
        frameCount: seg.track.frameCount,
        speechIslandsCount: seg.track.speechIslandsCount,
      });
    }

    return {
      rendered: true,
      provider: 'local_3d_lipsync',
      segmentResults,
      totalSpeechIslands,
      preparedTracks: prepared.map((p) => p.track),
    };
  } catch (err) {
    console.warn(`[Local3DLipSync] Segments fallback to studio_portrait (${err.message})`);
    return {
      rendered: false,
      provider: 'studio_portrait',
      reason: err.message,
      totalSpeechIslands,
      segmentResults: [],
    };
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
    if (serverHandle?.server) {
      await new Promise((r) => serverHandle.server.close(r));
    }
  }
}

/**
 * Renders a 100% free, local 3D GLB talking avatar portrait video synced to PCM audio
 * using our rigged Enterprise GLBs, Three.js WebGL, headless Chrome, and ffmpeg-static.
 */
export async function renderLocal3dLipSyncAvatar({
  avatar,
  brand,
  text,
  audioPath,
  durationSec = 12,
  width = 560,
  height = 640,
  fps = 30,
  outPath,
  timelineOutPath = null,
}) {
  const res = await renderLocal3dLipSyncSegments({
    segments: [{ avatar, text, audioPath, durationSec, outPath }],
    brand,
    width,
    height,
    fps,
    timelineOutPath,
  });

  if (!res.rendered || !res.segmentResults?.[0]) {
    return {
      rendered: false,
      provider: 'studio_portrait',
      reason: res.reason,
      speechIslandsCount: res.totalSpeechIslands || 0,
      videoPath: null,
    };
  }

  return {
    rendered: true,
    provider: 'local_3d_lipsync',
    videoPath: res.segmentResults[0].outPath,
    glbAsset: res.segmentResults[0].glbAsset,
    speechIslandsCount: res.segmentResults[0].speechIslandsCount,
    frameCount: res.segmentResults[0].frameCount,
    lipSyncTrack: res.preparedTracks?.[0] || null,
  };
}
