import React, { useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { soundEngine } from './SoundEngine';

export const CHALET_WORKSHOP_POS = new THREE.Vector3(-25, 12, -820);

export const WAX_TYPES = [
  {
    id: 'COLD_BLUE',
    name: 'Hydrocarbon Cold Blue (-20°C)',
    color: '#38bdf8',
    speedBoost: '+15 km/h Top End',
    desc: 'Ultra-hard synthetic wax for sub-zero champagne powder. Eliminates dry snow drag.',
    frictionMod: 0.75
  },
  {
    id: 'UNIVERSAL_RED',
    name: 'All-Mountain Universal Red (-4°C)',
    color: '#ef4444',
    speedBoost: '+8 km/h Balanced',
    desc: 'Standard alpine blend offering reliable glide and carving edge control across all snow conditions.',
    frictionMod: 0.88
  },
  {
    id: 'SPRING_YELLOW',
    name: 'Fluorocarbon Spring Yellow (+4°C)',
    color: '#facc15',
    speedBoost: '+20 km/h Hydroplane',
    desc: 'High-fluorocarbon hydrophobic wax for wet spring corn and pond skimming.',
    frictionMod: 0.80
  }
];

export const EDGE_TUNINGS = [
  {
    id: 'RACE_88',
    name: '88° World Cup Razor Edge',
    angle: '88°',
    desc: 'Ultra-aggressive edge bevel providing supreme bite on injected blue ice and 55° couloirs.'
  },
  {
    id: 'ALL_89',
    name: '89° Freeride Performance Edge',
    angle: '89°',
    desc: 'Versatile bevel offering sharp turn bite with reduced catch risk on crust.'
  },
  {
    id: 'PARK_90',
    name: '90° Park & Rail Detuned Edge',
    angle: '90°',
    desc: 'Blunted contact points for buttering rails, boxes, and street kink rails with zero catches.'
  }
];

export function ChaletWorkshop({ playerPos, onEnterWorkshop }) {
  const [nearChalet, setNearChalet] = useState(false);

  useFrame(() => {
    if (!playerPos) return;
    const dist = playerPos.distanceTo(CHALET_WORKSHOP_POS);
    const isClose = dist < 22;
    if (isClose !== nearChalet) {
      setNearChalet(isClose);
      if (typeof window !== 'undefined') {
        window.nearChaletWorkshop = isClose;
      }
    }
  });

  return (
    <group position={[CHALET_WORKSHOP_POS.x, CHALET_WORKSHOP_POS.y - 2, CHALET_WORKSHOP_POS.z]}>
      {/* Chalet Timber Cabin Base */}
      <mesh receiveShadow castShadow>
        <boxGeometry args={[16, 8, 14]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} />
      </mesh>

      {/* Steep Alpine Timber Roof */}
      <mesh position={[0, 6.5, 0]} rotation={[0, 0, 0]}>
        <coneGeometry args={[12, 5.5, 4]} />
        <meshStandardMaterial color="#451a03" roughness={0.8} />
      </mesh>

      {/* Stone Chimney with Smoke */}
      <mesh position={[5, 7, -3]}>
        <boxGeometry args={[1.8, 8, 1.8]} />
        <meshStandardMaterial color="#475569" roughness={0.9} />
      </mesh>

      {/* Warm Amber Glowing Windows */}
      {[-4, 4].map((x, idx) => (
        <mesh key={idx} position={[x, 0.5, 7.05]}>
          <planeGeometry args={[2.4, 2.8]} />
          <meshBasicMaterial color="#fef08a" />
        </mesh>
      ))}

      {/* Base Village Workshop Sign */}
      <mesh position={[0, 3.8, 7.1]}>
        <boxGeometry args={[8, 1.2, 0.2]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>

      {/* Ambient Fireplace Light */}
      <pointLight position={[0, 2, 8]} color="#f59e0b" intensity={2.5} distance={20} />
    </group>
  );
}

// 2D Interactive Workshop & Wax Room HUD
export function WorkshopHUD({ isOpen = false, onClose = () => {} }) {
  const [selectedWax, setSelectedWax] = useState('COLD_BLUE');
  const [selectedEdge, setSelectedEdge] = useState('RACE_88');
  const [camberType, setCamberType] = useState('CAMBER');
  const [flexRating, setFlexRating] = useState(7);
  const [appliedStatus, setAppliedStatus] = useState('');

  if (!isOpen) return null;

  const handleApplyWax = (waxId) => {
    setSelectedWax(waxId);
    soundEngine.playWaxIronSizzle();
    const wax = WAX_TYPES.find(w => w.id === waxId);
    if (typeof window !== 'undefined') {
      window.currentWaxConfig = wax;
    }
    setAppliedStatus(`🔥 Hot Iron Applied: ${wax.name}!`);
    setTimeout(() => setAppliedStatus(''), 3000);
  };

  const handleTuneEdge = (edgeId) => {
    setSelectedEdge(edgeId);
    soundEngine.playEdgeFileScrape();
    const edge = EDGE_TUNINGS.find(e => e.id === edgeId);
    if (typeof window !== 'undefined') {
      window.currentEdgeConfig = edge;
    }
    setAppliedStatus(`🔪 Precision Diamond Bevel: ${edge.name}!`);
    setTimeout(() => setAppliedStatus(''), 3000);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(3, 7, 18, 0.88)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 99999,
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}
    >
      <div
        style={{
          width: 720,
          maxWidth: '92vw',
          maxHeight: '88vh',
          backgroundColor: '#0a0a0c',
          border: '2px solid #f59e0b',
          borderRadius: 24,
          padding: 24,
          color: '#f8fafc',
          boxShadow: '0 20px 60px rgba(0,0,0,0.8), 0 0 30px rgba(245, 158, 11, 0.3)',
          overflowY: 'auto'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 24 }}>🛠️</span>
            <div>
              <div style={{ fontSize: 16, fontWeight: 900, color: '#f59e0b', letterSpacing: '0.05em' }}>
                BASE CHALET WAX ROOM & SHAPE LAB
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                Hot-Iron Temperature Tuning, Diamond Edge Beveling & Custom Deck Shaping
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              fontSize: 22,
              cursor: 'pointer'
            }}
          >
            ✕
          </button>
        </div>

        {appliedStatus && (
          <div style={{ background: '#10b981', color: '#fff', padding: '10px 14px', borderRadius: 8, fontSize: 11, fontWeight: 800, marginBottom: 14, textAlign: 'center' }}>
            {appliedStatus}
          </div>
        )}

        {/* 1. Hot-Wax Bench */}
        <div style={{ marginBottom: 18, background: 'rgba(255,255,255,0.03)', padding: 14, borderRadius: 14, border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#f59e0b', marginBottom: 10 }}>
            🔥 1. HYDROCARBON BASE HOT-WAX BENCH
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {WAX_TYPES.map((wax) => {
              const isActive = selectedWax === wax.id;
              return (
                <div
                  key={wax.id}
                  onClick={() => handleApplyWax(wax.id)}
                  style={{
                    background: isActive ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255,255,255,0.04)',
                    border: '1px solid ' + (isActive ? '#f59e0b' : 'rgba(255,255,255,0.1)'),
                    borderRadius: 10,
                    padding: 10,
                    cursor: 'pointer',
                    borderTop: '3px solid ' + wax.color
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 900, color: '#fff', marginBottom: 2 }}>{wax.name}</div>
                  <div style={{ fontSize: 10, color: '#10b981', fontWeight: 800, marginBottom: 4 }}>{wax.speedBoost}</div>
                  <div style={{ fontSize: 9, color: '#94a3b8', lineHeight: '13px' }}>{wax.desc}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Edge Bevel Tuning */}
        <div style={{ marginBottom: 18, background: 'rgba(255,255,255,0.03)', padding: 14, borderRadius: 14, border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#38bdf8', marginBottom: 10 }}>
            🔪 2. PRECISION DIAMOND STONE EDGE TUNING
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {EDGE_TUNINGS.map((edge) => {
              const isActive = selectedEdge === edge.id;
              return (
                <div
                  key={edge.id}
                  onClick={() => handleTuneEdge(edge.id)}
                  style={{
                    background: isActive ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255,255,255,0.04)',
                    border: '1px solid ' + (isActive ? '#38bdf8' : 'rgba(255,255,255,0.1)'),
                    borderRadius: 10,
                    padding: 10,
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                    <span style={{ fontSize: 11, fontWeight: 900, color: '#fff' }}>{edge.name}</span>
                    <span style={{ fontSize: 10, color: '#38bdf8', fontWeight: 900 }}>{edge.angle}</span>
                  </div>
                  <div style={{ fontSize: 9, color: '#94a3b8', lineHeight: '13px' }}>{edge.desc}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Custom Board Shape Lab */}
        <div style={{ background: 'rgba(255,255,255,0.03)', padding: 14, borderRadius: 14, border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#a855f7', marginBottom: 10 }}>
            📐 3. PROTOTYPE BOARD SHAPE LAB
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <div style={{ fontSize: 10, color: '#94a3b8', marginBottom: 6 }}>CAMBER PROFILE</div>
              <div style={{ display: 'flex', gap: 6 }}>
                {['CAMBER', 'ROCKER', 'FLYING_V'].map((c) => (
                  <button
                    key={c}
                    onClick={() => setCamberType(c)}
                    style={{
                      flex: 1,
                      padding: 6,
                      borderRadius: 6,
                      border: 'none',
                      background: camberType === c ? '#a855f7' : 'rgba(255,255,255,0.08)',
                      color: '#fff',
                      fontSize: 9,
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#94a3b8', marginBottom: 6 }}>
                <span>FLEX STIFFNESS</span>
                <span style={{ color: '#a855f7', fontWeight: 900 }}>{flexRating}/10</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                value={flexRating}
                onChange={(e) => setFlexRating(parseInt(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
