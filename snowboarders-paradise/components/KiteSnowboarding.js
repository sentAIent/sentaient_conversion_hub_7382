import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isSnowkitingActive = false;
  window.snowkiteLoftForce = 0;
}

export function KiteSnowboarding() {
  const kiteGroupRef = useRef();
  const [active, setActive] = useState(false);
  const lakeCenter = { x: 20, z: -180 };
  const lakeGroundY = getTerrainHeight(lakeCenter.x, lakeCenter.z);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'k' || e.key === 'K') {
        setActive(prev => {
          const next = !prev;
          window.isSnowkitingActive = next;
          if (next) {
            soundEngine.playKiteWindGust();
            if (window.setNotification) {
              window.setNotification("🪁 12M FOIL TRACTION KITE DEPLOYED! Wind aerodynamic uphill glide & moon-gravity loft active");
            }
          }
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const player = window.playerWorldPos;

    if (active && player) {
      soundEngine.playKiteWindGust();
      // Aerodynamic kite pull
      player.speed = Math.min(95, (player.speed || 35) + 15 * dt);

      // Position foil kite 18m high in wind window
      if (kiteGroupRef.current) {
        const kiteX = player.x + Math.sin(state.clock.elapsedTime * 1.5) * 4.0;
        const kiteY = player.y + 16.0 + Math.cos(state.clock.elapsedTime * 1.2) * 2.0;
        const kiteZ = player.z - 12.0;
        kiteGroupRef.current.position.set(kiteX, kiteY, kiteZ);
      }

      // Check frozen lake thin ice creaks
      const distToLake = Math.hypot(player.x - lakeCenter.x, player.z - lakeCenter.z);
      if (distToLake < 65) {
        soundEngine.playIceCreak();
      }
    }
  });

  return (
    <group name="KiteSnowboarding">
      {/* 1. Translucent Frozen Glacial Tarn Lake */}
      <mesh position={[lakeCenter.x, lakeGroundY + 0.1, lakeCenter.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[65, 32]} />
        <meshStandardMaterial
          color="#0284c7"
          roughness={0.05}
          metalness={0.9}
          transparent
          opacity={0.88}
        />
      </mesh>

      {/* 2. 12m Ram-Air Foil Traction Kite */}
      {active && (
        <group ref={kiteGroupRef}>
          {/* Aerodynamic Inflatable Leading Edge Arc Canopy */}
          <mesh rotation={[0, 0, 0]}>
            <boxGeometry args={[11.5, 0.25, 2.8]} />
            <meshStandardMaterial color="#ea580c" roughness={0.3} />
          </mesh>
          {/* Dual Steering Pigtails & Dyneema Bridles */}
          <mesh position={[0, -0.6, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 1.2, 6]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
        </group>
      )}
    </group>
  );
}

// 2D Snowkite Telemetry HUD
export function KiteSnowboardingHUD() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setActive(Boolean(window.isSnowkitingActive));
      }
    }, 200);
    return () => clearInterval(timer);
  }, []);

  if (!active) return null;

  return (
    <div style={{
      position: 'fixed',
      top: '120px',
      left: '30px',
      zIndex: 99999,
      fontFamily: 'monospace',
      pointerEvents: 'auto'
    }}>
      <div style={{
        background: 'rgba(15, 23, 42, 0.95)',
        border: '1px solid #ea580c',
        borderRadius: '12px',
        padding: '10px 18px',
        color: '#f8fafc',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        boxShadow: '0 0 25px rgba(234, 88, 12, 0.45)'
      }}>
        <div style={{ fontSize: '13px', fontWeight: 900, color: '#ea580c' }}>
          🪁 12M TRACTION FOIL KITE ACTIVE [K]
        </div>
        <div style={{ fontSize: '11px', color: '#fef08a' }}>
          Apparent Wind: 28 kts • Moon-Gravity Loft Primed
        </div>
      </div>
    </div>
  );
}
