// Pure Deterministic Multi-Zone Ridged-Multifractal Alpine Terrain Engine
// Zones: CHUGACH (Alaska spines), HOKKAIDO (Japan pillow fields), ASPEN_PARK (22ft Olympic Superpipe + Big-Air)
// Zero external dependencies — runs identically in Browser WebGL and Node unit tests.

function hash2(ix, iz) {
  const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);

  return (a * (1 - ux) + b * ux) * (1 - uz) + (c * (1 - ux) + d * ux) * uz;
}

function snoise(x, z) {
  return valueNoise2D(x, z) * 2.0 - 1.0;
}

function fbm(x, z, octaves = 5) {
  let value = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    value += amp * snoise(x * freq, z * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return value;
}

function ridgedFbm(x, z, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  let weight = 1.0;
  for (let i = 0; i < octaves; i++) {
    let n = 1.0 - Math.abs(snoise(x * freq, z * freq));
    n = n * n * weight;
    weight = Math.max(0.15, Math.min(1.0, n * 1.6));
    sum += n * amp;
    freq *= 2.1;
    amp *= 0.5;
  }
  return sum;
}

export const WORLD_BOUNDS = {
  minX: -210,
  maxX: 210,
  minZ: -950,
  maxZ: 960,
  summitZ: 880,
  villageZ: -790,
};

export const MOUNTAIN_ZONES = {
  CHUGACH: {
    id: 'CHUGACH',
    label: 'CHUGACH SPINES · ALASKA',
    shortLabel: 'CHUGACH',
    rockDark: '#19212f',
    rockMid: '#3a4658',
    ice: '#3f8ec4',
    snowShadow: '#c2d6ea',
    snowBright: '#f7fbff',
    treeDensity: 1.0,
    clearingWidth: 22,
  },
  HOKKAIDO: {
    id: 'HOKKAIDO',
    label: 'HOKKAIDO PILLOWS · JAPAN',
    shortLabel: 'HOKKAIDO',
    rockDark: '#232c3b',
    rockMid: '#46546a',
    ice: '#63a8db',
    snowShadow: '#cfe1f2',
    snowBright: '#ffffff',
    treeDensity: 1.35,
    clearingWidth: 16,
  },
  ASPEN_PARK: {
    id: 'ASPEN_PARK',
    label: 'ASPEN SUPERPIPE · COLORADO',
    shortLabel: 'ASPEN PARK',
    rockDark: '#2a2a33',
    rockMid: '#524b47',
    ice: '#2563eb',
    snowShadow: '#cbdcf0',
    snowBright: '#f8fbff',
    treeDensity: 0.72,
    clearingWidth: 32,
  },
};

export const ZONE_ORDER = ['CHUGACH', 'HOKKAIDO', 'ASPEN_PARK'];

let activeZoneId = 'CHUGACH';

export function getActiveZone() {
  return MOUNTAIN_ZONES[activeZoneId] || MOUNTAIN_ZONES.CHUGACH;
}

export function setActiveZone(zoneId) {
  const id = String(zoneId || '').toUpperCase();
  if (MOUNTAIN_ZONES[id]) activeZoneId = id;
  return getActiveZone();
}

export function getNextZoneId(currentId = activeZoneId) {
  const id = String(currentId || activeZoneId).toUpperCase();
  const idx = ZONE_ORDER.indexOf(id);
  return ZONE_ORDER[(idx + 1) % ZONE_ORDER.length];
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Blend any terrain smoothly into the scenic Base Village / Lift-Line Plaza plateau (z = -740..-860, |x| <= 55)
function applyVillagePlateau(h, x, z) {
  const baseZ = -800;
  const plateauY = -342;
  const zMask = 1 - smoothstep(42, 105, Math.abs(z - baseZ));
  const xMask = 1 - smoothstep(42, 92, Math.abs(x));
  const mask = zMask * xMask;
  if (mask <= 0) return h;
  return h * (1 - mask) + plateauY * mask;
}

function getChugachHeight(x, z) {
  const baseSlope = z * 0.44;
  const absX = Math.abs(x);
  const canyon = Math.pow(Math.max(0, (absX - 38) / 95), 2.55) * 44;
  const macro = fbm(x * 0.0028, z * 0.0026, 4) * 58;
  const centerMask = Math.min(1, Math.max(0, (absX - 18) / 65));
  const spines = ridgedFbm(x * 0.0065, z * 0.0042, 4) * 34 * (0.22 + 0.78 * centerMask);
  const rollers = Math.sin(z * 0.022 + Math.sin(x * 0.02) * 1.6) * 2.8;
  const pillows = ridgedFbm(x * 0.032 + 7.1, z * 0.032 - 3.4, 2) * 3.1 * (0.45 + 0.55 * centerMask);

  const kickerDefs = [
    { kx: -12, kz: 660, rx: 14, rz: 18, h: 6.2 },
    { kx: 16, kz: 420, rx: 15, rz: 20, h: 7.4 },
    { kx: -18, kz: 160, rx: 16, rz: 20, h: 8.2 },
    { kx: 8, kz: -120, rx: 16, rz: 22, h: 8.0 },
    { kx: -10, kz: -420, rx: 18, rz: 22, h: 7.6 },
  ];
  let kickers = 0;
  for (let i = 0; i < kickerDefs.length; i++) {
    const k = kickerDefs[i];
    const dx = (x - k.kx) / k.rx;
    const dz = (z - k.kz) / k.rz;
    if (dx * dx + dz * dz < 1.0) {
      const ramp = dz > 0 ? Math.pow(1 - dz, 0.75) : Math.max(0, 1 + dz * 2.2);
      const lat = Math.pow(Math.max(0, 1 - dx * dx), 1.4);
      kickers += ramp * lat * k.h;
    }
  }
  return baseSlope + canyon + macro + spines + rollers + pillows + kickers;
}

function getHokkaidoHeight(x, z) {
  const baseSlope = z * 0.36;
  const absX = Math.abs(x);
  const valleyWalls = Math.pow(Math.max(0, (absX - 48) / 95), 2.2) * 36;
  const softBowls = fbm(x * 0.0032 + 3.4, z * 0.0029 - 1.7, 4) * 38;
  // Famous ultra-deep rounded Hokkaido snow pillow fields
  const pillowWaves = ridgedFbm(x * 0.024 + 2.1, z * 0.021 + 5.3, 3) * 8.4;
  const driftRollers = Math.sin(z * 0.032 + x * 0.014) * 3.4;
  return baseSlope + valleyWalls + softBowls + pillowWaves + driftRollers;
}

function getAspenParkHeight(x, z) {
  const absX = Math.abs(x);
  const baseSlope = z * 0.32;
  const outerWalls = Math.pow(Math.max(0, (absX - 52) / 88), 2.3) * 40;
  const macro = fbm(x * 0.0022 - 4.2, z * 0.0022 + 2.1, 3) * 18;

  // Flatten center park corridor cleanly so jumps & 22ft superpipe sit crisp
  const parkMask = 1 - smoothstep(26, 48, absX);
  let h = baseSlope + outerWalls + macro * (1 - parkMask * 0.85);

  // Big-Air Jump Line (z = 780..600)
  const jumps = [
    { kx: 0, kz: 750, rx: 12, rz: 19, h: 7.5 },
    { kx: 0, kz: 660, rx: 14, rz: 21, h: 9.2 },
    { kx: 0, kz: 595, rx: 13, rz: 18, h: 8.0 },
  ];
  for (let i = 0; i < jumps.length; i++) {
    const k = jumps[i];
    const dx = (x - k.kx) / k.rx;
    const dz = (z - k.kz) / k.rz;
    if (dx * dx + dz * dz < 1.0) {
      const ramp = dz > 0 ? Math.pow(1 - dz, 0.7) : Math.max(0, 1 + dz * 2.5);
      const lat = Math.pow(Math.max(0, 1 - dx * dx), 1.3);
      h += ramp * lat * k.h;
    }
  }

  // Sculpted 22ft (~6.7m) Olympic Superpipe U-Channel (z = 540..120, |x| <= 18)
  if (z >= 100 && z <= 560) {
    const zBlend = smoothstep(100, 140, z) * (1 - smoothstep(520, 560, z));
    let pipeH = 0;
    if (absX <= 5.5) {
      pipeH = -2.2; // Crisp flat bottom
    } else if (absX <= 15.5) {
      const t = (absX - 5.5) / 10.0; // Quarter-pipe vertical transition
      pipeH = -2.2 + (1 - Math.sqrt(Math.max(0, 1 - t * t))) * 8.9;
    } else if (absX <= 22.0) {
      const t = (absX - 15.5) / 6.5; // Flat deck lip outside coping
      pipeH = 6.7 * (1 - smoothstep(0.35, 1.0, t));
    }
    h += pipeH * zBlend;
  }

  return h;
}

export function getHeight(x, z, zoneId = activeZoneId) {
  let raw;
  if (zoneId === 'HOKKAIDO') raw = getHokkaidoHeight(x, z);
  else if (zoneId === 'ASPEN_PARK') raw = getAspenParkHeight(x, z);
  else raw = getChugachHeight(x, z);
  return applyVillagePlateau(raw, x, z);
}

export function getNormal(x, z, eps = 0.6, zoneId = activeZoneId) {
  const hL = getHeight(x - eps, z, zoneId);
  const hR = getHeight(x + eps, z, zoneId);
  const hD = getHeight(x, z - eps, zoneId);
  const hU = getHeight(x, z + eps, zoneId);
  const nx = hL - hR;
  const ny = 2 * eps;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / len, y: ny / len, z: nz / len };
}

export function getSlopeDegrees(x, z, zoneId = activeZoneId) {
  const n = getNormal(x, z, 0.6, zoneId);
  return Math.acos(Math.max(-1, Math.min(1, n.y))) * (180 / Math.PI);
}

// GPU-sampled scrolling snow deformation track map (zero CPU vertex rebuilds!)
export function createSnowTrackBuffer(size = 512, worldSpan = 160) {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = 'rgb(128,128,128)';
  ctx.fillRect(0, 0, size, size);

  const origin = { x: 0, z: 880 };

  function worldToUV(wx, wz) {
    const u = (wx - origin.x) / worldSpan + 0.5;
    const v = (wz - origin.z) / worldSpan + 0.5;
    return { u, v };
  }

  function stamp(wx, wz, radiusMeters = 0.75, depth = 0.65, berm = 0.45) {
    const { u, v } = worldToUV(wx, wz);
    if (u < 0 || u > 1 || v < 0 || v > 1) return;
    const px = u * size;
    const py = v * size;
    const pr = Math.max(1.5, (radiusMeters / worldSpan) * size);

    const grad = ctx.createRadialGradient(px, py, pr * 0.25, px, py, pr * 1.9);
    const bermVal = Math.min(255, Math.round(128 + berm * 95));
    const trenchVal = Math.max(0, Math.round(128 - depth * 115));
    grad.addColorStop(0.0, `rgba(${trenchVal},${trenchVal},${trenchVal},0.85)`);
    grad.addColorStop(0.55, `rgba(${trenchVal},${trenchVal},${trenchVal},0.4)`);
    grad.addColorStop(0.78, `rgba(${bermVal},${bermVal},${bermVal},0.55)`);
    grad.addColorStop(1.0, 'rgba(128,128,128,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, pr * 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  function recenterIfNeeded(px, pz) {
    const dx = px - origin.x;
    const dz = pz - origin.z;
    if (Math.abs(dx) < worldSpan * 0.22 && Math.abs(dz) < worldSpan * 0.22) {
      return false;
    }
    const shiftX = Math.round((dx / worldSpan) * size);
    const shiftY = Math.round((dz / worldSpan) * size);
    const tmp = document.createElement('canvas');
    tmp.width = size;
    tmp.height = size;
    const tctx = tmp.getContext('2d');
    tctx.fillStyle = 'rgb(128,128,128)';
    tctx.fillRect(0, 0, size, size);
    tctx.drawImage(canvas, -shiftX, -shiftY);
    ctx.fillStyle = 'rgb(128,128,128)';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(tmp, 0, 0);
    origin.x += (shiftX / size) * worldSpan;
    origin.z += (shiftY / size) * worldSpan;
    return true;
  }

  return {
    canvas,
    size,
    worldSpan,
    origin,
    stamp,
    recenterIfNeeded,
    clear() {
      ctx.fillStyle = 'rgb(128,128,128)';
      ctx.fillRect(0, 0, size, size);
    },
  };
}
