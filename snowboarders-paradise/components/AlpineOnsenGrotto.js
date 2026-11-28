import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isSoakingInOnsen = false;
  window.onsenThermalBuffTime = 0;
}

export function AlpineOnsenGrotto() {
  const grottoPos = useMemo(() => ({ x: -75, z: 520 }), []);
  const groundY = getTerrainHeight(grottoPos.x, grottoPos.z);

  const [isSoaking, setIsSoaking] = useState(false);
  const steamParticles = useRef([]);

  // Setup steam particle positions
  const particleCount = 18;
  const particleData = useMemo(() => {
    return Array.from({ length: particleCount }, () => ({
      x: (Math.random() - 0.5) * 8,
      y: Math.random() * 4,
      z: (Math.random() - 0.5) * 8,
      speed: 0.8 + Math.random() * 0.8,
      scale: 0.3 + Math.random() * 0.4,
    }));
  }, []);

  const waterRef = useRef();

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'o' || e.key === 'O') {
        const player = window.playerWorldPos;
        if (player) {
          const d = Math.hypot(player.x - grottoPos.x, player.z - grottoPos.z);
          if (d < 16) {
            triggerSoak();
          } else {
            if (window.setNotification) {
              window.setNotification("ℹ️ Approach the Volcanic Rock Basin at Alpine Grotto to enter Hot Springs");
            }
          }
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [grottoPos]);

  const triggerSoak = () => {
    setIsSoaking(prev => {
      const next = !prev;
      window.isSoakingInOnsen = next;
      if (next) {
        soundEngine.playOnsenBell();
        soundEngine.playHotSpringBubble();
        soundEngine.playSteamVent();
        window.onsenThermalBuffTime = 300; // 5 minutes
        if (typeof window !== 'undefined') {
          window.goggleMoisture = 0;
          if (window.customShapedBoard) {
            window.customShapedBoard.popBoost = 1.25;
            window.customShapedBoard.carvePrecision = 1.30;
          }
          if (window.addPoints) window.addPoints(3500);
        }
        if (window.setNotification) {
          window.setNotification("♨️ ONSEN RESTORATION: 41.8°C Mineral Soak cures frostbite! +25% Pop & Carve Precision (+3,500 PTS)");
        }
      }
      return next;
    });
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);

    // Water surface pulsation
    if (waterRef.current) {
      waterRef.current.position.y = 0.4 + Math.sin(state.clock.elapsedTime * 1.5) * 0.05;
    }

    // Animate steam vapor
    steamParticles.current.forEach((mesh, idx) => {
      if (mesh) {
        mesh.position.y += dt * particleData[idx].speed;
        mesh.position.x += Math.sin(state.clock.elapsedTime + idx) * 0.02;
        if (mesh.position.y > 5.5) {
          mesh.position.y = 0.5;
        }
      }
    });

    if (window.onsenThermalBuffTime > 0) {
      window.onsenThermalBuffTime = Math.max(0, window.onsenThermalBuffTime - dt);
    }
  });

  return (
    <group name="AlpineOnsenGrotto" position={[grottoPos.x, groundY, grottoPos.z]}>
      {/* Volcanic Rock Perimeter Rim */}
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i / 12) * Math.PI * 2;
        const rad = 5.2 + (i % 3) * 0.4;
        return (
          <mesh
            key={i}
            position={[Math.cos(angle) * rad, 0.6, Math.sin(angle) * rad]}
            rotation={[0.2, angle, 0.1]}
            castShadow
            receiveShadow
          >
            <dodecahedronGeometry args={[1.1 + (i % 2) * 0.3, 0]} />
            <meshStandardMaterial color="#1e293b" roughness={0.95} />
          </mesh>
        );
      })}

      {/* Turquoise Geothermal Mineral Water Pool */}
      <mesh ref={waterRef} position={[0, 0.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[4.8, 32]} />
        <meshStandardMaterial
          color="#14b8a6"
          emissive="#0d9488"
          emissiveIntensity={0.25}
          roughness={0.1}
          metalness={0.1}
          transparent
          opacity={0.85}
        />
      </mesh>

      {/* Cedar Wood Deck & Bench */}
      <mesh position={[0, 0.3, 6.2]} receiveShadow>
        <boxGeometry args={[4.5, 0.3, 2.0]} />
        <meshStandardMaterial color="#78350f" roughness={0.8} />
      </mesh>

      {/* Traditional Cedar Japanese Stone Lantern */}
      <group position={[3.8, 0, 5.2]}>
        <mesh position={[0, 0.7, 0]}>
          <boxGeometry args={[0.5, 1.4, 0.5]} />
          <meshStandardMaterial color="#334155" roughness={0.9} />
        </mesh>
        {/* Amber Fire Chamber */}
        <mesh position={[0, 1.6, 0]}>
          <boxGeometry args={[0.6, 0.6, 0.6]} />
          <meshBasicMaterial color="#f59e0b" />
        </mesh>
        <pointLight position={[0, 1.6, 0]} color="#f59e0b" intensity={3.5} distance={14} />
      </group>

      {/* Rising Steam Vapor Puffs */}
      {particleData.map((data, idx) => (
        <mesh
          key={idx}
          ref={el => (steamParticles.current[idx] = el)}
          position={[data.x, data.y, data.z]}
        >
          <sphereGeometry args={[data.scale, 8, 8]} />
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.25} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

export function AlpineOnsenHUD() {
  const [inRange, setInRange] = useState(false);
  const [buffTime, setBuffTime] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window !== 'undefined') {
        const player = window.playerWorldPos;
        if (player) {
          const d = Math.hypot(player.x - (-75), player.z - 520);
          setInRange(d < 18 || !!window.isSoakingInOnsen);
        }
        setBuffTime(Math.round(window.onsenThermalBuffTime || 0));
      }
    }, 150);
    return () => clearInterval(interval);
  }, []);

  if (!inRange && buffTime <= 0) return null;

  return (
    <div style={{
      position: 'absolute',
      bottom: '120px',
      left: '20px',
      pointerEvents: 'auto',
      zIndex: 9999
    }}>
      <div style={{
        background: 'rgba(15, 23, 42, 0.95)',
        border: '1px solid #14b8a6',
        borderRadius: '12px',
        padding: '12px 18px',
        color: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        boxShadow: '0 0 25px rgba(20, 184, 166, 0.4)'
      }}>
        <div style={{ fontSize: '13px', fontWeight: 900, color: '#14b8a6', display: 'flex', alignItems: 'center', gap: '6px' }}>
          ♨️ HOKKAIDO CALDERA HOT SPRINGS [O]
        </div>
        <div style={{ fontSize: '11px', color: '#94a3b8' }}>
          Natural Geothermal Basin • Temp: <span style={{ color: '#f59e0b', fontWeight: 'bold' }}>41.8°C</span> • Silica & Sulfur
        </div>
        {buffTime > 0 ? (
          <div style={{ fontSize: '11px', color: '#22c55e', fontWeight: 'bold' }}>
            ✨ THERMAL VITALITY ACTIVE: {buffTime}s (+25% Pop, +30% Rebound)
          </div>
        ) : (
          <button
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new KeyboardEvent('keydown', { key: 'o' }));
              }
            }}
            style={{
              marginTop: '4px',
              background: 'linear-gradient(135deg, #0d9488, #0f766e)',
              border: 'none',
              color: '#ffffff',
              padding: '6px 14px',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: 900,
              cursor: 'pointer'
            }}
          >
            ♨️ SOAK IN HOT SPRINGS [O] (+3,500 PTS)
          </button>
        )}
      </div>
    </div>
  );
}
