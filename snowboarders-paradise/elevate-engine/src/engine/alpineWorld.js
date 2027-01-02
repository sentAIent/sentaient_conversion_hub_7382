// Photorealistic Extreme / Travis Rice / Shredders Alpine World Builder
// Features:
//  - Physical Preetham Rayleigh/Mie Sky + Live PMREMGenerator HDR reflections onto goggles, boards & ice
//  - 180×260 sculpted Chugach terrain loading real snow_normal.jpg + snow_texture.jpg (with procedural fallback)
//  - Organic granite rock strata, diamond-dust crystal sparkle, subsurface glacier-blue wrap, backlit rims
//  - Live GPU snow deformation track buffer sampling (uTrackMap)
//  - 360° jagged ridged alpine horizon massifs + layered valley cloud sea
//  - 1,200+ InstancedMesh snow-laden alpine pines & granite boulders (3 draw calls total!)
//  - Player-tracking 2048×2048 PCFSoftShadowMap key sun light + Extreme chase helicopter

import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { getHeight, getNormal, createSnowTrackBuffer, WORLD_BOUNDS, getActiveZone, setActiveZone } from './noiseTerrain.js';
import { createLiftSystem, LIFT_TYPES, LIFT_ORDER } from './liftSystem.js';

export const LIGHTING_PRESETS = [
  {
    id: 'EXTREME_GOLDEN',
    label: 'EXTREME GOLDEN',
    elevation: 16,
    azimuth: -132,
    turbidity: 4.5,
    rayleigh: 1.9,
    mieCoefficient: 0.0048,
    mieDirectionalG: 0.84,
    sunColor: 0xffe4bc,
    sunIntensity: 3.1,
    hemiSky: 0x7cb9f2,
    hemiGround: 0x1d3452,
    hemiIntensity: 0.82,
    rimColor: 0xb9e6ff,
    rimIntensity: 0.9,
    fogColor: 0x9ec5e6,
    fogDensity: 0.00038,
    exposure: 0.86,
    bloomStrength: 0.24,
    bloomThreshold: 0.96,
    backscatter: 0x73bfff,
    sparkle: 0.92,
    cloudColor: 0xeaf4ff,
    ambientNight: false,
  },
  {
    id: 'BLUEBIRD_4K',
    label: 'BLUEBIRD 4K',
    elevation: 38,
    azimuth: -115,
    turbidity: 2.2,
    rayleigh: 1.15,
    mieCoefficient: 0.0025,
    mieDirectionalG: 0.78,
    sunColor: 0xfff8e7,
    sunIntensity: 2.85,
    hemiSky: 0x8cc9ff,
    hemiGround: 0x2e4663,
    hemiIntensity: 0.96,
    rimColor: 0xe0f2fe,
    rimIntensity: 0.65,
    fogColor: 0xb6daf7,
    fogDensity: 0.00028,
    exposure: 0.82,
    bloomStrength: 0.18,
    bloomThreshold: 1.0,
    backscatter: 0x9ad8ff,
    sparkle: 1.05,
    cloudColor: 0xf8fbff,
    ambientNight: false,
  },
  {
    id: 'ALPENGLOW',
    label: 'FOURTH PHASE GLOW',
    elevation: 6.5,
    azimuth: -145,
    turbidity: 8.2,
    rayleigh: 3.2,
    mieCoefficient: 0.009,
    mieDirectionalG: 0.9,
    sunColor: 0xff8c52,
    sunIntensity: 3.4,
    hemiSky: 0xb45d8d,
    hemiGround: 0x261a38,
    hemiIntensity: 0.68,
    rimColor: 0xfbcfe8,
    rimIntensity: 1.25,
    fogColor: 0xc27a8e,
    fogDensity: 0.00046,
    exposure: 0.94,
    bloomStrength: 0.38,
    bloomThreshold: 0.88,
    backscatter: 0xff9b7a,
    sparkle: 0.95,
    cloudColor: 0xffd5c8,
    ambientNight: false,
  },
  {
    id: 'STORM_NOIR',
    label: 'ALASKA STORM NOIR',
    elevation: 22,
    azimuth: -95,
    turbidity: 16.0,
    rayleigh: 3.6,
    mieCoefficient: 0.015,
    mieDirectionalG: 0.7,
    sunColor: 0xcbd5e1,
    sunIntensity: 1.55,
    hemiSky: 0x64748b,
    hemiGround: 0x1e293b,
    hemiIntensity: 0.92,
    rimColor: 0x7dd3fc,
    rimIntensity: 0.72,
    fogColor: 0x52657c,
    fogDensity: 0.00095,
    exposure: 0.92,
    bloomStrength: 0.16,
    bloomThreshold: 0.95,
    backscatter: 0x6c8ca8,
    sparkle: 0.3,
    cloudColor: 0x64748b,
    ambientNight: false,
  },
  {
    id: 'AURORA_NIGHT',
    label: 'AURORA NIGHT',
    elevation: -2,
    azimuth: -120,
    turbidity: 3.0,
    rayleigh: 0.5,
    mieCoefficient: 0.001,
    mieDirectionalG: 0.6,
    sunColor: 0x93c5fd,
    sunIntensity: 1.05,
    hemiSky: 0x1e4066,
    hemiGround: 0x0a1120,
    hemiIntensity: 0.55,
    rimColor: 0x38bdf8,
    rimIntensity: 0.85,
    fogColor: 0x0b1a2d,
    fogDensity: 0.00055,
    exposure: 1.08,
    bloomStrength: 0.45,
    bloomThreshold: 0.72,
    backscatter: 0x2dd4bf,
    sparkle: 0.78,
    cloudColor: 0x1f364d,
    ambientNight: true,
  },
];

function createProceduralSnowNormal(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const s = Math.sin(u * 3 + Math.cos(v * 2) * 0.9) * 0.45
        + Math.sin(u * 7 - v * 4) * 0.2
        + Math.sin(x * 12.9898 + y * 78.233) * 0.08;
      h[y * size + x] = s;
    }
  }
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const nx = -(h[y * size + xp] - h[y * size + xm]) * 2.8;
      const ny = -(h[yp * size + x] - h[ym * size + x]) * 2.8;
      const len = Math.hypot(nx, ny, 1);
      const i = (y * size + x) * 4;
      img.data[i] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      img.data[i + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      img.data[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(34, 130);
  return tex;
}

function buildRidgedMassifGeometry(width, depth, maxHeight, seed) {
  const geo = new THREE.PlaneGeometry(width, depth, 44, 28);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  let peak = 0;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / (width * 0.5);
    const nz = z / (depth * 0.5);
    const dist = Math.min(1, Math.hypot(nx * 1.0, nz * 1.05));
    const mask = Math.pow(Math.max(0, 1 - dist), 0.85);
    const r1 = 1 - Math.abs(Math.sin(nx * 3.1 + seed * 1.7 + nz * 1.4));
    const r2 = 1 - Math.abs(Math.sin(nx * 6.8 - nz * 5.2 + seed * 2.9));
    const r3 = 1 - Math.abs(Math.cos(nx * 13.4 + nz * 9.3 + seed * 4.1));
    const ridge = r1 * r1 * 0.56 + r2 * r2 * 0.28 + r3 * 0.16;
    const y = Math.max(0, mask * (0.22 + ridge * 0.96) * (0.68 + 0.32 * Math.sin(nx * 2.6 + seed)));
    if (y > peak) peak = y;
    pos.setY(i, y);
  }
  const s = peak > 0.001 ? maxHeight / peak : 1;
  for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) * s);
  geo.computeVertexNormals();

  const norm = geo.attributes.normal;
  const cols = new Float32Array(pos.count * 3);
  const rockDark = new THREE.Color('#1a2332');
  const rockMid = new THREE.Color('#3f4e63');
  const snowShade = new THREE.Color('#b8cbe0');
  const snowPeak = new THREE.Color('#f5f9ff');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const ny = norm.getY(i);
    const hy = pos.getY(i) / Math.max(1, maxHeight);
    if (ny < 0.6) c.copy(rockDark).lerp(rockMid, Math.max(0, (ny - 0.25) / 0.35));
    else if (ny < 0.77) c.copy(rockMid).lerp(snowShade, (ny - 0.6) / 0.17);
    else c.copy(snowShade).lerp(snowPeak, Math.min(1, ((ny - 0.77) / 0.23) * 0.7 + hy * 0.45));
    cols[i * 3] = c.r;
    cols[i * 3 + 1] = c.g;
    cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return geo;
}

// Realistic ruffled snow-laden backcountry conifer bough tier (replaces smooth cones!)
function buildConiferTierGeometry(radius, height, radialSegs = 12, droop = 0.28) {
  const geo = new THREE.ConeGeometry(radius, height, radialSegs, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.05) {
      const ang = Math.atan2(z, x);
      const branch = 0.76 + 0.34 * Math.abs(Math.sin(ang * 4.5 + y * 1.1));
      const tipJitter = 0.88 + 0.22 * Math.sin(ang * 9.0 + r * 2.1);
      const scaleR = branch * tipJitter;
      pos.setX(i, x * scaleR);
      pos.setZ(i, z * scaleR);
      // Heavy snow droops outer bough tips downward realistically
      if (y < 0) pos.setY(i, y - (r / radius) * droop * height);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function buildGodRayTexture(size = 128) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size * 2;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0.0, 'rgba(255,244,214,0.22)');
  grad.addColorStop(0.45, 'rgba(255,244,214,0.08)');
  grad.addColorStop(1.0, 'rgba(255,244,214,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);
  // Horizontal soft falloff so shafts never show hard edges
  ctx.globalCompositeOperation = 'destination-in';
  const hGrad = ctx.createLinearGradient(0, 0, c.width, 0);
  hGrad.addColorStop(0.0, 'rgba(255,255,255,0)');
  hGrad.addColorStop(0.5, 'rgba(255,255,255,1)');
  hGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, c.width, c.height);
  return new THREE.CanvasTexture(c);
}

function createPBRTimberTextures(size = 256) {
  const cMap = document.createElement('canvas');
  const cNorm = document.createElement('canvas');
  cMap.width = cNorm.width = size;
  cMap.height = cNorm.height = size;
  const mCtx = cMap.getContext('2d');
  const nCtx = cNorm.getContext('2d');
  mCtx.fillStyle = '#5a3a22';
  mCtx.fillRect(0, 0, size, size);
  nCtx.fillStyle = 'rgb(128,128,255)';
  nCtx.fillRect(0, 0, size, size);

  const plankH = size / 8;
  for (let i = 0; i < 8; i++) {
    const y0 = i * plankH;
    const shade = 72 + ((i * 19) % 28);
    mCtx.fillStyle = `rgb(${shade + 22}, ${shade - 4}, ${Math.max(18, shade - 30)})`;
    mCtx.fillRect(0, y0 + 2, size, plankH - 3);
    // Subtle wood grain fibers
    for (let g = 0; g < 18; g++) {
      const gy = y0 + 4 + ((g * 7.3) % (plankH - 6));
      mCtx.fillStyle = g % 2 === 0 ? 'rgba(30,16,8,0.18)' : 'rgba(145,102,65,0.14)';
      mCtx.fillRect(0, gy, size, 1.5);
    }
    // Plank bevel groove normal
    nCtx.fillStyle = 'rgb(128,70,220)';
    nCtx.fillRect(0, y0, size, 2);
    nCtx.fillStyle = 'rgb(128,185,220)';
    nCtx.fillRect(0, y0 + plankH - 2, size, 2);
  }
  const map = new THREE.CanvasTexture(cMap);
  const normalMap = new THREE.CanvasTexture(cNorm);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  normalMap.repeat.set(2, 2);
  return { map, normalMap };
}

function createPBRGraniteNormal(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const ridge = 1 - Math.abs(Math.sin(u * 4 + Math.cos(v * 3) * 1.4));
      const grain = Math.sin(x * 0.43 + y * 0.71) * 0.18 + Math.cos(x * 1.13 - y * 0.89) * 0.12;
      h[y * size + x] = ridge * 0.7 + grain;
    }
  }
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (h[y * size + xp] - h[y * size + xm]) * 3.2;
      const dy = (h[yp * size + x] - h[ym * size + x]) * 3.2;
      const l = Math.hypot(dx, dy, 1);
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(((-dx / l) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round(((-dy / l) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round(((1 / l) * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

function buildBaseVillageAndLift(scene) {
  const village = new THREE.Group();
  const baseY = getHeight(0, -800);
  const timberPBR = createPBRTimberTextures(256);
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0xc29873,
    map: timberPBR.map,
    normalMap: timberPBR.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.86,
  });
  const darkRoofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const snowRoofMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.62 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.95 });
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x9c724c,
    map: timberPBR.map,
    normalMap: timberPBR.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.88,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.35 });

  // 3 Timber A-Frame Alpine Chalets framing the Base Village Plaza
  const chaletSpecs = [
    { x: -24, z: -792, rotY: 0.38, s: 1.15 },
    { x: 24, z: -804, rotY: -0.45, s: 1.0 },
    { x: -4, z: -830, rotY: 0.05, s: 1.28 },
  ];
  chaletSpecs.forEach((cs) => {
    const ch = new THREE.Group();
    // Wooden deck patio
    const deck = new THREE.Mesh(new THREE.BoxGeometry(14, 0.7, 13), deckMat);
    deck.position.y = 0.35;
    deck.receiveShadow = true;
    ch.add(deck);
    // Log walls
    const walls = new THREE.Mesh(new THREE.BoxGeometry(10.5, 5.2, 9.5), timberMat);
    walls.position.y = 3.1;
    walls.castShadow = walls.receiveShadow = true;
    ch.add(walls);
    // Steep snow-laden A-frame roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(8.8, 6.2, 4), darkRoofMat);
    roof.position.y = 8.4;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(8.4, 5.4, 4), snowRoofMat);
    roofSnow.position.y = 8.95;
    roofSnow.rotation.y = Math.PI / 4;
    ch.add(roof, roofSnow);
    // Stone chimney
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9.5, 1.4), stoneMat);
    chimney.position.set(3.2, 6.0, -2.5);
    chimney.castShadow = true;
    ch.add(chimney);
    // Glowing warm amber alpine lodge windows
    [-2.4, 0, 2.4].forEach((wx) => {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.2), winMat);
      w.position.set(wx, 3.0, 4.78);
      ch.add(w);
    });
    // A-frame fire pit on patio
    const pit = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.5, 10), stoneMat);
    pit.position.set(0, 0.9, 5.6);
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.2, 7), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    fire.position.set(0, 1.6, 5.6);
    ch.add(pit, fire);

    ch.position.set(cs.x, getHeight(cs.x, cs.z), cs.z);
    ch.rotation.y = cs.rotY;
    ch.scale.setScalar(cs.s);
    village.add(ch);
  });

  // Glowing Base Village Lift-Line Arch
  const plazaArch = new THREE.Group();
  [-9, 9].forEach((ax) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 6.2, 8), metalMat);
    p.position.set(ax, 3.1, 0);
    p.castShadow = true;
    plazaArch.add(p);
  });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(19, 0.9, 0.5), metalMat);
  bar.position.y = 6.2;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.18, 0.56), winMat);
  trim.position.y = 5.85;
  plazaArch.add(bar, trim);
  plazaArch.position.set(0, baseY, -756);
  village.add(plazaArch);

  // Full 4-Lift Alpine Network: Quad Chairlift, Panorama Gondola, Peak Aerial Tram & Glacier T-Bar
  const liftSystem = createLiftSystem((x, z) => getHeight(x, z));
  const towerGroup = new THREE.Group();
  const carrierMeshes = new Map();
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.4 });
  const gondolaBodyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.55 });
  const gondolaGlassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, metalness: 0.9, roughness: 0.08 });
  const tramBodyMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.32, metalness: 0.45 });
  const tramTrimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.35 });
  const darkGripMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
  const cableMat = new THREE.LineBasicMaterial({ color: 0x0f172a });

  function buildChairMesh() {
    const c = new THREE.Group();
    const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), metalMat);
    hanger.position.y = -1.1;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 0.85), chairMat);
    seat.position.y = -2.1;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.14), chairMat);
    back.position.set(0, -1.7, -0.38);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.08, 0.08), metalMat);
    bar.position.set(0, -1.55, 0.32);
    c.add(hanger, seat, back, bar);
    return c;
  }

  function buildGondolaMesh() {
    const g = new THREE.Group();
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.35, 6), metalMat);
    arm.position.y = -0.68;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.1, 2.6), gondolaBodyMat);
    cabin.position.y = -2.0;
    cabin.castShadow = true;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(2.46, 1.15, 2.66), gondolaGlassMat);
    glass.position.y = -1.75;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.18, 2.68), chairMat);
    stripe.position.y = -1.05;
    g.add(arm, cabin, glass, stripe);
    return g;
  }

  function buildTramMesh() {
    const tr = new THREE.Group();
    const bogie = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 2.6), metalMat);
    bogie.position.y = -0.15;
    const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.1, 8), metalMat);
    hanger.position.y = -1.2;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.75, 5.4), tramBodyMat);
    hull.position.y = -3.0;
    hull.castShadow = true;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(3.88, 1.45, 5.48), gondolaGlassMat);
    glass.position.y = -2.65;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.24, 5.52), tramTrimMat);
    trim.position.y = -3.85;
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    [-1.1, 1.1].forEach((lx) => {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), lampMat);
      lamp.position.set(lx, -3.75, 2.74);
      tr.add(lamp);
    });
    tr.add(bogie, hanger, hull, glass, trim);
    return tr;
  }

  function buildTbarMesh() {
    const tb = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 4.9, 6), metalMat);
    shaft.position.y = -2.45;
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.35, 6), darkGripMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.y = -4.85;
    tb.add(shaft, crossbar);
    return tb;
  }

  liftSystem.getAllCarriers().forEach((c) => {
    const mesh = c.type === 'GONDOLA'
      ? buildGondolaMesh()
      : (c.type === 'TRAM' ? buildTramMesh() : (c.type === 'TBAR' ? buildTbarMesh() : buildChairMesh()));
    mesh.position.set(c.x, c.y, c.z);
    village.add(mesh);
    carrierMeshes.set(c.id, mesh);
  });

  function placeLiftTowers() {
    while (towerGroup.children.length) towerGroup.remove(towerGroup.children[0]);
    LIFT_ORDER.forEach((typeId) => {
      const def = LIFT_TYPES[typeId];
      const count = typeId === 'TRAM' ? 5 : 8;
      const anchors = [];
      for (let i = 0; i < count; i++) {
        const lz = def.zMin + (i / (count - 1)) * (def.zMax - def.zMin);
        const ly = getHeight(def.x, lz);
        const h = def.heightAboveSnow;
        const t = new THREE.Group();
        const mastW = typeId === 'TRAM' ? 0.65 : (typeId === 'TBAR' ? 0.2 : 0.36);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(mastW * 0.78, mastW * 1.15, h, 8), typeId === 'TRAM' ? tramBodyMat : metalMat);
        mast.position.y = h * 0.5;
        mast.castShadow = true;
        const crossW = typeId === 'TRAM' ? 4.4 : (typeId === 'TBAR' ? 2.4 : 6.8);
        const cross = new THREE.Mesh(new THREE.BoxGeometry(crossW, 0.45, 0.5), metalMat);
        cross.position.y = h;
        t.add(mast, cross);
        t.position.set(def.x, ly, lz);
        towerGroup.add(t);
        anchors.push(new THREE.Vector3(def.x, ly + h, lz));
      }
      const laneOffsets = def.laneOffset === 0 ? [0] : [-Math.abs(def.laneOffset), Math.abs(def.laneOffset)];
      laneOffsets.forEach((ox) => {
        const pts = anchors.map((a) => new THREE.Vector3(a.x + ox, a.y, a.z));
        towerGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), cableMat));
      });
    });

    // Small boarding deck arch at Base Village for Chairlift & Gondola
    [44, -44].forEach((sx) => {
      const sy = getHeight(sx, -760);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.5, 8.5), deckMat);
      deck.position.set(sx, sy + 0.25, -760);
      towerGroup.add(deck);
    });
  }
  placeLiftTowers();
  village.add(towerGroup);

  function updateLift(dt, boostActive = false, activeRide = null) {
    liftSystem.step(dt, boostActive, activeRide);
    const list = liftSystem.getAllCarriers();
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      const mesh = carrierMeshes.get(c.id);
      if (mesh) mesh.position.set(c.x, c.y, c.z);
    }
  }

  scene.add(village);
  return { placeLiftTowers, updateLift, liftSystem };
}

export function buildAlpineRails(zoneId = null) {
  const zId = zoneId || getActiveZone().id;
  const specs = zId === 'ASPEN_PARK'
    ? [
        { x: -11, z: 810, len: 24, tx: 0, tz: -1 },
        { x: 11, z: 810, len: 24, tx: 0, tz: -1 },
        { x: 0, z: 530, len: 26, tx: 0, tz: -1 },
        { x: -10, z: 70, len: 30, tx: 0, tz: -1 },
        { x: 10, z: 70, len: 30, tx: 0, tz: -1 },
        { x: 0, z: -160, len: 34, tx: 0, tz: -1 },
        { x: -8, z: -380, len: 28, tx: 0.04, tz: -0.999 },
        { x: 8, z: -560, len: 28, tx: -0.04, tz: -0.999 },
      ]
    : zId === 'HOKKAIDO'
    ? [
        { x: -6, z: 790, len: 20, tx: 0.05, tz: -0.999 },
        { x: 8, z: 560, len: 24, tx: -0.06, tz: -0.998 },
        { x: -10, z: 260, len: 24, tx: 0.08, tz: -0.997 },
        { x: 6, z: -120, len: 24, tx: 0, tz: -1 },
      ]
    : [
        { x: -10, z: 810, len: 22, tx: 0, tz: -1 },
        { x: 14, z: 740, len: 26, tx: -0.08, tz: -0.997 },
        { x: -8, z: 540, len: 28, tx: 0.05, tz: -0.999 },
        { x: 12, z: 290, len: 30, tx: -0.04, tz: -0.999 },
        { x: -12, z: 20, len: 26, tx: 0.06, tz: -0.998 },
        { x: 6, z: -260, len: 28, tx: 0, tz: -1 },
      ];
  return specs.map((s) => {
    const hA = getHeight(s.x - s.tx * s.len * 0.5, s.z - s.tz * s.len * 0.5, zId);
    const hB = getHeight(s.x + s.tx * s.len * 0.5, s.z + s.tz * s.len * 0.5, zId);
    const y = (hA + hB) * 0.5 + 1.05;
    const slope = (hB - hA) / s.len;
    return { ...s, y, slope, halfLen: s.len * 0.5 };
  });
}

function createHelicopter() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.55, roughness: 0.28 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.35, roughness: 0.32 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.25, roughness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0c4a6e, metalness: 0.92, roughness: 0.08 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });

  // Fuselage pod
  const hull = new THREE.Mesh(new THREE.SphereGeometry(2.1, 16, 12), bodyMat);
  hull.scale.set(0.95, 0.82, 1.95);
  hull.castShadow = true;
  group.add(hull);

  // Racing Extreme livery stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 3.2), yellowMat);
  stripe.position.set(0, -0.1, -0.1);
  group.add(stripe);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 1.6), accentMat);
  nose.position.set(0, 0.16, 1.8);
  group.add(nose);

  // Tinted canopy glass
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.68, 16, 10), glassMat);
  canopy.scale.set(0.95, 0.72, 1.15);
  canopy.position.set(0, 0.32, 1.75);
  group.add(canopy);

  // Tail boom + vertical stabilizer
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.55, 6.2, 10), bodyMat);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, 0.3, -4.9);
  boom.castShadow = true;
  group.add(boom);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 1.1), accentMat);
  fin.position.set(0, 0.85, -7.8);
  group.add(fin);

  // Landing skids
  [-1.25, 1.25].forEach((sx) => {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.6, 8), steelMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, -1.85, 0.2);
    group.add(skid);
    [-1.1, 1.1].forEach((sz) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 6), steelMat);
      strut.position.set(sx * 0.78, -1.3, sz);
      strut.rotation.z = sx > 0 ? 0.35 : -0.35;
      group.add(strut);
    });
  });

  // Main spinning rotor
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 2.05, 0.1);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.65, 10), steelMat);
  mainRotor.add(mast);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.05, 0.36), bodyMat);
    blade.rotation.y = (i * Math.PI) / 2;
    blade.position.y = 0.22;
    mainRotor.add(blade);
  }
  group.add(mainRotor);

  // Tail rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.28, 0.9, -7.8);
  const tb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.1, 0.18), yellowMat);
  tailRotor.add(tb);
  group.add(tailRotor);

  // Subtle camera spotlight cone
  const beamGeo = new THREE.ConeGeometry(7.5, 42, 16, 1, true);
  beamGeo.translate(0, -21, 0);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.set(0, -1.1, 1.6);
  beam.rotation.x = 0.35;
  group.add(beam);

  return { group, mainRotor, tailRotor, beam };
}

export function createAlpineWorld(scene, renderer, shadowTier = 2048) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  let envRT = null;

  // Physical Preetham Sky dome
  const sky = new Sky();
  sky.scale.setScalar(18000);
  scene.add(sky);

  // Night Aurora ribbon dome (only visible in AURORA_NIGHT preset)
  const auroraMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      uniform float uTime;
      uniform float uOpacity;
      void main() {
        float h = vDir.y;
        float band = smoothstep(0.08, 0.24, h) * smoothstep(0.58, 0.24, h);
        float w1 = sin(vDir.x * 9.0 + uTime * 0.35 + vDir.z * 4.0) * 0.5 + 0.5;
        float w2 = sin(vDir.x * 16.0 - uTime * 0.22 + h * 14.0) * 0.5 + 0.5;
        vec3 col = mix(vec3(0.08, 0.85, 0.55), vec3(0.2, 0.52, 0.98), w1);
        float a = band * w1 * w2 * uOpacity * 0.72;
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  const auroraDome = new THREE.Mesh(new THREE.SphereGeometry(12000, 32, 18), auroraMat);
  scene.add(auroraDome);

  // Fog & Lights
  const fog = new THREE.FogExp2(0x9ec5e6, 0.00038);
  scene.fog = fog;

  const hemiLight = new THREE.HemisphereLight(0x7cb9f2, 0x1d3452, 0.82);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffe4bc, 3.1);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(shadowTier, shadowTier);
  sunLight.shadow.camera.left = -62;
  sunLight.shadow.camera.right = 62;
  sunLight.shadow.camera.top = 62;
  sunLight.shadow.camera.bottom = -62;
  sunLight.shadow.camera.near = 12;
  sunLight.shadow.camera.far = 360;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.05;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new THREE.DirectionalLight(0xb9e6ff, 0.9);
  rimLight.position.set(700, 420, -700);
  scene.add(rimLight);

  // Scrolling live GPU snow deformation track buffer (dirty-flagged so idle frames skip GPU upload!)
  const trackBuffer = createSnowTrackBuffer(512, 160);
  let trackDirty = true;
  const markTrackDirty = () => { trackDirty = true; };
  const trackTex = trackBuffer ? new THREE.CanvasTexture(trackBuffer.canvas) : null;
  if (trackTex) {
    trackTex.minFilter = THREE.LinearFilter;
    trackTex.magFilter = THREE.LinearFilter;
  }

  // Real snow textures from assets/ with instant procedural normal fallback
  const loader = new THREE.TextureLoader();
  const fallbackNorm = createProceduralSnowNormal(256);
  const snowNormal = loader.load('./snow_normal.jpg', (t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(36, 136);
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  });
  snowNormal.wrapS = snowNormal.wrapT = THREE.RepeatWrapping;
  snowNormal.repeat.set(36, 136);

  const snowAlbedo = loader.load('./snow_texture.jpg', (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(28, 108);
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  });
  snowAlbedo.wrapS = snowAlbedo.wrapT = THREE.RepeatWrapping;
  snowAlbedo.repeat.set(28, 108);

  // Sculpted high-detail alpine terrain geometry + dynamic zone rebuilder
  const terrainGeo = new THREE.PlaneGeometry(520, 2100, 176, 280);
  terrainGeo.rotateX(-Math.PI / 2);
  const tColors = new Float32Array(terrainGeo.attributes.position.count * 3);
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));

  function updateTerrainGeometry(zoneId) {
    const zCfg = setActiveZone(zoneId);
    const tPos = terrainGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      tPos.setY(i, getHeight(tPos.getX(i), tPos.getZ(i), zCfg.id));
    }
    tPos.needsUpdate = true;
    terrainGeo.computeVertexNormals();

    const tNorm = terrainGeo.attributes.normal;
    const colRockDark = new THREE.Color(zCfg.rockDark);
    const colRockMid = new THREE.Color(zCfg.rockMid);
    const colIce = new THREE.Color(zCfg.ice);
    const colSnowShadow = new THREE.Color(zCfg.snowShadow);
    const colSnowBright = new THREE.Color(zCfg.snowBright);
    const tmpCol = new THREE.Color();

    for (let i = 0; i < tPos.count; i++) {
      const x = tPos.getX(i);
      const y = tPos.getY(i);
      const z = tPos.getZ(i);
      const ny = tNorm.getY(i);
      const strata = 0.5 + 0.5 * Math.sin(y * 0.14 + Math.sin(x * 0.08 + z * 0.05) * 4.2 + Math.cos(z * 0.09) * 2.5);
      const iceBand = Math.sin(x * 0.025 + z * 0.015) * 0.5 + 0.5;

      // Aspen Superpipe crisp blue coping lane markers along walls!
      const isPipeLine = zCfg.id === 'ASPEN_PARK' && z >= 110 && z <= 550 && Math.abs(Math.abs(x) - 15.2) < 1.85;
      if (isPipeLine) {
        tmpCol.setHex(0x0284c7);
      } else if (ny < 0.64) {
        tmpCol.copy(colRockDark).lerp(colRockMid, 0.25 + strata * 0.55);
      } else if (ny < 0.78) {
        const f = (ny - 0.64) / 0.14;
        tmpCol.copy(colRockMid).lerp(colSnowShadow, f);
        if (iceBand > 0.68) tmpCol.lerp(colIce, 0.26 * (1 - f));
      } else {
        const f = Math.min(1, (ny - 0.78) / 0.22);
        tmpCol.copy(colSnowShadow).lerp(colSnowBright, f);
      }
      tColors[i * 3] = tmpCol.r;
      tColors[i * 3 + 1] = tmpCol.g;
      tColors[i * 3 + 2] = tmpCol.b;
    }
    terrainGeo.attributes.color.needsUpdate = true;
    terrainGeo.computeBoundingSphere();
  }
  updateTerrainGeometry('CHUGACH');

  const terrainUniforms = {
    uTrackMap: { value: trackTex },
    uTrackOrigin: { value: new THREE.Vector2(0, 880) },
    uTrackSpan: { value: 160.0 },
    uSunDir: { value: new THREE.Vector3(-0.6, 0.32, 0.6).normalize() },
    uBackscatter: { value: new THREE.Color(0x73bfff) },
    uSparkle: { value: 0.92 },
  };

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: snowAlbedo,
    normalMap: snowNormal || fallbackNorm,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.72,
    metalness: 0.03,
    envMapIntensity: 0.65,
  });

  // Clean minimal shader injection for live GPU carve trenches, diamond-dust sparkles & backlit powder rims
  terrainMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTrackMap = terrainUniforms.uTrackMap;
    shader.uniforms.uTrackOrigin = terrainUniforms.uTrackOrigin;
    shader.uniforms.uTrackSpan = terrainUniforms.uTrackSpan;
    shader.uniforms.uSunDir = terrainUniforms.uSunDir;
    shader.uniforms.uBackscatter = terrainUniforms.uBackscatter;
    shader.uniforms.uSparkle = terrainUniforms.uSparkle;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform sampler2D uTrackMap;
         uniform vec2 uTrackOrigin;
         uniform float uTrackSpan;
         varying vec3 vElWorldPos;
         varying vec3 vElWorldNormal;
         varying float vElTrack;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 elPreWorld = modelMatrix * vec4(transformed, 1.0);
         vec2 trUv = (elPreWorld.xz - uTrackOrigin) / uTrackSpan + 0.5;
         float trSample = 0.5;
         if (trUv.x > 0.02 && trUv.x < 0.98 && trUv.y > 0.02 && trUv.y < 0.98) {
           trSample = texture2D(uTrackMap, trUv).r;
         }
         float trOffset = (trSample - 0.5) * 0.95;
         transformed.y += trOffset;
         vElTrack = trSample - 0.5;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vElWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
         vElWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vElWorldPos;
         varying vec3 vElWorldNormal;
         varying float vElTrack;
         uniform vec3 uSunDir;
         uniform vec3 uBackscatter;
         uniform float uSparkle;
         float elHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`
      )
      .replace(
        '#include <dithering_fragment>',
        `
         float snowMask = smoothstep(0.68, 0.88, vElWorldNormal.y);
         // Organic world-space granite rock strata & vertical couloirs (zero grid/diamond tiling!)
         float rockMask = smoothstep(0.78, 0.50, vElWorldNormal.y);
         if (rockMask > 0.01) {
           vec3 wp = vElWorldPos;
           float s1 = sin(wp.y * 0.24 + sin(wp.x * 0.035 + wp.z * 0.028) * 3.8);
           float s2 = sin(wp.y * 0.68 + cos(wp.z * 0.065 - wp.x * 0.045) * 2.4) * 0.5;
           float strata = clamp(0.5 + 0.34 * s1 + 0.22 * s2, 0.0, 1.0);
           float couloir = smoothstep(0.55, 0.92, sin(wp.x * 0.09 + wp.z * 0.07 + s1 * 1.4));
           float macroVar = 0.5 + 0.5 * sin(wp.x * 0.024 - wp.z * 0.019 + wp.y * 0.05);
           vec3 darkSlate = vec3(0.11, 0.14, 0.19);
           vec3 paleGranite = vec3(0.36, 0.41, 0.48);
           vec3 granite = mix(darkSlate, paleGranite, strata * 0.72 + macroVar * 0.28);
           granite *= (1.0 - couloir * 0.28);
           gl_FragColor.rgb = mix(gl_FragColor.rgb, granite, rockMask * 0.72);
         }
         // Recessed cool glacier-blue carve trenches & raised sunlit berms
         if (vElTrack < -0.02) {
           float d = clamp(-vElTrack * 2.8, 0.0, 1.0);
           gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.58, 0.72, 0.92), d * 0.65);
         } else if (vElTrack > 0.03) {
           float b = clamp(vElTrack * 2.5, 0.0, 1.0);
           gl_FragColor.rgb += vec3(0.14, 0.16, 0.18) * b * snowMask;
         }
         // Crisp pinpoint diamond-dust snow crystal sparkle (ZERO blocky square tiles!)
         vec3 vDir = normalize(cameraPosition - vElWorldPos);
         vec2 scUv = vElWorldPos.xz * 42.0;
         vec2 cell = floor(scUv);
         vec2 fUv = fract(scUv) - 0.5;
         float hCell = elHash(cell);
         float hCell2 = elHash(cell + 17.3);
         float dotMask = smoothstep(0.28, 0.04, length(fUv - (vec2(hCell, hCell2) - 0.5) * 0.55));
         vec3 facet = normalize(vec3(hCell - 0.5, 0.92, hCell2 - 0.5));
         vec3 halfV = normalize(uSunDir + vDir);
         float glint = pow(max(0.0, dot(facet, halfV)), 72.0) * dotMask;
         float nearFade = clamp(1.0 - length(cameraPosition - vElWorldPos) / 140.0, 0.0, 1.0);
         gl_FragColor.rgb += vec3(1.0, 0.99, 0.95) * glint * snowMask * uSparkle * nearFade * 2.2;
         // Subsurface glacier-blue wrap + backlit powder spine glow
         float ndl = dot(vElWorldNormal, uSunDir);
         float backRim = pow(clamp(dot(vDir, -uSunDir), 0.0, 1.0), 3.2) * (1.0 - smoothstep(0.15, 0.85, abs(ndl)));
         float sWrap = smoothstep(0.2, -0.45, ndl) * 0.16;
         gl_FragColor.rgb += uBackscatter * snowMask * (sWrap + backRim * 0.34);
         #include <dithering_fragment>`
      );
  };

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // 360° Towering Ridged Alpine Horizon Massifs
  const massifGroup = new THREE.Group();
  const massifMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.04,
    envMapIntensity: 0.45,
  });
  const massifSpecs = [
    { pos: [0, -240, -3300], rotY: 0.04, w: 4600, d: 2100, h: 1750, seed: 1 },
    { pos: [-2600, -260, -2600], rotY: 0.55, w: 4000, d: 1900, h: 1850, seed: 2 },
    { pos: [2700, -260, -2550], rotY: -0.52, w: 4000, d: 1900, h: 1800, seed: 3 },
    { pos: [-3700, -280, -300], rotY: 1.35, w: 4200, d: 1900, h: 1550, seed: 4 },
    { pos: [3700, -280, -250], rotY: -1.35, w: 4200, d: 1900, h: 1620, seed: 5 },
    { pos: [-2600, -300, 2100], rotY: 2.35, w: 3800, d: 1900, h: 1450, seed: 6 },
    { pos: [2600, -300, 2150], rotY: -2.35, w: 3800, d: 1900, h: 1500, seed: 7 },
    { pos: [0, -320, 3400], rotY: Math.PI, w: 4400, d: 1900, h: 1420, seed: 8 },
  ];
  massifSpecs.forEach((m) => {
    const mesh = new THREE.Mesh(buildRidgedMassifGeometry(m.w, m.d, m.h, m.seed), massifMat);
    mesh.position.set(...m.pos);
    mesh.rotation.y = m.rotY;
    massifGroup.add(mesh);
  });
  scene.add(massifGroup);

  // Soft Valley Cloud Sea Inversion
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xeaf4ff,
    roughness: 0.98,
    metalness: 0,
    transparent: true,
    opacity: 0.55,
  });
  const cloudGroup = new THREE.Group();
  cloudGroup.position.set(0, -460, -2200);
  [
    [-1900, 0, -200, 1400, 85, 800],
    [1750, 35, -550, 1500, 95, 900],
    [0, -20, -900, 1900, 110, 950],
    [-650, 50, -1400, 1300, 75, 720],
  ].forEach(([cx, cy, cz, sx, sy, sz]) => {
    const cm = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), cloudMat);
    cm.position.set(cx, cy, cz);
    cm.scale.set(sx, sy, sz);
    cloudGroup.add(cm);
  });
  scene.add(cloudGroup);

  // Realistic 4-Tier Ruffled Snow-Laden Conifer Forest (InstancedMesh — only 5 draw calls!)
  const maxTrees = 1200;
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2818, roughness: 0.92 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x0c3824, roughness: 0.86 });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.62, metalness: 0.02 });

  const trunkMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.56, 5.4, 6), trunkMat, maxTrees);
  const boughGeo = buildConiferTierGeometry(3.4, 6.4, 11, 0.24);
  const snowTierGeo = buildConiferTierGeometry(2.85, 3.8, 11, 0.28);
  const foliageMesh = new THREE.InstancedMesh(boughGeo, foliageMat, maxTrees * 4);
  const snowCapMesh = new THREE.InstancedMesh(snowTierGeo, snowCapMat, maxTrees * 4);
  trunkMesh.castShadow = foliageMesh.castShadow = true;
  snowCapMesh.castShadow = false; // Perf win: foliage + trunk deliver identical tree silhouettes (~45% fewer shadow verts)
  foliageMesh.receiveShadow = snowCapMesh.receiveShadow = true;
  scene.add(trunkMesh, foliageMesh, snowCapMesh);

  // Instanced Granite Boulders with Procedural PBR Fractured Granite Normal Map
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
  const graniteNorm = createPBRGraniteNormal(256);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x455366,
    normalMap: graniteNorm,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughness: 0.88,
    metalness: 0.08,
    flatShading: true,
  });
  const rockCount = 150;
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rockMesh.castShadow = rockMesh.receiveShadow = true;
  scene.add(rockMesh);

  const dummy = new THREE.Object3D();

  function populateForestAndRocks(zoneId) {
    const zCfg = getActiveZone();
    let rng = zoneId === 'HOKKAIDO' ? 9123 : (zoneId === 'ASPEN_PARK' ? 7711 : 4219);
    const rand = () => {
      rng = (rng * 16807) % 2147483647;
      return (rng - 1) / 2147483646;
    };
    const placedTrees = [];
    const targetCount = Math.min(maxTrees, Math.round(900 * zCfg.treeDensity));
    for (let i = 0; i < targetCount * 2 && placedTrees.length < targetCount; i++) {
      const side = rand() > 0.5 ? 1 : -1;
      const x = side * (zCfg.clearingWidth + Math.pow(rand(), 0.72) * 180);
      const z = WORLD_BOUNDS.minZ + 15 + rand() * (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ - 30);
      // Clear Base Village Plaza & all 4 lift corridors
      if (z < -720 && Math.abs(x) < 62) continue;
      if (Math.abs(x - 44) < 8 || Math.abs(x + 44) < 8 || Math.abs(x - 22) < 7 || Math.abs(x + 24) < 6) continue;
      const n = getNormal(x, z, 0.6, zoneId);
      if (n.y < 0.76) continue;
      const y = getHeight(x, z, zoneId);
      const scale = 0.72 + rand() * 0.95;
      placedTrees.push({ x, y, z, scale, rot: rand() * Math.PI * 2, lean: (rand() - 0.5) * 0.08 });
    }

    trunkMesh.count = placedTrees.length;
    foliageMesh.count = placedTrees.length * 4;
    snowCapMesh.count = placedTrees.length * 4;
    const tierDefs = [
      { y: 5.2, rs: 1.24, hs: 1.05, sy: 6.4 },
      { y: 8.6, rs: 1.0, hs: 0.96, sy: 9.8 },
      { y: 11.7, rs: 0.74, hs: 0.9, sy: 12.8 },
      { y: 14.3, rs: 0.48, hs: 0.85, sy: 15.1 },
    ];
    placedTrees.forEach((tr, i) => {
      dummy.position.set(tr.x, tr.y + 2.4 * tr.scale, tr.z);
      dummy.rotation.set(tr.lean, tr.rot, -tr.lean * 0.7);
      dummy.scale.setScalar(tr.scale);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);

      tierDefs.forEach((td, tIdx) => {
        const idx = i * 4 + tIdx;
        dummy.position.set(tr.x, tr.y + td.y * tr.scale, tr.z);
        dummy.rotation.set(tr.lean, tr.rot + tIdx * 0.85, 0);
        dummy.scale.set(tr.scale * td.rs, tr.scale * td.hs, tr.scale * td.rs);
        dummy.updateMatrix();
        foliageMesh.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(tr.x, tr.y + td.sy * tr.scale, tr.z);
        dummy.scale.set(tr.scale * td.rs * 0.94, tr.scale * td.hs * 0.82, tr.scale * td.rs * 0.94);
        dummy.updateMatrix();
        snowCapMesh.setMatrixAt(idx, dummy.matrix);
      });
    });
    trunkMesh.instanceMatrix.needsUpdate = true;
    foliageMesh.instanceMatrix.needsUpdate = true;
    snowCapMesh.instanceMatrix.needsUpdate = true;

    let rCount = 0;
    for (let i = 0; i < rockCount * 2 && rCount < rockCount; i++) {
      const side = rand() > 0.5 ? 1 : -1;
      const x = side * (Math.max(30, zCfg.clearingWidth + 8) + rand() * 115);
      const z = WORLD_BOUNDS.minZ + rand() * (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ);
      if (z < -720 && Math.abs(x) < 62) continue;
      const n = getNormal(x, z, 0.6, zoneId);
      if (n.y < 0.8) continue;
      const y = getHeight(x, z, zoneId);
      const sy = 1.2 + rand() * 2.6;
      dummy.position.set(x, y - sy * 0.52, z);
      dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      dummy.scale.set(1.8 + rand() * 4.2, sy, 1.8 + rand() * 4.2);
      dummy.updateMatrix();
      rockMesh.setMatrixAt(rCount++, dummy.matrix);
    }
    rockMesh.count = rCount;
    rockMesh.instanceMatrix.needsUpdate = true;
  }
  populateForestAndRocks('CHUGACH');

  // Natural Selection & Park Steel Jib Rails (rebuilt dynamically per zone)
  const railGroup = new THREE.Group();
  scene.add(railGroup);
  const railMat = new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.76, roughness: 0.22 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.35 });
  let rails = [];
  function rebuildRails(zoneId) {
    while (railGroup.children.length) railGroup.remove(railGroup.children[0]);
    rails = buildAlpineRails(zoneId);
    const up = new THREE.Vector3(0, 1, 0);
    rails.forEach((r) => {
      const xA = r.x - r.tx * r.halfLen;
      const zA = r.z - r.tz * r.halfLen;
      const xB = r.x + r.tx * r.halfLen;
      const zB = r.z + r.tz * r.halfLen;
      const yA = getHeight(xA, zA, zoneId) + 0.95;
      const yB = getHeight(xB, zB, zoneId) + 0.95;
      const pA = new THREE.Vector3(xA, yA, zA);
      const pB = new THREE.Vector3(xB, yB, zB);
      const seg = pB.clone().sub(pA);
      const segLen = seg.length();
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, segLen, 10), railMat);
      beam.position.copy(pA).addScaledVector(seg, 0.5);
      beam.quaternion.setFromUnitVectors(up, seg.clone().normalize());
      beam.castShadow = true;
      railGroup.add(beam);

      // Ground every support post directly into terrain beneath the beam
      [0.12, 0.5, 0.88].forEach((t) => {
        const px = THREE.MathUtils.lerp(xA, xB, t);
        const pz = THREE.MathUtils.lerp(zA, zB, t);
        const topY = THREE.MathUtils.lerp(yA, yB, t);
        const groundY = getHeight(px, pz, zoneId) - 0.8;
        const postH = Math.max(1.2, topY - groundY);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, postH, 8), postMat);
        post.position.set(px, groundY + postH * 0.5, pz);
        post.castShadow = true;
        railGroup.add(post);
      });
    });

    // Aspen Superpipe crisp visible 3D blue coping pipes along both upper lips
    if (zoneId === 'ASPEN_PARK') {
      const copingMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.65 });
      [-15.2, 15.2].forEach((cx) => {
        const pts = [];
        for (let z = 115; z <= 545; z += 15) {
          pts.push(new THREE.Vector3(cx, getHeight(cx, z, zoneId) + 0.22, z));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const coping = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.28, 6, false), copingMat);
        railGroup.add(coping);
      });
    }
  }
  rebuildRails('CHUGACH');

  // Volumetric God-Ray Sun Shafts descending across the canyon ridge
  const shaftGroup = new THREE.Group();
  const shaftTex = buildGodRayTexture(128);
  const shaftMat = new THREE.MeshBasicMaterial({
    map: shaftTex,
    color: 0xfff0cc,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 5; i++) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(58, 220), shaftMat);
    plane.position.set((i - 2) * 38, 60, -140 - i * 25);
    plane.rotation.z = -0.35;
    shaftGroup.add(plane);
  }
  scene.add(shaftGroup);

  // Base Village & Working Chairlift
  const village = buildBaseVillageAndLift(scene);

  // Natural Selection / Extreme Summit Banner Arch at Drop-in
  const archGroup = new THREE.Group();
  const archMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.5 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.35 });
  [-11, 11].forEach((gx) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 7.8, 10), archMat);
    p.position.set(gx, 3.9, 0);
    p.castShadow = true;
    archGroup.add(p);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.45), accentMat);
    flag.position.set(gx, 6.2, 0);
    archGroup.add(flag);
  });
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(23, 1.1, 0.65), archMat);
  crossbar.position.set(0, 7.6, 0);
  crossbar.castShadow = true;
  archGroup.add(crossbar);
  const barTrim = new THREE.Mesh(new THREE.BoxGeometry(22.6, 0.2, 0.72), accentMat);
  barTrim.position.set(0, 7.1, 0);
  archGroup.add(barTrim);
  archGroup.position.set(0, getHeight(0, 868), 868);
  scene.add(archGroup);

  function rebuildForZone(zoneId) {
    updateTerrainGeometry(zoneId);
    populateForestAndRocks(zoneId);
    rebuildRails(zoneId);
    village.placeLiftTowers();
    archGroup.position.set(0, getHeight(0, 868, zoneId), 868);
    if (trackBuffer) trackBuffer.clear();
  }

  // Extreme Escort Helicopter
  const gateY = getHeight(0, 868);
  const heli = createHelicopter();
  heli.group.position.set(22, gateY + 26, 855);
  scene.add(heli.group);

  // 3D Extreme Run Slalom Gates (shown only during EXTREME_RUN event)
  const eventGateGroup = new THREE.Group();
  scene.add(eventGateGroup);
  function setEventGates(gates = [], activeIndex = 0) {
    while (eventGateGroup.children.length) eventGateGroup.remove(eventGateGroup.children[0]);
    if (!Array.isArray(gates) || gates.length === 0) return;
    gates.forEach((g, idx) => {
      const passed = idx < activeIndex;
      const isNext = idx === activeIndex;
      const col = isNext ? 0xfacc15 : (passed ? 0x64748b : 0x38bdf8);
      const poleMat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: isNext ? 0.55 : (passed ? 0.05 : 0.25),
        roughness: 0.3,
      });
      const yBase = getHeight(g.x, g.z);
      const halfW = Math.min(8.5, (g.radius || 12) * 0.72);
      const gateNode = new THREE.Group();
      [-halfW, halfW].forEach((ox) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9.5, 8), poleMat);
        pole.position.set(ox, 4.75, 0);
        const flag = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.14), poleMat);
        flag.position.set(ox, 8.2, 0);
        gateNode.add(pole, flag);
      });
      if (isNext) {
        const arch = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.55, 0.32), poleMat);
        arch.position.set(0, 9.4, 0);
        gateNode.add(arch);
      }
      gateNode.position.set(g.x, yBase, g.z);
      eventGateGroup.add(gateNode);
    });
  }

  // Apply Lighting Preset + Bake Live PMREM HDR Reflections
  const sunDir = new THREE.Vector3();
  let currentPreset = LIGHTING_PRESETS[0];

  function applyLightingPreset(preset) {
    currentPreset = preset;
    const u = sky.material.uniforms;
    u.turbidity.value = preset.turbidity;
    u.rayleigh.value = preset.rayleigh;
    u.mieCoefficient.value = preset.mieCoefficient;
    u.mieDirectionalG.value = preset.mieDirectionalG;

    const phi = THREE.MathUtils.degToRad(90 - preset.elevation);
    const theta = THREE.MathUtils.degToRad(preset.azimuth);
    sunDir.setFromSphericalCoords(1, phi, theta).normalize();
    u.sunPosition.value.copy(sunDir);

    sunLight.color.setHex(preset.sunColor);
    sunLight.intensity = preset.sunIntensity;
    hemiLight.color.setHex(preset.hemiSky);
    hemiLight.groundColor.setHex(preset.hemiGround);
    hemiLight.intensity = preset.hemiIntensity;
    rimLight.color.setHex(preset.rimColor);
    rimLight.intensity = preset.rimIntensity;
    fog.color.setHex(preset.fogColor);
    fog.density = preset.fogDensity;
    cloudMat.color.setHex(preset.cloudColor);
    renderer.toneMappingExposure = preset.exposure;
    auroraMat.uniforms.uOpacity.value = preset.ambientNight ? 1.0 : 0.0;
    heli.beam.visible = preset.ambientNight || preset.id === 'STORM_NOIR' || preset.id === 'ALPENGLOW';
    shaftGroup.visible = !preset.ambientNight;
    shaftMat.color.setHex(preset.sunColor);
    shaftMat.opacity = preset.id === 'STORM_NOIR' ? 0.14 : (preset.id === 'ALPENGLOW' ? 0.5 : 0.36);

    terrainUniforms.uSunDir.value.copy(sunDir);
    terrainUniforms.uBackscatter.value.setHex(preset.backscatter);
    terrainUniforms.uSparkle.value = preset.sparkle;

    // Bake crisp real sky HDR reflections onto goggles, boards, helmets & ski poles
    const envScene = new THREE.Scene();
    const envSky = new Sky();
    envSky.scale.setScalar(1000);
    Object.keys(u).forEach((k) => {
      if (envSky.material.uniforms[k]) envSky.material.uniforms[k].value = u[k].value;
    });
    envScene.add(envSky);
    const envFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(2000, 2000),
      new THREE.MeshBasicMaterial({ color: preset.ambientNight ? 0x162b45 : 0xdcebf9 })
    );
    envFloor.rotation.x = -Math.PI / 2;
    envFloor.position.y = -40;
    envScene.add(envFloor);
    if (envRT) envRT.dispose();
    envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    envSky.geometry.dispose();
    envSky.material.dispose();
    envFloor.geometry.dispose();
    envFloor.material.dispose();
  }

  // Menacing 3D Rolling Powder Avalanche Wall (hidden unless Avalanche Escape mode is active!)
  const avalancheGroup = new THREE.Group();
  avalancheGroup.visible = false;
  const avSnowMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.72, metalness: 0.02 });
  const avBlueMat = new THREE.MeshStandardMaterial({ color: 0xcbe3f7, roughness: 0.76, metalness: 0.04 });
  const avRockMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.92, flatShading: true });
  const avBillows = [];
  for (let i = 0; i < 24; i++) {
    const t = (i / 23) - 0.5;
    const r = 10 + (i % 4) * 3.8;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), i % 3 === 0 ? avBlueMat : avSnowMat);
    m.position.set(t * 145, 7 + (i % 3) * 4.5, (i % 2) * 8 - 4);
    m.scale.set(1.25, 0.95 + (i % 2) * 0.28, 1.15);
    avalancheGroup.add(m);
    avBillows.push({ mesh: m, baseY: m.position.y, phase: i * 0.7 });
  }
  for (let i = 0; i < 16; i++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 + (i % 3) * 0.7, 0), avRockMat);
    rock.position.set(((i / 15) - 0.5) * 130, 3 + (i % 4) * 3.5, 4 + (i % 3) * 2.5);
    avalancheGroup.add(rock);
    avBillows.push({ mesh: rock, baseY: rock.position.y, phase: i * 1.1 });
  }
  scene.add(avalancheGroup);

  function updateAvalancheVisual(avState, elapsed, dt) {
    if (!avState || !avState.active) {
      avalancheGroup.visible = false;
      return;
    }
    avalancheGroup.visible = true;
    const gy = getHeight(0, avState.frontZ);
    avalancheGroup.position.set(0, gy, avState.frontZ);
    for (let i = 0; i < avBillows.length; i++) {
      const b = avBillows[i];
      b.mesh.rotation.x -= dt * 3.8;
      b.mesh.position.y = b.baseY + Math.sin(elapsed * 5.2 + b.phase) * 2.2;
    }
  }

  function setSunAzimuth(azimuthDeg) {
    const phi = THREE.MathUtils.degToRad(90 - currentPreset.elevation);
    const theta = THREE.MathUtils.degToRad(azimuthDeg);
    sunDir.setFromSphericalCoords(1, phi, theta).normalize();
    sky.material.uniforms.sunPosition.value.copy(sunDir);
    terrainUniforms.uSunDir.value.copy(sunDir);
  }

  applyLightingPreset(LIGHTING_PRESETS[0]);

  function update(dt, elapsed, playerPos, boostActive = false, activeRide = null) {
    auroraMat.uniforms.uTime.value = elapsed;

    // Keep player-tracking sun shadow frustum razor-sharp right on the rider!
    sunLight.target.position.set(playerPos.x, playerPos.y, playerPos.z);
    sunLight.target.updateMatrixWorld();
    const lightDist = 175;
    sunLight.position.set(
      playerPos.x + sunDir.x * lightDist,
      playerPos.y + Math.max(70, sunDir.y * lightDist),
      playerPos.z + sunDir.z * lightDist
    );

    // Recenter live GPU snow-track texture smoothly around player (skip upload when idle!)
    if (trackBuffer && trackTex) {
      const prevOx = trackBuffer.origin.x;
      const prevOz = trackBuffer.origin.z;
      trackBuffer.recenterIfNeeded(playerPos.x, playerPos.z);
      if (trackBuffer.origin.x !== prevOx || trackBuffer.origin.z !== prevOz) trackDirty = true;
      if (trackDirty) {
        terrainUniforms.uTrackOrigin.value.set(trackBuffer.origin.x, trackBuffer.origin.z);
        trackTex.needsUpdate = true;
        trackDirty = false;
      }
    }

    // Keep volumetric god-rays sweeping diagonally down the valley ahead of player
    shaftGroup.position.set(playerPos.x, playerPos.y + 42, playerPos.z - 120);
    // Keep all 4 alpine lifts running smoothly
    village.updateLift(dt, boostActive, activeRide);

      // Orbit Extreme Chase Helicopter cinematically above the rider
    const orbit = elapsed * 0.32;
    const tx = playerPos.x + Math.sin(orbit) * 34;
    const tz = playerPos.z - 20 + Math.cos(orbit) * 24;
    const ty = Math.max(playerPos.y + 28, getHeight(tx, tz) + 22);
    heli.group.position.lerp(new THREE.Vector3(tx, ty, tz), Math.min(1, dt * 1.4));
    heli.group.lookAt(playerPos.x, playerPos.y + 2, playerPos.z);
    heli.mainRotor.rotation.y += dt * 36;
    heli.tailRotor.rotation.x += dt * 52;
  }

  return {
    get rails() { return rails; },
    getRails: () => rails,
    getHeliPosition: () => heli.group.position,
    liftSystem: village.liftSystem,
    updateLift: village.updateLift,
    rebuildForZone,
    setEventGates,
    setSunAzimuth,
    markTrackDirty,
    updateAvalancheVisual,
    trackBuffer,
    trackTex,
    heli,
    applyLightingPreset,
    getCurrentPreset: () => currentPreset,
    update,
  };
}
