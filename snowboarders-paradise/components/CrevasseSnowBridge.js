import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

export function CrevasseSnowBridge() {
  const bridgePos = useMemo(() => ({ x: 35, z: 450 }), []);
  const baseGroundY = getTerrainHeight(bridgePos.x, bridgePos.z);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.triggerBridgeCollapse = () => {
        if (collapsed) return;
        setCollapsed(true);
        soundEngine.playSnowBridgeCrack();
        if (window.setNotification) {
          window.setNotification("⚠️ SNOW BRIDGE COLLAPSED! Unstable rime crust gave way beneath board");
        }
        setTimeout(() => setCollapsed(false), 12000); // Re-forms
      };
    }
  }, [collapsed]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const player = window.playerWorldPos;

    // Check collapse trigger if stopping or slow crossing
    if (player && !collapsed) {
      const d = Math.hypot(player.x - bridgePos.x, player.z - bridgePos.z);
      if (d < 6.0 && player.speed < 18) {
        if (window.triggerBridgeCollapse) window.triggerBridgeCollapse();
      }
    }
  });

  return (
    <group position={[bridgePos.x, baseGroundY, bridgePos.z]}>
      {/* Deep Bottomless Glacial Chasm Void */}
      <mesh position={[0, -10, 0]}>
        <boxGeometry args={[14, 20, 32]} />
        <meshBasicMaterial color="#020617" />
      </mesh>

      {/* Natural Wind-Packed Snow Arch Bridge */}
      {!collapsed ? (
        <mesh position={[0, 0.2, 0]} receiveShadow>
          <boxGeometry args={[8.5, 0.8, 18]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
        </mesh>
      ) : (
        /* Collapsed Fracture Remnants */
        <group>
          <mesh position={[-2.5, -2.8, -4]} rotation={[0.4, 0, 0.3]}>
            <dodecahedronGeometry args={[2.2, 1]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
          </mesh>
          <mesh position={[2.5, -3.2, 4]} rotation={[-0.3, 0, -0.4]}>
            <dodecahedronGeometry args={[2.4, 1]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
          </mesh>
        </group>
      )}
    </group>
  );
}

// 2D Snow Bridge Stress HUD
export function SnowBridgeHUD() {
  return null; // Integrated into notifications & environmental feedback
}
