import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isViaFerrataClipped = false;
  window.ringSummitBell = null;
}

export function ViaFerrataCliff() {
  const cliffPos = useMemo(() => ({ x: -60, z: 280 }), []);
  const baseGroundY = getTerrainHeight(cliffPos.x, cliffPos.z);
  const [clipped, setClipped] = useState(false);
  const [bellRung, setBellRung] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'e' || e.key === 'E') {
        const player = window.playerWorldPos;
        if (player) {
          const d = Math.hypot(player.x - cliffPos.x, player.z - cliffPos.z);
          if (d < 18.0) {
            setClipped(prev => {
              const next = !prev;
              window.isViaFerrataClipped = next;
              soundEngine.playCarabinerSnap();
              if (window.setNotification) {
                window.setNotification(next
                  ? "🧗 VIA FERRATA LANYARDS CLIPPED: Steel safety cable locked. Traverse 40m suspension bridge"
                  : "Via Ferrata lanyards unclipped"
                );
              }
              return next;
            });
          }
        }
      }
    };

    window.ringSummitBell = () => {
      soundEngine.playSummitBell();
      setBellRung(true);
      if (window.setNotification) {
        window.setNotification("🔔 CEREMONIAL SUMMIT BELL RUNG! Echoing across the valley. Full stamina restored (+5,000 pts)");
      }
      if (window.addTrickScore) window.addTrickScore(5000, "🔔 SUMMIT PINNACLE BELL");
      setTimeout(() => setBellRung(false), 8000);
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [cliffPos]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const player = window.playerWorldPos;

    // Bridge creaks while crossing
    if (player && clipped) {
      const bridgeDist = Math.hypot(player.x - (cliffPos.x + 20), player.z - cliffPos.z);
      if (bridgeDist < 25) {
        soundEngine.playBridgeCreak();
      }
    }
  });

  return (
    <group position={[cliffPos.x, baseGroundY, cliffPos.z]}>
      {/* 1. Vertical Iron Rung Ladder Path */}
      {Array.from({ length: 8 }).map((_, idx) => (
        <group key={idx} position={[0, idx * 2.2 + 1.2, 0]}>
          <mesh>
            <cylinderGeometry args={[0.04, 0.04, 1.2, 8]} rotation={[0, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} />
          </mesh>
        </group>
      ))}

      {/* 2. 40m Tibetan Suspension Wire Bridge */}
      <group position={[20, 16, 0]}>
        {/* Main Twin Steel Cables */}
        <mesh position={[0, 1.2, 0.6]}>
          <boxGeometry args={[40, 0.04, 0.04]} />
          <meshStandardMaterial color="#64748b" metalness={0.9} />
        </mesh>
        <mesh position={[0, 1.2, -0.6]}>
          <boxGeometry args={[40, 0.04, 0.04]} />
          <meshStandardMaterial color="#64748b" metalness={0.9} />
        </mesh>

        {/* Wooden Walkway Planks */}
        {Array.from({ length: 24 }).map((_, idx) => (
          <mesh key={idx} position={[idx * 1.6 - 18, 0, 0]}>
            <boxGeometry args={[0.45, 0.08, 1.2]} />
            <meshStandardMaterial color="#78350f" roughness={0.9} />
          </mesh>
        ))}
      </group>

      {/* 3. Summit Pinnacle Cross & Bronze Bell */}
      <group position={[42, 22, 0]}>
        {/* Massive Iron Summit Cross */}
        <mesh position={[0, 2.4, 0]}>
          <boxGeometry args={[0.3, 4.8, 0.3]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} />
        </mesh>
        <mesh position={[0, 3.6, 0]}>
          <boxGeometry args={[2.4, 0.3, 0.3]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} />
        </mesh>

        {/* Ceremonial Forged Bronze Bell */}
        <mesh position={[0, 1.8, 0.4]}>
          <cylinderGeometry args={[0.25, 0.45, 0.6, 12]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.2} />
        </mesh>
        <pointLight position={[0, 1.8, 0.4]} color="#f59e0b" intensity={2} distance={10} />
      </group>
    </group>
  );
}

// 2D Via Ferrata HUD
export function ViaFerrataHUD() {
  const [clipped, setClipped] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setClipped(Boolean(window.isViaFerrataClipped));
      }
    }, 200);
    return () => clearInterval(timer);
  }, []);

  if (!clipped) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '120px',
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
          🧗 HIGH-ALPINE VIA FERRATA [E]
        </div>
        <div style={{ fontSize: '11px', color: '#22c55e' }}>
          Twin Energy-Absorbing Lanyards Locked to Steel Cable
        </div>
        <button
          onClick={() => {
            if (window.ringSummitBell) window.ringSummitBell();
          }}
          style={{
            marginTop: '4px',
            background: 'linear-gradient(135deg, #f59e0b, #d97706)',
            border: 'none',
            color: '#0f172a',
            padding: '6px 14px',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: 900,
            cursor: 'pointer'
          }}
        >
          🔔 RING CEREMONIAL SUMMIT BELL (+5,000 PTS)
        </button>
      </div>
    </div>
  );
}
