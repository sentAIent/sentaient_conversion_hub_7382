import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { soundEngine } from './SoundEngine';

export const PILLOW_STACKS = [
  { id: 1, pos: [-75, 120, 420], radius: 4.5, height: 2.2 },
  { id: 2, pos: [-82, 108, 395], radius: 3.8, height: 1.8 },
  { id: 3, pos: [-88, 96, 370], radius: 4.2, height: 2.0 },
  { id: 4, pos: [-72, 85, 345], radius: 5.0, height: 2.4 },
  { id: 5, pos: [-95, 72, 320], radius: 4.0, height: 1.9 },
  { id: 6, pos: [-84, 60, 290], radius: 4.6, height: 2.1 },
  { id: 7, pos: [-78, 48, 260], radius: 3.6, height: 1.7 },
  { id: 8, pos: [-90, 36, 230], radius: 4.8, height: 2.3 }
];

export function PillowField({ playerPos, onPillowTap }) {
  const [pillowStreak, setPillowStreak] = useState(0);
  const lastTapTimeRef = useRef(0);
  const tappedIdsRef = useRef(new Set());

  useFrame(({ clock }) => {
    const p = playerPos || (typeof window !== 'undefined' ? window.playerWorldPos : null);
    if (!p) return;
    const now = clock.getElapsedTime();

    // Reset streak if more than 3.5s elapsed between pillow bounces
    if (now - lastTapTimeRef.current > 3.5 && pillowStreak > 0) {
      setPillowStreak(0);
      tappedIdsRef.current.clear();
    }

    PILLOW_STACKS.forEach((pillow) => {
      if (tappedIdsRef.current.has(pillow.id)) return;
      const dx = p.x - pillow.pos[0];
      const dy = p.y - pillow.pos[1];
      const dz = p.z - pillow.pos[2];
      const distXZ = Math.hypot(dx, dz);

      // Check if rider is landing on pillow top surface
      if (distXZ < pillow.radius && Math.abs(dy) < 2.5) {
        tappedIdsRef.current.add(pillow.id);
        lastTapTimeRef.current = now;
        soundEngine.playPillowBounce();

        setPillowStreak((prev) => {
          const next = prev + 1;
          if (typeof window !== 'undefined' && window.addPoints) {
            window.addPoints(500 * next);
          }
          if (onPillowTap) onPillowTap(next);
          return next;
        });
      }
    });
  });

  return (
    <group>
      {PILLOW_STACKS.map((pillow) => (
        <group key={pillow.id} position={pillow.pos}>
          {/* Base Granite Boulder Core */}
          <mesh castShadow receiveShadow position={[0, -0.6, 0]}>
            <dodecahedronGeometry args={[pillow.radius * 0.85, 1]} />
            <meshStandardMaterial color="#475569" roughness={0.9} />
          </mesh>

          {/* Overhanging Fluffy Powder Mushroom Pillow Cap */}
          <mesh castShadow receiveShadow position={[0, pillow.height * 0.4, 0]}>
            <sphereGeometry args={[pillow.radius, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial
              color="#f8fafc"
              roughness={0.8}
              metalness={0.05}
            />
          </mesh>

          {/* Snow Pillow Rim Lip */}
          <mesh position={[0, pillow.height * 0.1, 0]}>
            <torusGeometry args={[pillow.radius * 0.95, 0.45, 8, 16]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
