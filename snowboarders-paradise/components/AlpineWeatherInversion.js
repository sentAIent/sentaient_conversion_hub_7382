import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { soundEngine } from './SoundEngine';

export function AlpineWeatherInversion() {
  const fogPlanesRef = useRef();
  const [stationTelemetry, setStationTelemetry] = useState({
    pressureHpa: 1018.4,
    freezingAltM: 2450,
    windKmh: 42,
    inversionActive: true,
  });

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    if (fogPlanesRef.current) {
      // Gentle rolling wave motion for valley "Sea of Clouds"
      fogPlanesRef.current.position.y = 120 + Math.sin(state.clock.elapsedTime * 0.25) * 6.0;
    }
    
    // Check if player is down in the dense inversion fog layer
    const player = window.playerWorldPos;
    if (player && player.y < 160 && player.z < -200) {
      soundEngine.playInversionWindHiss();
    }
  });

  return (
    <group name="AlpineWeatherInversion">
      {/* 1. Volumetric Valley "Sea of Clouds" Inversion Fog Layer */}
      <group ref={fogPlanesRef} position={[0, 120, -450]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[950, 750, 16, 16]} />
          <meshStandardMaterial
            color="#e2e8f0"
            transparent
            opacity={0.72}
            roughness={0.9}
            depthWrite={false}
          />
        </mesh>
        {/* Soft upper haze layer */}
        <mesh position={[0, 14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[950, 750, 8, 8]} />
          <meshStandardMaterial
            color="#cbd5e1"
            transparent
            opacity={0.35}
            roughness={0.95}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* 2. Alpine Meteorological Weather Radar Tower */}
      <group position={[-50, 360, 480]}>
        {/* Steel Lattice Mast */}
        <mesh position={[0, 8, 0]}>
          <cylinderGeometry args={[0.6, 1.2, 16, 6]} />
          <meshStandardMaterial color="#475569" metalness={0.9} />
        </mesh>
        {/* Spherical Weather Radar Radome Dome */}
        <mesh position={[0, 17, 0]}>
          <sphereGeometry args={[2.4, 12, 12]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>
        {/* Blinking Red Aviation Beacon */}
        <mesh position={[0, 19.6, 0]}>
          <sphereGeometry args={[0.2, 8, 8]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        <pointLight position={[0, 19.6, 0]} color="#ef4444" intensity={2.5} distance={20} />
      </group>
    </group>
  );
}

// 2D Meteorological Weather Radar HUD
export function WeatherRadarHUD() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'm' || e.key === 'M') {
        setIsOpen(prev => {
          const next = !prev;
          if (next) soundEngine.playRadarSweep();
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: '25px',
      left: '25px',
      zIndex: 999999,
      background: 'rgba(15, 23, 42, 0.95)',
      border: '1px solid #38bdf8',
      borderRadius: '12px',
      padding: '16px 20px',
      color: '#f8fafc',
      fontFamily: 'monospace',
      minWidth: '270px',
      boxShadow: '0 0 30px rgba(56, 189, 248, 0.4)',
      pointerEvents: 'auto'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '13px', fontWeight: 900, color: '#38bdf8' }}>
          📡 ALPINE METEOROLOGY RADAR [M]
        </div>
        <button
          onClick={() => setIsOpen(false)}
          style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
        >
          ✕
        </button>
      </div>

      <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px' }}>
        <div>Barometric Pressure: <span style={{ color: '#22c55e' }}>1018.4 hPa (Rising)</span></div>
        <div>Valley Inversion: <span style={{ color: '#f59e0b' }}>Dense Fog below 2,100m</span></div>
        <div>Peak Freezing Level: <span style={{ color: '#38bdf8' }}>2,450m (Champagne Snow)</span></div>
        <div>Ridge Wind Vector: <span style={{ color: '#ec4899' }}>WNW 42 km/h (Leeward Loading)</span></div>
      </div>
    </div>
  );
}
