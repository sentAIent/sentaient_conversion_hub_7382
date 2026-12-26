/**
 * High-Craft Non-Military Procedural 3D Characters (Robots, Automatons, Mythic & Celestial Species, AI Cores)
 * 1:1 Mirror of maya/src/lib/procedural-characters.ts
 * Zero military/combat aesthetics — luxury industrial porcelain, brass & glass, luminous spirits & crystals.
 */
import * as THREE from 'three';

export const PROCEDURAL_AVATAR_IDS = [
  'procedural://neural-orb',
  'procedural://quantum-chronos',
  'procedural://sovereign-monolith',
  'procedural://lumi-bot',
  'procedural://orion-automaton',
  'procedural://kitsune-spirit',
  'procedural://sylph-flora',
  'procedural://nova-celestial',
  'procedural://draco-hatchling',
];

const PROCEDURAL_ID_SET = new Set(PROCEDURAL_AVATAR_IDS);

export function isProceduralAvatarUrl(url) {
  return typeof url === 'string' && PROCEDURAL_ID_SET.has(url);
}

const EMOTION_COLORS = {
  happy: 0x38bdf8,
  joyful: 0x34d399,
  excited: 0x22d3ee,
  laughing: 0xfbbf24,
  love: 0xfb7185,
  affectionate: 0xf472b6,
  flirty: 0xe879f9,
  shy: 0xfda4af,
  sad: 0x60a5fa,
  empathetic: 0x2dd4bf,
  thinking: 0xf59e0b,
  curious: 0x38bdf8,
  surprised: 0xe879f9,
  angry: 0xf87171,
  calm: 0x67e8f9,
  neutral: 0x38bdf8,
};

function pbr(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: opts.roughness ?? 0.25,
    metalness: opts.metalness ?? 0.15,
    ...(opts.emissive !== undefined
      ? { emissive: new THREE.Color(opts.emissive), emissiveIntensity: opts.emissiveIntensity ?? 0.9 }
      : {}),
    ...(opts.transparent
      ? { transparent: true, opacity: opts.opacity ?? 0.78 }
      : {}),
    ...(opts.wireframe ? { wireframe: true } : {}),
    ...(opts.side !== undefined ? { side: opts.side } : {}),
  });
}

function addEmotionEyes(parent, eyeX, eyeY, eyeZ, rx, ry, colorHex, opts = {}) {
  const matL = pbr(colorHex, {
    emissive: colorHex,
    emissiveIntensity: opts.intensity ?? 2.0,
    roughness: 0.08,
    metalness: 0.1,
  });
  const matR = matL.clone();
  const eyeGeo = opts.capsule
    ? new THREE.CapsuleGeometry(rx, ry, 10, 18)
    : new THREE.SphereGeometry(rx, 24, 18);
  const s = opts.scale || [1, 1, 1];
  const blinkAxis = opts.blinkAxis || (opts.rotZ && Math.abs(Math.abs(opts.rotZ) - Math.PI / 2) < 0.35 ? 'x' : 'y');

  const left = new THREE.Mesh(eyeGeo, matL);
  left.name = 'proc_eye_L';
  left.position.set(eyeX, eyeY, eyeZ);
  left.scale.set(s[0], s[1], s[2]);
  if (opts.rotZ) left.rotation.z = opts.rotZ;
  if (opts.rotY) left.rotation.y = opts.rotY;
  left.userData.baseScale = [s[0], s[1], s[2]];
  left.userData.blinkAxis = blinkAxis;

  const right = new THREE.Mesh(eyeGeo, matR);
  right.name = 'proc_eye_R';
  right.position.set(-eyeX, eyeY, eyeZ);
  right.scale.set(s[0], s[1], s[2]);
  if (opts.rotZ) right.rotation.z = -opts.rotZ;
  if (opts.rotY) right.rotation.y = -opts.rotY;
  right.userData.baseScale = [s[0], s[1], s[2]];
  right.userData.blinkAxis = blinkAxis;

  parent.add(left, right);
  return { left, right };
}

function addVoiceEqMouth(parent, y, z, colorHex, count = 5, width = 0.12, curveDepth = 0.016) {
  const grp = new THREE.Group();
  grp.name = 'proc_mouth_eq';
  grp.position.set(0, y, z);
  const mat = pbr(colorHex, { emissive: colorHex, emissiveIntensity: 1.9, roughness: 0.12 });
  const bars = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    const baseH = 0.011 + (1 - Math.abs(t)) * 0.013;
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.0065, baseH, 8, 12), mat);
    bar.position.set(t * (width * 0.5), -t * t * 0.006, -t * t * curveDepth);
    bar.userData.baseH = baseH;
    grp.add(bar);
    bars.push(bar);
  }
  parent.add(grp);
  return { grp, bars };
}

function makeBustLathe(profile, mat, segments = 36, scaleX = 1.0, scaleZ = 0.78) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(scaleX, 1.0, scaleZ);
  return mesh;
}

function makeTaperedTube(controlPts, radiusStart, radiusEnd, mat, tubularSegs = 28, radialSegs = 12) {
  const curve = new THREE.CatmullRomCurve3(controlPts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const geo = new THREE.TubeGeometry(curve, tubularSegs, 1, radialSegs, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ringCount = tubularSegs + 1;
  const vertsPerRing = radialSegs + 1;
  for (let i = 0; i < ringCount; i++) {
    const t = i / tubularSegs;
    const r = radiusStart + (radiusEnd - radiusStart) * Math.pow(t, 0.85);
    curve.getPointAt(t, c);
    for (let j = 0; j < vertsPerRing; j++) {
      const idx = i * vertsPerRing + j;
      v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

function makeSculptedPetalGeo(width, length, thickness = 0.008) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(width * 0.72, length * 0.25, width * 0.62, length * 0.78, 0, length);
  s.bezierCurveTo(-width * 0.62, length * 0.78, -width * 0.72, length * 0.25, 0, 0);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.45,
    bevelSize: thickness * 0.4,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0, -thickness * 0.5);
  return geo;
}

function makeSculptedWingGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.08, 0.14, 0.28, 0.20);
  s.quadraticCurveTo(0.24, 0.07, 0.29, -0.02);
  s.quadraticCurveTo(0.18, -0.02, 0.14, -0.10);
  s.quadraticCurveTo(0.08, -0.06, 0.02, -0.11);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0, -0.006);
  return geo;
}

function buildNeuralOrb(options = {}) {
  const root = new THREE.Group();
  root.name = 'proc_neural_orb';
  const coreHex = options.coreColor || '#38bdf8';
  const lineHex = options.lineColor || '#22d3ee';

  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.14, 3),
    pbr(coreHex, { emissive: '#6366f1', emissiveIntensity: 1.2, roughness: 0.18, metalness: 0.82 })
  );
  const shell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.20, 2),
    pbr(lineHex, { emissive: lineHex, emissiveIntensity: 0.75, wireframe: true, transparent: true, opacity: 0.72 })
  );
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.25, 0.006, 16, 80),
    pbr(lineHex, { emissive: lineHex, emissiveIntensity: 1.4 })
  );
  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.30, 0.0045, 16, 80),
    pbr('#818cf8', { emissive: '#a855f7', emissiveIntensity: 1.15 })
  );
  ring2.rotation.set(Math.PI / 4, 0, 0);
  const ring3 = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.003, 12, 80),
    pbr('#34d399', { emissive: '#10b981', emissiveIntensity: 0.9 })
  );
  ring3.rotation.set(-Math.PI / 3, Math.PI / 6, 0);
  root.add(core, shell, ring1, ring2, ring3);
  return { group: root, refs: { kind: 'neural-orb', root, core, shell, rings: [ring1, ring2, ring3] } };
}

function buildChronosTesseract(options = {}) {
  const root = new THREE.Group();
  root.name = 'proc_quantum_chronos';
  const coreHex = options.coreColor || '#e879f9';
  const lineHex = options.lineColor || '#f59e0b';

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13, 0),
    pbr(coreHex, { emissive: lineHex, emissiveIntensity: 1.3, roughness: 0.16, metalness: 0.88 })
  );
  const outer = new THREE.Mesh(
    new THREE.BoxGeometry(0.29, 0.29, 0.29),
    pbr(lineHex, { emissive: '#a855f7', emissiveIntensity: 1.05, wireframe: true })
  );
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.0045, 14, 72),
    pbr('#fbbf24', { emissive: '#f59e0b', emissiveIntensity: 1.2 })
  );
  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.31, 0.0035, 14, 72),
    pbr('#a855f7', { emissive: '#d946ef', emissiveIntensity: 1.0 })
  );
  ring2.rotation.x = Math.PI / 2.2;
  root.add(core, outer, ring1, ring2);
  return { group: root, refs: { kind: 'quantum-chronos', root, core, shell: outer, rings: [ring1, ring2] } };
}

function buildSovereignMonolith(options = {}) {
  const root = new THREE.Group();
  root.name = 'proc_sovereign_monolith';
  const coreHex = options.coreColor || '#0f172a';
  const lineHex = options.lineColor || '#d4af37';

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.125, 0),
    pbr(coreHex, { emissive: lineHex, emissiveIntensity: 0.55, roughness: 0.12, metalness: 0.94 })
  );
  const shell = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.20, 0),
    pbr(lineHex, { emissive: lineHex, emissiveIntensity: 0.85, wireframe: true, transparent: true, opacity: 0.88 })
  );
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.0055, 16, 84),
    pbr('#e2c06d', { emissive: lineHex, emissiveIntensity: 1.15 })
  );
  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.004, 16, 84),
    pbr('#cbd5e1', { emissive: '#94a3b8', emissiveIntensity: 0.85 })
  );
  ring2.rotation.set(Math.PI / 4, 0, 0);
  root.add(core, shell, ring1, ring2);
  return { group: root, refs: { kind: 'sovereign-monolith', root, core, shell, rings: [ring1, ring2] } };
}

function buildLumiBot() {
  const root = new THREE.Group();
  root.name = 'proc_lumi_bot';

  const ceramic = pbr('#f8fafc', { roughness: 0.14, metalness: 0.08 });
  const slateTrim = pbr('#1e293b', { roughness: 0.25, metalness: 0.72 });
  const champagne = pbr('#d6c6a5', { roughness: 0.22, metalness: 0.85 });
  const visorMat = pbr('#040914', { emissive: '#0369a1', emissiveIntensity: 0.16, roughness: 0.05, metalness: 0.94 });
  const coreMat = pbr('#38bdf8', { emissive: '#22d3ee', emissiveIntensity: 1.85, roughness: 0.08 });
  const neckGlass = pbr('#38bdf8', { emissive: '#0ea5e9', emissiveIntensity: 0.65, roughness: 0.12, transparent: true, opacity: 0.78 });

  const head = new THREE.Group();
  head.position.set(0, 0.135, 0);

  // Smooth porcelain cranium
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.184, 40, 30), ceramic);
  skull.scale.set(1.09, 0.93, 0.96);
  head.add(skull);

  // Curved obsidian OLED visor seated flush on front face
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.175, 36, 28, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.27, Math.PI * 0.43),
    visorMat
  );
  visor.rotation.y = Math.PI / 2;
  visor.scale.set(1.05, 0.92, 1.02);
  visor.position.set(0, 0.002, 0.026);
  head.add(visor);

  // Expressive rounded glowing OLED eyes clearly proud of visor (surface z ≈ 0.199)
  const eyes = addEmotionEyes(head, 0.058, 0.026, 0.204, 0.017, 0.018, 0x67e8f9, {
    capsule: true,
    scale: [1.0, 1.0, 0.32],
    rotZ: Math.PI / 2 - 0.06,
    rotY: 0.18,
    blinkAxis: 'x',
    intensity: 2.35,
  });

  // 5-bar OLED voice equalizer mouth curving cleanly proud of visor
  const mouth = addVoiceEqMouth(head, -0.044, 0.205, 0x7dd3fc, 5, 0.088, 0.008);

  // Champagne side audio ear-pods & cyan pulse rings
  [-1, 1].forEach((side) => {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.036, 28), champagne);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(side * 0.198, 0.0, -0.01);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.038, 24), slateTrim);
    inner.rotation.z = Math.PI / 2;
    inner.position.set(side * 0.201, 0.0, -0.01);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.0045, 12, 28), coreMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * 0.221, 0.0, -0.01);
    head.add(pod, inner, ring);
  });

  // Floating luminous halo above crown
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.0055, 14, 56), coreMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.set(0, 0.225, -0.01);
  head.add(halo);

  // Seamless glowing neck column joining skull base to sculpted shoulder collar
  const neckCore = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.085, 24), neckGlass);
  neckCore.position.set(0, -0.032, -0.005);
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.013, 14, 36), champagne);
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.position.set(0, -0.068, -0.005);

  // Sculpted rounded porcelain torso bust (continuous lathe silhouette)
  const torso = new THREE.Group();
  torso.position.set(0, -0.22, 0);
  const body = makeBustLathe(
    [
      [0.001, -0.14],
      [0.095, -0.14],
      [0.142, -0.08],
      [0.155, 0.02],
      [0.14, 0.09],
      [0.105, 0.135],
      [0.056, 0.155],
      [0.001, 0.155],
    ],
    ceramic,
    36,
    1.12,
    0.86
  );
  const chestRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.006, 14, 32), champagne);
  chestRing.position.set(0, 0.025, 0.132);
  const chestCore = new THREE.Mesh(new THREE.CircleGeometry(0.038, 32), coreMat);
  chestCore.position.set(0, 0.025, 0.134);
  torso.add(body, chestRing, chestCore);

  // Sleek articulated floating companion hands with champagne wrist cuff
  const leftHand = new THREE.Group();
  leftHand.position.set(0.245, -0.18, 0.09);
  const lPalm = new THREE.Mesh(new THREE.SphereGeometry(0.042, 22, 18), ceramic);
  lPalm.scale.set(0.84, 1.24, 0.72);
  const lCuff = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 10, 22), champagne);
  lCuff.rotation.x = Math.PI / 2;
  lCuff.position.set(0, 0.04, 0);
  leftHand.add(lPalm, lCuff);

  const rightHand = leftHand.clone();
  rightHand.position.set(-0.245, -0.18, 0.09);

  root.add(head, neckCore, neckCollar, torso, leftHand, rightHand);
  return {
    group: root,
    refs: {
      kind: 'lumi-bot',
      root,
      head,
      torso,
      eyes,
      mouth,
      core: chestCore,
      rings: [halo],
      hands: [leftHand, rightHand],
    },
  };
}

function buildOrionAutomaton() {
  const root = new THREE.Group();
  root.name = 'proc_orion_automaton';

  const brass = pbr('#d4a14a', { roughness: 0.22, metalness: 0.92 });
  const obsidian = pbr('#111622', { roughness: 0.18, metalness: 0.76 });
  const darkSlate = pbr('#1e2536', { roughness: 0.26, metalness: 0.82 });
  const glass = pbr('#fef3c7', { roughness: 0.05, metalness: 0.12, transparent: true, opacity: 0.3 });
  const amber = pbr('#fbbf24', { emissive: '#f59e0b', emissiveIntensity: 1.9, roughness: 0.08 });

  // Continuous Art-Deco sculpted neck & contoured shoulder bust (zero gap)
  const torso = new THREE.Group();
  torso.position.set(0, -0.18, 0);
  const bust = makeBustLathe(
    [
      [0.001, -0.16],
      [0.185, -0.16],
      [0.215, -0.11],
      [0.19, -0.02],
      [0.145, 0.07],
      [0.09, 0.12],
      [0.056, 0.165],
      [0.052, 0.24],
      [0.001, 0.24],
    ],
    obsidian,
    36,
    1.18,
    0.76
  );
  torso.add(bust);

  // Stacked fluted brass gorget rings wrapping the neck base
  [0.11, 0.145, 0.18].forEach((ry, i) => {
    const r = 0.098 - i * 0.017;
    const gorget = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0085, 12, 36), brass);
    gorget.rotation.x = Math.PI / 2;
    gorget.scale.set(1.08, 0.86, 1.0);
    gorget.position.set(0, ry, 0);
    torso.add(gorget);
  });

  // Sculpted shoulder pauldrons hugging the torso cleanly
  [-1, 1].forEach((side) => {
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
      darkSlate
    );
    pauldron.scale.set(1.18, 0.72, 0.92);
    pauldron.position.set(side * 0.175, -0.015, 0);
    pauldron.rotation.z = -side * 0.52;
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.006, 10, 28, Math.PI), brass);
    trim.position.set(side * 0.18, -0.012, 0.05);
    trim.rotation.z = -side * 0.52;
    torso.add(pauldron, trim);
  });

  // Art-Deco chevron medallion on chest
  const chestFrame = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), brass);
  chestFrame.scale.set(1.0, 1.25, 0.4);
  chestFrame.position.set(0, -0.005, 0.138);
  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), amber);
  chestGem.scale.set(1.0, 1.25, 0.48);
  chestGem.position.set(0, -0.005, 0.146);
  torso.add(chestFrame, chestGem);

  // Sculpted head pivot anchored directly onto top of neck
  const head = new THREE.Group();
  head.position.set(0, 0.125, 0);

  // Rounded Deco mask/helmet (LatheGeometry with tapered chin & broad brow)
  const face = makeBustLathe(
    [
      [0.001, -0.105],
      [0.05, -0.10],
      [0.088, -0.06],
      [0.118, 0.0],
      [0.126, 0.065],
      [0.118, 0.098],
      [0.001, 0.102],
    ],
    obsidian,
    32,
    1.04,
    0.96
  );
  head.add(face);

  // Brass brow bezel cradling blown-glass astrolabe dome
  const crownBezel = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.009, 14, 42), brass);
  crownBezel.rotation.x = Math.PI / 2;
  crownBezel.scale.set(1.04, 0.96, 1.0);
  crownBezel.position.set(0, 0.092, 0);
  head.add(crownBezel);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.65),
    glass
  );
  dome.scale.set(1.03, 1.08, 0.95);
  dome.position.set(0, 0.085, 0);
  const astrolabe1 = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.0055, 12, 42), brass);
  astrolabe1.position.set(0, 0.145, 0);
  const astrolabe2 = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0045, 12, 42), amber);
  astrolabe2.position.set(0, 0.145, 0);
  astrolabe2.rotation.x = Math.PI / 3;
  const brainCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), amber);
  brainCore.position.set(0, 0.145, 0);
  head.add(dome, astrolabe1, astrolabe2, brainCore);

  // Concentric brass-framed amber optic eyes clearly proud of faceplate
  const eyes = addEmotionEyes(head, 0.048, 0.025, 0.121, 0.019, 0.019, 0xfbbf24, {
    intensity: 2.25,
  });
  [-1, 1].forEach((side) => {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.005, 12, 28), brass);
    bezel.position.set(side * 0.048, 0.025, 0.118);
    bezel.rotation.y = side * 0.25;
    head.add(bezel);
  });

  // Art-Deco amber vocalizer bars
  const mouth = addVoiceEqMouth(head, -0.045, 0.116, 0xf59e0b, 5, 0.086, 0.016);

  // Sculpted tapered brass acoustic ear fins
  [-1, 1].forEach((side) => {
    const finGeo = makeSculptedPetalGeo(0.045, 0.13, 0.012);
    const fin = new THREE.Mesh(finGeo, brass);
    fin.position.set(side * 0.122, -0.02, -0.01);
    fin.rotation.y = side * (Math.PI / 2 - 0.15);
    fin.rotation.x = -0.18;
    head.add(fin);
  });

  root.add(torso, head);
  return {
    group: root,
    refs: {
      kind: 'orion-automaton',
      root,
      head,
      torso,
      eyes,
      mouth,
      core: brainCore,
      rings: [astrolabe1, astrolabe2],
    },
  };
}

function buildKitsuneSpirit() {
  const root = new THREE.Group();
  root.name = 'proc_kitsune_spirit';

  const ivory = pbr('#fffaf2', { roughness: 0.26, metalness: 0.04 });
  const blush = pbr('#ffe4e6', { roughness: 0.34, metalness: 0.02 });
  const ink = pbr('#1e1b2e', { roughness: 0.22, metalness: 0.15 });
  const crimson = pbr('#e11d48', { emissive: '#9f1239', emissiveIntensity: 0.32, roughness: 0.32 });
  const gold = pbr('#f59e0b', { roughness: 0.2, metalness: 0.9 });
  const spiritPlume = pbr('#fff1f2', {
    emissive: '#fb7185',
    emissiveIntensity: 0.38,
    roughness: 0.34,
    transparent: true,
    opacity: 0.92,
  });

  // Continuous shrine kimono bust & slender tapering ivory neck (zero gap!)
  const torso = new THREE.Group();
  torso.position.set(0, -0.18, 0);
  const kimonoBust = makeBustLathe(
    [
      [0.001, -0.16],
      [0.175, -0.16],
      [0.182, -0.10],
      [0.162, 0.0],
      [0.125, 0.08],
      [0.068, 0.125],
      [0.048, 0.17],
      [0.044, 0.205],
      [0.001, 0.205],
    ],
    ivory,
    36,
    1.12,
    0.78
  );
  torso.add(kimonoBust);

  // Sculpted crimson kimono lapel wrap & gold trim sitting flush on chest
  const lapel = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.017, 14, 36, Math.PI * 1.15), crimson);
  lapel.rotation.set(Math.PI / 2 - 0.36, 0, -Math.PI * 0.08);
  lapel.position.set(0, 0.082, 0.025);
  torso.add(lapel);

  // Shrine pearl & gold bead collar hugging upper chest
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * 0.42 + (i / 6) * Math.PI * 0.84;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.016, 14, 14), i % 2 === 0 ? gold : crimson);
    pearl.position.set(Math.sin(a) * 0.118, 0.055 - Math.cos(a) * 0.012, Math.cos(a) * 0.102);
    torso.add(pearl);
  }

  // Flowing S-curved spirit tails sweeping gracefully behind shoulders
  const tails = [];
  [-1, 1].forEach((side) => {
    const tail = makeTaperedTube(
      [
        [side * 0.09, -0.22, -0.10],
        [side * 0.22, -0.14, -0.18],
        [side * 0.31, 0.0, -0.16],
        [side * 0.27, 0.18, -0.12],
      ],
      0.052,
      0.014,
      spiritPlume,
      26,
      14
    );
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 12), crimson);
    tip.scale.set(0.88, 1.45, 0.88);
    tip.position.set(side * 0.268, 0.185, -0.12);
    tip.rotation.z = side * 0.28;
    const tailGrp = new THREE.Group();
    tailGrp.add(tail, tip);
    root.add(tailGrp);
    tails.push(tailGrp);
  });

  // Sculpted fox head anchored cleanly onto top of slender neck
  const head = new THREE.Group();
  head.position.set(0, 0.125, 0);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.148, 36, 28), ivory);
  skull.scale.set(1.06, 0.96, 1.0);
  head.add(skull);

  // Soft cheek fluff lobes blending face into wide graceful silhouette
  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 14), blush);
    cheek.scale.set(1.25, 0.72, 0.76);
    cheek.position.set(side * 0.095, -0.036, 0.055);
    cheek.rotation.z = -side * 0.22;
    head.add(cheek);
  });

  // Smooth sculpted muzzle (capped so front never looks hollow) + delicate obsidian nose
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.068, 22, 18), ivory);
  snout.scale.set(0.96, 0.62, 1.38);
  snout.position.set(0, -0.036, 0.125);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.016, 14, 12), ink);
  nose.scale.set(1.18, 0.85, 0.92);
  nose.position.set(0, -0.026, 0.214);
  head.add(snout, nose);

  // Tall sculpted curved fox ears rooted DEEPLY inside the cranium (zero floating bottoms!)
  const ears = [];
  const earOuterGeo = makeSculptedPetalGeo(0.072, 0.22, 0.02);
  const earInnerGeo = makeSculptedPetalGeo(0.042, 0.15, 0.012);
  [-1, 1].forEach((side) => {
    const earGrp = new THREE.Group();
    earGrp.position.set(side * 0.082, 0.065, -0.015);
    earGrp.rotation.set(-0.08, side * 0.22, -side * 0.26);
    const outer = new THREE.Mesh(earOuterGeo, ivory);
    const inner = new THREE.Mesh(earInnerGeo, crimson);
    inner.position.set(0, 0.032, 0.014);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), gold);
    tip.position.set(0, 0.215, 0);
    earGrp.add(outer, inner, tip);
    head.add(earGrp);
    ears.push(earGrp);
  });

  // Ink eyeliner frames + luminous almond amber eyes
  [-1, 1].forEach((side) => {
    const lash = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.03, 8, 12), ink);
    lash.scale.set(1.0, 1.0, 0.22);
    lash.rotation.set(0, side * 0.26, -side * (Math.PI / 2 - 0.18));
    lash.position.set(side * 0.056, 0.018, 0.136);
    head.add(lash);
  });
  const eyes = addEmotionEyes(head, 0.056, 0.016, 0.141, 0.014, 0.022, 0xfbbf24, {
    capsule: true,
    scale: [1.0, 1.0, 0.3],
    rotZ: Math.PI / 2 - 0.18,
    rotY: 0.26,
    blinkAxis: 'x',
    intensity: 2.25,
  });

  // Forehead shrine diamond jewel & sweeping gold whiskers
  const gemMark = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 0), crimson);
  gemMark.scale.set(0.85, 1.25, 0.5);
  gemMark.position.set(0, 0.072, 0.136);
  head.add(gemMark);

  [-1, 1].forEach((side) => {
    [0.012, -0.014].forEach((wy) => {
      const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0008, 0.095, 6), gold);
      whisker.rotation.z = side * (Math.PI / 2 + wy * 4.5);
      whisker.position.set(side * 0.112, -0.032 + wy, 0.115);
      head.add(whisker);
    });
  });

  const mouth = addVoiceEqMouth(head, -0.072, 0.142, 0xfda4af, 3, 0.056, 0.01);

  root.add(torso, head);
  return {
    group: root,
    refs: {
      kind: 'kitsune-spirit',
      root,
      head,
      torso,
      eyes,
      mouth,
      ears,
      tails,
      core: gemMark,
    },
  };
}

function buildSylphFlora() {
  const root = new THREE.Group();
  root.name = 'proc_sylph_flora';

  const jadeSkin = pbr('#d1fae5', { roughness: 0.26, metalness: 0.06 });
  const leafDark = pbr('#047857', { roughness: 0.34, metalness: 0.12 });
  const petalMat = pbr('#10b981', {
    emissive: '#059669',
    emissiveIntensity: 0.36,
    roughness: 0.28,
    side: THREE.DoubleSide,
  });
  const lotusMat = pbr('#f9a8d4', {
    emissive: '#db2777',
    emissiveIntensity: 0.34,
    roughness: 0.28,
    side: THREE.DoubleSide,
  });
  const ink = pbr('#064e3b', { roughness: 0.25, metalness: 0.1 });
  const seedMat = pbr('#6ee7b7', { emissive: '#34d399', emissiveIntensity: 1.8, roughness: 0.08 });

  // Continuous jade botanical neck & layered leaf-mantle bust (zero gap)
  const torso = new THREE.Group();
  torso.position.set(0, -0.18, 0);
  const bust = makeBustLathe(
    [
      [0.001, -0.16],
      [0.165, -0.16],
      [0.175, -0.09],
      [0.152, 0.0],
      [0.118, 0.078],
      [0.062, 0.125],
      [0.044, 0.17],
      [0.042, 0.25],
      [0.001, 0.25],
    ],
    jadeSkin,
    36,
    1.1,
    0.76
  );
  torso.add(bust);

  // Draped botanical collar petals wrapping the shoulders
  const collarPetalGeo = makeSculptedPetalGeo(0.08, 0.145, 0.008);
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * 0.72 + (i / 5) * Math.PI * 1.44;
    const leaf = new THREE.Mesh(collarPetalGeo, i % 2 === 0 ? leafDark : petalMat);
    leaf.position.set(Math.sin(a) * 0.11, 0.065, Math.cos(a) * 0.092);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = a;
    leaf.rotation.x = 2.15;
    torso.add(leaf);
  }

  const heartSeed = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), seedMat);
  heartSeed.scale.set(0.9, 1.35, 0.65);
  heartSeed.position.set(0, 0.025, 0.125);
  torso.add(heartSeed);

  // Sculpted oval botanical face anchored seamlessly onto neck
  const head = new THREE.Group();
  head.position.set(0, 0.13, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.145, 36, 28), jadeSkin);
  skull.scale.set(0.95, 1.08, 0.96);
  head.add(skull);

  // Soft forest-ink eye frames + serene glowing teal eyes
  [-1, 1].forEach((side) => {
    const frame = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.026, 8, 12), ink);
    frame.scale.set(1.0, 1.0, 0.22);
    frame.rotation.set(0, side * 0.22, 0);
    frame.position.set(side * 0.052, 0.018, 0.131);
    head.add(frame);
  });
  const eyes = addEmotionEyes(head, 0.052, 0.018, 0.135, 0.015, 0.022, 0x5eead4, {
    capsule: true,
    scale: [1.0, 1.0, 0.3],
    rotY: 0.22,
    intensity: 2.15,
  });
  const mouth = addVoiceEqMouth(head, -0.048, 0.134, 0x6ee7b7, 3, 0.058, 0.01);

  // Graceful sculpted lotus-petal crown anchored flush into upper skull
  const petals = [];
  const crownGeo = makeSculptedPetalGeo(0.068, 0.145, 0.01);
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const petal = new THREE.Mesh(crownGeo, i % 2 === 0 ? lotusMat : petalMat);
    petal.position.set(Math.sin(ang) * 0.095, 0.085, Math.cos(ang) * 0.092);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = ang;
    petal.rotation.x = 0.58;
    head.add(petal);
    petals.push(petal);
  }

  // Orbiting golden firefly motes
  const motesGrp = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const mote = new THREE.Mesh(
      new THREE.SphereGeometry(0.01, 10, 10),
      pbr('#fef08a', { emissive: '#fde047', emissiveIntensity: 2.2 })
    );
    mote.position.set(Math.cos(a) * 0.27, -0.01 + Math.sin(a * 2) * 0.12, Math.sin(a) * 0.23);
    motesGrp.add(mote);
  }

  root.add(torso, head, motesGrp);
  return {
    group: root,
    refs: {
      kind: 'sylph-flora',
      root,
      head,
      torso,
      eyes,
      mouth,
      petals,
      core: heartSeed,
      motes: motesGrp,
    },
  };
}

function buildNovaCelestial() {
  const root = new THREE.Group();
  root.name = 'proc_nova_celestial';

  const astral = pbr('#1e1b4b', {
    emissive: '#312e81',
    emissiveIntensity: 0.48,
    roughness: 0.1,
    metalness: 0.42,
    transparent: true,
    opacity: 0.94,
  });
  const mantleMat = pbr('#0f172a', { emissive: '#1e1b4b', emissiveIntensity: 0.35, roughness: 0.22, metalness: 0.65 });
  const starGold = pbr('#fde68a', { emissive: '#f59e0b', emissiveIntensity: 1.5, roughness: 0.14, metalness: 0.92 });
  const nebula = pbr('#c084fc', { emissive: '#a855f7', emissiveIntensity: 1.9, roughness: 0.08 });

  // Sculpted cosmic mantle & slender astral neck (zero inverted cone / zero gap!)
  const torso = new THREE.Group();
  torso.position.set(0, -0.18, 0);
  const chest = makeBustLathe(
    [
      [0.001, -0.16],
      [0.18, -0.16],
      [0.195, -0.09],
      [0.175, 0.0],
      [0.132, 0.082],
      [0.068, 0.125],
      [0.048, 0.17],
      [0.044, 0.205],
      [0.001, 0.205],
    ],
    mantleMat,
    36,
    1.15,
    0.76
  );
  const shoulderArc = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.008, 12, 40), starGold);
  shoulderArc.rotation.x = Math.PI / 2 - 0.15;
  shoulderArc.scale.set(1.12, 0.82, 1.0);
  shoulderArc.position.set(0, 0.06, 0.0);
  const chestStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), starGold);
  chestStar.scale.set(0.95, 1.35, 0.55);
  chestStar.position.set(0, 0.015, 0.135);
  torso.add(chest, shoulderArc, chestStar);

  // Translucent astral head housing luminous nebula star core
  const head = new THREE.Group();
  head.position.set(0, 0.135, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 36, 28), astral);
  skull.scale.set(0.96, 1.06, 0.96);
  const innerStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), nebula);
  head.add(skull, innerStar);

  const eyes = addEmotionEyes(head, 0.052, 0.018, 0.145, 0.016, 0.02, 0xfef08a, {
    capsule: true,
    scale: [1.0, 1.0, 0.32],
    rotY: 0.22,
    intensity: 2.5,
  });
  const mouth = addVoiceEqMouth(head, -0.048, 0.141, 0xc4b5fd, 5, 0.09, 0.014);

  // Twin graceful orbiting crescent astrolabe halos
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.0055, 14, 72, Math.PI * 1.45), starGold);
  ring1.rotation.z = 0.45;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.272, 0.0042, 14, 72, Math.PI * 1.2), nebula);
  ring2.rotation.set(Math.PI / 3, 0.25, -0.5);
  head.add(ring1, ring2);

  root.add(torso, head);
  return {
    group: root,
    refs: {
      kind: 'nova-celestial',
      root,
      head,
      torso,
      eyes,
      mouth,
      core: innerStar,
      rings: [ring1, ring2],
    },
  };
}

function buildDracoHatchling() {
  const root = new THREE.Group();
  root.name = 'proc_draco_hatchling';

  const sapphire = pbr('#0369a1', { roughness: 0.22, metalness: 0.58 });
  const teal = pbr('#2dd4bf', { emissive: '#0d9488', emissiveIntensity: 0.34, roughness: 0.24, metalness: 0.45 });
  const pearl = pbr('#fef3c7', { roughness: 0.22, metalness: 0.28 });
  const ink = pbr('#0c1f35', { roughness: 0.18, metalness: 0.2 });
  const crystalWing = pbr('#38bdf8', {
    emissive: '#0ea5e9',
    emissiveIntensity: 0.5,
    roughness: 0.12,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });

  // Continuous sinuous sapphire neck & sculpted pearl-plated chest (zero gap!)
  const torso = new THREE.Group();
  torso.position.set(0, -0.18, -0.01);
  const neckBust = makeBustLathe(
    [
      [0.001, -0.16],
      [0.168, -0.16],
      [0.176, -0.08],
      [0.15, 0.01],
      [0.112, 0.09],
      [0.072, 0.14],
      [0.064, 0.22],
      [0.056, 0.26],
      [0.001, 0.26],
    ],
    sapphire,
    36,
    1.1,
    0.85
  );
  torso.add(neckBust);

  // Overlapping pearl chest scale ridges
  [0.07, 0.02, -0.035, -0.09].forEach((py, i) => {
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058 + i * 0.012, 0.066 + i * 0.012, 0.038, 16, 1, false, -Math.PI * 0.34, Math.PI * 0.68),
      pearl
    );
    plate.position.set(0, py, 0.048 + i * 0.015);
    torso.add(plate);
  });
  const throatCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.036, 0),
    pbr('#67e8f9', { emissive: '#f59e0b', emissiveIntensity: 1.1 })
  );
  throatCrystal.scale.set(0.9, 1.3, 0.6);
  throatCrystal.position.set(0, 0.03, 0.128);
  torso.add(throatCrystal);

  // Sculpted crystalline scalloped wings anchored cleanly to upper back
  const wings = [];
  const wingGeo = makeSculptedWingGeo();
  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(wingGeo, crystalWing);
    wing.position.set(side * 0.09, -0.05, -0.09);
    wing.rotation.y = side === 1 ? -0.35 : Math.PI + 0.35;
    wing.rotation.z = side * 0.18;
    root.add(wing);
    wings.push(wing);
  });

  // Friendly sculpted dragon head anchored flush onto top of neck
  const head = new THREE.Group();
  head.position.set(0, 0.125, 0.015);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 32, 24), sapphire);
  skull.scale.set(1.06, 0.94, 1.08);
  head.add(skull);

  // Sculpted rounded dragon snout (capped so front never looks hollow) with subtle nostrils
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.072, 24, 18), teal);
  snout.scale.set(1.1, 0.68, 1.32);
  snout.position.set(0, -0.028, 0.122);
  head.add(snout);
  [-1, 1].forEach((side) => {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 10), ink);
    nostril.position.set(side * 0.024, -0.014, 0.214);
    head.add(nostril);
  });

  // Gracefully swept-back curved pearl horns rooted into brow ridges
  [-1, 1].forEach((side) => {
    const horn = makeTaperedTube(
      [
        [side * 0.068, 0.075, -0.01],
        [side * 0.105, 0.155, -0.065],
        [side * 0.118, 0.215, -0.145],
      ],
      0.026,
      0.005,
      pearl,
      18,
      12
    );
    head.add(horn);
  });

  // Cheek-crest crystal fins framing the jaw
  [-1, 1].forEach((side) => {
    const finGeo = makeSculptedPetalGeo(0.042, 0.11, 0.012);
    const fin = new THREE.Mesh(finGeo, crystalWing);
    fin.position.set(side * 0.118, -0.025, -0.01);
    fin.rotation.set(-0.55, side * 1.15, -side * 0.75);
    head.add(fin);
  });

  // Expressive golden-amber eyes with dark framing pupils
  [-1, 1].forEach((side) => {
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 12), ink);
    pupil.position.set(side * 0.072, 0.024, 0.146);
    head.add(pupil);
  });
  const eyes = addEmotionEyes(head, 0.068, 0.024, 0.128, 0.025, 0.025, 0xfde047, { intensity: 2.1 });
  const mouth = addVoiceEqMouth(head, -0.072, 0.185, 0x5eead4, 3, 0.064, 0.012);

  root.add(torso, head);
  return {
    group: root,
    refs: {
      kind: 'draco-hatchling',
      root,
      head,
      torso,
      eyes,
      mouth,
      wings,
      core: throatCrystal,
    },
  };
}

export function buildProceduralCharacter(url, options = {}) {
  switch (url) {
    case 'procedural://quantum-chronos':
      return buildChronosTesseract(options);
    case 'procedural://sovereign-monolith':
      return buildSovereignMonolith(options);
    case 'procedural://lumi-bot':
      return buildLumiBot();
    case 'procedural://orion-automaton':
      return buildOrionAutomaton();
    case 'procedural://kitsune-spirit':
      return buildKitsuneSpirit();
    case 'procedural://sylph-flora':
      return buildSylphFlora();
    case 'procedural://nova-celestial':
      return buildNovaCelestial();
    case 'procedural://draco-hatchling':
      return buildDracoHatchling();
    case 'procedural://neural-orb':
    default:
      return buildNeuralOrb(options);
  }
}

export function disposeProceduralCharacter(group) {
  if (!group?.traverse) return;
  group.traverse((child) => {
    child.geometry?.dispose?.();
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => m?.dispose?.());
    }
  });
}

export function updateProceduralCharacterFrame(refs, state = {}) {
  if (!refs) return;
  const t = Number.isFinite(state.time) ? state.time : 0;
  const isSpeaking = Boolean(state.isSpeaking);
  const energy = Number.isFinite(state.energy)
    ? THREE.MathUtils.clamp(state.energy, 0, 1.2)
    : isSpeaking
    ? 0.4 + Math.abs(Math.sin(t * 9.5)) * 0.45
    : 0.08;
  const emotion = String(state.emotion || 'neutral').toLowerCase();
  const blinkVal = Number.isFinite(state.blinkVal) ? THREE.MathUtils.clamp(state.blinkVal, 0, 1) : 0;
  const gazeX = Number.isFinite(state.gazeX) ? THREE.MathUtils.clamp(state.gazeX, -1, 1) : 0;
  const gazeY = Number.isFinite(state.gazeY) ? THREE.MathUtils.clamp(state.gazeY, -1, 1) : 0;

  if (refs.root) {
    refs.root.position.y = Math.sin(t * 1.65) * 0.022;
  }

  if (refs.head) {
    refs.head.rotation.y = gazeX * 0.22 + (isSpeaking ? Math.sin(t * 2.1) * 0.06 : Math.sin(t * 0.6) * 0.04);
    refs.head.rotation.x = -gazeY * 0.14 + (isSpeaking ? Math.sin(t * 3.8) * 0.045 : Math.sin(t * 1.1) * 0.02);
    refs.head.rotation.z =
      emotion === 'curious' || emotion === 'thinking'
        ? 0.11
        : Math.sin(t * 0.9) * 0.025;
  }

  if (refs.core) {
    refs.core.scale.setScalar(1 + energy * 0.22);
    if (refs.kind === 'neural-orb' || refs.kind === 'quantum-chronos' || refs.kind === 'sovereign-monolith' || refs.kind === 'nova-celestial' || refs.kind === 'orion-automaton') {
      refs.core.rotation.y = t * (0.65 + energy * 0.7);
      refs.core.rotation.x = t * 0.35;
    }
  }

  if (refs.shell) {
    refs.shell.rotation.x = -t * 0.32;
    refs.shell.rotation.y = t * (0.48 + energy * 0.35);
    refs.shell.scale.setScalar(1 + energy * 0.10);
  }

  if (Array.isArray(refs.rings)) {
    refs.rings.forEach((ring, i) => {
      const dir = i % 2 === 0 ? 1 : -1;
      ring.rotation.z = t * dir * (0.55 + i * 0.22 + energy * 0.45);
      ring.rotation.y = t * -dir * 0.28;
    });
  }

  if (refs.eyes?.left && refs.eyes?.right) {
    const isJoy = emotion === 'happy' || emotion === 'joyful' || emotion === 'laughing' || emotion === 'excited';
    const isSurprised = emotion === 'surprised';
    const openScale = 1 - blinkVal * 0.88;
    const mod = isJoy ? 0.68 : isSurprised ? 1.24 : 1.0;
    [refs.eyes.left, refs.eyes.right].forEach((eye) => {
      const base = eye.userData?.baseScale || [1, 1, 1];
      if (eye.userData?.blinkAxis === 'x') {
        eye.scale.x = base[0] * mod * openScale;
      } else {
        eye.scale.y = base[1] * mod * openScale;
      }
    });

    const targetHex = EMOTION_COLORS[emotion];
    if (targetHex !== undefined && refs.kind === 'lumi-bot') {
      const targetColor = new THREE.Color(targetHex);
      if (refs.eyes.left.material?.emissive) refs.eyes.left.material.emissive.lerp(targetColor, 0.12);
      if (refs.eyes.right.material?.emissive) refs.eyes.right.material.emissive.lerp(targetColor, 0.12);
      if (refs.eyes.left.material?.color) refs.eyes.left.material.color.lerp(targetColor, 0.12);
      if (refs.eyes.right.material?.color) refs.eyes.right.material.color.lerp(targetColor, 0.12);
    }
  }

  if (refs.mouth?.bars) {
    refs.mouth.bars.forEach((bar, i) => {
      const phase = t * 14 + i * 1.1;
      const amp = isSpeaking ? 0.85 + Math.abs(Math.sin(phase)) * (1.2 + energy * 1.8) : 0.72 + Math.sin(t * 2 + i) * 0.08;
      bar.scale.y = amp;
    });
  }

  if (Array.isArray(refs.hands)) {
    refs.hands.forEach((hand, i) => {
      const s = i === 0 ? 1 : -1;
      hand.position.y = -0.18 + Math.sin(t * (isSpeaking ? 4.2 : 1.7) + i * 1.3) * (isSpeaking ? 0.045 : 0.015);
      hand.position.z = 0.09 + (isSpeaking ? Math.sin(t * 3.1 + i) * 0.028 : 0);
      hand.position.x = s * (0.245 + (isSpeaking ? 0.025 : 0));
    });
  }

  if (Array.isArray(refs.ears)) {
    refs.ears.forEach((ear, i) => {
      const s = i === 0 ? 1 : -1;
      ear.rotation.z = -s * (0.26 + (isSpeaking ? Math.sin(t * 5.2 + i) * 0.07 : Math.sin(t * 1.5 + i) * 0.025));
    });
  }

  if (Array.isArray(refs.tails)) {
    refs.tails.forEach((tail, i) => {
      const s = i === 0 ? 1 : -1;
      tail.rotation.z = s * Math.sin(t * 2.0 + i * 1.2) * 0.06;
    });
  }

  if (Array.isArray(refs.petals)) {
    refs.petals.forEach((petal, i) => {
      petal.rotation.x = 0.58 - energy * 0.1 + Math.sin(t * 2.0 + i) * 0.04;
    });
  }

  if (refs.motes) {
    refs.motes.rotation.y = t * 0.55;
  }

  if (Array.isArray(refs.wings)) {
    refs.wings.forEach((wing, i) => {
      const s = i === 0 ? 1 : -1;
      wing.rotation.z = s * (0.18 + Math.sin(t * (isSpeaking ? 5.6 : 2.1)) * (isSpeaking ? 0.12 : 0.045));
    });
  }
}
