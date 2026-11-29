import React, { useMemo } from 'react';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';

// Deterministic placement of natural fallen logs and mountain rails along freeride lines
export const RAIL_FEATURES = [
  { id: 'log_upper_0', type: 'log', x: -28, z: 575, length: 38, rotY: 0.14, radius: 1.4 },
  { id: 'rail_headwall_1', type: 'metal', x: 22, z: 485, length: 44, rotY: -0.06, radius: 0.75 },
  { id: 'rail_cliff1_lip', type: 'metal', x: -14, z: 92, length: 48, rotY: 0.04, radius: 0.75 },
  { id: 'log_east_bowl', type: 'log', x: 135, z: -120, length: 54, rotY: -0.24, radius: 1.6 },
  { id: 'rail_mid_couloir', type: 'metal', x: 4, z: -345, length: 62, rotY: 0.02, radius: 0.75 },
  { id: 'log_lower_glade', type: 'log', x: -75, z: -690, length: 48, rotY: 0.16, radius: 1.5 },
  { id: 'rail_lodge_deck', type: 'metal', x: 42, z: -890, length: 45, rotY: -0.08, radius: 0.8 },
];

// Helper for Player.js: find if rider is in snap range of any rail
export function getNearestRail(px, py, pz, threshold = 6.0) {
  for (const rail of RAIL_FEATURES) {
    const groundY = getTerrainHeight(rail.x, rail.z);
    const railY = groundY + (rail.type === 'log' ? rail.radius + 1.2 : 3.5);

    // Rail endpoints in world coordinates
    const halfL = rail.length * 0.5;
    const sinY = Math.sin(rail.rotY);
    const cosY = Math.cos(rail.rotY);

    // Vector from rail center to player
    const dx = px - rail.x;
    const dz = pz - rail.z;

    // Project along rail axis
    const t = -dx * sinY - dz * cosY; // longitudinal coordinate along rail (-halfL to +halfL)

    if (t >= -halfL - 2.0 && t <= halfL + 2.0) {
      // Perpendicular lateral distance
      const perpDist = Math.abs(dx * cosY - dz * sinY);
      const vertDist = Math.abs(py - railY);

      if (perpDist < threshold && vertDist < threshold + 2.5) {
        // Point on rail axis
        const railPtX = rail.x - sinY * t;
        const railPtZ = rail.z - cosY * t;
        const ptGroundY = getTerrainHeight(railPtX, railPtZ);
        const ptY = ptGroundY + (rail.type === 'log' ? rail.radius + 1.2 : 3.5);

        return {
          rail,
          t: (t + halfL) / rail.length, // normalized 0 to 1
          worldPos: new THREE.Vector3(railPtX, ptY, railPtZ),
          tangent: new THREE.Vector3(-sinY, 0, -cosY).normalize(),
          railY: ptY,
          isEnd: t >= halfL - 1.0,
        };
      }
    }
  }
  return null;
}

export function Rails() {
  const railsData = useMemo(() => {
    return RAIL_FEATURES.map((rail) => {
      const groundY = getTerrainHeight(rail.x, rail.z);
      const y = groundY + (rail.type === 'log' ? rail.radius + 0.8 : 3.2);
      return { ...rail, y };
    });
  }, []);

  return (
    <group>
      {railsData.map((rail) => {
        const isLog = rail.type === 'log';
        return (
          <group key={rail.id} position={[rail.x, rail.y, rail.z]} rotation={[0, rail.rotY, 0]}>
            {isLog ? (
              // Natural Backcountry Timber Log
              <group>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[rail.radius, rail.radius * 1.1, rail.length, 14]} />
                  <meshStandardMaterial color="#452a17" roughness={0.9} metalness={0.05} />
                </mesh>
                {/* Top Packed Snow Cap */}
                <mesh position={[0, rail.radius * 0.75, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[rail.radius * 0.65, rail.radius * 0.7, rail.length * 0.96, 12, 1, false, 0, Math.PI]} />
                  <meshStandardMaterial color="#f8fafc" roughness={0.65} metalness={0.02} />
                </mesh>
                {/* Support Log Burls / Snow Stanchions */}
                {[-rail.length * 0.38, rail.length * 0.38].map((sX, idx) => (
                  <mesh key={idx} position={[0, -rail.radius * 0.9, sX]}>
                    <cylinderGeometry args={[rail.radius * 0.85, rail.radius * 1.2, 4.0, 10]} />
                    <meshStandardMaterial color="#2d1c0c" roughness={0.95} />
                  </mesh>
                ))}
              </group>
            ) : (
              // Pro Steel Couloir Rail
              <group>
                {/* Main Grind Pipe */}
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[rail.radius, rail.radius, rail.length, 16]} />
                  <meshStandardMaterial color="#334155" roughness={0.25} metalness={0.95} />
                </mesh>
                {/* High-Vis Top Edge Yellow Indicator */}
                <mesh position={[0, rail.radius + 0.05, 0]}>
                  <boxGeometry args={[rail.radius * 0.8, 0.1, rail.length * 0.98]} />
                  <meshBasicMaterial color="#facc15" />
                </mesh>
                {/* A-Frame Welded Support Legs */}
                {[-rail.length * 0.42, 0, rail.length * 0.42].map((sX, idx) => (
                  <group key={idx} position={[0, -1.8, sX]}>
                    <mesh position={[-1.2, 0, 0]} rotation={[0, 0, 0.2]}>
                      <cylinderGeometry args={[0.35, 0.35, 3.8, 8]} />
                      <meshStandardMaterial color="#1e293b" metalness={0.9} />
                    </mesh>
                    <mesh position={[1.2, 0, 0]} rotation={[0, 0, -0.2]}>
                      <cylinderGeometry args={[0.35, 0.35, 3.8, 8]} />
                      <meshStandardMaterial color="#1e293b" metalness={0.9} />
                    </mesh>
                  </group>
                ))}
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
}
