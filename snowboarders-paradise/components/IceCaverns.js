import React, { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';

// Global Ice Cavern state
if (typeof window !== 'undefined') {
  window.isInIceCavern = false;
}

export function IceCaverns() {
  const stalactites = useMemo(() => {
    const items = [];
    // Generate 32 hanging icicles along the tunnel path (Z from 340 down to 160)
    for (let i = 0; i < 32; i++) {
      const z = 340 - i * 5.6;
      const x = (Math.sin(i * 1.3) * 6.0);
      const groundY = getTerrainHeight(x, z);
      const ceilingY = groundY + 7.5;
      const length = 2.0 + (i % 3) * 1.2;
      items.push({
        position: [x, ceilingY, z],
        length,
        radius: 0.35 + (i % 4) * 0.1,
        color: i % 2 === 0 ? '#38bdf8' : '#818cf8'
      });
    }
    return items;
  }, []);

  // Tunnel rib arches along the path
  const arches = useMemo(() => {
    const list = [];
    for (let i = 0; i < 18; i++) {
      const z = 340 - i * 10;
      const x = Math.sin(i * 0.7) * 3;
      const y = getTerrainHeight(x, z);
      list.push({ position: [x, y + 2, z] });
    }
    return list;
  }, []);

  useFrame(() => {
    if (typeof window === 'undefined' || !window.playerPos) return;
    const { x, z } = window.playerPos;

    // Check if player is riding inside the glacial chasm tunnel
    if (z <= 350 && z >= 150 && Math.abs(x) < 14) {
      window.isInIceCavern = true;
    } else {
      window.isInIceCavern = false;
    }
  });

  return (
    <group>
      {/* Glacial Cave Entrance Arch at Z=350 */}
      <group position={[0, getTerrainHeight(0, 350) + 2, 350]}>
        <mesh castShadow receiveShadow>
          <torusGeometry args={[8, 2.2, 8, 16, Math.PI]} />
          <meshStandardMaterial
            color="#0284c7"
            roughness={0.1}
            metalness={0.8}
            emissive="#0369a1"
            emissiveIntensity={0.4}
          />
        </mesh>
        {/* Glow beacon */}
        <pointLight color="#38bdf8" intensity={2.5} distance={20} />
      </group>

      {/* Subterranean Arch Ribs */}
      {arches.map((arch, idx) => (
        <mesh key={idx} position={arch.position} rotation={[0, 0, 0]}>
          <torusGeometry args={[7.5, 1.2, 6, 12, Math.PI]} />
          <meshStandardMaterial
            color="#0369a1"
            roughness={0.2}
            metalness={0.7}
            emissive="#0ea5e9"
            emissiveIntensity={0.25}
          />
        </mesh>
      ))}

      {/* Hanging Bioluminescent Stalactites */}
      {stalactites.map((st, idx) => (
        <group key={idx} position={st.position}>
          <mesh rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[st.radius, st.length, 6]} />
            <meshStandardMaterial
              color={st.color}
              emissive={st.color}
              emissiveIntensity={0.8}
              roughness={0.05}
              metalness={0.9}
            />
          </mesh>
          {idx % 4 === 0 && (
            <pointLight color={st.color} intensity={1.2} distance={8} />
          )}
        </group>
      ))}

      {/* Blue Ice Slide Floor - frictionless glassy track */}
      <mesh
        position={[0, getTerrainHeight(0, 250) + 0.05, 250]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[14, 200, 1, 30]} />
        <meshStandardMaterial
          color="#38bdf8"
          roughness={0.02}
          metalness={0.6}
          emissive="#0284c7"
          emissiveIntensity={0.3}
          transparent
          opacity={0.85}
        />
      </mesh>

      {/* Waterfall Cliff Arch Exit at Z=150 */}
      <group position={[0, getTerrainHeight(0, 150) + 2, 150]}>
        <mesh castShadow receiveShadow>
          <torusGeometry args={[8.5, 2.5, 8, 16, Math.PI]} />
          <meshStandardMaterial
            color="#0ea5e9"
            roughness={0.1}
            metalness={0.8}
            emissive="#38bdf8"
            emissiveIntensity={0.5}
          />
        </mesh>
        <pointLight color="#67e8f9" intensity={3.0} distance={25} />
      </group>
    </group>
  );
}
