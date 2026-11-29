// Urban Maintenance Street Rail Jam & Industrial Jib Sector
// Features a 24-stair double-kink handrail, shipping container wallrides, picnic tables,
// dumpster jibs, industrial street lamps, and registration for seamless 50-50 grinds.

import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { RAIL_FEATURES } from './Rails';

// Register street rails into the core rail system on load
const STREET_RAIL_SPECS = [
  { id: 'street_double_kink_rail', type: 'metal', x: 35, z: -710, length: 36, rotY: 0.05, radius: 0.75 },
  { id: 'street_container_coping', type: 'metal', x: 42, z: -755, length: 32, rotY: -0.15, radius: 0.7 },
  { id: 'street_picnic_table_rail', type: 'log', x: 26, z: -785, length: 24, rotY: 0.12, radius: 1.1 },
];

export function StreetPark({ active = true }) {
  useEffect(() => {
    STREET_RAIL_SPECS.forEach((spec) => {
      if (!RAIL_FEATURES.some((r) => r.id === spec.id)) {
        RAIL_FEATURES.push(spec);
      }
    });
  }, []);

  const baseY = getTerrainHeight(35, -740);

  return (
    <group position={[35, baseY, -740]}>
      {/* 1. 24-STAIR URBAN CONCRETE STAIRCASE & DOUBLE KINK HANDRAIL */}
      <group position={[0, 0, 30]}>
        {/* Concrete Steps Foundation */}
        {Array.from({ length: 12 }).map((_, idx) => (
          <mesh key={idx} position={[0, -idx * 0.4, -idx * 1.6]}>
            <boxGeometry args={[8.5, 0.42, 1.8]} />
            <meshStandardMaterial color="#4a4d52" roughness={0.85} />
          </mesh>
        ))}

        {/* Double Kink Industrial Yellow Handrail */}
        <group position={[2.2, 1.2, -9.6]}>
          {/* Main rail tube */}
          <mesh rotation={[0.26, 0, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 24, 12]} />
            <meshStandardMaterial
              color="#ffd700"
              metalness={0.9}
              roughness={0.15}
              emissive="#ffaa00"
              emissiveIntensity={0.25}
            />
          </mesh>
          {/* Support stanchions */}
          {[-8, -3, 2, 7].map((pz, idx) => (
            <mesh key={idx} position={[0, -1.2, pz]}>
              <cylinderGeometry args={[0.06, 0.06, 2.4, 8]} />
              <meshStandardMaterial color="#222222" metalness={0.9} />
            </mesh>
          ))}
        </group>

        {/* Center Kink Rail */}
        <group position={[-2.2, 1.2, -9.6]}>
          <mesh rotation={[0.26, 0, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 24, 12]} />
            <meshStandardMaterial
              color="#00e5ff"
              metalness={0.9}
              roughness={0.15}
              emissive="#00b0ff"
              emissiveIntensity={0.3}
            />
          </mesh>
          {[-8, -3, 2, 7].map((pz, idx) => (
            <mesh key={idx} position={[0, -1.2, pz]}>
              <cylinderGeometry args={[0.06, 0.06, 2.4, 8]} />
              <meshStandardMaterial color="#222222" metalness={0.9} />
            </mesh>
          ))}
        </group>
      </group>

      {/* 2. INDUSTRIAL SHIPPING CONTAINER WALLRIDE */}
      <group position={[7, 1.8, -15]} rotation={[0, -0.15, 0]}>
        {/* Red 40ft Shipping Container */}
        <mesh position={[0, 1.6, 0]}>
          <boxGeometry args={[3.2, 3.2, 12.0]} />
          <meshStandardMaterial color="#b22222" roughness={0.6} metalness={0.4} />
        </mesh>
        {/* Blue Stacked Container */}
        <mesh position={[0, 4.8, -1.2]}>
          <boxGeometry args={[3.2, 3.2, 12.0]} />
          <meshStandardMaterial color="#1e3f66" roughness={0.6} metalness={0.4} />
        </mesh>
        {/* Angled Plywood Snow Wallride Ramp */}
        <mesh position={[-2.4, 2.2, 0]} rotation={[0, 0, -0.42]}>
          <boxGeometry args={[0.2, 4.5, 11.5]} />
          <meshStandardMaterial color="#d4a373" roughness={0.7} />
        </mesh>
        {/* Top Coping Grind Pipe */}
        <mesh position={[-1.6, 3.8, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 12.0, 12]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#dddddd" metalness={0.95} roughness={0.1} />
        </mesh>
      </group>

      {/* 3. WOODEN PICNIC TABLES (FLAT-GROUND BUTTER & TAP JIB) */}
      <group position={[-9, 0.6, -45]} rotation={[0, 0.12, 0]}>
        {/* Table top */}
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[1.8, 0.12, 5.0]} />
          <meshStandardMaterial color="#8b5a2b" roughness={0.8} />
        </mesh>
        {/* Left Bench */}
        <mesh position={[-1.3, 0.45, 0]}>
          <boxGeometry args={[0.5, 0.08, 5.0]} />
          <meshStandardMaterial color="#8b5a2b" roughness={0.8} />
        </mesh>
        {/* Right Bench */}
        <mesh position={[1.3, 0.45, 0]}>
          <boxGeometry args={[0.5, 0.08, 5.0]} />
          <meshStandardMaterial color="#8b5a2b" roughness={0.8} />
        </mesh>
        {/* Snow kicker onto table */}
        <mesh position={[0, 0.4, 3.5]} rotation={[0.3, 0, 0]}>
          <boxGeometry args={[2.4, 0.3, 2.6]} />
          <meshStandardMaterial color="#e8f3ff" roughness={0.4} />
        </mesh>
      </group>

      {/* 4. GREEN INDUSTRIAL DUMPSTER JIB */}
      <group position={[-2, 1.1, -25]} rotation={[0, 0.25, 0]}>
        <mesh position={[0, 0.9, 0]}>
          <boxGeometry args={[2.5, 1.8, 4.2]} />
          <meshStandardMaterial color="#2d5a27" roughness={0.6} metalness={0.5} />
        </mesh>
        {/* Dumpster steel lip */}
        <mesh position={[0, 1.85, 0]}>
          <boxGeometry args={[2.6, 0.1, 4.3]} />
          <meshStandardMaterial color="#ffcc00" emissive="#ffaa00" emissiveIntensity={0.2} />
        </mesh>
      </group>

      {/* 5. HALOGEN STREET STADIUM FLOODLIGHTS */}
      <group position={[14, 0, 15]}>
        <mesh position={[0, 6, 0]}>
          <cylinderGeometry args={[0.15, 0.2, 12, 8]} />
          <meshStandardMaterial color="#222222" metalness={0.8} />
        </mesh>
        {/* Crossbar with quad lamps */}
        <mesh position={[0, 12, 0]}>
          <boxGeometry args={[3.2, 0.3, 0.4]} />
          <meshStandardMaterial color="#333333" />
        </mesh>
        {[-1.2, -0.4, 0.4, 1.2].map((lx, idx) => (
          <group key={idx} position={[lx, 12, 0.3]}>
            <mesh>
              <boxGeometry args={[0.6, 0.5, 0.3]} />
              <meshStandardMaterial color="#fffbe6" emissive="#fff8db" emissiveIntensity={1.8} />
            </mesh>
          </group>
        ))}
        <spotLight
          position={[0, 12, 1]}
          target-position={[-10, 0, -30]}
          color="#fff8db"
          intensity={3.5}
          distance={60}
          angle={0.8}
        />
      </group>
    </group>
  );
}
