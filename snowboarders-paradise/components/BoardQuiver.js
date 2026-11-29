import React, { useMemo } from 'react';
import * as THREE from 'three';

export const BOARD_ARCHETYPES = [
  {
    id: 'swallowtail',
    name: 'Powder Swallowtail',
    subtitle: 'The Deep Surfer (Baker & Niseko)',
    length: '164 cm',
    flexRating: '5/10 (Playful Surf)',
    profile: 'Directional Rocker + 3D Spoon Nose',
    colorTop: '#78350f', // Warm teak woodgrain
    colorAccent: '#06b6d4', // Cyan rail accents
    colorBase: '#0f172a',
    floatMult: 1.35,
    speedMult: 1.05,
    spinMult: 0.95,
    flipMult: 0.95,
    flexStiffness: 4.5,
    tagline: 'Effortless float in deep blower powder with loose surfy slash turns.',
  },
  {
    id: 'twin',
    name: 'Twin Freestyle',
    subtitle: 'The Park & Trick Beast (SSX Style)',
    length: '154 cm',
    flexRating: '4/10 (Spring Pop)',
    profile: 'True Twin Centered Camber',
    colorTop: '#1e1b4b', // Deep indigo
    colorAccent: '#ec4899', // Hot neon magenta
    colorBase: '#ffffff',
    floatMult: 1.0,
    speedMult: 1.0,
    spinMult: 1.25, // +25% faster spins
    flipMult: 1.25, // +25% faster flips
    flexStiffness: 6.0,
    tagline: 'Symmetrical twin shape for rapid spins, switch riding, and buttery pop on rails.',
  },
  {
    id: 'gun',
    name: 'Big-Mountain Gun',
    subtitle: 'The Speed Demon (Alaska & Zermatt)',
    length: '168 cm',
    flexRating: '9/10 (Rock-Solid Stiff)',
    profile: 'Aggressive High-Speed Directional Camber',
    colorTop: '#09090b', // Matte raw carbon fiber
    colorAccent: '#eab308', // Metallic gold race stripe
    colorBase: '#0284c7',
    floatMult: 1.15,
    speedMult: 1.22, // +22% top-speed
    spinMult: 0.85,
    flipMult: 0.85,
    flexStiffness: 9.5,
    tagline: 'Stiff directional missile designed for chatter-free stability at 130+ km/h.',
  },
  {
    id: 'shaun_white_pipe',
    name: 'Shaun White Superpipe 160',
    subtitle: 'Flying Tomato Olympic Carbon (Unlocked)',
    length: '160 cm',
    flexRating: '8/10 (Superpipe Snap)',
    profile: 'Pure High-Camber + Carbon Backbone',
    colorTop: '#dc2626',
    colorAccent: '#ffffff',
    colorBase: '#020617',
    floatMult: 1.1,
    speedMult: 1.18,
    spinMult: 1.35,
    flipMult: 1.35,
    flexStiffness: 8.5,
    tagline: 'Shaun White signature deck engineered for massive 25ft amplitude in the 22-foot Superpipe.',
  },
  {
    id: 'travis_rice_orca',
    name: 'Travis Rice Orca Apex 158',
    subtitle: 'Natural Selection Backcountry King (Unlocked)',
    length: '158 cm',
    flexRating: '7/10 (Power Pop)',
    profile: 'C2 Whale Tail Directional Camber',
    colorTop: '#0f172a',
    colorAccent: '#38bdf8',
    colorBase: '#38bdf8',
    floatMult: 1.45,
    speedMult: 1.15,
    spinMult: 1.2,
    flipMult: 1.2,
    flexStiffness: 7.5,
    tagline: 'Travis Rice apex pillow popper and cliff stomper with maximum deep powder float.',
  },
  {
    id: 'chloe_kim_gold',
    name: 'Chloe Kim Gold Honeycomb 154',
    subtitle: 'Triple Gold X-Games Edition (Unlocked)',
    length: '154 cm',
    flexRating: '6/10 (Butter Flex)',
    profile: 'True Twin Honeycomb Core',
    colorTop: '#eab308',
    colorAccent: '#fef08a',
    colorBase: '#f59e0b',
    floatMult: 1.15,
    speedMult: 1.12,
    spinMult: 1.3,
    flipMult: 1.3,
    flexStiffness: 6.5,
    tagline: 'Chloe Kim signature deck tuned for effortless Cab 1080s and clean technical spins.',
  },
  {
    id: 'torstein_asym',
    name: 'Torstein Horgmo Shred-Bot 156',
    subtitle: 'Triple Cork Tech Wizard (Unlocked)',
    length: '156 cm',
    flexRating: '5/10 (Urban Flex)',
    profile: 'Asymmetrical Rail-Lock Rocker',
    colorTop: '#6366f1',
    colorAccent: '#a855f7',
    colorBase: '#1e1b4b',
    floatMult: 1.05,
    speedMult: 1.1,
    spinMult: 1.4,
    flipMult: 1.4,
    flexStiffness: 5.5,
    tagline: 'Torstein signature park machine built for insane rail balance and rapid multi-axis spins.',
  },
];

let activeBoardId = 'swallowtail';

export function getActiveBoardId() {
  return activeBoardId;
}

export function setActiveBoardId(id) {
  if (BOARD_ARCHETYPES.some(b => b.id === id)) {
    activeBoardId = id;
    if (typeof window !== 'undefined') {
      window.activeBoardId = id;
    }
  }
}

export function getBoardConfig(id = activeBoardId) {
  return BOARD_ARCHETYPES.find(b => b.id === id) || BOARD_ARCHETYPES[0];
}

// Procedural 3D Snowboard Geometry with Authentic Tip/Tail Profile & Dynamic Flex
export function SnowboardModel({ archetype = 'swallowtail', flexAmount = 0 }) {
  const cfg = getBoardConfig(archetype);

  // Generate parametric snowboard geometry conforming to archetype profile
  const { deckGeo, baseGeo } = useMemo(() => {
    // 32 longitudinal segments along Z, 6 lateral segments along X
    const length = archetype === 'gun' ? 3.4 : (archetype === 'twin' ? 2.9 : 3.2);
    const width = 0.58;
    const waist = 0.50; // Sidecut waist narrowing

    const plane = new THREE.PlaneGeometry(width, length, 8, 32);
    const pos = plane.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i); // Longitudinal along board length (-length/2 to +length/2)
      const normY = y / (length * 0.5); // -1 (tail) to +1 (nose)

      // 1. Sidecut hourglass contour
      const sidecutFactor = 1.0 - (1.0 - Math.abs(normY)) * (1.0 - waist / width);
      pos.setX(i, x * sidecutFactor);

      // 2. Camber & Rocker tip curves
      let curveZ = 0;
      if (archetype === 'swallowtail') {
        // Large upturned rockered nose, split swallowtail
        if (normY > 0.6) {
          const t = (normY - 0.6) / 0.4;
          curveZ = t * t * 0.16; // Upturned spoon nose
        } else if (normY < -0.7) {
          const t = (-normY - 0.7) / 0.3;
          curveZ = t * t * 0.08; // Mild tail kick
          // Cut in swallowtail notch at center tail
          if (Math.abs(x) < 0.16) {
            pos.setY(i, y + t * 0.22);
          }
        }
      } else if (archetype === 'twin') {
        // Symmetrical twin camber with dual kickers
        if (Math.abs(normY) > 0.65) {
          const t = (Math.abs(normY) - 0.65) / 0.35;
          curveZ = t * t * 0.14;
        } else {
          // Camber arch between bindings
          curveZ = -Math.cos(normY * Math.PI) * 0.02;
        }
      } else {
        // Big-Mountain Gun: long aggressive nose, stiff micro tail
        if (normY > 0.7) {
          const t = (normY - 0.7) / 0.3;
          curveZ = t * t * 0.15;
        } else if (normY < -0.8) {
          const t = (-normY - 0.8) / 0.2;
          curveZ = t * t * 0.06;
        } else {
          curveZ = -Math.cos(normY * Math.PI) * 0.025; // Stiff camber
        }
      }

      pos.setZ(i, curveZ);
    }

    plane.computeVertexNormals();

    const basePlane = plane.clone();
    basePlane.rotateY(Math.PI); // Backside for base graphics

    return { deckGeo: plane, baseGeo: basePlane };
  }, [archetype]);

  // Clone geometry and apply real-time procedural flex curvature
  const flexedGeo = useMemo(() => {
    const cloned = deckGeo.clone();
    const pos = cloned.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const z = pos.getZ(i);
      // Flex causes parabolic bending along length: positive flexAmount curls nose/tail upward
      const flexCurve = (y * y) * (flexAmount * 0.25);
      pos.setZ(i, z + flexCurve);
    }
    cloned.computeVertexNormals();
    return cloned;
  }, [deckGeo, flexAmount]);

  return (
    <group position={[0, -0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
      {/* 1. Snowboard Top Sheet with Archetype Materials */}
      <mesh geometry={flexedGeo} castShadow receiveShadow>
        <meshStandardMaterial
          color={cfg.colorTop}
          roughness={0.4}
          metalness={archetype === 'gun' ? 0.65 : 0.15}
        />
      </mesh>

      {/* 2. Metallic Steel Edges & Rail Accent Lines */}
      <mesh position={[0, 0, -0.005]} geometry={flexedGeo}>
        <meshStandardMaterial
          color={cfg.colorAccent}
          emissive={cfg.colorAccent}
          emissiveIntensity={0.3}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>

      {/* 3. High-Density Sintered Running Base */}
      <mesh position={[0, 0, -0.01]} geometry={flexedGeo}>
        <meshStandardMaterial
          color={cfg.colorBase}
          roughness={0.3}
          metalness={0.2}
        />
      </mesh>

      {/* 4. Realistic Bindings with Highbacks & Ratchet Straps */}
      {/* Front Binding */}
      <group position={[0, 0.48, 0.06]}>
        {/* Footbed Baseplate */}
        <mesh>
          <boxGeometry args={[0.26, 0.32, 0.06]} />
          <meshStandardMaterial color="#1e293b" roughness={0.8} />
        </mesh>
        {/* Curved Highback */}
        <mesh position={[0, -0.14, 0.12]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[0.24, 0.04, 0.22]} />
          <meshStandardMaterial color="#0f172a" roughness={0.7} />
        </mesh>
        {/* Ankle Strap */}
        <mesh position={[0, 0.02, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.13, 0.022, 6, 12, Math.PI]} />
          <meshStandardMaterial color={cfg.colorAccent} roughness={0.5} />
        </mesh>
      </group>

      {/* Rear Binding */}
      <group position={[0, -0.48, 0.06]}>
        {/* Footbed Baseplate */}
        <mesh>
          <boxGeometry args={[0.26, 0.32, 0.06]} />
          <meshStandardMaterial color="#1e293b" roughness={0.8} />
        </mesh>
        {/* Curved Highback */}
        <mesh position={[0, -0.14, 0.12]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[0.24, 0.04, 0.22]} />
          <meshStandardMaterial color="#0f172a" roughness={0.7} />
        </mesh>
        {/* Ankle Strap */}
        <mesh position={[0, 0.02, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.13, 0.022, 6, 12, Math.PI]} />
          <meshStandardMaterial color={cfg.colorAccent} roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}
