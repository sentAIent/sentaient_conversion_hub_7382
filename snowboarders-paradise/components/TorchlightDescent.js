import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isTorchDescentActive = false;
}

export function TorchlightDescent() {
  const flareLightRef = useRef();
  const [active, setActive] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'l' || e.key === 'L') {
        setActive(prev => {
          const next = !prev;
          window.isTorchDescentActive = next;
          if (next) {
            soundEngine.playTorchFlareHiss();
            if (window.setNotification) {
              window.setNotification("🔥 MAGNESIUM TORCH IGNITED! Serpentine night glow descent active. Carve glowing lines down the mountain");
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
      soundEngine.playTorchFlareHiss();
      if (flareLightRef.current) {
        flareLightRef.current.position.set(player.x + 0.35, player.y + 1.2, player.z + 0.2);
      }
    }
  });

  if (!active) return null;

  return (
    <group name="TorchlightDescent">
      {/* Dynamic Handheld Magnesium Night Flare Glow */}
      <group ref={flareLightRef}>
        {/* Burning Flare Cylinder */}
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.45, 8]} />
          <meshStandardMaterial color="#ea580c" emissive="#f97316" emissiveIntensity={3.5} />
        </mesh>
        {/* High-Intensity Warm Orange/Amber Ground Light */}
        <pointLight color="#f97316" intensity={4.5} distance={25} />
      </group>
    </group>
  );
}

// 2D Torchlight HUD
export function TorchlightHUD() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setActive(Boolean(window.isTorchDescentActive));
      }
    }, 200);
    return () => clearInterval(timer);
  }, []);

  if (!active) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '160px',
      right: '30px',
      zIndex: 99999,
      fontFamily: 'monospace',
      pointerEvents: 'auto'
    }}>
      <div style={{
        background: 'rgba(15, 23, 42, 0.95)',
        border: '1px solid #f97316',
        borderRadius: '12px',
        padding: '10px 18px',
        color: '#f8fafc',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        boxShadow: '0 0 25px rgba(249, 115, 22, 0.45)'
      }}>
        <div style={{ fontSize: '13px', fontWeight: 900, color: '#f97316' }}>
          🔥 MAGNESIUM TORCH DESCENT [L]
        </div>
        <div style={{ fontSize: '11px', color: '#fef08a' }}>
          Twilight Alpenglow Parade Active
        </div>
      </div>
    </div>
  );
}
