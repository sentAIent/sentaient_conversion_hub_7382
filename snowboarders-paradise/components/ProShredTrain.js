import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isShredTrainActive = false;
  window.shredTrainMultiplier = 1.0;
}

export function ProShredTrain() {
  const trainRiders = useRef([
    { id: 1, offsetZ: -4, offsetX: -1.5 },
    { id: 2, offsetZ: -8, offsetX: 1.5 },
    { id: 3, offsetZ: -12, offsetX: -1.0 },
  ]);
  const riderMeshes = useRef([]);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'p' || e.key === 'P') {
        setActive(prev => {
          const next = !prev;
          window.isShredTrainActive = next;
          if (next) {
            soundEngine.playRefWhistle();
            if (window.setNotification) {
              window.setNotification("🚂 PRO SHRED TRAIN ASSEMBLED! Follow-the-leader jump formation. 4x Train Popping multiplier active");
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
      window.shredTrainMultiplier = 4.0;
      trainRiders.current.forEach((r, idx) => {
        const mesh = riderMeshes.current[idx];
        if (mesh) {
          const rx = player.x + r.offsetX;
          const rz = player.z + r.offsetZ;
          const groundY = getTerrainHeight(rx, rz);
          const ry = player.isAirborne ? player.y - idx * 0.4 : groundY + 0.45;
          mesh.position.set(rx, ry, rz);
        }
      });
    }
  });

  if (!active) return null;

  return (
    <group name="ProShredTrain">
      {trainRiders.current.map((r, idx) => (
        <group
          key={r.id}
          ref={(el) => (riderMeshes.current[idx] = el)}
        >
          {/* Pro Shredder Avatar */}
          <mesh position={[0, 0.9, 0]}>
            <boxGeometry args={[0.5, 0.9, 0.35]} />
            <meshStandardMaterial color={idx % 2 === 0 ? "#ea580c" : "#0284c7"} roughness={0.4} />
          </mesh>
          {/* Snowboard */}
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[0.3, 0.04, 1.6]} />
            <meshStandardMaterial color="#fef08a" metalness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// 2D Shred Train Telemetry HUD
export function ProShredTrainHUD() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setActive(Boolean(window.isShredTrainActive));
      }
    }, 200);
    return () => clearInterval(timer);
  }, []);

  if (!active) return null;

  return (
    <div style={{
      position: 'fixed',
      top: '195px',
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
          🚂 PRO SHRED TRAIN ACTIVE [P]
        </div>
        <div style={{ fontSize: '11px', color: '#fef08a' }}>
          3 AI Wingmen In Tow • 4x Kicker Train Stomp Multiplier
        </div>
      </div>
    </div>
  );
}
