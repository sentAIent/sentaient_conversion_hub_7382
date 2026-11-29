import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { soundEngine } from './SoundEngine';

export const FWT_START_POS = new THREE.Vector3(-45, 490, 760);
export const FWT_FINISH_POS = new THREE.Vector3(-45, 60, 250);

export function FreerideWorldTour({ playerPos, speedKmh = 0, onScoreRun }) {
  const [inRun, setInRun] = useState(false);
  const [lineScore, setLineScore] = useState(18.5); // out of 20
  const [fluidityScore, setFluidityScore] = useState(19.0);
  const [controlScore, setControlScore] = useState(19.2);
  const [airStyleScore, setAirStyleScore] = useState(18.8);
  const [techniqueScore, setTechniqueScore] = useState(18.9);
  const [totalScore, setTotalScore] = useState(94.4);

  useFrame(() => {
    const p = playerPos || (typeof window !== 'undefined' && window.playerWorldPos ? new THREE.Vector3(window.playerWorldPos.x, window.playerWorldPos.y, window.playerWorldPos.z) : null);
    if (!p) return;
    const spd = speedKmh || (typeof window !== 'undefined' ? (window.playerCurrentSpeed || 0) : 0);

    // Check entry near FWT start gate
    if (!inRun) {
      const distToStart = p.distanceTo(FWT_START_POS);
      if (distToStart < 16) {
        setInRun(true);
        soundEngine.playFWTStartBeeps();
      }
      return;
    }

    // Dynamic scoring during descent based on speed and fluidity
    if (spd > 65) {
      setFluidityScore((prev) => Math.min(20, prev + 0.02));
      setLineScore((prev) => Math.min(20, prev + 0.015));
    }

    // Check crossing finish line arena
    const distToFinish = p.distanceTo(FWT_FINISH_POS);
    if (distToFinish < 25) {
      setInRun(false);
      soundEngine.playStreamHypeCheer?.();
      const finalScore = parseFloat((lineScore + fluidityScore + controlScore + airStyleScore + techniqueScore).toFixed(1));
      setTotalScore(finalScore);
      if (typeof window !== 'undefined' && window.addPoints) {
        window.addPoints(Math.round(finalScore * 100));
      }
      if (onScoreRun) onScoreRun(finalScore);
    }
  });

  return (
    <group>
      {/* 1. Summit Start Gate House (Bec des Rosses) */}
      <group position={[FWT_START_POS.x, FWT_START_POS.y - 2, FWT_START_POS.z]}>
        <mesh position={[0, 4, 0]}>
          <boxGeometry args={[14, 1.4, 2]} />
          <meshStandardMaterial color="#facc15" metalness={0.7} />
        </mesh>
        {[-6, 6].map((x, idx) => (
          <mesh key={idx} position={[x, 2, 0]}>
            <cylinderGeometry args={[0.35, 0.35, 4, 8]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
        ))}
      </group>

      {/* 2. Finish Arena Banner & Grandstand at Z = 250 */}
      <group position={[FWT_FINISH_POS.x, FWT_FINISH_POS.y - 2, FWT_FINISH_POS.z]}>
        <mesh position={[0, 5, 0]}>
          <boxGeometry args={[18, 1.8, 2]} />
          <meshStandardMaterial color="#facc15" />
        </mesh>
        {[-8, 8].map((x, idx) => (
          <mesh key={idx} position={[x, 2.5, 0]}>
            <cylinderGeometry args={[0.4, 0.4, 5, 8]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// 2D Freeride World Tour Official Judging HUD
export function FWTHUD({
  isOpen = false,
  currentScore = 94.4,
  line = 18.5,
  fluidity = 19.0,
  control = 19.2,
  air = 18.8,
  technique = 18.9
}) {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: 80,
        left: 20,
        background: 'rgba(15, 23, 42, 0.94)',
        backdropFilter: 'blur(14px)',
        border: '2px solid #facc15',
        borderRadius: 16,
        padding: '12px 18px',
        color: '#f8fafc',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        minWidth: 260,
        boxShadow: '0 8px 30px rgba(250, 204, 21, 0.35)',
        zIndex: 90
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <div style={{ fontSize: 11, fontWeight: 900, color: '#facc15', letterSpacing: '0.08em' }}>
          🏆 FREERIDE WORLD TOUR • BEC DES ROSSES
        </div>
        <span style={{ fontSize: 11, background: '#ca8a04', padding: '2px 6px', borderRadius: 4, fontWeight: 900 }}>
          {currentScore} / 100
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 10, marginTop: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: '#94a3b8' }}>1. LINE CHOICE</span>
          <strong>{line} / 20</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: '#94a3b8' }}>2. FLUIDITY</span>
          <strong>{fluidity} / 20</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: '#94a3b8' }}>3. CONTROL</span>
          <strong>{control} / 20</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: '#94a3b8' }}>4. AIR & STYLE</span>
          <strong>{air} / 20</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: '#94a3b8' }}>5. TECHNIQUE</span>
          <strong>{technique} / 20</strong>
        </div>
      </div>
    </div>
  );
}
