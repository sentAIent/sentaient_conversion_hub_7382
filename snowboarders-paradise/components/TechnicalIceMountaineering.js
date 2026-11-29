import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isRappelling = false;
  window.rappelLength = 0;
  window.triggerIceAxeArrest = null;
}

export function TechnicalIceMountaineering() {
  const chasmPos = useMemo(() => ({ x: 60, z: 150 }), []);
  const chasmGroundY = getTerrainHeight(chasmPos.x, chasmPos.z);
  const [rappelState, setRappelState] = useState({ active: false, length: 0 });
  const [arresting, setArresting] = useState(false);

  // Key listeners for Ice Axe Arrest [C] and Rappel [R]
  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      
      // Ice Axe Strike & Self-Arrest
      if (e.key === 'c' || e.key === 'C') {
        const player = window.playerWorldPos;
        if (player) {
          soundEngine.playIceAxeStrike();
          setArresting(true);
          player.speed = Math.max(0, player.speed * 0.2); // Violent stop
          if (window.setNotification) {
            window.setNotification("⛏️ ICE AXE SELF-ARREST: Pick planted in blue glacier ice! Fall arrested");
          }
          setTimeout(() => setArresting(false), 800);
        }
      }

      // Rappel Rigging & Descent
      if (e.key === 'r' || e.key === 'R') {
        const player = window.playerWorldPos;
        if (player) {
          const d = Math.hypot(player.x - chasmPos.x, player.z - chasmPos.z);
          if (d < 15.0) {
            setRappelState(prev => {
              const nextActive = !prev.active;
              window.isRappelling = nextActive;
              if (nextActive) {
                soundEngine.playRappelFriction();
                if (window.setNotification) {
                  window.setNotification("🧗 40M KERNMANTLE ROPE ANCHORED: [W/S] Control Rappel Friction Descent");
                }
              }
              return { active: nextActive, length: nextActive ? 2 : 0 };
            });
          }
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [chasmPos]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    if (rappelState.active) {
      const player = window.playerWorldPos;
      if (player) {
        soundEngine.playRappelFriction();
        player.x = chasmPos.x;
        player.z = chasmPos.z;
        player.y = (chasmGroundY - rappelState.length) + 1.0;
        player.speed = 2;
        window.rappelLength = rappelState.length;
      }
    }
  });

  return (
    <group position={[chasmPos.x, chasmGroundY, chasmPos.z]}>
      {/* 1. Snow Picket & Titanium Ice Screw Anchor Station */}
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 1.2, 8]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.9} />
      </mesh>
      {/* Heavy Rigging Carabiner & Equalized Webbing */}
      <mesh position={[0, 0.5, 0.15]}>
        <torusGeometry args={[0.15, 0.03, 8, 16]} />
        <meshStandardMaterial color="#0284c7" metalness={0.8} />
      </mesh>

      {/* 2. 40-Meter Dynamic Rappel Rope */}
      {rappelState.active && (
        <mesh position={[0, -rappelState.length / 2 + 0.5, 0.2]}>
          <cylinderGeometry args={[0.02, 0.02, Math.max(0.5, rappelState.length), 6]} />
          <meshStandardMaterial color="#ef4444" roughness={0.6} />
        </mesh>
      )}

      {/* 3. Sub-Glacial Blue Ice Séracs & Icicles */}
      {[-8, 0, 8].map((offsetZ, idx) => (
        <group key={idx} position={[0, -6, offsetZ]}>
          <mesh>
            <coneGeometry args={[1.6, 14, 6]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={0.6}
              transparent
              opacity={0.85}
              roughness={0.1}
            />
          </mesh>
          <pointLight color="#38bdf8" intensity={2.0} distance={15} />
        </group>
      ))}
    </group>
  );
}

// 2D Rappel & Mountaineering HUD
export function TechnicalIceHUD() {
  const [active, setActive] = useState(false);
  const [ropeLen, setRopeLen] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setActive(Boolean(window.isRappelling));
        setRopeLen(window.rappelLength || 0);
      }
    }, 150);
    return () => clearInterval(timer);
  }, []);

  if (!active) return null;

  return (
    <div style={{
      position: 'fixed',
      top: '90px',
      left: '30px',
      zIndex: 99999,
      fontFamily: 'monospace',
      pointerEvents: 'auto'
    }}>
      <div style={{
        background: 'rgba(15, 23, 42, 0.95)',
        border: '1px solid #38bdf8',
        borderRadius: '12px',
        padding: '12px 20px',
        color: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        boxShadow: '0 0 25px rgba(56, 189, 248, 0.4)'
      }}>
        <div style={{ fontSize: '13px', fontWeight: 900, color: '#38bdf8' }}>
          🧗 TECHNICAL ICE WALL RAPPEL
        </div>
        <div style={{ fontSize: '11px', color: '#94a3b8' }}>
          Deployed Rope: <span style={{ color: '#22c55e', fontWeight: 'bold' }}>{ropeLen.toFixed(1)} / 40.0 m</span>
        </div>
        <div style={{ fontSize: '11px', color: '#94a3b8' }}>
          Friction Device: ATC Guide Lock Active
        </div>
        <button
          onClick={() => {
            if (typeof window !== 'undefined') {
              window.isRappelling = false;
              setActive(false);
              if (window.setNotification) window.setNotification("🧗 RAPPEL UNCLIPPED: Dropped onto subterranean ice shelf");
            }
          }}
          style={{
            background: 'linear-gradient(135deg, #0284c7, #0369a1)',
            border: 'none',
            color: '#fff',
            padding: '6px 14px',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: 800,
            cursor: 'pointer'
          }}
        >
          [R] UNCLIP FROM ANCHOR & TOUCHDOWN
        </button>
      </div>
    </div>
  );
}
