import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isSpeedRidingActive = false;
}

export function SpeedRidingCanopy() {
  const canopyRef = useRef();
  const [active, setActive] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'f' || e.key === 'F') {
        setActive(prev => {
          const next = !prev;
          window.isSpeedRidingActive = next;
          if (next) {
            soundEngine.playSpeedWingDive();
            if (window.setNotification) {
              window.setNotification("🦅 8M SPEED-RIDING CANOPY DEPLOYED! Ground-skim cliff drops & steep spines at 110+ km/h");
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
      // Aerodynamic ground-skim glide
      player.speed = Math.min(125, (player.speed || 45) + 20 * dt);
      if (player.isAirborne) {
        soundEngine.playSpeedWingDive();
        player.y += 0.8 * dt; // High glide float
      }

      // Canopy positioned 4.2m directly above player
      if (canopyRef.current) {
        canopyRef.current.position.set(player.x, player.y + 4.2, player.z);
        canopyRef.current.rotation.y = (player.rotationY || 0);
        canopyRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 4) * 0.05;
      }
    }
  });

  if (!active) return null;

  return (
    <group ref={canopyRef}>
      {/* 1. High-Performance Elliptical 8m Speed Wing Canopy */}
      <mesh rotation={[0.1, 0, 0]}>
        <boxGeometry args={[7.8, 0.16, 2.1]} />
        <meshStandardMaterial color="#ef4444" roughness={0.3} />
      </mesh>
      {/* Contrasting Fluorescent Inset Trim */}
      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[6.2, 0.06, 1.4]} />
        <meshStandardMaterial color="#fef08a" />
      </mesh>
      {/* Dyneema Suspension Lines */}
      {[-3, -1, 1, 3].map((offX, idx) => (
        <mesh key={idx} position={[offX, -1.8, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 3.6, 4]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
      ))}
    </group>
  );
}

// 2D Speed-Riding Telemetry HUD
export function SpeedRidingHUD() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setActive(Boolean(window.isSpeedRidingActive));
      }
    }, 200);
    return () => clearInterval(timer);
  }, []);

  if (!active) return null;

  return (
    <div style={{
      position: 'fixed',
      top: '160px',
      left: '30px',
      zIndex: 99999,
      fontFamily: 'monospace',
      pointerEvents: 'auto'
    }}>
      <div style={{
        background: 'rgba(15, 23, 42, 0.95)',
        border: '1px solid #ef4444',
        borderRadius: '12px',
        padding: '10px 18px',
        color: '#f8fafc',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        boxShadow: '0 0 25px rgba(239, 68, 68, 0.45)'
      }}>
        <div style={{ fontSize: '13px', fontWeight: 900, color: '#ef4444' }}>
          🦅 8M SPEED-RIDING CANOPY ACTIVE [F]
        </div>
        <div style={{ fontSize: '11px', color: '#fef08a' }}>
          Glide Ratio: 4.8:1 • Ground-Skimming Clifftops
        </div>
      </div>
    </div>
  );
}
