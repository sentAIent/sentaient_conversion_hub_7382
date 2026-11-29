import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isRescueSledActive = false;
  window.winchTensionKg = 0;
}

export function RescueSnowmobilePatrol() {
  const sledRef = useRef();
  const trailerRef = useRef();
  const [mounted, setMounted] = useState(false);
  const [winchEngaged, setWinchEngaged] = useState(false);
  const patrolSpawn = { x: -45, z: 520 };

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'j' || e.key === 'J') {
        const player = window.playerWorldPos;
        if (player) {
          const d = Math.hypot(player.x - patrolSpawn.x, player.z - patrolSpawn.z);
          if (d < 10.0 || mounted) {
            setMounted(prev => {
              const next = !prev;
              window.isRescueSledActive = next;
              if (next) {
                soundEngine.playHeavySledEngine(1.2);
                if (window.setNotification) {
                  window.setNotification("🛷 HEAVY RESCUE SNOWMOBILE MANNED: Wide-Track Utility Sled Active. [SPACE] Winch");
                }
              }
              return next;
            });
          }
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mounted, patrolSpawn]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    if (mounted && sledRef.current) {
      soundEngine.playHeavySledEngine(1.0);
      const player = window.playerWorldPos;
      if (player) {
        sledRef.current.position.set(player.x, player.y - 0.2, player.z);
        // Trailer akja sled trails slightly behind
        if (trailerRef.current) {
          trailerRef.current.position.set(player.x, player.y - 0.3, player.z + 3.2);
        }
      }
    }
  });

  const groundY = getTerrainHeight(patrolSpawn.x, patrolSpawn.z);

  return (
    <group position={[patrolSpawn.x, groundY, patrolSpawn.z]}>
      {/* 1. Heavy Mountain Utility Patrol Snowmobile */}
      <group ref={sledRef}>
        {/* Reinforced Wide Chassis */}
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[1.5, 0.8, 3.4]} />
          <meshStandardMaterial color="#dc2626" roughness={0.3} metalness={0.4} />
        </mesh>
        {/* High Amber Warning Light Strobe */}
        <mesh position={[0, 1.4, -0.6]}>
          <cylinderGeometry args={[0.15, 0.15, 0.3, 10]} />
          <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={2.5} />
        </mesh>
        <pointLight position={[0, 1.4, -0.6]} color="#f59e0b" intensity={3} distance={15} />

        {/* Front 5,000 lb Recovery Winch Spool */}
        <mesh position={[0, 0.4, 1.7]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.18, 0.18, 0.45, 10]} />
          <meshStandardMaterial color="#334155" metalness={0.9} />
        </mesh>
      </group>

      {/* 2. Trailing Rescue Akja Toboggan Sled */}
      <group ref={trailerRef} position={[0, 0, 3.2]}>
        <mesh position={[0, 0.3, 0]}>
          <boxGeometry args={[1.0, 0.35, 2.2]} />
          <meshStandardMaterial color="#ea580c" roughness={0.5} />
        </mesh>
        {/* Patient Stokes Litter / Gear Duffel */}
        <mesh position={[0, 0.55, 0]}>
          <boxGeometry args={[0.7, 0.25, 1.8]} />
          <meshStandardMaterial color="#38bdf8" />
        </mesh>
      </group>
    </group>
  );
}

// 2D Rescue Snowmobile HUD
export function RescueSnowmobileHUD() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setActive(Boolean(window.isRescueSledActive));
      }
    }, 200);
    return () => clearInterval(timer);
  }, []);

  if (!active) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '160px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 99999,
      fontFamily: 'monospace',
      pointerEvents: 'auto'
    }}>
      <div style={{
        background: 'rgba(15, 23, 42, 0.94)',
        border: '1px solid #ef4444',
        borderRadius: '12px',
        padding: '10px 24px',
        color: '#f8fafc',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        boxShadow: '0 0 25px rgba(239, 68, 68, 0.5)'
      }}>
        <div style={{ fontWeight: 900, color: '#ef4444' }}>
          🚨 MOUNTAIN RESCUE UTILITY SNOWMOBILE
        </div>
        <div style={{ fontSize: '12px', color: '#cbd5e1' }}>
          Trailing Rescue Akja Sled Attached • [J] Dismount
        </div>
      </div>
    </div>
  );
}
