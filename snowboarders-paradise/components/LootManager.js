import React, { useState, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';
import { recordGearLooted, recordChainLooted } from './GameModeManager';

export const GEAR_DEFINITIONS = {
  skis: { name: 'CARBON SKIS', pts: 250, color: '#06b6d4', emissive: '#0891b2' },
  poles: { name: 'TITANIUM POLES', pts: 150, color: '#f59e0b', emissive: '#d97706' },
  goggles: { name: 'MIRRORED GOGGLES', pts: 200, color: '#ec4899', emissive: '#db2777' },
  helmet: { name: 'PRO FREERIDE HELMET', pts: 300, color: '#a855f7', emissive: '#9333ea' },
  silver_chain: { name: 'STERLING SILVER ROPE CHAIN', pts: 500, color: '#e2e8f0', emissive: '#94a3b8' },
  gold_chain: { name: '18K SOLID GOLD ROPE CHAIN', pts: 1200, color: '#f59e0b', emissive: '#fbbf24' },
};

export function LootManager() {
  const [lootItems, setLootItems] = useState([]);
  const lootRef = useRef([]);

  useEffect(() => {
    const syncLoot = () => {
      if (window.droppedLoot) {
        setLootItems([...window.droppedLoot]);
        lootRef.current = window.droppedLoot;
      }
    };
    const interval = setInterval(syncLoot, 150);
    return () => clearInterval(interval);
  }, []);

  useFrame((_, delta) => {
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
    if (!player || !window.droppedLoot || window.droppedLoot.length === 0) return;

    const dt = Math.min(delta, 0.05);
    let lootChanged = false;

    window.droppedLoot = window.droppedLoot.filter((item) => {
      const pos = item.position;
      const dx = pos[0] - player.x;
      const dz = pos[2] - player.z;
      const dist = Math.hypot(dx, dz);

      // Magnetic suction when within 4.5m
      if (dist < 4.5 && dist > 1.2) {
        pos[0] -= (dx / dist) * 8.0 * dt;
        pos[2] -= (dz / dist) * 8.0 * dt;
        lootChanged = true;
      }

      // Collect when close
      if (dist <= 1.2) {
        const def = GEAR_DEFINITIONS[item.type] || GEAR_DEFINITIONS.skis;
        if (item.type === 'gold_chain') {
          soundEngine.playGoldChainPickup();
          recordChainLooted(item.type, def.pts);
        } else if (item.type === 'silver_chain') {
          soundEngine.playSilverChainPickup();
          recordChainLooted(item.type, def.pts);
        } else {
          soundEngine.playLootPickup();
          recordGearLooted(item.type, def.pts);
        }

        if (typeof window !== 'undefined') {
          window.lastLootCollected = {
            name: def.name,
            pts: def.pts,
            time: Date.now(),
            isChain: item.type === 'gold_chain' || item.type === 'silver_chain',
            isGold: item.type === 'gold_chain',
          };
        }
        lootChanged = true;
        return false; // Remove item
      }
      return true;
    });

    if (lootChanged) {
      setLootItems([...window.droppedLoot]);
    }
  });

  return (
    <group name="loot_manager_root">
      {lootItems.map((item, i) => (
        <LootItemMesh key={item.id || i} item={item} />
      ))}
    </group>
  );
}

function LootItemMesh({ item }) {
  const meshRef = useRef();
  const def = GEAR_DEFINITIONS[item.type] || GEAR_DEFINITIONS.skis;
  const terrainY = getTerrainHeight(item.position[0], item.position[2]);

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.getElapsedTime();
    // Subtle float & rotation
    meshRef.current.position.y = terrainY + 0.45 + Math.sin(t * 3 + (item.seed || 0)) * 0.12;
    meshRef.current.rotation.y += 0.02;
  });

  return (
    <group ref={meshRef} position={[item.position[0], terrainY + 0.45, item.position[2]]}>
      {/* Glowing Ground Halo */}
      <mesh position={[0, -0.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.5, 0.9, 16]} />
        <meshBasicMaterial color={def.color} transparent opacity={0.65} side={THREE.DoubleSide} />
      </mesh>

      {/* Item Geometry Based on Archetype */}
      {item.type === 'skis' && (
        <group scale={[0.8, 0.8, 0.8]}>
          <mesh position={[-0.15, 0, 0]}>
            <boxGeometry args={[0.12, 0.04, 1.8]} />
            <meshStandardMaterial color={def.color} emissive={def.emissive} metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0.15, 0, 0]}>
            <boxGeometry args={[0.12, 0.04, 1.8]} />
            <meshStandardMaterial color={def.color} emissive={def.emissive} metalness={0.7} roughness={0.3} />
          </mesh>
        </group>
      )}

      {item.type === 'poles' && (
        <group scale={[0.85, 0.85, 0.85]} rotation={[0.4, 0.4, 0]}>
          <mesh position={[-0.1, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 1.4, 6]} />
            <meshStandardMaterial color={def.color} emissive={def.emissive} metalness={0.9} />
          </mesh>
          <mesh position={[0.1, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 1.4, 6]} />
            <meshStandardMaterial color={def.color} emissive={def.emissive} metalness={0.9} />
          </mesh>
        </group>
      )}

      {item.type === 'goggles' && (
        <group scale={[0.9, 0.9, 0.9]}>
          <mesh>
            <cylinderGeometry args={[0.3, 0.3, 0.2, 12, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color={def.color} emissive={def.emissive} roughness={0.1} metalness={0.9} />
          </mesh>
        </group>
      )}

      {item.type === 'helmet' && (
        <group scale={[0.75, 0.75, 0.75]}>
          <mesh>
            <sphereGeometry args={[0.35, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
            <meshStandardMaterial color={def.color} emissive={def.emissive} roughness={0.3} />
          </mesh>
        </group>
      )}

      {(item.type === 'gold_chain' || item.type === 'silver_chain') && (
        <group scale={[1.1, 1.1, 1.1]} rotation={[0.6, 0, 0]}>
          {/* Linked rope chain loop */}
          <mesh>
            <torusGeometry args={[0.34, 0.055, 12, 32]} />
            <meshStandardMaterial
              color={def.color}
              emissive={def.emissive}
              emissiveIntensity={item.type === 'gold_chain' ? 0.85 : 0.45}
              metalness={0.96}
              roughness={0.12}
            />
          </mesh>
          {/* Luxury Medallion / Pendant Drop */}
          <mesh position={[0, -0.38, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.02, 16]} />
            <meshStandardMaterial
              color={def.color}
              emissive={def.emissive}
              emissiveIntensity={item.type === 'gold_chain' ? 0.95 : 0.55}
              metalness={0.98}
              roughness={0.1}
            />
          </mesh>
          {/* Shimmering Center Diamond Star */}
          <mesh position={[0, -0.38, 0.015]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.05, 0.05, 0.01]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      )}
    </group>
  );
}

