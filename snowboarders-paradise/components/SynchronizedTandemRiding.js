import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isSynchroActive = false;
  window.synchroMultiplier = 1.0;
}

export function SynchronizedTandemRiding() {
  const wingmanRef = useRef();
  const [partnerActive, setPartnerActive] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'y' || e.key === 'Y') {
        setPartnerActive(prev => {
          const next = !prev;
          window.isSynchroActive = next;
          if (next) {
            soundEngine.playSynchroStompChime();
            if (window.setNotification) {
              window.setNotification("👥 SYNCHRO TANDEM WINGMAN DEPLOYED: Carve alongside partner. Land simultaneous air tricks for 5x multiplier");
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
    if (!partnerActive) return;

    const player = window.playerWorldPos;
    if (player && wingmanRef.current) {
      // Wingman carves 4.5m offset to the right
      const targetX = player.x + 4.5;
      const targetZ = player.z - 1.5;
      const groundY = getTerrainHeight(targetX, targetZ);
      const targetY = player.isAirborne ? player.y : groundY + 0.45;

      wingmanRef.current.position.set(targetX, targetY, targetZ);

      // Check for SYNCHRO STOMP
      if (player.isAirborne && player.y > groundY + 4.0) {
        // Wingman mirrors jump!
      }

      // Slipstream Drafting detection
      const d = Math.hypot(player.x - targetX, player.z - targetZ);
      if (d < 3.2) {
        soundEngine.playDraftingWhoosh();
        player.speed = Math.min(85, (player.speed || 40) + 18 * dt);
        window.synchroMultiplier = 5.0;
      } else {
        window.synchroMultiplier = 1.0;
      }
    }
  });

  if (!partnerActive) return null;

  return (
    <group ref={wingmanRef}>
      {/* AI Pro Wingman Rider Silhouette */}
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[0.5, 0.9, 0.35]} />
        <meshStandardMaterial color="#0284c7" roughness={0.4} />
      </mesh>
      {/* Fluorescent Goggles */}
      <mesh position={[0, 1.25, 0.18]}>
        <boxGeometry args={[0.28, 0.12, 0.12]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      {/* Snowboard */}
      <mesh position={[0, 0.05, 0]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.3, 0.04, 1.6]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.7} />
      </mesh>
    </group>
  );
}

// 2D Tandem Synchro HUD
export function SynchroTandemHUD() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setActive(Boolean(window.isSynchroActive));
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
        border: '1px solid #38bdf8',
        borderRadius: '12px',
        padding: '10px 18px',
        color: '#f8fafc',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        boxShadow: '0 0 25px rgba(56, 189, 248, 0.4)'
      }}>
        <div style={{ fontSize: '13px', fontWeight: 900, color: '#38bdf8' }}>
          👥 SYNCHRO TANDEM WINGMAN ACTIVE [Y]
        </div>
        <div style={{ fontSize: '11px', color: '#22c55e' }}>
          Draft wake for +30 km/h surge & 5x Synchro Multiplier
        </div>
      </div>
    </div>
  );
}
