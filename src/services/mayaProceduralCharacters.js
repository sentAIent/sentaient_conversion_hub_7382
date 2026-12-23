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
    ? new THREE.CapsuleGeometry(rx, ry, 8, 16)
    : new THREE.SphereGeometry(rx, 20, 16);
  const left = new THREE.Mesh(eyeGeo, matL);
  left.name = 'proc_eye_L';
  left.position.set(eyeX, eyeY, eyeZ);
  if (opts.scale) left.scale.set(...opts.scale);
  if (opts.rotZ) left.rotation.z = opts.rotZ;

  const right = new THREE.Mesh(eyeGeo, matR);
  right.name = 'proc_eye_R';
  right.position.set(-eyeX, eyeY, eyeZ);
  if (opts.scale) right.scale.set(...opts.scale);
  if (opts.rotZ) right.rotation.z = -opts.rotZ;

  parent.add(left, right);
  return { left, right };
}

function addVoiceEqMouth(parent, y, z, colorHex, count = 5, width = 0.14) {
  const grp = new THREE.Group();
  grp.name = 'proc_mouth_eq';
  grp.position.set(0, y, z);
  const mat = pbr(colorHex, { emissive: colorHex, emissiveIntensity: 1.9, roughness: 0.12 });
  const bars = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    const baseH = 0.016 + (1 - Math.abs(t)) * 0.018;
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, baseH, 6, 10), mat);
    bar.position.set(t * (width * 0.5), -Math.abs(t) * 0.008, -Math.abs(t) * 0.012);
    bar.userData.baseH = baseH;
    grp.add(bar);
    bars.push(bar);
  }
  parent.add(grp);
  return { grp, bars };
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

  const ceramic = pbr('#f8fafc', { roughness: 0.16, metalness: 0.08 });
  const champagne = pbr('#d6c6a5', { roughness: 0.24, metalness: 0.82 });
  const visorMat = pbr('#070f1f', { emissive: '#0284c7', emissiveIntensity: 0.18, roughness: 0.06, metalness: 0.92 });
  const coreMat = pbr('#38bdf8', { emissive: '#22d3ee', emissiveIntensity: 1.7, roughness: 0.1 });

  // Head pivot
  const head = new THREE.Group();
  head.position.set(0, 0.14, 0);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.185, 36, 28), ceramic);
  skull.scale.set(1.08, 0.92, 0.96);
  head.add(skull);

  // Curved obsidian OLED visor faceplate
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.172, 32, 24, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.26, Math.PI * 0.44),
    visorMat
  );
  visor.rotation.y = Math.PI / 2;
  visor.scale.set(1.06, 0.92, 1.02);
  visor.position.set(0, 0.004, 0.024);
  head.add(visor);

  // Expressive glowing OLED eyes + 5-bar voice equalizer mouth
  const eyes = addEmotionEyes(head, 0.062, 0.028, 0.184, 0.022, 0.028, 0x38bdf8, {
    capsule: true,
    scale: [1, 1, 0.35],
    intensity: 2.3,
  });
  const mouth = addVoiceEqMouth(head, -0.042, 0.174, 0x67e8f9, 5, 0.11);

  // Champagne side ear-pods & studio halo
  [-1, 1].forEach((side) => {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.032, 24), champagne);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(side * 0.20, 0.0, -0.01);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.005, 10, 24), coreMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * 0.217, 0.0, -0.01);
    head.add(pod, ring);
  });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.006, 12, 48), coreMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.set(0, 0.225, -0.01);
  head.add(halo);

  // Neck collar & hovering rounded porcelain torso
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 14, 32), champagne);
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.position.set(0, -0.045, 0);

  const torso = new THREE.Group();
  torso.position.set(0, -0.22, 0);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.12, 16, 28), ceramic);
  body.scale.set(1.12, 1.0, 0.85);
  const chestCore = new THREE.Mesh(new THREE.CircleGeometry(0.042, 28), coreMat);
  chestCore.position.set(0, 0.03, 0.122);
  const chestTrim = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.006, 12, 28), champagne);
  chestTrim.position.set(0, 0.03, 0.12);
  torso.add(body, chestCore, chestTrim);

  // Floating ceramic companion hands
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 20, 16), ceramic);
  leftHand.scale.set(0.85, 1.25, 0.72);
  leftHand.position.set(0.24, -0.18, 0.09);
  const rightHand = leftHand.clone();
  rightHand.position.set(-0.24, -0.18, 0.09);

  root.add(head, neckCollar, torso, leftHand, rightHand);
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

  const brass = pbr('#d4a14a', { roughness: 0.24, metalness: 0.9 });
  const obsidian = pbr('#141923', { roughness: 0.2, metalness: 0.72 });
  const glass = pbr('#fef3c7', { roughness: 0.06, metalness: 0.12, transparent: true, opacity: 0.34 });
  const amber = pbr('#fbbf24', { emissive: '#f59e0b', emissiveIntensity: 1.8, roughness: 0.1 });

  const head = new THREE.Group();
  head.position.set(0, 0.13, 0);

  // Faceplate & jaw sculpt
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.095, 0.19, 24), obsidian);
  face.scale.set(1.04, 1.0, 0.92);
  head.add(face);

  // Blown-glass cranial dome housing rotating golden astrolabe core
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.145, 28, 22), glass);
  dome.position.set(0, 0.10, -0.01);
  const astrolabe1 = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.006, 12, 42), brass);
  astrolabe1.position.set(0, 0.12, -0.01);
  const astrolabe2 = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.005, 12, 42), amber);
  astrolabe2.position.set(0, 0.12, -0.01);
  astrolabe2.rotation.x = Math.PI / 3;
  const brainCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), amber);
  brainCore.position.set(0, 0.12, -0.01);
  head.add(dome, astrolabe1, astrolabe2, brainCore);

  // Concentric brass iris eyes
  const eyes = addEmotionEyes(head, 0.052, 0.02, 0.115, 0.021, 0.021, 0xfbbf24, { intensity: 2.1 });
  [-1, 1].forEach((side) => {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.005, 10, 24), brass);
    bezel.position.set(side * 0.052, 0.02, 0.112);
    head.add(bezel);
  });

  // Art-Deco brass resonator mouth bars
  const mouth = addVoiceEqMouth(head, -0.048, 0.102, 0xf59e0b, 5, 0.095);

  // Side Deco fins
  [-1, 1].forEach((side) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.14, 0.065), brass);
    fin.position.set(side * 0.142, 0.02, -0.01);
    fin.rotation.z = -side * 0.18;
    head.add(fin);
  });

  // Ornate Art-Deco collar & shoulders
  const torso = new THREE.Group();
  torso.position.set(0, -0.18, 0);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.19, 0.16, 12), obsidian);
  collar.scale.set(1.25, 1.0, 0.72);
  const shoulderArc = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.012, 12, 36, Math.PI), brass);
  shoulderArc.position.set(0, -0.02, 0);
  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), amber);
  chestGem.position.set(0, 0.01, 0.125);
  torso.add(collar, shoulderArc, chestGem);

  root.add(head, torso);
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

  const ivory = pbr('#fffaf0', { roughness: 0.28, metalness: 0.05 });
  const crimson = pbr('#e11d48', { emissive: '#be123c', emissiveIntensity: 0.45, roughness: 0.35 });
  const gold = pbr('#f59e0b', { roughness: 0.2, metalness: 0.9 });

  const head = new THREE.Group();
  head.position.set(0, 0.12, 0);

  // Sculpted fox cranium & sleek snout
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.155, 28, 24), ivory);
  skull.scale.set(1.06, 0.94, 1.0);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.15, 18), ivory);
  snout.rotation.x = Math.PI / 2 + 0.08;
  snout.scale.set(1.05, 1.0, 0.68);
  snout.position.set(0, -0.036, 0.135);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 12), pbr('#1e1b2e', { roughness: 0.2 }));
  nose.position.set(0, -0.042, 0.205);
  head.add(skull, snout, nose);

  // Expressive articulated tall fox ears
  const ears = [];
  [-1, 1].forEach((side) => {
    const earGrp = new THREE.Group();
    earGrp.position.set(side * 0.105, 0.11, -0.01);
    earGrp.rotation.z = -side * 0.24;
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.21, 14), ivory);
    outer.position.set(0, 0.095, 0);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.14, 12), crimson);
    inner.position.set(0, 0.082, 0.024);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.055, 10), gold);
    tip.position.set(0, 0.185, 0);
    earGrp.add(outer, inner, tip);
    head.add(earGrp);
    ears.push(earGrp);
  });

  // Crimson temple markings & luminous almond amber eyes
  const eyes = addEmotionEyes(head, 0.058, 0.014, 0.142, 0.019, 0.024, 0xfbbf24, {
    capsule: true,
    scale: [1.0, 1.0, 0.35],
    rotZ: Math.PI / 2 - 0.18,
    intensity: 2.2,
  });
  const gemMark = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), crimson);
  gemMark.position.set(0, 0.078, 0.145);
  head.add(gemMark);

  // Radiant light whiskers
  [-1, 1].forEach((side) => {
    [0.01, -0.015].forEach((wy) => {
      const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.001, 0.11, 6), gold);
      whisker.rotation.z = side * (Math.PI / 2 + wy * 5);
      whisker.position.set(side * 0.115, -0.035 + wy, 0.12);
      head.add(whisker);
    });
  });

  const mouth = addVoiceEqMouth(head, -0.075, 0.135, 0xfda4af, 3, 0.068);

  // Shrine pearl collar & soft bust
  const torso = new THREE.Group();
  torso.position.set(0, -0.17, 0);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.155, 0.22, 20), ivory);
  chest.scale.set(1.12, 1.0, 0.8);
  torso.add(chest);
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * 0.45 + (i / 6) * Math.PI * 0.9;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 12), i % 2 === 0 ? gold : crimson);
    pearl.position.set(Math.sin(a) * 0.11, 0.08, Math.cos(a) * 0.095);
    torso.add(pearl);
  }

  // Twin ethereal spirit tail plumes swaying behind shoulders
  const tails = [];
  [-1, 1].forEach((side) => {
    const tail = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.052, 0.26, 10, 18),
      pbr('#fff1f2', { emissive: '#fb7185', emissiveIntensity: 0.45, roughness: 0.35, transparent: true, opacity: 0.86 })
    );
    tail.position.set(side * 0.19, -0.04, -0.16);
    tail.rotation.z = -side * 0.38;
    tail.rotation.x = 0.2;
    root.add(tail);
    tails.push(tail);
  });

  root.add(head, torso);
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

  const jadeSkin = pbr('#d1fae5', { roughness: 0.3, metalness: 0.08 });
  const petalMat = pbr('#10b981', {
    emissive: '#059669',
    emissiveIntensity: 0.45,
    roughness: 0.32,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });
  const lotusMat = pbr('#f9a8d4', {
    emissive: '#ec4899',
    emissiveIntensity: 0.4,
    roughness: 0.32,
    transparent: true,
    opacity: 0.82,
  });
  const seedMat = pbr('#6ee7b7', { emissive: '#34d399', emissiveIntensity: 1.7, roughness: 0.1 });

  const head = new THREE.Group();
  head.position.set(0, 0.13, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 28, 24), jadeSkin);
  skull.scale.set(0.95, 1.08, 0.96);
  head.add(skull);

  const eyes = addEmotionEyes(head, 0.052, 0.02, 0.136, 0.02, 0.024, 0x2dd4bf, {
    capsule: true,
    scale: [1, 1, 0.35],
    intensity: 2.1,
  });
  const mouth = addVoiceEqMouth(head, -0.05, 0.132, 0x6ee7b7, 3, 0.064);

  // Blooming lotus-petal crown
  const petals = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 10), i % 2 === 0 ? lotusMat : petalMat);
    petal.scale.set(1, 1, 0.25);
    petal.position.set(Math.sin(ang) * 0.13, 0.15, Math.cos(ang) * 0.13);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = ang;
    petal.rotation.x = -0.62;
    head.add(petal);
    petals.push(petal);
  }

  // Leafy collar & glowing heart-seed chest
  const torso = new THREE.Group();
  torso.position.set(0, -0.18, 0);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.145, 0.24, 18), jadeSkin);
  body.scale.set(1.08, 1, 0.8);
  const heartSeed = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), seedMat);
  heartSeed.position.set(0, 0.04, 0.115);
  torso.add(body, heartSeed);

  // Orbiting firefly motes
  const motesGrp = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const mote = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 8, 8),
      pbr('#fef08a', { emissive: '#fde047', emissiveIntensity: 2.2 })
    );
    mote.position.set(Math.cos(a) * 0.29, -0.02 + Math.sin(a * 2) * 0.14, Math.sin(a) * 0.25);
    motesGrp.add(mote);
  }

  root.add(head, torso, motesGrp);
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
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.82,
  });
  const starGold = pbr('#fde68a', { emissive: '#f59e0b', emissiveIntensity: 1.4, roughness: 0.15, metalness: 0.9 });
  const nebula = pbr('#c084fc', { emissive: '#a855f7', emissiveIntensity: 1.8, roughness: 0.1 });

  const head = new THREE.Group();
  head.position.set(0, 0.14, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.155, 32, 26), astral);
  skull.scale.set(0.96, 1.06, 0.96);
  const innerStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), nebula);
  head.add(skull, innerStar);

  const eyes = addEmotionEyes(head, 0.055, 0.018, 0.145, 0.017, 0.022, 0xfef08a, {
    capsule: true,
    scale: [1, 1, 0.35],
    intensity: 2.5,
  });
  const mouth = addVoiceEqMouth(head, -0.048, 0.138, 0xc4b5fd, 5, 0.10);

  // Twin orbiting crescent halo arcs
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.006, 14, 72, Math.PI * 1.45), starGold);
  ring1.rotation.z = 0.4;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.0045, 14, 72, Math.PI * 1.2), nebula);
  ring2.rotation.set(Math.PI / 3, 0.25, -0.5);
  head.add(ring1, ring2);

  // Shoulders astral silhouette
  const torso = new THREE.Group();
  torso.position.set(0, -0.18, 0);
  const chest = new THREE.Mesh(new THREE.ConeGeometry(0.175, 0.32, 24), astral);
  chest.rotation.x = Math.PI;
  chest.scale.set(1.18, 1.0, 0.72);
  torso.add(chest);

  root.add(head, torso);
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

  const sapphire = pbr('#0284c7', { roughness: 0.22, metalness: 0.55 });
  const teal = pbr('#2dd4bf', { emissive: '#0d9488', emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.45 });
  const pearl = pbr('#fef3c7', { roughness: 0.24, metalness: 0.3 });
  const crystalWing = pbr('#38bdf8', {
    emissive: '#0ea5e9',
    emissiveIntensity: 0.55,
    roughness: 0.12,
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
  });

  const head = new THREE.Group();
  head.position.set(0, 0.12, 0.02);

  // Friendly sculpted dragon head & rounded snout
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 20), sapphire);
  skull.scale.set(1.06, 0.94, 1.08);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.088, 20, 16), teal);
  snout.scale.set(1.0, 0.72, 1.35);
  snout.position.set(0, -0.028, 0.125);
  head.add(skull, snout);

  // Curved pearl horns
  [-1, 1].forEach((side) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.16, 12), pearl);
    horn.position.set(side * 0.088, 0.135, -0.06);
    horn.rotation.set(-0.55, 0, -side * 0.28);
    head.add(horn);
  });

  // Large friendly glowing golden eyes
  const eyes = addEmotionEyes(head, 0.068, 0.022, 0.126, 0.026, 0.026, 0xfde047, { intensity: 2.2 });
  const mouth = addVoiceEqMouth(head, -0.068, 0.195, 0x5eead4, 3, 0.072);

  // Neck & chest with warm turquoise-amber crystal throat
  const torso = new THREE.Group();
  torso.position.set(0, -0.17, -0.01);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.14, 0.26, 18), sapphire);
  const throatCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), pbr('#67e8f9', { emissive: '#f59e0b', emissiveIntensity: 0.95 }));
  throatCrystal.position.set(0, 0.02, 0.11);
  torso.add(neck, throatCrystal);

  // Iridescent crystal wings
  const wings = [];
  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.30, 4), crystalWing);
    wing.scale.set(1.0, 1.0, 0.18);
    wing.position.set(side * 0.22, -0.04, -0.12);
    wing.rotation.z = -side * 0.85;
    wing.rotation.y = side * 0.25;
    root.add(wing);
    wings.push(wing);
  });

  root.add(head, torso);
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
    const baseY = isJoy ? 0.68 : isSurprised ? 1.28 : 1.0;
    refs.eyes.left.scale.y = baseY * openScale;
    refs.eyes.right.scale.y = baseY * openScale;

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
      hand.position.x = s * (0.24 + (isSpeaking ? 0.025 : 0));
    });
  }

  if (Array.isArray(refs.ears)) {
    refs.ears.forEach((ear, i) => {
      const s = i === 0 ? 1 : -1;
      ear.rotation.z = -s * (0.24 + (isSpeaking ? Math.sin(t * 5.2 + i) * 0.08 : Math.sin(t * 1.5 + i) * 0.03));
    });
  }

  if (Array.isArray(refs.tails)) {
    refs.tails.forEach((tail, i) => {
      const s = i === 0 ? 1 : -1;
      tail.rotation.z = -s * (0.38 + Math.sin(t * 2.2 + i * 1.2) * 0.14);
    });
  }

  if (Array.isArray(refs.petals)) {
    refs.petals.forEach((petal, i) => {
      petal.rotation.x = -0.62 - energy * 0.16 + Math.sin(t * 2.0 + i) * 0.06;
    });
  }

  if (refs.motes) {
    refs.motes.rotation.y = t * 0.55;
  }

  if (Array.isArray(refs.wings)) {
    refs.wings.forEach((wing, i) => {
      const s = i === 0 ? 1 : -1;
      wing.rotation.z = -s * (0.85 + Math.sin(t * (isSpeaking ? 6.0 : 2.1)) * (isSpeaking ? 0.18 : 0.07));
    });
  }
}
