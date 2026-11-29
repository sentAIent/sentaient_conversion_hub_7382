import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

export function GlacialCalving() {
  const wallPos = useMemo(() => ({ x: 15, z: 720 }), []);
  const baseGroundY = getTerrainHeight(wallPos.x, wallPos.z);
  const [calvingActive, setCalvingActive] = useState(false);
  const [boulders, setBoulders] = useState([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.triggerGlacialCalving = () => {
        if (calvingActive) return;
        setCalvingActive(true);
        soundEngine.playIceFracture();
        soundEngine.playIceBoulderTumble();
        
        // Spawn tumbling ice boulders
        const list = [];
        for (let i = 0; i < 6; i++) {
          list.push({
            id: i,
            x: wallPos.x + (Math.random() - 0.5) * 16,
            y: baseGroundY + 18 + Math.random() * 8,
            z: wallPos.z + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 8,
            vy: -4 - Math.random() * 6,
            vz: -15 - Math.random() * 12,
            rotX: Math.random() * 2,
            rotZ: Math.random() * 2,
          });
        }
        setBoulders(list);
        if (window.setNotification) {
          window.setNotification("⚠️ SÉRAC COLLAPSE! Glacial ice avalanche cascading down couloir");
        }
        setTimeout(() => setCalvingActive(false), 9000);
      };
    }
  }, [calvingActive, wallPos, baseGroundY]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const player = window.playerWorldPos;

    // Check proximity trigger if riding directly underneath
    if (player && !calvingActive) {
      const d = Math.hypot(player.x - wallPos.x, player.z - wallPos.z);
      if (d < 18.0 && player.speed > 35) {
        if (window.triggerGlacialCalving) window.triggerGlacialCalving();
      }
    }

    // Boulder physics update
    if (boulders.length > 0) {
      setBoulders(prev => prev.map(b => {
        const ny = b.y + b.vy * dt;
        const groundY = getTerrainHeight(b.x, b.z);
        if (ny <= groundY + 0.8) {
          return {
            ...b,
            y: groundY + 0.8,
            vy: Math.abs(b.vy) * 0.4, // Bounce
            z: b.z + b.vz * dt,
            x: b.x + b.vx * dt,
          };
        }
        return {
          ...b,
          y: ny,
          vy: b.vy - 18 * dt,
          z: b.z + b.vz * dt,
          x: b.x + b.vx * dt,
        };
      }));
    }
  });

  return (
    <group position={[wallPos.x, baseGroundY, wallPos.z]}>
      {/* 1. Towering 35-Meter Hanging Sérac Ice Wall */}
      <mesh position={[0, 16, 0]}>
        <boxGeometry args={[36, 32, 12]} />
        <meshStandardMaterial
          color="#38bdf8"
          roughness={0.15}
          metalness={0.8}
          emissive="#0284c7"
          emissiveIntensity={0.35}
          transparent
          opacity={0.92}
        />
      </mesh>

      {/* Deep Rime Frost Crevasse Fissures */}
      {[-10, 0, 10].map((offsetX, idx) => (
        <mesh key={idx} position={[offsetX, 14, 6.2]} rotation={[0, 0, 0.1 * (idx - 1)]}>
          <planeGeometry args={[1.4, 26]} />
          <meshBasicMaterial color="#082f49" />
        </mesh>
      ))}

      {/* 2. Cascading Ice Boulders */}
      {boulders.map((b) => (
        <mesh
          key={b.id}
          position={[b.x - wallPos.x, b.y - baseGroundY, b.z - wallPos.z]}
          rotation={[b.rotX, 0, b.rotZ]}
        >
          <dodecahedronGeometry args={[1.8, 1]} />
          <meshStandardMaterial color="#e0f2fe" roughness={0.2} metalness={0.6} />
        </mesh>
      ))}
    </group>
  );
}
