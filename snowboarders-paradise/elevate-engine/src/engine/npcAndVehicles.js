// Articulated Alpine NPCs (Skiers, Rival Snowboarders, Ski Patrol) + Hijackable Ski-Doo Snowmobiles
// True Mountain-Wide Free-For-All Brawling AI with overhead 3D HP bars, snowballs & loot drops.

import * as THREE from 'three';
import { getHeight, getNormal } from './noiseTerrain.js';
import { createCharacterRig, animateCharacterRig } from './characterRig.js';
import { pickBrawlTarget, applyPlayerDamage, registerAuraKO, addFeedEvent, resolveDominoImpact, checkPerfectParry, SKIER_AURA_CHIP_DMG } from './anarchyEngine.js';

function createSnowcatMesh() {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.34, metalness: 0.35 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8, metalness: 0.25 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.55, metalness: 0.9, roughness: 0.08 });

  // Massive twin rubber groomer tracks
  [-1.25, 1.25].forEach((tx) => {
    const trk = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.85, 4.4), darkMat);
    trk.position.set(tx, 0.45, 0);
    trk.castShadow = trk.receiveShadow = true;
    g.add(trk);
  });
  // Main chassis deck & red armored cab
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 4.1), darkMat);
  chassis.position.set(0, 0.95, 0);
  chassis.castShadow = true;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.55, 2.2), redMat);
  cab.position.set(0, 1.95, 0.35);
  cab.castShadow = true;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.92, 0.12), glassMat);
  windshield.position.set(0, 2.15, 1.46);
  // Roof LED lightbar
  const lightbar = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 0.24), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  lightbar.position.set(0, 2.8, 1.05);
  // Articulated metallic front snowplow blade
  const plow = new THREE.Mesh(new THREE.BoxGeometry(3.85, 1.15, 0.28), metalMat);
  plow.position.set(0, 0.65, 2.68);
  plow.rotation.x = -0.22;
  plow.castShadow = true;
  const plowArmL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 1.15), darkMat);
  plowArmL.position.set(-0.95, 0.68, 2.1);
  const plowArmR = plowArmL.clone();
  plowArmR.position.x = 0.95;
  // Rear tiller roller
  const tiller = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 3.3, 12), metalMat);
  tiller.rotation.z = Math.PI / 2;
  tiller.position.set(0, 0.52, -2.55);
  // Flashing beacon strobes
  const strobeL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  strobeL.position.set(-0.75, 2.86, 0.05);
  const strobeR = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  strobeR.position.set(0.75, 2.86, 0.05);

  g.add(chassis, cab, windshield, lightbar, plow, plowArmL, plowArmR, tiller, strobeL, strobeR);
  return { group: g, strobeL, strobeR };
}

function createSnowmobileMesh() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.32, metalness: 0.45 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.3 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.85 });

  // Main chassis & hood
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.55, 2.7), bodyMat);
  chassis.position.set(0, 0.62, 0);
  chassis.castShadow = true;
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 1.35), redMat);
  hood.position.set(0, 0.88, 0.55);
  hood.rotation.x = 0.22;
  hood.castShadow = true;
  // Track belt
  const track = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.32, 1.85), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 }));
  track.position.set(0, 0.22, -0.35);
  // Twin front skis
  [-0.55, 0.55].forEach((sx) => {
    const ski = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 1.25), metalMat);
    ski.position.set(sx, 0.08, 1.05);
    g.add(ski);
  });
  // Handlebars & Windshield
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.85, 8), metalMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.28, 0.22);
  const shield = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.45, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, metalness: 0.9, roughness: 0.1 })
  );
  shield.position.set(0, 1.28, 0.55);
  shield.rotation.x = -0.38;

  // Flashing Patrol Emergency Strobes
  const strobeL = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  strobeL.position.set(-0.28, 1.38, -1.15);
  const strobeR = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x3b82f6 })
  );
  strobeR.position.set(0.28, 1.38, -1.15);

  // Rear Snowboard Rack
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.6), metalMat);
  rack.position.set(0, 0.98, -1.05);

  g.add(chassis, hood, track, bar, shield, strobeL, strobeR, rack);
  return { group: g, strobeL, strobeR };
}

export function createNPCsAndVehicles(scene) {
  const npcs = [];
  const snowmobiles = [];
  const snowballs = [];
  const loot = [];
  const debris = [];
  const props = [];
  const npcGroup = new THREE.Group();
  const sledGroup = new THREE.Group();
  const projGroup = new THREE.Group();
  const lootGroup = new THREE.Group();
  const debrisGroup = new THREE.Group();
  const propGroup = new THREE.Group();
  scene.add(npcGroup, sledGroup, projGroup, lootGroup, debrisGroup, propGroup);
  let heliDropCount = 0;
  let heliDropTimer = 0;
  let chiefNpc = null;
  let chiefDefeated = false;
  const MAX_DEBRIS = 45;
  const MAX_HELI_DROPS = 4;

  // Loud 80s/90s neon retro ski-suit palettes for skiers vs cool muted backcountry streetwear for snowboarders
  const retroSkierPalettes = [
    { jacket: 0xec4899, accent: 0x22d3ee, pants: 0xdb2777, helmet: 0xf472b6, goggle: 0xfef08a, fanny: 0x22d3ee, pom: true },
    { jacket: 0x84cc16, accent: 0x9333ea, pants: 0x65a30d, helmet: 0xa855f7, goggle: 0xf472b6, fanny: 0xfacc15, pom: true },
    { jacket: 0xf97316, accent: 0x14b8a6, pants: 0xea580c, helmet: 0x2dd4bf, goggle: 0xfde047, fanny: 0xec4899, pom: false },
    { jacket: 0xfacc15, accent: 0xec4899, pants: 0xeab308, helmet: 0xf43f5e, goggle: 0x38bdf8, fanny: 0xa855f7, pom: true },
  ];
  const coreRiderPalettes = [
    { jacket: 0x5f6f52, accent: 0xf1ece1, pants: 0x18181b, helmet: 0x0f172a, goggle: 0xf59e0b }, // Sage olive / bone
    { jacket: 0x475569, accent: 0xe7e0d2, pants: 0x111827, helmet: 0x1c1917, goggle: 0x38bdf8 }, // Slate / sand
    { jacket: 0x9a3412, accent: 0x1c1917, pants: 0x0f172a, helmet: 0x09090b, goggle: 0xfacc15 }, // Burnt rust / obsidian
    { jacket: 0x1d4ed8, accent: 0xf8fafc, pants: 0x111827, helmet: 0x0f172a, goggle: 0x38bdf8 }, // Core cobalt / chalk
  ];

  function spawnNPC(cfg) {
    const rig = createCharacterRig(cfg);
    // Compact sleek 3D overhead HP bar (shown only during active brawl)
    const hpGroup = new THREE.Group();
    hpGroup.position.set(0, 2.08, 0);
    hpGroup.visible = false;
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.062), new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.78, side: THREE.DoubleSide }));
    const fill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.038),
      new THREE.MeshBasicMaterial({ color: cfg.isPatrol ? 0xef4444 : 0x38bdf8, side: THREE.DoubleSide })
    );
    fill.position.z = 0.008;
    hpGroup.add(bg, fill);
    rig.root.add(hpGroup);
    // Glowing red-orange telegraph ring (signals incoming swing so player can time Q Counter!)
    const telegraphMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.045, 6, 18),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.9 })
    );
    telegraphMesh.rotation.x = Math.PI / 2;
    telegraphMesh.position.y = 2.15;
    telegraphMesh.visible = false;
    rig.root.add(telegraphMesh);
    npcGroup.add(rig.root);

    const npc = {
      id: cfg.id,
      spawnX: cfg.x,
      spawnZ: cfg.z,
      isPatrol: Boolean(cfg.isPatrol),
      isVillageCrowd: Boolean(cfg.isVillageCrowd),
      isHeliDrop: Boolean(cfg.isHeliDrop),
      faction: cfg.isPatrol ? 'PATROL' : (cfg.isSkier ? 'SKIER' : 'RIDER'),
      isSkier: cfg.isSkier,
      chainType: cfg.chainType,
      rig,
      hpGroup,
      hpFill: fill,
      telegraphMesh,
      x: cfg.x,
      y: cfg.startY !== undefined ? cfg.startY : getHeight(cfg.x, cfg.z),
      z: cfg.z,
      vx: 0,
      vy: 0,
      vz: 0,
      rotY: Math.PI,
      speed: 9 + Math.random() * 10,
      strafePhase: Math.random() * Math.PI * 2,
      hp: cfg.isPatrol ? 135 : 95,
      maxHp: cfg.isPatrol ? 135 : 95,
      knockedOut: false,
      hasDroppedLoot: false,
      hasYardSaled: false,
      airDrop: Boolean(cfg.isHeliDrop),
      airborne: false,
      knockdownTimer: 0,
      windupTimer: 0,
      isGrabbed: false,
      isThrown: false,
      staggerTimer: 0,
      attackCd: 0.4 + Math.random() * 0.5,
      swingTimer: 0,
      ragRotX: 0,
      ragRotZ: 0,
      ragVelX: 0,
      ragVelZ: 0,
    };
    npcs.push(npc);
    return npc;
  }

  // Spawn an immediate lively pack right near the summit drop so players can shred OR start a riot in 2 seconds!
  for (let i = 0; i < 20; i++) {
    const isSkier = i % 3 !== 0;
    const brawlFront = i < 6;
    const nearPack = i < 12;
    const x = brawlFront ? (i - 2.5) * 3.8 : (nearPack ? (Math.random() - 0.5) * 32 : (Math.random() - 0.5) * 66);
    const z = brawlFront ? 866 - (i % 3) * 4.5 : (nearPack ? 842 - (i - 6) * 14 : 680 - (i - 12) * 110);
    const style = isSkier
      ? retroSkierPalettes[i % retroSkierPalettes.length]
      : coreRiderPalettes[i % coreRiderPalettes.length];
    spawnNPC({
      id: i,
      x,
      z,
      isSkier,
      isPatrol: false,
      jacketColor: style.jacket,
      accentColor: style.accent,
      pantsColor: style.pants,
      helmetColor: style.helmet,
      goggleColor: style.goggle,
      fannyColor: style.fanny || 0xf43f5e,
      pomBeanie: Boolean(style.pom),
      chainType: isSkier && Math.random() > 0.35 ? (Math.random() > 0.6 ? 'gold_chain' : 'silver_chain') : null,
    });
  }

  // 4 Ski Patrol Enforcers
  for (let i = 0; i < 4; i++) {
    spawnNPC({
      id: 100 + i,
      x: (i - 1.5) * 16,
      z: 830 - i * 34,
      isSkier: true,
      isPatrol: true,
      jacketColor: 0xdc2626,
      accentColor: 0xffffff,
      helmetColor: 0x0f172a,
      goggleColor: 0xfacc15,
      chainType: 'gold_chain',
    });
  }

  // Base Village Après-Ski Crowd (2 retro skiers, 2 baggy riders near z = -770..-810)
  const villageCrowdDefs = [
    { x: -14, z: -776, isSkier: true },
    { x: 11, z: -784, isSkier: true },
    { x: -6, z: -796, isSkier: false },
    { x: 15, z: -804, isSkier: false },
  ];
  villageCrowdDefs.forEach((v, idx) => {
    const style = v.isSkier
      ? retroSkierPalettes[idx % retroSkierPalettes.length]
      : coreRiderPalettes[idx % coreRiderPalettes.length];
    spawnNPC({
      id: 200 + idx,
      x: v.x,
      z: v.z,
      isSkier: v.isSkier,
      isPatrol: false,
      isVillageCrowd: true,
      jacketColor: style.jacket,
      accentColor: style.accent,
      pantsColor: style.pants,
      helmetColor: style.helmet,
      goggleColor: style.goggle,
      fannyColor: style.fanny || 0xf43f5e,
      pomBeanie: Boolean(style.pom),
      chainType: v.isSkier ? 'gold_chain' : null,
    });
  });

  // 3 Patrol Ski-Doo Snowmobiles (hijackable with E!)
  const sledSpawns = [
    { x: -16, z: 825 },
    { x: 18, z: 620 },
    { x: -10, z: 310 },
  ];
  sledSpawns.forEach((pos, idx) => {
    const sled = createSnowmobileMesh();
    const y = getHeight(pos.x, pos.z);
    sled.group.position.set(pos.x, y, pos.z);
    sledGroup.add(sled.group);
    snowmobiles.push({
      id: `sled_${idx}`,
      ...sled,
      isSnowcat: false,
      spawnX: pos.x,
      spawnZ: pos.z,
      x: pos.x,
      y,
      z: pos.z,
      rotY: Math.PI,
      speed: 0,
      mounted: false,
      strobePhase: idx * 2.1,
    });
  });

  // 2 Hijackable PistenBully Snowcat Groomers (mid-mountain & Base Village Plaza)
  const snowcatSpawns = [
    { x: 24, z: 440 },
    { x: -22, z: -755 },
  ];
  snowcatSpawns.forEach((pos, idx) => {
    const cat = createSnowcatMesh();
    const y = getHeight(pos.x, pos.z);
    cat.group.position.set(pos.x, y, pos.z);
    sledGroup.add(cat.group);
    snowmobiles.push({
      id: `snowcat_${idx}`,
      ...cat,
      isSnowcat: true,
      spawnX: pos.x,
      spawnZ: pos.z,
      x: pos.x,
      y,
      z: pos.z,
      rotY: Math.PI,
      speed: 0,
      mounted: false,
      strobePhase: idx * 1.4,
    });
  });

  function spawnYardSale(n) {
    if (!n || (!n.isSkier && n.faction !== 'PATROL') || n.hasYardSaled) return;
    n.hasYardSaled = true;
    const isPatrol = n.faction === 'PATROL';
    const skiColor = isPatrol ? 0xdc2626 : 0xec4899;
    const poleColor = 0xe2e8f0;
    const hatColor = isPatrol ? 0x0f172a : 0xfacc15;
    const specs = [
      { geo: new THREE.BoxGeometry(0.11, 0.03, 1.75), color: skiColor },
      { geo: new THREE.BoxGeometry(0.11, 0.03, 1.75), color: skiColor },
      { geo: new THREE.CylinderGeometry(0.015, 0.015, 1.25, 5), color: poleColor },
      { geo: new THREE.CylinderGeometry(0.015, 0.015, 1.25, 5), color: poleColor },
      { geo: new THREE.SphereGeometry(0.16, 8, 8), color: hatColor },
    ];
    specs.forEach((sp, idx) => {
      if (debris.length >= MAX_DEBRIS) {
        const old = debris.shift();
        debrisGroup.remove(old.mesh);
        old.mesh.geometry.dispose();
        old.mesh.material.dispose();
      }
      const mesh = new THREE.Mesh(
        sp.geo,
        new THREE.MeshStandardMaterial({ color: sp.color, roughness: 0.45, metalness: idx < 4 ? 0.5 : 0.15 })
      );
      const baseX = n.x + (Math.random() - 0.5) * 0.6;
      const baseY = n.y + 1.0 + Math.random() * 0.5;
      const baseZ = n.z + (Math.random() - 0.5) * 0.6;
      mesh.position.set(baseX, baseY, baseZ);
      mesh.castShadow = true;
      debrisGroup.add(mesh);
      const angle = Math.random() * Math.PI * 2;
      const spread = 4.5 + Math.random() * 8.5;
      debris.push({
        mesh,
        x: baseX,
        y: baseY,
        z: baseZ,
        vx: (n.vx || 0) * 0.35 + Math.cos(angle) * spread,
        vy: 8.5 + Math.random() * 8.5,
        vz: (n.vz || 0) * 0.35 + Math.sin(angle) * spread,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        rz: (Math.random() - 0.5) * 14,
        settled: false,
      });
    });
  }

  function resetForZone() {
    // Remove extra helicopter drop reinforcements & 5★ Chief
    for (let i = npcs.length - 1; i >= 0; i--) {
      if (npcs[i].isHeliDrop || npcs[i].isChief) {
        npcGroup.remove(npcs[i].rig.root);
        npcs.splice(i, 1);
      }
    }
    chiefNpc = null;
    chiefDefeated = false;
    // Reposition base NPCs onto the new terrain
    for (const n of npcs) {
      n.x = n.spawnX;
      n.z = n.spawnZ;
      n.y = getHeight(n.x, n.z);
      n.vx = n.vy = n.vz = 0;
      n.hp = n.maxHp;
      n.knockedOut = false;
      n.hasDroppedLoot = false;
      n.hasYardSaled = false;
      n.airDrop = false;
      n.staggerTimer = 0;
      n.swingTimer = 0;
      n.ragRotX = n.ragRotZ = n.ragVelX = n.ragVelZ = 0;
      n.hpGroup.visible = false;
      n.rig.root.position.set(n.x, n.y, n.z);
      n.rig.root.rotation.set(0, n.rotY, 0);
    }
    // Reposition snowmobiles
    for (const s of snowmobiles) {
      s.mounted = false;
      s.speed = 0;
      s.x = s.spawnX;
      s.z = s.spawnZ;
      s.y = getHeight(s.x, s.z);
      s.rotY = Math.PI;
      s.group.position.set(s.x, s.y, s.z);
      s.group.rotation.y = s.rotY;
    }
    // Clear debris, loot, snowballs
    while (debris.length) {
      const d = debris.pop();
      debrisGroup.remove(d.mesh);
      d.mesh.geometry.dispose();
      d.mesh.material.dispose();
    }
    while (loot.length) {
      const l = loot.pop();
      lootGroup.remove(l.mesh);
      l.mesh.geometry.dispose();
      l.mesh.material.dispose();
    }
    while (snowballs.length) {
      const b = snowballs.pop();
      projGroup.remove(b.mesh);
      b.mesh.geometry.dispose();
      b.mesh.material.dispose();
    }
    spawnProps();
    heliDropCount = 0;
    heliDropTimer = 0;
  }

  // Interactive Throwable Alpine World Props (Chairs, Snapped Skis, Lift-Line Stanchions)
  function createPropMesh(kind) {
    const g = new THREE.Group();
    if (kind === 'CHAIR') {
      const wood = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.85 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.65), wood);
      seat.position.y = 0.45;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.62, 0.08), wood);
      back.position.set(0, 0.78, -0.28);
      g.add(seat, back);
      [[-0.26, -0.26], [0.26, -0.26], [-0.26, 0.26], [0.26, 0.26]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.08), wood);
        leg.position.set(lx, 0.22, lz);
        g.add(leg);
      });
    } else if (kind === 'SKI') {
      const ski = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.04, 1.95),
        new THREE.MeshStandardMaterial({ color: 0xec4899, metalness: 0.45, roughness: 0.3 })
      );
      ski.position.y = 0.08;
      g.add(ski);
    } else {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.07, 1.65, 8),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45, metalness: 0.3 })
      );
      pole.position.y = 0.82;
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.32, 0.14, 8),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 })
      );
      base.position.y = 0.07;
      g.add(pole, base);
    }
    return g;
  }

  function spawnProps() {
    while (props.length) {
      const p = props.pop();
      propGroup.remove(p.mesh);
    }
    const defs = [
      { kind: 'STANCHION', x: -7, z: 868 },
      { kind: 'STANCHION', x: 7, z: 868 },
      { kind: 'SKI', x: -4, z: 858 },
      { kind: 'SKI', x: 5, z: 854 },
      { kind: 'CHAIR', x: -10, z: 850 },
      { kind: 'CHAIR', x: 9, z: 846 },
      { kind: 'STANCHION', x: -6, z: 838 },
      { kind: 'SKI', x: 3, z: 836 },
      { kind: 'CHAIR', x: -12, z: -775 },
      { kind: 'CHAIR', x: 10, z: -780 },
      { kind: 'CHAIR', x: -4, z: -792 },
      { kind: 'STANCHION', x: 6, z: -768 },
      { kind: 'STANCHION', x: -6, z: -768 },
      { kind: 'SKI', x: 14, z: -795 },
    ];
    defs.forEach((d, idx) => {
      const mesh = createPropMesh(d.kind);
      const y = getHeight(d.x, d.z);
      mesh.position.set(d.x, y, d.z);
      mesh.rotation.y = idx * 0.7;
      propGroup.add(mesh);
      props.push({
        id: `prop_${idx}`,
        kind: d.kind,
        mesh,
        x: d.x,
        y,
        z: d.z,
        vx: 0,
        vy: 0,
        vz: 0,
        thrown: false,
        life: 0,
      });
    });
  }
  spawnProps();

  function findNearestProp(px, pz, maxDist = 4.5) {
    let best = null;
    let bestD = maxDist;
    for (const p of props) {
      if (p.thrown) continue;
      const d = Math.hypot(p.x - px, p.z - pz);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  function throwProp(prop, fromPos, dirX, dirZ, fx, audio) {
    if (!prop) return false;
    prop.thrown = true;
    prop.x = fromPos.x;
    prop.y = fromPos.y + 1.2;
    prop.z = fromPos.z;
    prop.vx = dirX * 36;
    prop.vy = 7.5;
    prop.vz = dirZ * 36;
    prop.life = 2.6;
    audio.playWhoosh();
    fx.emitBurst(prop.x, prop.y, prop.z, 0xf97316, 8, false);
    return true;
  }

  function buryNpcInAvalanche(n, fx, audio) {
    if (!n || n.knockedOut || n.faction === 'RIDER') return;
    n.knockedOut = true;
    n.hp = 0;
    n.vx = (Math.random() - 0.5) * 14;
    n.vy = 16;
    n.vz = -34;
    n.ragVelX = 12;
    n.ragVelZ = 10;
    spawnYardSale(n);
    fx.emitPowderSpray(n.x, n.y, n.z, Math.PI, 1.3, 8);
    if (n.isChief) {
      chiefDefeated = true;
      audio.playCrowdCheer();
    }
  }

  function dropLoot(x, y, z, chainType) {
    if (!chainType) return;
    const isGold = chainType === 'gold_chain';
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.06, 8, 18),
      new THREE.MeshStandardMaterial({
        color: isGold ? 0xfacc15 : 0xe2e8f0,
        metalness: 0.96,
        roughness: 0.12,
        emissive: isGold ? 0xd97706 : 0x64748b,
        emissiveIntensity: 0.55,
      })
    );
    mesh.position.set(x, y + 0.7, z);
    lootGroup.add(mesh);
    loot.push({ mesh, x, y, z, isGold, age: 0 });
  }

  function spawnSnowball(x, y, z, dirX, dirZ) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 0.35 })
    );
    mesh.position.set(x, y, z);
    projGroup.add(mesh);
    snowballs.push({ mesh, x, y, z, vx: dirX * 52, vy: 8.5, vz: dirZ * 52, life: 3.0 });
  }

  function findNearestHijackableSled(px, pz, maxDist = 5.5) {
    let best = null;
    let dBest = maxDist;
    for (const s of snowmobiles) {
      if (s.mounted) return s;
      const d = Math.hypot(s.x - px, s.z - pz);
      if (d < dBest) {
        dBest = d;
        best = s;
      }
    }
    return best;
  }

  function update({ dt, elapsed, camera, playerPos, anarchyState, setAnarchyState, fx, audio, trackBuffer, heliPos, onPerfectCounter }) {
    let curAnarchy = anarchyState;
    const commitAnarchy = (next) => {
      curAnarchy = next;
      setAnarchyState(next);
    };
    const isAnarchy = Boolean(curAnarchy.isUnstrapped || curAnarchy.wantedStars >= 1);

    // 5★ Ski Patrol Chief Mini-Boss
    if (curAnarchy.wantedStars >= 5 && !chiefNpc && !chiefDefeated) {
      const cx = playerPos.x + 12;
      const cz = playerPos.z - 18;
      chiefNpc = spawnNPC({
        id: 999,
        x: cx,
        z: cz,
        isSkier: true,
        isPatrol: true,
        isChief: true,
        jacketColor: 0x991b1b,
        accentColor: 0xfacc15,
        trimColor: 0xfacc15,
        pantsColor: 0x09090b,
        helmetColor: 0xfacc15,
        goggleColor: 0xef4444,
        chainType: 'gold_chain',
      });
      chiefNpc.isChief = true;
      chiefNpc.hp = 420;
      chiefNpc.maxHp = 420;
      chiefNpc.rig.root.scale.setScalar(1.28);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.055, 8, 20),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 2.45;
      chiefNpc.rig.root.add(halo);
      commitAnarchy(addFeedEvent(curAnarchy, '🚨 5★ SKI PATROL CHIEF HAS ARRIVED!'));
    }

    // 5★ Patrol Helicopter drop reinforcements (every 14s, capped at +4 extra patrol enforcers)
    if (curAnarchy.wantedStars >= 5 && heliPos && heliDropCount < MAX_HELI_DROPS) {
      heliDropTimer += dt;
      if (heliDropTimer >= 14.0) {
        heliDropTimer = 0;
        heliDropCount += 1;
        const dropNpc = spawnNPC({
          id: 500 + heliDropCount,
          x: heliPos.x,
          z: heliPos.z,
          startY: heliPos.y - 2.0,
          isSkier: true,
          isPatrol: true,
          isHeliDrop: true,
          jacketColor: 0xdc2626,
          accentColor: 0xffffff,
          helmetColor: 0x0f172a,
          goggleColor: 0xfacc15,
          chainType: 'gold_chain',
        });
        dropNpc.vy = -4.0;
        fx.emitPowderSpray(heliPos.x, heliPos.y - 1.5, heliPos.z, 0, 1.0, 10);
        commitAnarchy(addFeedEvent(curAnarchy, '🚁 5★ PATROL HELI DROP!'));
      }
    }

    // Update NPCs (cruising vs FFA anarchy brawl)
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (n.staggerTimer > 0) n.staggerTimer = Math.max(0, n.staggerTimer - dt);
      if (n.attackCd > 0) n.attackCd = Math.max(0, n.attackCd - dt);
      if (n.swingTimer > 0) n.swingTimer = Math.max(0, n.swingTimer - dt);
      if (n.knockdownTimer > 0) n.knockdownTimer = Math.max(0, n.knockdownTimer - dt);

      // Held overhead by player grapple!
      if (n.isGrabbed) {
        n.telegraphMesh.visible = false;
        n.hpGroup.visible = false;
        animateCharacterRig(n.rig, { mode: 'GRABBED', showUnderGear: false, time: elapsed + n.id }, dt);
        continue;
      }

      // Helicopter drop freefall onto slope
      if (n.airDrop) {
        n.vy -= 22 * dt;
        n.y += n.vy * dt;
        const gY = getHeight(n.x, n.z);
        if (n.y <= gY) {
          n.y = gY;
          n.vy = 0;
          n.airDrop = false;
          fx.emitStompCrater(n.x, gY, n.z, 1.2);
        }
        n.rig.root.position.set(n.x, n.y, n.z);
        continue;
      }

      // Domino bowling check for any fast flying / thrown / launched hostile NPC
      if ((n.knockedOut || n.isThrown || n.airborne) && Math.hypot(n.vx, n.vz) >= 9) {
        for (let j = 0; j < npcs.length; j++) {
          const victim = npcs[j];
          const dom = resolveDominoImpact(n, victim);
          if (dom.hit) {
            victim.hp = dom.remainingHp;
            victim.vx = dom.kb.x;
            victim.vy = dom.kb.y;
            victim.vz = dom.kb.z;
            victim.airborne = true;
            victim.knockdownTimer = 1.4;
            victim.ragVelX = 9 + Math.random() * 6;
            victim.ragVelZ = (Math.random() - 0.5) * 10;
            if (dom.ko) {
              victim.knockedOut = true;
              spawnYardSale(victim);
              audio.playKO();
            } else {
              audio.playDomino();
            }
            fx.emitBurst(victim.x, victim.y + 1.0, victim.z, 0xfacc15, 16, true);
            if (trackBuffer) trackBuffer.stamp(victim.x, victim.z, 1.0, 0.7, 0.4);
            commitAnarchy(addFeedEvent(
              {
                ...curAnarchy,
                score: (curAnarchy.score || 0) + 250,
                koCount: dom.ko ? (curAnarchy.koCount || 0) + 1 : curAnarchy.koCount,
                koStreak: dom.ko ? (curAnarchy.koStreak || 0) + 1 : curAnarchy.koStreak,
              },
              dom.ko ? `🎳 DOMINO KO ON ${victim.faction} +250!` : `🎳 DOMINO STRIKE! +250`
            ));
          }
        }
      }

      if (n.knockedOut) {
        n.hpGroup.visible = false;
        n.telegraphMesh.visible = false;
        if (!n.hasDroppedLoot) {
          n.hasDroppedLoot = true;
          dropLoot(n.x, getHeight(n.x, n.z), n.z, n.chainType);
          spawnYardSale(n);
        }
        n.vy -= 28 * dt;
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        n.z += n.vz * dt;
        const gY = getHeight(n.x, n.z);
        const air = n.y > gY + 0.35;
        if (n.y <= gY + 0.25) {
          n.y = gY + 0.25;
          if (Math.abs(n.vy) > 6) fx.emitPowderSpray(n.x, gY, n.z, 0, 0.9, 6);
          n.vy *= -0.22;
          n.vx *= 0.72;
          n.vz *= 0.72;
          n.ragVelX *= 0.78;
          n.ragVelZ *= 0.78;
          n.isThrown = false;
        }
        n.ragRotX += n.ragVelX * dt;
        n.ragRotZ += n.ragVelZ * dt;
        n.rig.root.position.set(n.x, n.y, n.z);
        n.rig.root.rotation.set(n.ragRotX, n.rotY, n.ragRotZ);
        if (air || Math.hypot(n.vx, n.vz) > 4) {
          animateCharacterRig(n.rig, { mode: 'RAGDOLL', showUnderGear: false, time: elapsed + n.id }, dt);
        }
        continue;
      }

      // Living airborne / thrown / knocked-down NPC physics (scrambles back up!)
      if (n.airborne || n.knockdownTimer > 0) {
        n.telegraphMesh.visible = false;
        n.windupTimer = 0;
        n.vy -= 28 * dt;
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        n.z += n.vz * dt;
        const gY = getHeight(n.x, n.z);
        if (n.y <= gY) {
          n.y = gY;
          if (Math.abs(n.vy) > 6) fx.emitStompCrater(n.x, gY, n.z, 0.85);
          n.vy = Math.abs(n.vy) > 5 ? -n.vy * 0.25 : 0;
          n.vx *= 0.74;
          n.vz *= 0.74;
          n.airborne = false;
          n.isThrown = false;
        }
        n.rig.root.position.set(n.x, n.y, n.z);
        n.rig.root.rotation.set(n.airborne ? n.ragRotX : 0, n.rotY, n.airborne ? n.ragRotZ : 0);
        if (n.airborne) {
          n.ragRotX += n.ragVelX * dt;
          n.ragRotZ += n.ragVelZ * dt;
          animateCharacterRig(n.rig, { mode: 'RAGDOLL', showUnderGear: false, time: elapsed + n.id }, dt);
        } else {
          animateCharacterRig(n.rig, { mode: 'KNOCKDOWN', showUnderGear: false, time: elapsed + n.id }, dt);
        }
        continue;
      }

      const target = isAnarchy
        ? pickBrawlTarget(n, { ...playerPos, status: curAnarchy.status }, npcs, 62)
        : null;

      if (target) {
        const dx = target.x - n.x;
        const dz = target.z - n.z;
        const dist = Math.hypot(dx, dz) || 0.01;
        n.rotY = Math.atan2(dx, dz);

        let moveAmt = 0;
        if (n.staggerTimer <= 0 && n.windupTimer <= 0 && dist > 2.4) {
          const spd = n.faction === 'PATROL' ? 10.6 : 8.2;
          n.x += (dx / dist) * spd * dt;
          n.z += (dz / dist) * spd * dt;
          moveAmt = 1.0;
          if (trackBuffer && Math.random() < 0.25) trackBuffer.stamp(n.x, n.z, 0.45, 0.35, 0.2);
        }

        // Start telegraphed swing windup when in range!
        if (n.staggerTimer <= 0 && n.windupTimer <= 0 && dist <= 3.3 && n.attackCd <= 0) {
          n.windupTimer = 0.42;
        }

        let executeStrike = false;
        if (n.windupTimer > 0) {
          n.windupTimer = Math.max(0, n.windupTimer - dt);
          n.telegraphMesh.visible = true;
          const pulse = 1 + Math.sin(elapsed * 26) * 0.14;
          n.telegraphMesh.scale.setScalar(pulse);
          if (n.windupTimer <= 0) {
            n.telegraphMesh.visible = false;
            executeStrike = dist <= 3.7 && n.staggerTimer <= 0;
          }
        } else {
          n.telegraphMesh.visible = false;
        }

        if (executeStrike) {
          n.attackCd = n.faction === 'PATROL' ? 0.95 : 1.2 + Math.random() * 0.45;
          n.swingTimer = 0.28;

          if (target.kind === 'PLAYER') {
            if (checkPerfectParry(curAnarchy) && onPerfectCounter) {
              n.staggerTimer = 1.2;
              n.windupTimer = 0;
              onPerfectCounter(n);
            } else {
              const attackerIsSkier = n.isSkier || n.faction === 'PATROL';
              const dmg = n.faction === 'PATROL' ? 15 : 10;
              const label = n.faction === 'PATROL' ? 'SKI PATROL' : (n.isSkier ? 'RIVAL SKIER' : 'RIVAL RIDER');
              if ((curAnarchy.iFrames || 0) <= 0) {
                commitAnarchy(applyPlayerDamage(curAnarchy, dmg, label));
              }
              audio.playPunch(false);
              if (attackerIsSkier) {
                // 1000× Snowboarder Aura deflects skiers backward & deals passive Aura recoil!
                n.staggerTimer = 1.15;
                n.vx = -(dx / dist) * 14;
                n.vy = 7.5;
                n.vz = -(dz / dist) * 14;
                n.airborne = true;
                n.knockdownTimer = 0.8;
                n.hp -= 18;
                if (n.hp <= 0) {
                  n.knockedOut = true;
                  n.vx = -(dx / dist) * 18;
                  n.vy = 13;
                  n.vz = -(dz / dist) * 18;
                  n.ragVelX = 9;
                  n.ragVelZ = 7;
                  spawnYardSale(n);
                  audio.playKO();
                  fx.emitBurst(n.x, n.y + 1.1, n.z, 0x22d3ee, 20, true);
                  if (n.isChief) {
                    chiefDefeated = true;
                    audio.playCrowdCheer();
                  }
                  commitAnarchy(registerAuraKO(curAnarchy, n.isChief ? 'PATROL CHIEF' : n.faction));
                } else {
                  fx.emitBurst(playerPos.x, playerPos.y + 1.15, playerPos.z, 0x38bdf8, 10, true);
                }
              } else {
                fx.emitBurst(playerPos.x, playerPos.y + 1.15, playerPos.z, 0xef4444, 12, true);
              }
            }
          } else if (target.npc && !target.npc.knockedOut) {
            const o = target.npc;
            const attackerIsSkier = n.isSkier || n.faction === 'PATROL';
            const targetIsRider = o.faction === 'RIDER';
            if (attackerIsSkier && targetIsRider) {
              // 1000× Snowboarder Aura: no skier or patrol can EVER KO a snowboarder!
              o.hp = Math.max(50, +(o.hp - SKIER_AURA_CHIP_DMG).toFixed(4));
              n.staggerTimer = 1.0;
              n.x -= (dx / dist) * 2.8;
              n.z -= (dz / dist) * 2.8;
              n.hp -= 18;
              if (n.hp <= 0) {
                n.knockedOut = true;
                n.vx = -(dx / dist) * 16;
                n.vy = 12;
                n.vz = -(dz / dist) * 16;
                n.ragVelX = 8;
                n.ragVelZ = 6;
                spawnYardSale(n);
                audio.playKO();
                fx.emitBurst(n.x, n.y + 1.1, n.z, 0x22d3ee, 18, true);
                commitAnarchy(addFeedEvent(curAnarchy, `1000× AURA VAPORIZED ${n.faction}!`));
              } else {
                fx.emitBurst(o.x, o.y + 1.1, o.z, 0x38bdf8, 7, false);
              }
            } else {
              // Snowboarders obliterate skiers with 1000× Aura (2-hit KO)!
              const dealDmg = (n.faction === 'RIDER' && (o.isSkier || o.faction === 'PATROL')) ? 55 : (n.faction === 'PATROL' ? 30 : 24);
              o.hp -= dealDmg;
              o.staggerTimer = 0.35;
              if (o.hp <= 0) {
                o.knockedOut = true;
                const launch = n.faction === 'RIDER' ? 24 : 14;
                o.vx = (dx / dist) * launch;
                o.vy = n.faction === 'RIDER' ? 16 : 12;
                o.vz = (dz / dist) * launch;
                o.ragVelX = 8 + Math.random() * 7;
                o.ragVelZ = (Math.random() - 0.5) * 12;
                audio.playKO();
                fx.emitBurst(o.x, o.y + 1.0, o.z, 0xfacc15, 22, true);
                commitAnarchy(addFeedEvent(curAnarchy, n.faction === 'RIDER' ? `RIDER DESTROYED ${o.faction}!` : `${n.faction} KO'D ${o.faction}!`));
              } else {
                fx.emitBurst(o.x, o.y + 1.1, o.z, 0x38bdf8, 8, false);
              }
            }
          }
        }

        n.y = getHeight(n.x, n.z);
        n.rig.root.position.set(n.x, n.y, n.z);
        n.rig.root.rotation.set(0, n.rotY, 0);
        animateCharacterRig(n.rig, {
          mode: 'BRAWL',
          showUnderGear: false,
          time: elapsed + n.id * 0.4,
          moveAmount: moveAmt,
          swingPhase: n.swingTimer > 0 ? 1 - n.swingTimer / 0.28 : 0,
          comboStep: n.id % 2,
          stagger: n.staggerTimer > 0,
          windup: n.windupTimer > 0 ? 1 : 0,
        }, dt);

        const camDist = camera.position.distanceTo(n.rig.root.position);
        n.hpGroup.visible = camDist > 6.2 && camDist < 55;
        if (n.hpGroup.visible) {
          n.hpGroup.lookAt(camera.position);
          const ratio = Math.max(0.04, n.hp / n.maxHp);
          n.hpFill.scale.x = ratio;
          n.hpFill.position.x = -(1 - ratio) * 0.28;
        }
      } else if (n.isVillageCrowd) {
        // Casual après-ski plaza crowd idling near base chalets
        n.hpGroup.visible = false;
        n.y = getHeight(n.x, n.z);
        n.rotY = Math.sin(elapsed * 0.5 + n.strafePhase) * 0.9;
        n.rig.root.position.set(n.x, n.y, n.z);
        n.rig.root.rotation.set(0, n.rotY, 0);
        animateCharacterRig(n.rig, {
          mode: 'BRAWL',
          showUnderGear: false,
          time: elapsed + n.id * 0.35,
          moveAmount: 0,
        }, dt);
      } else {
        // Flowing downhill carving cruiser
        n.hpGroup.visible = false;
        const carve = Math.sin(elapsed * 1.4 + n.strafePhase);
        n.x += carve * 4.8 * dt;
        n.z -= n.speed * dt;
        if (n.z < -880) n.z = 875;
        n.y = getHeight(n.x, n.z);
        const norm = getNormal(n.x, n.z);
        n.rotY = Math.PI + carve * 0.28;
        n.rig.root.position.set(n.x, n.y, n.z);
        n.rig.root.rotation.set(-norm.z * 0.35, n.rotY, norm.x * 0.35);
        animateCharacterRig(n.rig, {
          mode: 'RIDE',
          showUnderGear: true,
          time: elapsed + n.id,
          lean: carve * 0.35,
        }, dt);
        if (trackBuffer && Math.abs(n.z - playerPos.z) < 75 && Math.random() < 0.25) {
          trackBuffer.stamp(n.x, n.z, 0.55, 0.45, 0.25);
        }
      }
    }

    // Update Patrol Snowmobiles, 3★+ Chasing AI & Strobes
    for (const s of snowmobiles) {
      s.strobePhase += dt * 11;
      const flash = Math.sin(s.strobePhase) > 0;
      s.strobeL.material.color.setHex(flash ? 0xff2222 : 0x330000);
      s.strobeR.material.color.setHex(flash ? 0x001133 : 0x38bdf8);
      if (!s.mounted) {
        if (curAnarchy.wantedStars >= 3) {
          const dx = playerPos.x - s.x;
          const dz = playerPos.z - s.z;
          const dist = Math.hypot(dx, dz) || 0.01;
          if (dist > 7.2) {
            const chaseSpd = 16.0;
            s.x += (dx / dist) * chaseSpd * dt;
            s.z += (dz / dist) * chaseSpd * dt;
            s.rotY = Math.atan2(dx, dz);
            if (trackBuffer && Math.random() < 0.35) {
              trackBuffer.stamp(s.x, s.z, 0.85, 0.6, 0.45);
            }
          }
        }
        s.y = getHeight(s.x, s.z);
        s.group.position.set(s.x, s.y, s.z);
        s.group.rotation.y = s.rotY;
      }
    }

    // Update tumbling Yard-Sale KO debris physics
    for (let i = 0; i < debris.length; i++) {
      const d = debris[i];
      if (d.settled) continue;
      d.vy -= 26 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      const gY = getHeight(d.x, d.z) + 0.08;
      if (d.y <= gY) {
        d.y = gY;
        if (Math.abs(d.vy) > 2.2) {
          d.vy *= -0.34;
        } else {
          d.vy = 0;
        }
        d.vx *= 0.78;
        d.vz *= 0.78;
        d.rx *= 0.76;
        d.ry *= 0.76;
        d.rz *= 0.76;
        if (Math.abs(d.vx) < 0.15 && Math.abs(d.vz) < 0.15 && Math.abs(d.vy) < 0.2) {
          d.settled = true;
        }
      }
      d.mesh.position.set(d.x, d.y, d.z);
      d.mesh.rotation.x += d.rx * dt;
      d.mesh.rotation.y += d.ry * dt;
      d.mesh.rotation.z += d.rz * dt;
    }

    // Update Snowball Projectiles
    for (let i = snowballs.length - 1; i >= 0; i--) {
      const b = snowballs[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.vy -= 18 * dt;
      b.mesh.position.set(b.x, b.y, b.z);
      let remove = b.life <= 0 || b.y <= getHeight(b.x, b.z);
      for (const n of npcs) {
        if (!n.knockedOut && Math.hypot(n.x - b.x, n.z - b.z) < 2.2) {
          n.hp -= 52;
          n.staggerTimer = 0.4;
          fx.emitBurst(b.x, b.y, b.z, 0xe0f2fe, 14, true);
          audio.playPunch(true);
          if (n.hp <= 0) {
            n.knockedOut = true;
            n.vx = b.vx * 0.35;
            n.vy = 13;
            n.vz = b.vz * 0.35;
            n.ragVelX = 9;
            n.ragVelZ = 6;
            audio.playKO();
            commitAnarchy(addFeedEvent(curAnarchy, `SNOWBALL KO ON ${n.faction}!`));
          }
          remove = true;
          break;
        }
      }
      if (remove) {
        projGroup.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mesh.material.dispose();
        snowballs.splice(i, 1);
      }
    }

    // Step flying throwable alpine props (Chairs, Skis, Stanchions)
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (!p.thrown) continue;
      p.life -= dt;
      p.vy -= 20 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.x += dt * 13;
      p.mesh.rotation.y += dt * 9;
      let hit = false;
      for (const n of npcs) {
        if (!n.knockedOut && n.faction !== 'RIDER' && Math.hypot(n.x - p.x, n.z - p.z) < 2.3) {
          n.hp = 0;
          n.knockedOut = true;
          n.vx = p.vx * 0.6;
          n.vy = 14;
          n.vz = p.vz * 0.6;
          n.ragVelX = 11;
          n.ragVelZ = 9;
          spawnYardSale(n);
          audio.playPropSmash();
          audio.playKO();
          fx.emitBurst(p.x, p.y, p.z, 0xfacc15, 22, true);
          if (n.isChief) {
            chiefDefeated = true;
            audio.playCrowdCheer();
          }
          const lbl = p.kind === 'CHAIR' ? 'CHAIR SMASH KO' : (p.kind === 'SKI' ? 'SKI JAVELIN KO' : 'POLE SPEAR KO');
          commitAnarchy(addFeedEvent(
            {
              ...curAnarchy,
              score: (curAnarchy.score || 0) + 450,
              koCount: (curAnarchy.koCount || 0) + 1,
              koStreak: (curAnarchy.koStreak || 0) + 1,
            },
            `${p.kind === 'CHAIR' ? '🪑' : (p.kind === 'SKI' ? '⛷️' : '🚧')} ${lbl} +450!`
          ));
          hit = true;
          break;
        }
      }
      const gy = getHeight(p.x, p.z);
      if (hit || p.life <= 0 || p.y <= gy) {
        p.thrown = false;
        p.y = gy;
        p.vx = p.vy = p.vz = 0;
        p.mesh.position.set(p.x, p.y, p.z);
        p.mesh.rotation.x = 0;
      }
    }

    // Floating loot chain magnetic pickup
    for (let i = loot.length - 1; i >= 0; i--) {
      const l = loot[i];
      l.age += dt;
      l.mesh.rotation.y += dt * 3.5;
      l.mesh.position.y = l.y + 0.8 + Math.sin(l.age * 4) * 0.22;
      if (Math.hypot(l.x - playerPos.x, l.z - playerPos.z) < 3.6) {
        lootGroup.remove(l.mesh);
        l.mesh.geometry.dispose();
        l.mesh.material.dispose();
        loot.splice(i, 1);
        commitAnarchy(addFeedEvent(
          { ...curAnarchy, score: (curAnarchy.score || 0) + (l.isGold ? 750 : 350) },
          l.isGold ? 'LOOTED GOLD CHAIN +750!' : 'LOOTED SILVER CHAIN +350!'
        ));
      }
    }
  }

  function plowNPCs(px, pz, vx, vz, fx, audio, onKO) {
    let plowed = 0;
    for (const n of npcs) {
      if (n.knockedOut || n.faction === 'RIDER') continue;
      if (Math.hypot(n.x - px, n.z - pz) < 3.8) {
        n.knockedOut = true;
        n.hp = 0;
        n.vx = vx * 0.85 + (Math.random() - 0.5) * 8;
        n.vy = 16;
        n.vz = vz * 0.85 + (Math.random() - 0.5) * 8;
        n.ragVelX = 11;
        n.ragVelZ = 9;
        spawnYardSale(n);
        audio.playKO();
        fx.emitBurst(n.x, n.y + 1.1, n.z, 0xfacc15, 22, true);
        if (n.isChief) {
          chiefDefeated = true;
          audio.playCrowdCheer();
        }
        plowed++;
        if (onKO) onKO(n);
      }
    }
    return plowed;
  }

  function getChiefStatus() {
    if (!chiefNpc) return { active: false, hp: 0, maxHp: 420, defeated: chiefDefeated };
    const alive = !chiefNpc.knockedOut && chiefNpc.hp > 0;
    if (!alive) chiefDefeated = true;
    return {
      active: alive,
      hp: Math.max(0, Math.round(chiefNpc.hp)),
      maxHp: chiefNpc.maxHp,
      defeated: !alive,
    };
  }

  function grabNearestHostile(px, pz, maxDist = 4.2) {
    let best = null;
    let bestD = maxDist;
    for (const n of npcs) {
      if (n.knockedOut || n.faction === 'RIDER' || n.isGrabbed) continue;
      const d = Math.hypot(n.x - px, n.z - pz);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    if (best) {
      best.isGrabbed = true;
      best.windupTimer = 0;
      best.telegraphMesh.visible = false;
      best.vx = best.vy = best.vz = 0;
    }
    return best;
  }

  function throwGrabbedNpc(npc, dirX, dirZ, fx, audio) {
    if (!npc) return false;
    npc.isGrabbed = false;
    npc.isThrown = true;
    npc.airborne = true;
    npc.knockdownTimer = 1.6;
    npc.vx = dirX * 32;
    npc.vy = 11.5;
    npc.vz = dirZ * 32;
    npc.ragVelX = 11;
    npc.ragVelZ = 8;
    audio.playWhoosh();
    fx.emitPowderSpray(npc.x, npc.y, npc.z, Math.atan2(dirX, dirZ), 1.0, 8);
    return true;
  }

  function slamGrabbedNpc(npc, playerPos, fx, audio, onVictimHit) {
    if (!npc) return 0;
    npc.isGrabbed = false;
    npc.hp = Math.max(0, npc.hp - 95);
    npc.y = getHeight(playerPos.x, playerPos.z);
    npc.knockdownTimer = 1.8;
    npc.airborne = false;
    if (npc.hp <= 0) {
      npc.knockedOut = true;
      spawnYardSale(npc);
      if (npc.isChief) {
        chiefDefeated = true;
        audio.playCrowdCheer();
      }
    }
    fx.emitStompCrater(npc.x, npc.y, npc.z, 2.2);
    fx.emitBurst(npc.x, npc.y + 0.4, npc.z, 0xfacc15, 28, true);
    audio.playSlam();
    let hits = 1;
    // 5.8m shockwave launches every nearby hostile skier!
    for (const o of npcs) {
      if (o.id === npc.id || o.knockedOut || o.faction === 'RIDER') continue;
      const dx = o.x - npc.x;
      const dz = o.z - npc.z;
      const d = Math.hypot(dx, dz);
      if (d <= 5.8) {
        const nx = d > 0.01 ? dx / d : 1;
        const nz = d > 0.01 ? dz / d : 0;
        o.hp = Math.max(0, o.hp - 58);
        o.vx = nx * 22;
        o.vy = 14;
        o.vz = nz * 22;
        o.airborne = true;
        o.knockdownTimer = 1.4;
        if (o.hp <= 0) {
          o.knockedOut = true;
          spawnYardSale(o);
        }
        hits++;
        if (onVictimHit) onVictimHit(o, o.knockedOut);
      }
    }
    if (onVictimHit) onVictimHit(npc, npc.knockedOut);
    return hits;
  }

  return { npcs, snowmobiles, debris, props, spawnSnowball, spawnYardSale, findNearestHijackableSled, plowNPCs, getChiefStatus, grabNearestHostile, throwGrabbedNpc, slamGrabbedNpc, findNearestProp, throwProp, buryNpcInAvalanche, resetForZone, update };
}
