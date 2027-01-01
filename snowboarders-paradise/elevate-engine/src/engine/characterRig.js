// Sculpted Athletic Articulated 3D Character Rig Factory & Procedural Animation Solver
// Distinct clothing & silhouettes:
//  - Core Snowboarder: oversized baggy freeride anorak, draped hood, cargo snow pants, loose cuffs over
//    laced boots, neck gaiter, oversized spherical iridium goggles + back strap, pro freeride snowboard deck!
//  - Retro Resort Skier: skin-tight neon 80s/90s speed-suit, bright V-stripe color block, waist fanny pack,
//    clunky plastic ski boots, twin parallel skis, dual long skinny poles, goofy pom-pom beanie or race helmet!
//  - Ski Patrol Enforcer: sharp red/white Swiss-cross jacket, dark pants, yellow helmet/goggles, radio whip antenna.

import * as THREE from 'three';

export const BOARD_STYLES = [
  {
    id: 'ORCA_CARBON',
    label: 'ORCA CARBON',
    bg: '#0b1120',
    primary: '#38bdf8',
    secondary: '#f8fafc',
    edgeColor: '#e2e8f0',
    topColor: 0x0b1120,
    accentColor: 0x38bdf8,
  },
  {
    id: 'ALASKA_GOLD',
    label: 'ALASKA GOLD',
    bg: '#09090b',
    primary: '#f59e0b',
    secondary: '#fef08a',
    edgeColor: '#facc15',
    topColor: 0x09090b,
    accentColor: 0xf59e0b,
  },
  {
    id: 'TIMBER_CRIMSON',
    label: 'TIMBER CRIMSON',
    bg: '#5c3317',
    primary: '#ef4444',
    secondary: '#f5deb3',
    edgeColor: '#cbd5e1',
    topColor: 0x5c3317,
    accentColor: 0xef4444,
  },
  {
    id: 'AURORA_PRISM',
    label: 'AURORA PRISM',
    bg: '#1e1b4b',
    primary: '#a855f7',
    secondary: '#2dd4bf',
    edgeColor: '#67e8f9',
    topColor: 0x1e1b4b,
    accentColor: 0xa855f7,
  },
];

const topsheetCache = new Map();

function createBoardTopsheetTexture(style) {
  if (typeof document === 'undefined') return null;
  const key = `${style.bg}|${style.primary}|${style.secondary}`;
  if (topsheetCache.has(key)) return topsheetCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Base deck fill
  ctx.fillStyle = style.bg;
  ctx.fillRect(0, 0, 256, 1024);

  // Subtle topo/woodgrain lines for pro freeride texture
  ctx.strokeStyle = style.secondary;
  ctx.globalAlpha = 0.14;
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    const y0 = i * 66;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(85, y0 + 28, 170, y0 - 24, 256, y0 + 18);
    ctx.stroke();
  }
  ctx.globalAlpha = 1.0;

  // Bold diagonal chevron slash across nose & tail so the board pops against snow
  ctx.fillStyle = style.primary;
  ctx.beginPath();
  ctx.moveTo(0, 80);
  ctx.lineTo(256, 220);
  ctx.lineTo(256, 330);
  ctx.lineTo(0, 190);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, 690);
  ctx.lineTo(256, 810);
  ctx.lineTo(256, 930);
  ctx.lineTo(0, 810);
  ctx.closePath();
  ctx.fill();

  // Sharp center pinstripe & alpine summit emblem
  ctx.fillStyle = style.secondary;
  ctx.fillRect(118, 0, 20, 1024);

  ctx.fillStyle = style.primary;
  ctx.beginPath();
  ctx.moveTo(128, 430);
  ctx.lineTo(212, 575);
  ctx.lineTo(44, 575);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = style.secondary;
  ctx.beginPath();
  ctx.moveTo(128, 430);
  ctx.lineTo(164, 495);
  ctx.lineTo(128, 478);
  ctx.lineTo(92, 495);
  ctx.closePath();
  ctx.fill();

  // Thin bright perimeter rail pinstripe
  ctx.strokeStyle = style.primary;
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 244, 1012);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  topsheetCache.set(key, tex);
  return tex;
}

function makeRoundedBoardGeometry(length = 1.78, width = 0.32, thickness = 0.028) {
  const shape = new THREE.Shape();
  const hw = width * 0.5;
  const hl = length * 0.5;
  const tip = 0.25;
  shape.moveTo(-hw * 0.88, -hl + tip);
  shape.quadraticCurveTo(-hw, -hl, 0, -hl);
  shape.quadraticCurveTo(hw, -hl, hw * 0.88, -hl + tip);
  shape.lineTo(hw * 0.82, 0);
  shape.lineTo(hw * 0.96, hl - tip);
  shape.quadraticCurveTo(hw, hl, 0, hl);
  shape.quadraticCurveTo(-hw, hl, -hw * 0.96, hl - tip);
  shape.lineTo(-hw * 0.82, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.rotateX(Math.PI / 2);
  geo.center();

  // Map planar UVs (u across width, v along length) cleanly so graphic topsheet renders sharp
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) / width) + 0.5;
    uv[i * 2 + 1] = (pos.getZ(i) / length) + 0.5;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

const SHARED_BOARD_GEO = makeRoundedBoardGeometry(1.78, 0.32, 0.028);

export function createSnowboardMesh(topColor = 0x0b1120, accentColor = 0x38bdf8, styleObj = null) {
  const style = styleObj || {
    bg: `#${new THREE.Color(topColor).getHexString()}`,
    primary: `#${new THREE.Color(accentColor).getHexString()}`,
    secondary: '#f8fafc',
    edgeColor: '#e2e8f0',
  };
  const group = new THREE.Group();
  const topTex = createBoardTopsheetTexture(style);

  const deckMat = new THREE.MeshStandardMaterial({
    color: topTex ? 0xffffff : topColor,
    map: topTex || undefined,
    metalness: 0.24,
    roughness: 0.2,
    envMapIntensity: 1.25,
  });
  const deck = new THREE.Mesh(SHARED_BOARD_GEO, deckMat);
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Gleaming steel edge rails along waist so board catches golden/bluebird light
  const edgeMat = new THREE.MeshStandardMaterial({
    color: style.edgeColor || '#e2e8f0',
    metalness: 0.94,
    roughness: 0.14,
  });
  [-0.16, 0.16].forEach((ex) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 1.38), edgeMat);
    rail.position.set(ex, 0.002, 0);
    group.add(rail);
  });

  // Sculpted upturned spoon nose & swallowtail lip accents
  const noseLip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.018, 0.12), deckMat);
  noseLip.position.set(0, 0.028, 0.85);
  noseLip.rotation.x = -0.34;
  group.add(noseLip);
  const tailLip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.018, 0.1), deckMat);
  tailLip.position.set(0, 0.024, -0.85);
  tailLip.rotation.x = 0.3;
  group.add(tailLip);

  // Detailed Dual Duck-Stance Bindings (baseplate + canted highback + ankle & toe straps)
  const bindMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.35 });
  const strapMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.38, metalness: 0.3 });
  [-0.31, 0.31].forEach((bz, idx) => {
    const b = new THREE.Group();
    b.position.set(0, 0.036, bz);
    b.rotation.y = idx === 0 ? -0.26 : 0.26;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.032, 0.14), bindMat);
    const highback = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.19, 0.135), bindMat);
    highback.position.set(-0.115, 0.095, 0);
    highback.rotation.z = 0.22;
    const ankleStrap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.038, 0.155), strapMat);
    ankleStrap.position.set(-0.02, 0.085, 0);
    const toeStrap = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.028, 0.145), strapMat);
    toeStrap.position.set(0.09, 0.045, 0);
    b.add(base, highback, ankleStrap, toeStrap);
    group.add(b);
  });

  return group;
}

// Detailed Backcountry Snowbike Mesh (Timbersled / SnowMX 450cc moto-ski-track conversion)
export function createSnowbikeMesh(accentColor = 0x38bdf8) {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.36, metalness: 0.65 });
  const shroudMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.28, metalness: 0.35, envMapIntensity: 1.2 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.15 });
  const goldForkMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.92, roughness: 0.18, envMapIntensity: 1.3 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.94, roughness: 0.14 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
  const trackMat = new THREE.MeshStandardMaterial({ color: 0x0a0d12, roughness: 0.92, metalness: 0.1 });
  const coilMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.45 });

  // ── Front Alpine Powder Ski (+Z is forward) ──
  const skiGroup = new THREE.Group();
  skiGroup.position.set(0, 0.06, 1.02);
  const skiDeck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 1.22), frameMat);
  skiDeck.castShadow = true;
  const skiTip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.034, 0.28), frameMat);
  skiTip.position.set(0, 0.09, 0.68);
  skiTip.rotation.x = -0.58;
  const skiKeel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.05, 1.05), chromeMat);
  skiKeel.position.set(0, -0.025, 0);
  const skiStripe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.008, 1.05), shroudMat);
  skiStripe.position.set(0, 0.022, 0.02);
  const spindle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.12), chromeMat);
  spindle.position.set(0, 0.14, 0.0);
  skiGroup.add(skiDeck, skiTip, skiKeel, skiStripe, spindle);
  g.add(skiGroup);

  // ── Inverted Gold Motocross Front Forks + Triple Clamp + Fender + LED Headlight ──
  [-0.105, 0.105].forEach((fx) => {
    const forkLower = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.025, 0.56, 10), chromeMat);
    forkLower.position.set(fx, 0.42, 0.9);
    forkLower.rotation.x = -0.34;
    forkLower.castShadow = true;
    const forkUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.5, 10), goldForkMat);
    forkUpper.position.set(fx, 0.8, 0.76);
    forkUpper.rotation.x = -0.34;
    forkUpper.castShadow = true;
    g.add(forkLower, forkUpper);
  });
  const clampTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.1), frameMat);
  clampTop.position.set(0, 0.96, 0.7);
  const clampLow = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.1), frameMat);
  clampLow.position.set(0, 0.72, 0.78);
  const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.52), whiteMat);
  frontFender.position.set(0, 0.74, 1.0);
  frontFender.rotation.x = -0.18;
  const numPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.04), whiteMat);
  numPlate.position.set(0, 0.96, 0.83);
  numPlate.rotation.x = -0.25;
  const headlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.075, 0.03),
    new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
  );
  headlight.position.set(0, 0.97, 0.86);
  g.add(clampTop, clampLow, frontFender, numPlate, headlight);

  // ── Wide Motocross Handlebars + Handguards ──
  const barCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.78, 8), chromeMat);
  barCenter.rotation.z = Math.PI / 2;
  barCenter.position.set(0, 1.09, 0.6);
  const barPad = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 8), shroudMat);
  barPad.rotation.z = Math.PI / 2;
  barPad.position.set(0, 1.1, 0.6);
  [-0.36, 0.36].forEach((hx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.14, 8), seatMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(hx, 1.09, 0.58);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.05), shroudMat);
    guard.position.set(hx, 1.09, 0.65);
    g.add(grip, guard);
  });
  g.add(barCenter, barPad);

  // ── Moto Frame, Tank, Radiator Shrouds, Saddle, 450cc Engine & Exhaust ──
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1.15), chromeMat);
  spine.position.set(0, 0.7, 0.18);
  spine.rotation.x = -0.14;
  spine.castShadow = true;
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.52), frameMat);
  tank.position.set(0, 0.85, 0.35);
  tank.castShadow = true;
  [-0.175, 0.175].forEach((sx) => {
    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.24, 0.48), shroudMat);
    shroud.position.set(sx, 0.82, 0.44);
    shroud.rotation.x = 0.22;
    shroud.castShadow = true;
    g.add(shroud);
  });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.82), seatMat);
  seat.position.set(0, 0.88, -0.18);
  seat.castShadow = true;
  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.42), chromeMat);
  engine.position.set(0, 0.48, 0.22);
  engine.castShadow = true;
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.78, 10), chromeMat);
  exhaust.rotation.x = Math.PI / 2 - 0.16;
  exhaust.position.set(0.18, 0.64, -0.35);
  exhaust.castShadow = true;
  g.add(spine, tank, seat, engine, exhaust);

  // ── Rear Timbersled Snow Track Assembly + Bogie Wheels + Yellow Coil Shock + Taillight ──
  const trackBelt = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 1.38), trackMat);
  trackBelt.position.set(0, 0.18, -0.62);
  trackBelt.castShadow = true;
  trackBelt.receiveShadow = true;
  g.add(trackBelt);

  // Track paddle lugs for silhouette bite
  for (let i = -3; i <= 3; i++) {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.035, 0.045), seatMat);
    lug.position.set(0, 0.015, -0.62 + i * 0.18);
    g.add(lug);
  }
  // Bogie roller wheels inside track tunnel
  [-0.18, -0.62, -1.06].forEach((wz) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.32, 12), chromeMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, 0.18, wz);
    g.add(wheel);
  });
  // Track tunnel & yellow coil rear shock
  const tunnel = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.06, 1.24), frameMat);
  tunnel.position.set(0, 0.44, -0.64);
  const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 8), coilMat);
  shock.position.set(0, 0.56, -0.32);
  shock.rotation.x = 0.52;
  const rearFender = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.54), whiteMat);
  rearFender.position.set(0, 0.78, -0.96);
  rearFender.rotation.x = 0.24;
  const tailLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.055, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xff2222 })
  );
  tailLight.position.set(0, 0.74, -1.23);
  g.add(tunnel, shock, rearFender, tailLight);

  return g;
}

export function createSkiPoleMesh(color = 0xe2e8f0, gripColor = 0x111827, basketColor = 0xef4444) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.011, 1.44, 8),
    new THREE.MeshStandardMaterial({ color, metalness: 0.92, roughness: 0.18 })
  );
  shaft.castShadow = true;
  const basket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 0.015, 10),
    new THREE.MeshStandardMaterial({ color: basketColor, roughness: 0.5 })
  );
  basket.position.y = -0.6;
  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.022, 0.16, 8),
    new THREE.MeshStandardMaterial({ color: gripColor, roughness: 0.85 })
  );
  grip.position.y = 0.65;
  g.add(shaft, basket, grip);
  return g;
}

function createJacketDecalTexture(accentHex = 0x111827, trimHex = 0x38bdf8) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 144;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const acc = `#${new THREE.Color(accentHex).getHexString()}`;
  const trm = `#${new THREE.Color(trimHex).getHexString()}`;
  ctx.fillStyle = acc;
  ctx.fillRect(0, 0, 256, 144);
  // Subtle technical ripstop grid
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 256; x += 16) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 144); ctx.stroke();
  }
  for (let y = 0; y < 144; y += 16) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
  }
  // Bold border & alpine peak icon
  ctx.strokeStyle = trm;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 246, 134);
  ctx.fillStyle = trm;
  ctx.beginPath();
  ctx.moveTo(92, 82); ctx.lineTo(128, 28); ctx.lineTo(164, 82);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ELEVATE // 01', 128, 118);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCharacterRig({
  jacketColor = 0x1e293b,
  accentColor = 0x38bdf8,
  trimColor = 0x38bdf8,
  pantsColor = 0x0f172a,
  helmetColor = 0x0f172a,
  goggleColor = 0x38bdf8,
  fannyColor = 0xf43f5e,
  pomBeanie = false,
  isSkier = false,
  isPatrol = false,
  isPlayer = false,
  boardStyle = null,
  chainType = null,
} = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const jacketMat = new THREE.MeshStandardMaterial({ color: jacketColor, roughness: isSkier && !isPatrol ? 0.35 : 0.62, metalness: isSkier && !isPatrol ? 0.25 : 0.08 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: isSkier && !isPatrol ? 0.32 : 0.56, metalness: isSkier && !isPatrol ? 0.2 : 0.14 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.32, metalness: 0.42, emissive: trimColor, emissiveIntensity: 0.14 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: isSkier && !isPatrol ? 0.38 : 0.74, metalness: isSkier && !isPatrol ? 0.2 : 0.06 });
  const bootMat = new THREE.MeshStandardMaterial({
    color: isSkier && !isPatrol ? accentColor : 0x0b0f19,
    roughness: isSkier && !isPatrol ? 0.25 : 0.65,
    metalness: isSkier && !isPatrol ? 0.45 : 0.15,
  });
  const gloveMat = new THREE.MeshStandardMaterial({ color: isSkier && !isPatrol ? accentColor : 0x111827, roughness: 0.65, metalness: 0.12 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: helmetColor, roughness: pomBeanie ? 0.92 : 0.28, metalness: pomBeanie ? 0.0 : 0.28, envMapIntensity: pomBeanie ? 0.2 : 1.1 });
  const goggleMat = new THREE.MeshStandardMaterial({
    color: goggleColor,
    metalness: 0.98,
    roughness: 0.04,
    emissive: goggleColor,
    emissiveIntensity: 0.18,
    envMapIntensity: 1.75,
  });

  const isRetroSkier = isSkier && !isPatrol;
  const isSnowboarder = !isSkier;

  // Pelvis / Hips pivot
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  body.add(hips);

  const pelvis = new THREE.Mesh(
    new THREE.BoxGeometry(isSnowboarder ? 0.42 : 0.31, isSnowboarder ? 0.2 : 0.17, isSnowboarder ? 0.29 : 0.22),
    pantsMat
  );
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Retro Skier bright neon waist fanny pack!
  if (isRetroSkier) {
    const fanny = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.11, 0.12),
      new THREE.MeshStandardMaterial({ color: fannyColor, roughness: 0.4, emissive: fannyColor, emissiveIntensity: 0.18 })
    );
    fanny.position.set(0, 0.04, 0.15);
    hips.add(fanny);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.035, 0.24), new THREE.MeshStandardMaterial({ color: 0x111827 }));
    strap.position.set(0, 0.04, 0);
    hips.add(strap);
  }

  // Sculpted Torso pivot
  const torso = new THREE.Group();
  torso.position.y = 0.1;
  hips.add(torso);

  let decalMat = null;
  if (isSnowboarder) {
    // ── PRO TECHNICAL SNOWBOARDER: Longline Sculpted Backcountry Shell Anorak ──
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.92 });
    const seamDark = new THREE.MeshStandardMaterial({ color: 0x0b0f19, roughness: 0.55, metalness: 0.2 });
    const anorakBody = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.42, 0.90, 14), jacketMat);
    anorakBody.scale.set(1.16, 1.0, 0.92);
    anorakBody.position.y = 0.13;
    anorakBody.castShadow = true;
    torso.add(anorakBody);

    // Flared longline snow-skirt hem + layered contrast hoodie hem peeking underneath
    const hemTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.43, 0.13, 14), accentMat);
    hemTrim.scale.set(1.16, 1.0, 0.92);
    hemTrim.position.y = -0.28;
    torso.add(hemTrim);
    const hemPiping = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.012, 6, 22), trimMat);
    hemPiping.rotation.x = Math.PI / 2;
    hemPiping.scale.set(1.16, 0.92, 1);
    hemPiping.position.y = -0.22;
    torso.add(hemPiping);
    const innerHem = new THREE.Mesh(new THREE.CylinderGeometry(0.415, 0.435, 0.085, 14), innerMat);
    innerHem.scale.set(1.14, 1.0, 0.9);
    innerHem.position.y = -0.36;
    torso.add(innerHem);

    // Small woven lower-hem tech patch
    const hemPatch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.048, 0.02), trimMat);
    hemPatch.position.set(-0.22, -0.27, 0.37);
    torso.add(hemPatch);

    // Wide asymmetric color-block drop-shoulder yoke + crisp contrast shoulder piping
    const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.32, 0.22, 14), accentMat);
    yoke.scale.set(1.2, 1.0, 0.92);
    yoke.position.y = 0.49;
    yoke.castShadow = true;
    torso.add(yoke);
    [-1, 1].forEach((side) => {
      const shPipe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.026, 0.06), trimMat);
      shPipe.position.set(side * 0.27, 0.39, 0.31);
      shPipe.rotation.z = side * -0.18;
      const shPipeBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.026, 0.06), trimMat);
      shPipeBack.position.set(side * 0.27, 0.39, -0.31);
      shPipeBack.rotation.z = side * 0.18;
      torso.add(shPipe, shPipeBack);
    });

    // Front storm-flap kangaroo chest pouch + waterproof horizontal zipper + quarter-zip seam
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.19, 0.055), accentMat);
    pouch.position.set(0, 0.23, 0.335);
    const chestZip = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.022, 0.062), trimMat);
    chestZip.position.set(0, 0.315, 0.338);
    const qZip = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.32, 0.045), trimMat);
    qZip.position.set(0, 0.44, 0.34);
    const zipPull = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.055, 0.025), seamDark);
    zipPull.position.set(0, 0.48, 0.365);
    torso.add(pouch, chestZip, qZip, zipPull);

    // Dual angled lower hand-warmer zip pockets
    [-0.2, 0.2].forEach((px) => {
      const pkt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.042, 0.04), accentMat);
      pkt.position.set(px, -0.05, 0.36);
      pkt.rotation.z = px > 0 ? 0.38 : -0.38;
      const pktZip = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.015, 0.046), trimMat);
      pktZip.position.set(px, -0.042, 0.365);
      pktZip.rotation.z = px > 0 ? 0.38 : -0.38;
      torso.add(pkt, pktZip);
    });

    // Crisp metallic twin-chevron "X" Extreme back emblem + procedural "ELEVATE // 01" ripstop patch
    decalMat = new THREE.MeshStandardMaterial({
      map: createJacketDecalTexture(accentColor, trimColor),
      roughness: 0.45,
      metalness: 0.25,
    });
    const backPanel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.25, 0.03), decalMat);
    backPanel.position.set(0, 0.27, -0.318);
    torso.add(backPanel);
    const backStrip = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.022, 0.028), trimMat);
    backStrip.position.set(0, 0.09, -0.335);
    torso.add(backStrip);

    // Structured tall storm collar + fuller draped hood w/ contrast inner lining & aglet cords
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.23, 0.19, 12), accentMat);
    collar.position.set(0, 0.62, 0.01);
    torso.add(collar);
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), accentMat);
    hood.scale.set(1.2, 0.78, 1.02);
    hood.position.set(0, 0.59, -0.21);
    hood.castShadow = true;
    const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.022, 7, 16), trimMat);
    hoodRim.position.set(0, 0.6, -0.17);
    hoodRim.rotation.x = Math.PI * 0.42;
    torso.add(hood, hoodRim);
    [-0.085, 0.085].forEach((dx) => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.24, 6), innerMat);
      cord.position.set(dx, 0.44, 0.305);
      const aglet = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.045, 6), trimMat);
      aglet.position.set(dx, 0.32, 0.308);
      torso.add(cord, aglet);
    });

    // Pull-up ribbed balaclava / neck gaiter
    const gaiter = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.2, 12), seamDark);
    gaiter.position.set(0, 0.63, 0.025);
    torso.add(gaiter);
  } else if (isRetroSkier) {
    // ── RETRO RESORT SKIER: Skin-Tight 80s/90s Speed-Suit with Neon V-Stripe ──
    const suit = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.145, 0.56, 10), jacketMat);
    suit.scale.set(1.04, 1.0, 0.68);
    suit.position.y = 0.28;
    suit.castShadow = true;
    torso.add(suit);

    // Loud neon V-stripe color blocking on front & back
    [-0.14, 0.14].forEach((s) => {
      const vFront = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.44, 0.03), accentMat);
      vFront.position.set(s * 0.6, 0.34, 0.13);
      vFront.rotation.z = s > 0 ? -0.45 : 0.45;
      const vBack = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.44, 0.03), accentMat);
      vBack.position.set(s * 0.6, 0.34, -0.13);
      vBack.rotation.z = s > 0 ? -0.45 : 0.45;
      torso.add(vFront, vBack);
    });
  } else {
    // ── SKI PATROL ENFORCER: Crisp Red/White Swiss-Cross Jacket + Radio Antenna ──
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.56, 10), jacketMat);
    chest.scale.set(1.08, 1.0, 0.74);
    chest.position.y = 0.28;
    chest.castShadow = true;
    torso.add(chest);

    const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.23, 0.18, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }));
    yoke.scale.set(1.12, 1.0, 0.76);
    yoke.position.y = 0.48;
    torso.add(yoke);

    const crossMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 });
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.065, 0.025), crossMat);
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.22, 0.025), crossMat);
    hBar.position.set(0, 0.31, 0.18);
    vBar.position.set(0, 0.31, 0.18);
    torso.add(hBar, vBar);

    // Shoulder patrol radio & whip antenna
    const radio = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.2, 0.09), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    radio.position.set(0.12, 0.36, -0.2);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.46, 6), new THREE.MeshStandardMaterial({ color: 0x111827 }));
    antenna.position.set(0.12, 0.65, -0.2);
    torso.add(radio, antenna);
  }

  // Lootable Gold or Silver Neck Chain
  let chainMesh = null;
  if (chainType) {
    const isGold = chainType === 'gold_chain';
    chainMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.02, 8, 18),
      new THREE.MeshStandardMaterial({
        color: isGold ? 0xfacc15 : 0xe2e8f0,
        metalness: 0.98,
        roughness: 0.1,
        emissive: isGold ? 0xd97706 : 0x64748b,
        emissiveIntensity: isGold ? 0.35 : 0.15,
      })
    );
    chainMesh.position.set(0, 0.56, 0.11);
    chainMesh.rotation.x = 0.72;
    torso.add(chainMesh);
  }

  // Head + Helmet / Pom-Pom Beanie + Mirrored Goggles + Strap
  const head = new THREE.Group();
  head.position.set(0, 0.65, 0.02);
  torso.add(head);

  if (pomBeanie) {
    // Goofy oversized retro knit pom-pom beanie for skiers!
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 10), helmetMat);
    dome.scale.set(0.96, 1.15, 1.0);
    dome.position.y = 0.14;
    dome.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.042, 8, 16), accentMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = 0.07;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), accentMat);
    pom.position.set(0, 0.38, -0.02);
    head.add(dome, cuff, pom);
  } else if (isSnowboarder) {
    // Stylish low-profile skate-brim freeride helmet (visor brim, aero vents, cheek flaps, beanie rim, rear clip)
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 14), helmetMat);
    cranium.scale.set(1.02, 0.92, 1.1);
    cranium.position.set(0, 0.15, -0.01);
    cranium.castShadow = true;
    head.add(cranium);

    // Integrated angled front skate brim visor + crisp trim underside stripe
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.028, 0.14), helmetMat);
    brim.position.set(0, 0.215, 0.165);
    brim.rotation.x = 0.18;
    const brimStripe = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.012, 0.125), trimMat);
    brimStripe.position.set(0, 0.203, 0.162);
    brimStripe.rotation.x = 0.18;
    head.add(brim, brimStripe);

    // 3 recessed dark aero vents along helmet crown
    const ventMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.9 });
    [-0.07, 0, 0.07].forEach((vx) => {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.018, 0.1), ventMat);
      vent.position.set(vx, 0.315, 0.01);
      head.add(vent);
    });

    // Padded side ear/cheek flaps + knit beanie lower cuff + rear goggle-strap retention clip
    [-0.175, 0.175].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.04, 10), ventMat);
      ear.rotation.z = Math.PI / 2;
      ear.position.set(ex, 0.09, -0.01);
      head.add(ear);
    });
    const beanieCuff = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.024, 7, 20), ventMat);
    beanieCuff.rotation.x = Math.PI / 2;
    beanieCuff.position.set(0, 0.055, -0.01);
    const strapClip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.035), trimMat);
    strapClip.position.set(0, 0.14, -0.22);
    head.add(beanieCuff, strapClip);
  } else {
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.195, 14, 12), helmetMat);
    cranium.scale.set(0.92, 1.08, 1.12);
    cranium.position.y = 0.14;
    cranium.castShadow = true;
    head.add(cranium);
  }

  // Pro frameless toric mirrored goggles w/ slim bezel rim (Snowboarder) vs narrow retro visor (Skier)
  const goggle = new THREE.Mesh(
    new THREE.CylinderGeometry(
      isSnowboarder ? 0.184 : 0.168,
      isSnowboarder ? 0.179 : 0.164,
      isSnowboarder ? 0.118 : 0.068,
      16,
      1,
      true,
      isSnowboarder ? -0.98 : -0.72,
      isSnowboarder ? 1.96 : 1.44
    ),
    goggleMat
  );
  goggle.position.set(0, 0.135, 0.028);
  head.add(goggle);

  if (isSnowboarder) {
    // Slim top/bottom bezel rim + side metallic strap buckles
    [-0.062, 0.062].forEach((by) => {
      const bezel = new THREE.Mesh(
        new THREE.TorusGeometry(0.181, 0.01, 6, 18, 1.96),
        trimMat
      );
      bezel.rotation.x = Math.PI / 2;
      bezel.rotation.z = -0.98 + Math.PI * 0.5;
      bezel.position.set(0, 0.135 + by, 0.028);
      head.add(bezel);
    });
    [-0.176, 0.176].forEach((bx) => {
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.056, 0.045), trimMat);
      buckle.position.set(bx, 0.135, 0.055);
      head.add(buckle);
    });
  }

  // Crisp goggle strap wrapping around back of helmet
  const gStrap = new THREE.Mesh(
    new THREE.TorusGeometry(isSnowboarder ? 0.188 : 0.172, 0.026, 6, 22),
    new THREE.MeshStandardMaterial({ color: isSnowboarder ? accentColor : 0x111827, roughness: 0.55 })
  );
  gStrap.rotation.x = Math.PI / 2;
  gStrap.position.set(0, 0.135, 0.005);
  head.add(gStrap);

  // Articulated Arms (Ultra-baggy balloon drop-shoulder sleeves for Snowboarder vs tight sleeves for Skier)
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (isSnowboarder ? 0.37 : 0.24), 0.5, 0);
    const upper = new THREE.Mesh(
      new THREE.CylinderGeometry(isSnowboarder ? 0.125 : 0.056, isSnowboarder ? 0.118 : 0.046, isSnowboarder ? 0.35 : 0.32, 9),
      jacketMat
    );
    upper.position.y = isSnowboarder ? -0.15 : -0.14;
    upper.castShadow = true;
    const elbow = new THREE.Group();
    elbow.position.y = isSnowboarder ? -0.3 : -0.28;
    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(isSnowboarder ? 0.12 : 0.046, isSnowboarder ? 0.095 : 0.038, isSnowboarder ? 0.33 : 0.3, 9),
      jacketMat
    );
    forearm.position.y = isSnowboarder ? -0.15 : -0.14;
    forearm.castShadow = true;
    if (isSnowboarder) {
      // Contrast bicep stripe band, elbow panel & dark wrist snow gaiter
      const bicepBand = new THREE.Mesh(new THREE.CylinderGeometry(0.127, 0.125, 0.055, 10), trimMat);
      bicepBand.position.y = -0.11;
      upper.add(bicepBand);
      const elbowPatch = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.112, 0.09, 10), accentMat);
      elbowPatch.position.y = -0.05;
      forearm.add(elbowPatch);
      const wristGaiter = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.075, 0.06, 8), new THREE.MeshStandardMaterial({ color: 0x09090b }));
      wristGaiter.position.y = -0.255;
      elbow.add(wristGaiter);
    }
    const glove = new THREE.Mesh(new THREE.SphereGeometry(isSnowboarder ? 0.086 : 0.06, 8, 8), gloveMat);
    glove.position.y = -0.3;
    if (isSnowboarder) {
      const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.06), trimMat);
      knuckle.position.set(0, 0.01, 0.055);
      glove.add(knuckle);
    }
    elbow.add(forearm, glove);
    shoulder.add(upper, elbow);
    torso.add(shoulder);
    return { shoulder, elbow };
  }
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Articulated Legs & Boots (True ultra-baggy stacked cargo snow pants vs ultra-skinny speed-suit legs!)
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * (isSnowboarder ? 0.18 : 0.105), -0.05, 0);
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(isSnowboarder ? 0.168 : 0.074, isSnowboarder ? 0.16 : 0.058, 0.45, 10),
      pantsMat
    );
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    const knee = new THREE.Group();
    knee.position.y = -0.4;
    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(isSnowboarder ? 0.162 : 0.058, isSnowboarder ? 0.175 : 0.048, 0.44, 10),
      pantsMat
    );
    shin.position.y = -0.2;
    shin.castShadow = true;
    if (isSnowboarder) {
      // Articulated contrast knee panel + gusseted 3D cargo pocket w/ flap & snap + stacked cuff
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.185, 0.175), accentMat);
      pocket.position.set(side * 0.145, -0.21, 0.02);
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.05, 0.185), trimMat);
      flap.position.set(side * 0.148, -0.125, 0.02);
      thigh.add(pocket, flap);
      const kneePanel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.06), accentMat);
      kneePanel.position.set(0, -0.02, 0.155);
      knee.add(kneePanel);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.038, 7, 14), pantsMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.37;
      shin.add(cuff);
    }
    const boot = new THREE.Mesh(
      new THREE.BoxGeometry(isSnowboarder ? 0.172 : 0.115, isSnowboarder ? 0.155 : 0.165, isSnowboarder ? 0.32 : 0.28),
      bootMat
    );
    boot.position.set(0, -0.44, 0.06);
    boot.castShadow = true;
    if (isSnowboarder) {
      // Two-tone chunky BOA snowboard boot: contrast outsole, toe cap & side dial
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.038, 0.33), accentMat);
      sole.position.set(0, -0.07, 0);
      const toeCap = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.065, 0.1), accentMat);
      toeCap.position.set(0, -0.01, 0.115);
      const boaDial = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 8), trimMat);
      boaDial.rotation.z = Math.PI / 2;
      boaDial.position.set(side * 0.09, 0.02, 0.04);
      boot.add(sole, toeCap, boaDial);
    }
    knee.add(shin, boot);
    hip.add(thigh, knee);
    hips.add(hip);
    return { hip, knee };
  }
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Foot Equipment (Snowboard OR Twin Skis) + Optional Snowbike for Player
  let underBoard = null;
  let handBoard = null;
  let skis = null;
  let handPole = null;
  let leftPole = null;
  let snowbike = null;

  if (isSkier) {
    skis = new THREE.Group();
    const skiMat = new THREE.MeshStandardMaterial({ color: accentColor, metalness: 0.5, roughness: 0.25 });
    [-0.125, 0.125].forEach((sx) => {
      const ski = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.025, 1.94), skiMat);
      ski.position.set(sx, 0.02, 0.06);
      ski.castShadow = true;
      skis.add(ski);
    });
    body.add(skis);

    // Dual long skinny ski poles (one in each hand!)
    handPole = createSkiPoleMesh(0xe2e8f0, 0x111827, isRetroSkier ? accentColor : 0xef4444);
    handPole.position.set(0, -0.26, 0.42);
    handPole.rotation.x = Math.PI * 0.42;
    rightArm.elbow.add(handPole);

    leftPole = createSkiPoleMesh(0xe2e8f0, 0x111827, isRetroSkier ? accentColor : 0xef4444);
    leftPole.position.set(0, -0.26, 0.42);
    leftPole.rotation.x = Math.PI * 0.42;
    leftArm.elbow.add(leftPole);
  } else {
    const activeStyle = boardStyle || BOARD_STYLES[0];
    underBoard = createSnowboardMesh(activeStyle.topColor, activeStyle.accentColor, activeStyle);
    underBoard.position.y = 0.03;
    body.add(underBoard);

    if (isPlayer) {
      handBoard = createSnowboardMesh(activeStyle.topColor, activeStyle.accentColor, activeStyle);
      handBoard.position.set(0.34, 0.15, 0.5);
      handBoard.rotation.set(0.2, -0.45, Math.PI * 0.45);
      handBoard.visible = false;
      torso.add(handBoard);

      handPole = createSkiPoleMesh(0xf8fafc, 0x111827, 0xef4444);
      handPole.position.set(0, -0.24, 0.48);
      handPole.rotation.x = Math.PI * 0.45;
      handPole.visible = false;
      rightArm.elbow.add(handPole);

      // Optional Backcountry Snowbike (hidden by default; toggle with V!)
      snowbike = createSnowbikeMesh(0x38bdf8);
      snowbike.visible = false;
      body.add(snowbike);
    }
  }

  function setBoardStyle(style) {
    if (!style || isSkier) return;
    const parentUnder = underBoard?.parent;
    if (parentUnder && underBoard) {
      const pos = underBoard.position.clone();
      parentUnder.remove(underBoard);
      underBoard = createSnowboardMesh(style.topColor, style.accentColor, style);
      underBoard.position.copy(pos);
      parentUnder.add(underBoard);
      rig.underBoard = underBoard;
    }
    const parentHand = handBoard?.parent;
    if (parentHand && handBoard) {
      const vis = handBoard.visible;
      const pos = handBoard.position.clone();
      const rot = handBoard.rotation.clone();
      parentHand.remove(handBoard);
      handBoard = createSnowboardMesh(style.topColor, style.accentColor, style);
      handBoard.position.copy(pos);
      handBoard.rotation.copy(rot);
      handBoard.visible = vis;
      parentHand.add(handBoard);
      rig.handBoard = handBoard;
    }
  }

  // Subtle 1000× Snowboarder Aura ring beneath player boots during Anarchy brawls
  let auraRing = null;
  if (isPlayer) {
    auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.82, 1.12, 36),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.08;
    auraRing.visible = false;
    root.add(auraRing);
  }

  function setSnowbikeColor(hexColor) {
    if (!snowbike) return;
    const parent = snowbike.parent;
    if (!parent) return;
    const vis = snowbike.visible;
    parent.remove(snowbike);
    snowbike = createSnowbikeMesh(hexColor);
    snowbike.visible = vis;
    parent.add(snowbike);
    rig.snowbike = snowbike;
  }

  function applyLoadout({ kit, goggle, deck, bike } = {}) {
    if (kit) {
      jacketMat.color.setHex(kit.jacket);
      accentMat.color.setHex(kit.accent);
      trimMat.color.setHex(kit.trim || 0x38bdf8);
      trimMat.emissive.setHex(kit.trim || 0x38bdf8);
      pantsMat.color.setHex(kit.pants);
      helmetMat.color.setHex(kit.helmet);
      if (decalMat) {
        if (decalMat.map) decalMat.map.dispose();
        decalMat.map = createJacketDecalTexture(kit.accent, kit.trim || 0x38bdf8);
        decalMat.needsUpdate = true;
      }
    }
    if (goggle) {
      goggleMat.color.setHex(goggle.color);
      goggleMat.emissive.setHex(goggle.color);
    }
    if (deck) {
      const styleObj = BOARD_STYLES.find((b) => b.id === deck.id);
      if (styleObj) setBoardStyle(styleObj);
    }
    if (bike) {
      setSnowbikeColor(bike.color);
    }
  }

  const rig = {
    root,
    body,
    hips,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    underBoard,
    handBoard,
    skis,
    handPole,
    leftPole,
    snowbike,
    chainMesh,
    auraRing,
    isSkier,
    stanceYaw: 0,
    setBoardStyle,
    applyLoadout,
  };
  return rig;
}

// Translucent glowing holographic Ghost Rider rig for Ghost Racing
export function createGhostRig(boardStyle = null) {
  const rig = createCharacterRig({
    jacketColor: 0x38bdf8,
    accentColor: 0x7dd3fc,
    trimColor: 0xe0f2fe,
    pantsColor: 0x0284c7,
    helmetColor: 0x38bdf8,
    goggleColor: 0xe0f2fe,
    isSkier: false,
    isPlayer: false,
    boardStyle: boardStyle || BOARD_STYLES[0],
  });
  const ghostMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  rig.root.traverse((obj) => {
    if (obj.isMesh) {
      obj.material = ghostMat;
      obj.castShadow = false;
      obj.receiveShadow = false;
    }
  });
  rig.root.visible = false;
  return rig;
}

// Smooth Procedural Pose Solver (Steezy Snowboard Riding, Retro Skiing, Brawling, Board Smash)
export function animateCharacterRig(rig, pose, dt) {
  const k = Math.min(1, dt * 14);
  const lerpRot = (obj, x, y, z) => {
    obj.rotation.x += (x - obj.rotation.x) * k;
    obj.rotation.y += (y - obj.rotation.y) * k;
    obj.rotation.z += (z - obj.rotation.z) * k;
  };

  if (rig.underBoard) rig.underBoard.visible = pose.showUnderGear !== false && pose.mode !== 'SNOWBIKE';
  if (rig.skis) rig.skis.visible = pose.showUnderGear !== false && pose.mode !== 'SNOWBIKE';
  if (rig.snowbike) rig.snowbike.visible = pose.mode === 'SNOWBIKE';
  if (rig.handBoard) rig.handBoard.visible = pose.weapon === 'SNOWBOARD';
  if (rig.handPole) rig.handPole.visible = rig.isSkier ? pose.showUnderGear !== false || pose.mode === 'BRAWL' : pose.weapon === 'SKI_POLE';
  if (rig.leftPole) rig.leftPole.visible = rig.isSkier && pose.showUnderGear !== false;

  if (pose.mode === 'SNOWBIKE') {
    const lean = pose.lean || 0;
    const isAir = Boolean(pose.isAirborne);
    const wheelie = pose.popCharge ? -pose.popCharge * 0.34 : 0;
    const grab = Boolean(pose.grab);

    lerpRot(rig.body, (pose.pitch || 0) + wheelie, 0, lean * 0.85);
    // Straddle motocross saddle seat cleanly (forward-facing, normal leg width)
    rig.hips.rotation.y += (0 - rig.hips.rotation.y) * k;
    rig.hips.position.y += ((grab && isAir ? 1.28 : 1.04) - rig.hips.position.y) * k;
    rig.hips.position.z = grab && isAir ? -0.45 : -0.18;
    rig.leftLeg.hip.position.x = -0.18;
    rig.rightLeg.hip.position.x = 0.18;

    lerpRot(rig.torso, grab && isAir ? 0.58 : 0.32, 0, lean * 0.35);
    lerpRot(rig.head, grab && isAir ? -0.35 : -0.26, 0, -lean * 0.25);

    // Legs bent hugging the radiator shrouds / footpegs (or kicked back in Superman air trick!)
    if (grab && isAir) {
      lerpRot(rig.leftLeg.hip, 0.95, 0, -0.28);
      lerpRot(rig.leftLeg.knee, 0.25, 0, 0);
      lerpRot(rig.rightLeg.hip, 0.95, 0, 0.28);
      lerpRot(rig.rightLeg.knee, 0.25, 0, 0);
    } else {
      lerpRot(rig.leftLeg.hip, -0.92, 0.14, -0.28);
      lerpRot(rig.leftLeg.knee, 1.38, 0, 0);
      lerpRot(rig.rightLeg.hip, -0.92, -0.14, 0.28);
      lerpRot(rig.rightLeg.knee, 1.38, 0, 0);
    }

    // Arms reaching forward firmly onto the wide motocross handlebars
    lerpRot(rig.leftArm.shoulder, -0.95, 0.12, -0.18);
    lerpRot(rig.leftArm.elbow, -0.42, 0, 0);
    lerpRot(rig.rightArm.shoulder, -0.95, -0.12, 0.18);
    lerpRot(rig.rightArm.elbow, -0.42, 0, 0);
    return;
  }

  // Ensure hips Z resets cleanly when switching back from Snowbike to Snowboard/Brawl
  rig.hips.position.z = 0;

  if (pose.mode === 'LIFT_SEAT') {
    // Seated uphill on Quad Chairlift, Gondola or Peak Aerial Tram — snowboard strapped to boots dangling below!
    if (rig.underBoard) rig.underBoard.rotation.y += (0 - rig.underBoard.rotation.y) * k;
    lerpRot(rig.body, 0, 0, 0);
    rig.hips.rotation.y += (0 - rig.hips.rotation.y) * k;
    rig.hips.position.y += (0.72 - rig.hips.position.y) * k;
    rig.leftLeg.hip.position.x = -0.18;
    rig.rightLeg.hip.position.x = 0.18;
    lerpRot(rig.torso, -0.08, 0, 0);
    lerpRot(rig.head, -0.05, Math.sin((pose.time || 0) * 0.45) * 0.25, 0);
    lerpRot(rig.leftLeg.hip, -1.35, 0, -0.06);
    lerpRot(rig.leftLeg.knee, 1.35, 0, 0);
    lerpRot(rig.rightLeg.hip, -1.35, 0, 0.06);
    lerpRot(rig.rightLeg.knee, 1.35, 0, 0);
    lerpRot(rig.leftArm.shoulder, -0.78, 0.15, -0.2);
    lerpRot(rig.leftArm.elbow, -0.75, 0, 0);
    lerpRot(rig.rightArm.shoulder, -0.35, -0.12, 0.28);
    lerpRot(rig.rightArm.elbow, -0.65, 0, 0);
    return;
  }

  if (pose.mode === 'LIFT_TBAR') {
    // Surface Glacier T-Bar: sliding uphill sideways in snowboard stance — board & hips rotate locked together!
    const isGoofy = pose.stance === 'GOOFY';
    const stanceSign = isGoofy ? -1 : 1;
    const targetYaw = isGoofy ? Math.PI : 0;
    rig.stanceYaw = (rig.stanceYaw ?? 0) + (targetYaw - (rig.stanceYaw ?? 0)) * Math.min(1, dt * 12);
    if (rig.underBoard) rig.underBoard.rotation.y = rig.stanceYaw;
    lerpRot(rig.body, 0, 0, 0);
    rig.hips.position.y += (0.86 - rig.hips.position.y) * k;
    rig.hips.rotation.y = Math.PI * 0.45 + rig.stanceYaw;
    rig.leftLeg.hip.position.x = -0.25;
    rig.rightLeg.hip.position.x = 0.25;
    lerpRot(rig.torso, 0.12, -stanceSign * 0.16, 0);
    lerpRot(rig.head, -0.08, -stanceSign * Math.PI * 0.34, 0);
    lerpRot(rig.leftLeg.hip, -0.34, 0, -0.18);
    lerpRot(rig.leftLeg.knee, 0.56, 0, 0);
    lerpRot(rig.rightLeg.hip, -0.28, 0, 0.18);
    lerpRot(rig.rightLeg.knee, 0.5, 0, 0);
    lerpRot(rig.leftArm.shoulder, -0.28, 0.15, -0.62);
    lerpRot(rig.leftArm.elbow, -0.3, 0, 0);
    lerpRot(rig.rightArm.shoulder, 0.35, -0.25, 0.38);
    lerpRot(rig.rightArm.elbow, -0.95, 0, 0);
    return;
  }

  if (pose.mode === 'RIDE') {
    const t = pose.time || 0;
    const isAir = Boolean(pose.isAirborne);
    const lean = pose.lean || 0;
    const popCrouch = pose.popCharge || 0;
    const grab = Boolean(pose.grab);
    const kneeBend = isAir ? (grab ? 0.98 : 0.48) : (rig.isSkier ? 0.28 : 0.42) + popCrouch * 0.55 + Math.abs(lean) * 0.28;

    // Keep board/skis pointing straight along travel line; rotate HIPS ~86° sideways for snowboarders!
    lerpRot(rig.body, pose.pitch || 0, 0, lean * (rig.isSkier ? 0.85 : 0.72));
    rig.hips.position.y += ((0.94 - kneeBend * 0.24) - rig.hips.position.y) * k;

    if (rig.isSkier) {
      // Forward-facing skier stance
      rig.hips.rotation.y += (0 - rig.hips.rotation.y) * k;
      rig.leftLeg.hip.position.x = -0.105;
      rig.rightLeg.hip.position.x = 0.105;
      lerpRot(rig.torso, 0.34 + popCrouch * 0.35, 0, lean * 0.6);
      lerpRot(rig.head, -0.14, 0, -lean * 0.25);
      lerpRot(rig.leftLeg.hip, -kneeBend, 0, -0.02);
      lerpRot(rig.leftLeg.knee, kneeBend * 1.55, 0, 0);
      lerpRot(rig.rightLeg.hip, -kneeBend * 0.92, 0, 0.02);
      lerpRot(rig.rightLeg.knee, kneeBend * 1.48, 0, 0);
    } else {
      // True Sideways Regular OR Goofy / Switch Snowboarder Stance!
      // Board + bindings rotate 180° LOCKED TOGETHER with the rider's boots/hips (real 180° revert!)
      const effectiveGoofy = (pose.stance === 'GOOFY') !== Boolean(pose.isSwitch);
      const stanceSign = effectiveGoofy ? -1 : 1;
      const targetYaw = effectiveGoofy ? Math.PI : 0;
      const butterTilt = pose.butterTilt || 0;
      rig.stanceYaw = (rig.stanceYaw ?? 0) + (targetYaw - (rig.stanceYaw ?? 0)) * Math.min(1, dt * 12);
      if (rig.underBoard) rig.underBoard.rotation.y = rig.stanceYaw;
      rig.body.rotation.x += (butterTilt - rig.body.rotation.x) * k;
      rig.hips.rotation.y = Math.PI * 0.48 + rig.stanceYaw;
      rig.leftLeg.hip.position.x = -0.25;
      rig.rightLeg.hip.position.x = 0.25;
      lerpRot(rig.torso, 0.12 + popCrouch * 0.28, -stanceSign * 0.14, lean * 0.38);
      lerpRot(rig.head, -0.12, -stanceSign * Math.PI * 0.36, -lean * 0.2);
      lerpRot(rig.leftLeg.hip, -kneeBend, 0, -0.22);
      lerpRot(rig.leftLeg.knee, kneeBend * 1.52, 0, 0);
      lerpRot(rig.rightLeg.hip, -kneeBend * 0.92, 0, 0.22);
      lerpRot(rig.rightLeg.knee, kneeBend * 1.46, 0, 0);
    }

    if (grab) {
      lerpRot(rig.leftArm.shoulder, -1.25, 0.3, -0.45);
      lerpRot(rig.leftArm.elbow, -0.35, 0, 0);
      lerpRot(rig.rightArm.shoulder, -0.2, 0, 1.35);
      lerpRot(rig.rightArm.elbow, -0.3, 0, 0);
    } else if (rig.isSkier) {
      // Stiff tucked ski-racer elbow posture
      lerpRot(rig.leftArm.shoulder, -0.82, 0.1, -0.35);
      lerpRot(rig.leftArm.elbow, -1.15, 0, 0);
      lerpRot(rig.rightArm.shoulder, -0.82, -0.1, 0.35);
      lerpRot(rig.rightArm.elbow, -1.15, 0, 0);
    } else {
      // Steezy surf-style balance: lead left arm forward over nose, trailing right arm over tail
      const sway = Math.sin(t * 2.8) * 0.09;
      lerpRot(rig.leftArm.shoulder, -0.16 + sway, 0.18, -0.92 - Math.abs(lean) * 0.35);
      lerpRot(rig.leftArm.elbow, -0.28, 0, 0);
      lerpRot(rig.rightArm.shoulder, -0.2 - sway, -0.18, 0.88 + Math.abs(lean) * 0.35);
      lerpRot(rig.rightArm.elbow, -0.32, 0, 0);
    }
    return;
  }

  // ── GTA RAGDOLL / KNOCKDOWN / GRABBED ANIMATIONS ──
  const tNow = pose.time || 0;
  if (pose.mode === 'RAGDOLL') {
    const f = Math.sin(tNow * 22);
    const f2 = Math.cos(tNow * 19);
    lerpRot(rig.torso, f * 0.25, f2 * 0.3, f * 0.22);
    lerpRot(rig.head, -0.45 + f * 0.3, f2 * 0.4, 0);
    lerpRot(rig.leftArm.shoulder, -1.8 + f * 0.9, 0.2, -0.9 + f2 * 0.5);
    lerpRot(rig.leftArm.elbow, -0.5 + Math.abs(f) * 0.6, 0, 0);
    lerpRot(rig.rightArm.shoulder, -1.6 - f * 0.9, -0.2, 0.9 - f2 * 0.5);
    lerpRot(rig.rightArm.elbow, -0.5 + Math.abs(f2) * 0.6, 0, 0);
    lerpRot(rig.leftLeg.hip, f * 0.85, 0, -0.25);
    lerpRot(rig.leftLeg.knee, 0.45 + Math.abs(f2) * 0.7, 0, 0);
    lerpRot(rig.rightLeg.hip, -f * 0.85, 0, 0.25);
    lerpRot(rig.rightLeg.knee, 0.45 + Math.abs(f) * 0.7, 0, 0);
    return;
  }

  if (pose.mode === 'KNOCKDOWN') {
    const kick = Math.sin(tNow * 10) * 0.22;
    rig.hips.position.y += (0.28 - rig.hips.position.y) * k;
    lerpRot(rig.body, -1.48, 0, 0.12);
    lerpRot(rig.torso, 0.15, 0, 0);
    lerpRot(rig.head, 0.35, Math.sin(tNow * 5) * 0.2, 0);
    lerpRot(rig.leftArm.shoulder, -0.4, 0, -1.15);
    lerpRot(rig.rightArm.shoulder, -0.3, 0, 1.15);
    lerpRot(rig.leftLeg.hip, -0.35 + kick, 0, -0.15);
    lerpRot(rig.leftLeg.knee, 0.5, 0, 0);
    lerpRot(rig.rightLeg.hip, -0.25 - kick, 0, 0.15);
    lerpRot(rig.rightLeg.knee, 0.4, 0, 0);
    return;
  }

  if (pose.mode === 'GRABBED') {
    const flail = Math.sin(tNow * 18);
    rig.hips.position.y += (0.9 - rig.hips.position.y) * k;
    lerpRot(rig.body, -0.35, flail * 0.2, 0);
    lerpRot(rig.torso, 0.15, -flail * 0.25, 0);
    lerpRot(rig.head, -0.2, flail * 0.3, 0);
    lerpRot(rig.leftArm.shoulder, -2.2 + flail * 0.5, 0, -0.5);
    lerpRot(rig.rightArm.shoulder, -2.2 - flail * 0.5, 0, 0.5);
    lerpRot(rig.leftLeg.hip, -0.6 + flail * 0.7, 0, -0.15);
    lerpRot(rig.rightLeg.hip, -0.6 - flail * 0.7, 0, 0.15);
    lerpRot(rig.leftLeg.knee, 0.9, 0, 0);
    lerpRot(rig.rightLeg.knee, 0.9, 0, 0);
    return;
  }

  // ── BRAWL / ON-FOOT MOUNTAIN ANARCHY MODE (Reset forward-facing stance & normal hip width) ──
  rig.hips.rotation.y += (0 - rig.hips.rotation.y) * k;
  const baseLegX = rig.isSkier ? 0.105 : 0.18;
  rig.leftLeg.hip.position.x = -baseLegX;
  rig.rightLeg.hip.position.x = baseLegX;
  const move = pose.moveAmount || 0;
  const phase = tNow * 11.5;
  const stride = Math.sin(phase) * 0.65 * move;
  const swing = pose.swingPhase || 0;
  const swingArc = Math.sin(swing * Math.PI);
  const anim = pose.attackAnim || '';

  // Enemy windup telegraph pose (pull weapon/fist high behind shoulder so player can time Q Counter!)
  if ((pose.windup || 0) > 0) {
    lerpRot(rig.body, -0.14, -0.35, 0);
    lerpRot(rig.torso, -0.22, -0.55, 0);
    lerpRot(rig.head, 0.12, 0.35, 0);
    lerpRot(rig.rightArm.shoulder, -2.45, -0.35, 0.45);
    lerpRot(rig.rightArm.elbow, -0.65, 0, 0);
    lerpRot(rig.leftArm.shoulder, -0.8, 0.4, -0.35);
    lerpRot(rig.leftArm.elbow, -1.1, 0, 0);
    return;
  }

  if (anim === 'DODGE' && pose.dodgePhase > 0) {
    const roll = pose.dodgePhase * Math.PI * 2;
    rig.hips.position.y += (0.58 - rig.hips.position.y) * k;
    rig.body.rotation.x = roll;
    lerpRot(rig.torso, 0.65, 0, 0);
    lerpRot(rig.leftLeg.hip, -1.45, 0, -0.1);
    lerpRot(rig.leftLeg.knee, 1.85, 0, 0);
    lerpRot(rig.rightLeg.hip, -1.45, 0, 0.1);
    lerpRot(rig.rightLeg.knee, 1.85, 0, 0);
    lerpRot(rig.leftArm.shoulder, -1.1, 0.3, -0.3);
    lerpRot(rig.rightArm.shoulder, -1.1, -0.3, 0.3);
    return;
  }

  if (anim === 'GRAB_HOLD') {
    rig.hips.position.y += (0.94 - rig.hips.position.y) * k;
    lerpRot(rig.body, 0, 0, 0);
    lerpRot(rig.torso, -0.15, 0, 0);
    lerpRot(rig.leftArm.shoulder, -2.65, 0.25, -0.2);
    lerpRot(rig.leftArm.elbow, -0.35, 0, 0);
    lerpRot(rig.rightArm.shoulder, -2.65, -0.25, 0.2);
    lerpRot(rig.rightArm.elbow, -0.35, 0, 0);
    lerpRot(rig.leftLeg.hip, -0.25, 0, -0.15);
    lerpRot(rig.rightLeg.hip, -0.15, 0, 0.15);
    return;
  }

  if (swing > 0 && anim === 'DROPKICK') {
    rig.hips.position.y += ((0.94 + swingArc * 0.55) - rig.hips.position.y) * k;
    lerpRot(rig.body, -1.15 * swingArc, 0, 0);
    lerpRot(rig.torso, 0.2, 0, 0);
    lerpRot(rig.leftLeg.hip, -1.1 * swingArc, 0, -0.12);
    lerpRot(rig.leftLeg.knee, 0.1, 0, 0);
    lerpRot(rig.rightLeg.hip, -1.1 * swingArc, 0, 0.12);
    lerpRot(rig.rightLeg.knee, 0.1, 0, 0);
    lerpRot(rig.leftArm.shoulder, 0.4, 0, -1.1);
    lerpRot(rig.rightArm.shoulder, 0.4, 0, 1.1);
    return;
  }

  if (swing > 0 && anim === 'KICK') {
    rig.hips.position.y += (0.94 - rig.hips.position.y) * k;
    lerpRot(rig.body, -0.22 * swingArc, -0.55 * swingArc, 0.18 * swingArc);
    lerpRot(rig.torso, -0.28 * swingArc, 0.65 * swingArc, 0);
    lerpRot(rig.rightLeg.hip, -1.68 * swingArc, -0.25, 0.35 * swingArc);
    lerpRot(rig.rightLeg.knee, 0.08, 0, 0);
    lerpRot(rig.leftLeg.hip, 0.15 * swingArc, 0, -0.1);
    lerpRot(rig.leftLeg.knee, 0.12, 0, 0);
    lerpRot(rig.leftArm.shoulder, -0.9, 0.2, -0.8);
    lerpRot(rig.rightArm.shoulder, 0.3, -0.2, 0.8);
    return;
  }

  if (swing > 0 && anim === 'UPPERCUT') {
    rig.hips.position.y += ((0.82 + swingArc * 0.38) - rig.hips.position.y) * k;
    lerpRot(rig.body, -0.15 * swingArc, 0.4 * swingArc, 0);
    lerpRot(rig.torso, -0.22 * swingArc, -0.75 + swingArc * 1.65, 0);
    lerpRot(rig.rightArm.shoulder, -2.55 * swingArc, -0.1, 0.15);
    lerpRot(rig.rightArm.elbow, -0.8 + (1 - swingArc) * 0.6, 0, 0);
    lerpRot(rig.leftArm.shoulder, -0.7, 0.3, -0.45);
    lerpRot(rig.leftLeg.hip, -0.35, 0, 0);
    lerpRot(rig.rightLeg.hip, -0.45, 0, 0);
    return;
  }

  if (swing > 0 && anim === 'STOMP') {
    const drive = swing > 0.45 ? 1 : -1;
    rig.hips.position.y += ((0.94 + Math.sin(swing * Math.PI) * 0.28) - rig.hips.position.y) * k;
    lerpRot(rig.torso, 0.28, 0, 0);
    lerpRot(rig.rightLeg.hip, drive > 0 ? -0.15 : -1.55, 0, 0.08);
    lerpRot(rig.rightLeg.knee, drive > 0 ? 0.15 : 1.35, 0, 0);
    lerpRot(rig.leftArm.shoulder, -0.5, 0, -0.75);
    lerpRot(rig.rightArm.shoulder, -0.5, 0, 0.75);
    return;
  }

  if (swing > 0 && anim === 'SPEAR') {
    rig.hips.position.y += (0.72 - rig.hips.position.y) * k;
    lerpRot(rig.body, 1.25 * swingArc, 0, 0);
    lerpRot(rig.torso, 0.25, 0, 0);
    lerpRot(rig.leftArm.shoulder, -1.35, 0.4, -0.5);
    lerpRot(rig.rightArm.shoulder, -1.35, -0.4, 0.5);
    lerpRot(rig.leftLeg.hip, 0.65, 0, -0.15);
    lerpRot(rig.rightLeg.hip, 0.65, 0, 0.15);
    return;
  }

  if (swing > 0 && (anim === 'FINISHER' || anim === 'SUPLEX_SLAM')) {
    const leap = Math.sin(swing * Math.PI);
    rig.hips.position.y += ((0.94 + leap * (anim === 'FINISHER' ? 0.95 : 0.35)) - rig.hips.position.y) * k;
    const slamFwd = swing > 0.55 ? 0.95 : -0.35;
    lerpRot(rig.body, slamFwd * leap, 0, 0);
    lerpRot(rig.torso, slamFwd * 0.5, 0, 0);
    lerpRot(rig.leftArm.shoulder, swing > 0.55 ? -0.95 : -2.6, 0.15, -0.25);
    lerpRot(rig.rightArm.shoulder, swing > 0.55 ? -0.95 : -2.6, -0.15, 0.25);
    lerpRot(rig.leftLeg.hip, -0.75 * leap, 0, -0.2);
    lerpRot(rig.rightLeg.hip, -0.75 * leap, 0, 0.2);
    return;
  }

  rig.hips.position.y += ((0.94 - (pose.isBlocking ? 0.12 : 0)) - rig.hips.position.y) * k;
  const torsoTwist = swing > 0
    ? (pose.attackKind === 'HEAVY' ? -0.9 + swingArc * 1.9 : (pose.comboStep % 2 === 0 ? -0.55 * swingArc : 0.55 * swingArc))
    : Math.sin(phase) * 0.1 * move;

  lerpRot(rig.body, pose.stagger ? -0.28 : (pose.wasted ? -1.45 : 0), 0, 0);
  lerpRot(rig.torso, 0.14 + (pose.isBlocking ? 0.25 : 0), torsoTwist, 0);
  lerpRot(rig.head, -0.06, -torsoTwist * 0.5, 0);

  lerpRot(rig.leftLeg.hip, stride - (pose.isBlocking ? 0.22 : 0), 0, 0);
  lerpRot(rig.leftLeg.knee, Math.max(0, -stride * 1.1) + (pose.isBlocking ? 0.35 : 0), 0, 0);
  lerpRot(rig.rightLeg.hip, -stride - (pose.isBlocking ? 0.22 : 0), 0, 0);
  lerpRot(rig.rightLeg.knee, Math.max(0, stride * 1.1) + (pose.isBlocking ? 0.35 : 0), 0, 0);

  if (pose.isBlocking) {
    lerpRot(rig.leftArm.shoulder, -1.25, 0.45, -0.35);
    lerpRot(rig.leftArm.elbow, -1.55, 0, 0);
    lerpRot(rig.rightArm.shoulder, -1.25, -0.45, 0.35);
    lerpRot(rig.rightArm.elbow, -1.55, 0, 0);
  } else if (swing > 0 && (pose.weapon === 'SNOWBOARD' || anim === 'BOARD_SMASH')) {
    lerpRot(rig.leftArm.shoulder, -1.05, 0.35, -0.35);
    lerpRot(rig.rightArm.shoulder, -1.1, -0.35, 0.35);
    lerpRot(rig.leftArm.elbow, -0.4, 0, 0);
    lerpRot(rig.rightArm.elbow, -0.4, 0, 0);
    if (rig.handBoard) {
      rig.handBoard.rotation.set(0.25, -0.95 + swingArc * 2.4, Math.PI * 0.42);
    }
  } else if (swing > 0 && pose.weapon === 'SKI_POLE') {
    lerpRot(rig.rightArm.shoulder, -1.45 * swingArc - 0.3, -0.1, 0.15);
    lerpRot(rig.rightArm.elbow, -0.2, 0, 0);
    lerpRot(rig.leftArm.shoulder, -0.65, 0.25, -0.3);
    lerpRot(rig.leftArm.elbow, -1.05, 0, 0);
  } else if (swing > 0) {
    const useLeft = pose.comboStep === 1;
    if (useLeft) {
      lerpRot(rig.leftArm.shoulder, -1.55 * swingArc - 0.45, 0.18, -0.12);
      lerpRot(rig.leftArm.elbow, -0.15, 0, 0);
      lerpRot(rig.rightArm.shoulder, -0.85, -0.25, 0.32);
      lerpRot(rig.rightArm.elbow, -1.4, 0, 0);
    } else {
      lerpRot(rig.rightArm.shoulder, -1.65 * swingArc - 0.45, -0.22, 0.12);
      lerpRot(rig.rightArm.elbow, -0.15, 0, 0);
      lerpRot(rig.leftArm.shoulder, -0.85, 0.25, -0.32);
      lerpRot(rig.leftArm.elbow, -1.4, 0, 0);
    }
  } else {
    lerpRot(rig.leftArm.shoulder, -0.78 - stride * 0.45, 0.22, -0.26);
    lerpRot(rig.leftArm.elbow, -1.25, 0, 0);
    lerpRot(rig.rightArm.shoulder, -0.78 + stride * 0.45, -0.22, 0.26);
    lerpRot(rig.rightArm.elbow, -1.25, 0, 0);
    if (rig.handBoard) {
      rig.handBoard.rotation.set(0.2, -0.45, Math.PI * 0.45);
    }
  }
}
