// Realistic Alpine Cinema Visuals Engine
// Inspired by Travis Rice / Red Bull (The Art of Flight, The Fourth Phase, Natural Selection), Shredders & Steep
// Provides physically grounded lighting presets, ACES exposure tuning, procedural PBR snow maps, and ridged alpine massifs.

import * as THREE from 'three';

export const CINEMA_MODES = [
  'RED_BULL_CINEMA',
  'BLUEBIRD_4K',
  'ALPENGLOW',
  'STORM_NOIR',
  'NIGHT',
];

export const CINEMA_PRESETS = {
  RED_BULL_CINEMA: {
    id: 'RED_BULL_CINEMA',
    label: 'RED BULL CINEMA',
    shortLabel: '🎬 CINEMA',
    sunPosition: [-950, 1050, 720],
    sunColor: '#fff1d6',
    sunIntensity: 2.35,
    hemiSkyColor: '#78b4f0',
    hemiGroundColor: '#1f324a',
    hemiIntensity: 0.72,
    rimColor: '#bae6fd',
    rimIntensity: 0.95,
    fogColor: '#8eb8db',
    fogDensity: 0.00032,
    exposure: 1.06,
    bloomIntensity: 0.34,
    bloomThreshold: 0.92,
    vignetteDarkness: 0.36,
    sparkleIntensity: 0.85,
    backscatterColor: '#80c8ff',
    zenithColor: '#051535',
    horizonColor: '#98c7ed',
    rockTint: '#1f2937',
    cloudColor: '#e2e8f0',
  },
  BLUEBIRD_4K: {
    id: 'BLUEBIRD_4K',
    label: 'BLUEBIRD 4K',
    shortLabel: '☀️ BLUEBIRD',
    sunPosition: [-750, 2200, 680],
    sunColor: '#fffbeb',
    sunIntensity: 2.1,
    hemiSkyColor: '#93c5fd',
    hemiGroundColor: '#334155',
    hemiIntensity: 0.88,
    rimColor: '#e0f2fe',
    rimIntensity: 0.7,
    fogColor: '#a7d2f2',
    fogDensity: 0.00024,
    exposure: 1.02,
    bloomIntensity: 0.28,
    bloomThreshold: 0.95,
    vignetteDarkness: 0.24,
    sparkleIntensity: 1.0,
    backscatterColor: '#bae6fd',
    zenithColor: '#062052',
    horizonColor: '#b3dbfa',
    rockTint: '#263345',
    cloudColor: '#f8fafc',
  },
  ALPENGLOW: {
    id: 'ALPENGLOW',
    label: 'FOURTH PHASE GLOW',
    shortLabel: '🌅 ALPENGLOW',
    sunPosition: [-1400, 420, 820],
    sunColor: '#ff9e5e',
    sunIntensity: 2.55,
    hemiSkyColor: '#9f4f8a',
    hemiGroundColor: '#2a1a35',
    hemiIntensity: 0.62,
    rimColor: '#fbcfe8',
    rimIntensity: 1.15,
    fogColor: '#c9788b',
    fogDensity: 0.00042,
    exposure: 1.08,
    bloomIntensity: 0.48,
    bloomThreshold: 0.86,
    vignetteDarkness: 0.42,
    sparkleIntensity: 0.92,
    backscatterColor: '#ff9c78',
    zenithColor: '#120b2f',
    horizonColor: '#f79c5e',
    rockTint: '#2d2438',
    cloudColor: '#fecdd3',
  },
  STORM_NOIR: {
    id: 'STORM_NOIR',
    label: 'ALASKA STORM NOIR',
    shortLabel: '⛈️ STORM',
    sunPosition: [-500, 1100, 400],
    sunColor: '#cbd5e1',
    sunIntensity: 1.25,
    hemiSkyColor: '#64748b',
    hemiGroundColor: '#1e293b',
    hemiIntensity: 0.78,
    rimColor: '#7dd3fc',
    rimIntensity: 0.6,
    fogColor: '#475569',
    fogDensity: 0.00088,
    exposure: 0.98,
    bloomIntensity: 0.22,
    bloomThreshold: 0.92,
    vignetteDarkness: 0.52,
    sparkleIntensity: 0.35,
    backscatterColor: '#64748b',
    zenithColor: '#1e293b',
    horizonColor: '#64748b',
    rockTint: '#0f172a',
    cloudColor: '#475569',
  },
  NIGHT: {
    id: 'NIGHT',
    label: 'AURORA NIGHT',
    shortLabel: '🌌 NIGHT',
    sunPosition: [600, 1650, -780],
    sunColor: '#93c5fd',
    sunIntensity: 0.82,
    hemiSkyColor: '#1e3a5f',
    hemiGroundColor: '#090e1a',
    hemiIntensity: 0.42,
    rimColor: '#38bdf8',
    rimIntensity: 0.68,
    fogColor: '#0b1729',
    fogDensity: 0.00055,
    exposure: 1.0,
    bloomIntensity: 0.65,
    bloomThreshold: 0.78,
    vignetteDarkness: 0.48,
    sparkleIntensity: 0.72,
    backscatterColor: '#38bdf8',
    zenithColor: '#020612',
    horizonColor: '#102a43',
    rockTint: '#0b1120',
    cloudColor: '#1e293b',
  },
};

export function normalizeCinemaMode(mode) {
  if (!mode) return 'RED_BULL_CINEMA';
  const upper = String(mode).toUpperCase();
  if (upper === 'DAY') return 'RED_BULL_CINEMA';
  return CINEMA_PRESETS[upper] ? upper : 'RED_BULL_CINEMA';
}

export function getNextCinemaMode(currentMode) {
  const normalized = normalizeCinemaMode(currentMode);
  const idx = CINEMA_MODES.indexOf(normalized);
  return CINEMA_MODES[(idx + 1) % CINEMA_MODES.length];
}

export function getCinemaPreset(mode, zoneConfig = null) {
  const normalized = normalizeCinemaMode(mode);
  const base = CINEMA_PRESETS[normalized];
  const preset = {
    ...base,
    sunPosition: [...base.sunPosition],
  };

  if (zoneConfig && typeof zoneConfig === 'object') {
    if (normalized === 'BLUEBIRD_4K') {
      if (zoneConfig.skyZenith) preset.zenithColor = zoneConfig.skyZenith;
      if (zoneConfig.skyHorizon) preset.horizonColor = zoneConfig.skyHorizon;
      if (zoneConfig.sunColor) preset.sunColor = zoneConfig.sunColor;
    } else if (normalized === 'RED_BULL_CINEMA') {
      if (zoneConfig.iceTint) preset.backscatterColor = zoneConfig.iceTint;
      if (zoneConfig.rockDark) preset.rockTint = zoneConfig.rockDark;
    }
  }

  return preset;
}

// Module-level texture caches so GPU resources are created only once
let cachedSnowNormal = null;
let cachedSnowRoughness = null;
let cachedPowderSprite = null;

function hash2D(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function tileableValueNoise(u, v, freq) {
  const x = u * freq;
  const y = v * freq;
  const x0 = Math.floor(x) % freq;
  const y0 = Math.floor(y) % freq;
  const x1 = (x0 + 1) % freq;
  const y1 = (y0 + 1) % freq;
  const fx = x - Math.floor(x);
  const fy = y - Math.floor(y);
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const n00 = hash2D(x0, y0);
  const n10 = hash2D(x1, y0);
  const n01 = hash2D(x0, y1);
  const n11 = hash2D(x1, y1);

  const nx0 = n00 * (1 - sx) + n10 * sx;
  const nx1 = n01 * (1 - sx) + n11 * sx;
  return nx0 * (1 - sy) + nx1 * sy;
}

function sampleSnowHeight(u, v) {
  // Anisotropic wind-sculpted sastrugi ripples + powder micro-grain
  const sastrugi1 = tileableValueNoise(u, v * 0.5, 6) * 0.45;
  const sastrugi2 = tileableValueNoise(u * 0.5, v, 12) * 0.25;
  const drifts = Math.sin((u * 4.0 + sastrugi1 * 0.6) * Math.PI * 2) * 0.14;
  const fineGrain = tileableValueNoise(u, v, 32) * 0.12;
  const sparkleGrain = hash2D(Math.floor(u * 256), Math.floor(v * 256)) * 0.04;
  return sastrugi1 + sastrugi2 + drifts + fineGrain + sparkleGrain;
}

export function createSnowNormalTexture(size = 512) {
  if (typeof document === 'undefined') return null;
  if (cachedSnowNormal) return cachedSnowNormal;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      heights[y * size + x] = sampleSnowHeight(x / size, v);
    }
  }

  const strength = 3.2;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const dX = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dY = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const nx = -dX;
      const ny = -dY;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1.0;

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 160);
  tex.needsUpdate = true;
  cachedSnowNormal = tex;
  return tex;
}

export function createSnowRoughnessTexture(size = 512) {
  if (typeof document === 'undefined') return null;
  if (cachedSnowRoughness) return cachedSnowRoughness;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const base = 0.62 + tileableValueNoise(u, v, 10) * 0.24;
      const icePatch = tileableValueNoise(u, v, 24) < 0.2 ? -0.26 : 0;
      const glint = hash2D(x, y) > 0.992 ? -0.42 : 0;
      const val = Math.max(0.12, Math.min(0.95, base + icePatch + glint));
      const c = Math.round(val * 255);
      const idx = (y * size + x) * 4;
      img.data[idx] = c;
      img.data[idx + 1] = c;
      img.data[idx + 2] = c;
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 160);
  tex.needsUpdate = true;
  cachedSnowRoughness = tex;
  return tex;
}

export function createPowderSpriteTexture(size = 128) {
  if (typeof document === 'undefined') return null;
  if (cachedPowderSprite) return cachedPowderSprite;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size * 0.5;
  const cy = size * 0.5;
  ctx.clearRect(0, 0, size, size);

  // Soft billowing radial core
  const grad = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.48);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.32, 'rgba(240, 249, 255, 0.72)');
  grad.addColorStop(0.68, 'rgba(214, 234, 252, 0.28)');
  grad.addColorStop(1.0, 'rgba(214, 234, 252, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Layered micro-puffs for authentic Travis Rice powder plume breakup
  for (let i = 0; i < 14; i++) {
    const angle = hash2D(i * 3.1, 7.2) * Math.PI * 2;
    const rad = hash2D(i * 5.7, 1.9) * size * 0.22;
    const px = cx + Math.cos(angle) * rad;
    const py = cy + Math.sin(angle) * rad;
    const pr = size * (0.14 + hash2D(i, 9.4) * 0.16);
    const pGrad = ctx.createRadialGradient(px, py, 0, px, py, pr);
    pGrad.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
    pGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedPowderSprite = tex;
  return tex;
}

// Procedurally sculpted jagged alpine massif (replaces low-poly horizon cones)
export function buildRidgedMountainGeometry(width = 2400, depth = 1600, maxHeight = 1450, seed = 1) {
  const segX = 28;
  const segZ = 20;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  let peakY = 0;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / (width * 0.5);
    const nz = z / (depth * 0.5);

    // Elliptical falloff so peaks rise naturally from horizon skirts
    const edgeDist = Math.min(1, Math.hypot(nx * 1.02, nz * 1.08));
    const mask = Math.pow(Math.max(0, 1 - edgeDist), 0.9);

    // Ridged multifractal spine pattern (characteristic Chugach/Dolomites knife edges)
    const r1 = 1.0 - Math.abs(Math.sin(nx * 3.4 + seed * 1.7 + nz * 1.2));
    const r2 = 1.0 - Math.abs(Math.sin(nx * 7.2 - nz * 5.6 + seed * 2.9));
    const r3 = 1.0 - Math.abs(Math.cos(nx * 12.1 + nz * 9.8 + seed * 4.3));
    const ridge = (Math.pow(r1, 2.0) * 0.58 + Math.pow(r2, 1.8) * 0.28 + r3 * 0.14);

    // Secondary twin spire modulation
    const peakBoost = 0.72 + 0.28 * Math.sin(nx * 2.8 + seed * 0.9);
    const y = Math.max(0, mask * (0.35 + ridge * 0.85) * peakBoost);
    if (y > peakY) peakY = y;
    pos.setY(i, y);
  }

  // Normalize so every massif genuinely towers to maxHeight
  const normScale = peakY > 0.001 ? maxHeight / peakY : 1;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, pos.getY(i) * normScale);
  }

  geo.computeVertexNormals();
  const normal = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const rockDark = new THREE.Color('#1e293b');
  const rockMid = new THREE.Color('#475569');
  const snowShadow = new THREE.Color('#cbd5e1');
  const snowPeak = new THREE.Color('#f8fafc');
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const ny = normal.getY(i);
    const hNorm = Math.min(1, y / Math.max(1, maxHeight));

    // Exposed dark granite on steep Chugach/Alpine cliff walls, snow couloirs on flatter ridges
    if (ny < 0.62) {
      c.copy(rockDark).lerp(rockMid, Math.min(1, (ny - 0.25) / 0.37));
    } else if (ny < 0.78) {
      const t = (ny - 0.62) / 0.16;
      c.copy(rockMid).lerp(snowShadow, t);
    } else {
      const t = Math.min(1, (ny - 0.78) / 0.22);
      c.copy(snowShadow).lerp(snowPeak, Math.min(1, t * 0.7 + hNorm * 0.5));
    }

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}
