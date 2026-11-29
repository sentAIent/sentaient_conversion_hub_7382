import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isBivouacActive = false;
  window.shelterPos = null;
  window.digSnowCave = null;
}

export function BackcountrySurvival() {
  const [shelter, setShelter] = useState(null); // { x, y, z, stoveLit: false, temp: 37 }

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.digSnowCave = () => {
        const player = window.playerWorldPos;
        if (!player) return;
        soundEngine.playSnowShovel();
        const groundY = getTerrainHeight(player.x, player.z);
        const newShelter = {
          x: player.x,
          y: groundY,
          z: player.z,
          stoveLit: false,
          temp: 37.0, // Normal core temp (Celsius)
        };
        setShelter(newShelter);
        window.shelterPos = newShelter;
        window.isBivouacActive = true;
        if (window.setNotification) {
          window.setNotification("⛺ EMERGENCY SNOW CAVE DUG! Wind & blizzard sheltered. Press [B] to manage camp");
        }
      };

      const handleKey = (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        if (e.key === 'b' || e.key === 'B') {
          if (!shelter) {
            window.digSnowCave();
          } else {
            window.isBivouacActive = !window.isBivouacActive;
          }
        }
      };

      window.addEventListener('keydown', handleKey);
      return () => window.removeEventListener('keydown', handleKey);
    }
  }, [shelter]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    if (shelter && shelter.stoveLit) {
      soundEngine.playStoveHiss();
      // Restore player stamina buff
      if (typeof window !== 'undefined' && window.playerWaxBuff) {
        window.playerWaxBuff.staminaRecovery = 1.5;
      }
    }
  });

  if (!shelter) return null;

  return (
    <group position={[shelter.x, shelter.y, shelter.z]}>
      {/* 1. Fortified Snow Cave Dome / Quinzee Mound */}
      <mesh position={[0, 1.2, 0]} receiveShadow>
        <sphereGeometry args={[2.8, 12, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.95} />
      </mesh>
      {/* Troweled Snow Entrance Arch */}
      <mesh position={[0, 0.6, 2.4]} rotation={[-Math.PI / 3, 0, 0]}>
        <cylinderGeometry args={[0.7, 0.85, 1.2, 8]} />
        <meshStandardMaterial color="#020617" />
      </mesh>

      {/* 2. Primus Micro Titanium Canister Stove */}
      <group position={[0.6, 0.2, 0.4]}>
        {/* Isobutane Fuel Canister */}
        <mesh position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.3, 10]} />
          <meshStandardMaterial color="#ea580c" metalness={0.7} />
        </mesh>
        {/* Titanium Burner Head */}
        <mesh position={[0, 0.38, 0]}>
          <cylinderGeometry args={[0.12, 0.08, 0.16, 8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} />
        </mesh>
        {/* Anodized Cook Pot with Steaming Tea */}
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.26, 0.24, 0.35, 10]} />
          <meshStandardMaterial color="#334155" metalness={0.8} />
        </mesh>
        {shelter.stoveLit && (
          <pointLight position={[0, 0.5, 0]} color="#38bdf8" intensity={2.5} distance={6} />
        )}
      </group>

      {/* 3. High-Alpine Extreme Bivouac Sleeping Bag */}
      <mesh position={[-0.7, 0.15, 0]} rotation={[0, 0.3, 0]}>
        <boxGeometry args={[0.85, 0.25, 2.1]} />
        <meshStandardMaterial color="#eab308" roughness={0.6} />
      </mesh>
    </group>
  );
}

// 2D Backcountry Survival & Campcraft HUD
export function BackcountrySurvivalHUD() {
  const [active, setActive] = useState(false);
  const [stoveLit, setStoveLit] = useState(false);
  const [coreTemp, setCoreTemp] = useState(37.0);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setActive(Boolean(window.isBivouacActive));
      }
    }, 200);
    return () => clearInterval(timer);
  }, []);

  if (!active) return null;

  return (
    <div style={{
      position: 'fixed',
      top: '120px',
      right: '25px',
      zIndex: 99999,
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      fontFamily: 'monospace',
      pointerEvents: 'auto'
    }}>
      <div style={{
        background: 'rgba(15, 23, 42, 0.94)',
        border: '1px solid #38bdf8',
        borderRadius: '12px',
        padding: '14px 20px',
        color: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        minWidth: '240px',
        boxShadow: '0 0 25px rgba(56, 189, 248, 0.4)'
      }}>
        <div style={{ fontSize: '13px', fontWeight: 900, color: '#38bdf8', letterSpacing: '1px' }}>
          ⛺ BACKCOUNTRY BIVOUAC SHELTER
        </div>
        <div style={{ fontSize: '11px', color: '#94a3b8' }}>
          Core Body Temp: <span style={{ color: '#22c55e', fontWeight: 'bold' }}>{coreTemp.toFixed(1)}°C (Nominal)</span>
        </div>
        <div style={{ fontSize: '11px', color: '#94a3b8' }}>
          Shelter Status: <span style={{ color: '#fef08a' }}>Protected from 80 km/h blizzard gale</span>
        </div>

        <button
          onClick={() => {
            setStoveLit(prev => {
              const next = !prev;
              if (next) {
                soundEngine.playStoveHiss();
                if (window.setNotification) {
                  window.setNotification("🔥 PRIMUS STOVE LIT: Melting glacier ice into steaming electrolyte brew");
                }
              }
              return next;
            });
          }}
          style={{
            marginTop: '4px',
            background: stoveLit ? 'linear-gradient(135deg, #0284c7, #0369a1)' : 'linear-gradient(135deg, #ea580c, #c2410c)',
            border: 'none',
            color: '#fff',
            padding: '8px 16px',
            borderRadius: '8px',
            fontSize: '11px',
            fontWeight: 800,
            cursor: 'pointer'
          }}
        >
          {stoveLit ? '🔥 PRIMUS STOVE BURNING (MELTING SNOW)' : '💨 IGNITE PRIMUS STOVE & BOIL TEA'}
        </button>

        <button
          onClick={() => {
            if (typeof window !== 'undefined') window.isBivouacActive = false;
            setActive(false);
          }}
          style={{
            background: '#334155',
            border: 'none',
            color: '#cbd5e1',
            padding: '6px 14px',
            borderRadius: '6px',
            fontSize: '11px',
            cursor: 'pointer'
          }}
        >
          [B] PACK UP SLEEPING BAG & DEPART
        </button>
      </div>
    </div>
  );
}
