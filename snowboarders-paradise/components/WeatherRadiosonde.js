import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.radiosondeLaunched = false;
  window.radiosondeAltitude = 3750;
}

export function WeatherRadiosonde() {
  const stationPos = useMemo(() => ({ x: 65, z: 120 }), []);
  const groundY = getTerrainHeight(stationPos.x, stationPos.z);

  const [launched, setLaunched] = useState(false);
  const balloonPos = useRef(new THREE.Vector3(stationPos.x, groundY + 4, stationPos.z));
  const telemetryTimer = useRef(0);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'b' || e.key === 'B') {
        const player = window.playerWorldPos;
        if (player) {
          const d = Math.hypot(player.x - stationPos.x, player.z - stationPos.z);
          if (d < 30 || !launched) {
            launchBalloon();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [stationPos, launched]);

  const launchBalloon = () => {
    if (launched) return;
    setLaunched(true);
    window.radiosondeLaunched = true;
    soundEngine.playBalloonFill();
    setTimeout(() => {
      soundEngine.playRadiosondeTelemetry();
      soundEngine.playWindAloftRoar();
    }, 600);

    if (window.addPoints) window.addPoints(4000);
    if (window.setNotification) {
      window.setNotification("🎈 RADIOSONDE LAUNCHED: Atmospheric weather sounding balloon ascending to 10,000m (+4,000 PTS)");
    }
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);

    if (launched) {
      balloonPos.current.y += dt * 14;
      balloonPos.current.x += dt * 4;
      balloonPos.current.z += dt * 3;

      window.radiosondeAltitude = Math.round(3750 + (balloonPos.current.y - groundY) * 45);

      telemetryTimer.current += dt;
      if (telemetryTimer.current > 4.5) {
        telemetryTimer.current = 0;
        soundEngine.playRadiosondeTelemetry();
      }
    }
  });

  return (
    <group name="WeatherRadiosonde">
      {/* Weather Station Observatory Base */}
      <group position={[stationPos.x, groundY, stationPos.z]}>
        {/* Steel Lattice Mast */}
        <mesh position={[0, 4, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.2, 0.5, 8, 4]} />
          <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
        </mesh>

        {/* Observatory Geo-Dome */}
        <mesh position={[2, 1.8, 0]} castShadow receiveShadow>
          <sphereGeometry args={[2.2, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>

        {/* Solar Panel Array */}
        <mesh position={[-2.2, 1.5, 1]} rotation={[0.4, 0.2, 0]} castShadow>
          <boxGeometry args={[2.0, 0.1, 1.2]} />
          <meshStandardMaterial color="#1e3a8a" roughness={0.2} metalness={0.9} />
        </mesh>

        {/* Anemometer Wind Cups */}
        <mesh position={[0, 8.4, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.8, 8]} />
          <meshStandardMaterial color="#ef4444" />
        </mesh>
      </group>

      {/* Ascending Weather Balloon */}
      <group position={[balloonPos.current.x, balloonPos.current.y, balloonPos.current.z]}>
        {/* Latex Balloon Sphere */}
        <mesh castShadow>
          <sphereGeometry args={[1.6, 24, 24]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#e0f2fe"
            emissiveIntensity={0.25}
            roughness={0.3}
            transparent
            opacity={0.92}
          />
        </mesh>

        {/* Payload Radiosonde Box with Blinking Red LED */}
        <group position={[0, -2.4, 0]}>
          <mesh>
            <boxGeometry args={[0.3, 0.4, 0.2]} />
            <meshStandardMaterial color="#f97316" />
          </mesh>
          <mesh position={[0, 0, 0.12]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
          <pointLight color="#ef4444" intensity={2} distance={8} />
        </group>
      </group>
    </group>
  );
}

export function RadiosondeHUD() {
  const [launched, setLaunched] = useState(false);
  const [alt, setAlt] = useState(3750);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'b' || e.key === 'B') {
        setIsOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window !== 'undefined') {
        setLaunched(!!window.radiosondeLaunched);
        setAlt(window.radiosondeAltitude || 3750);
      }
    }, 150);
    return () => clearInterval(interval);
  }, []);

  if (!isOpen && !launched) return null;

  return (
    <div style={{
      position: 'absolute',
      top: '160px',
      left: '20px',
      pointerEvents: 'auto',
      zIndex: 9999
    }}>
      <div style={{
        background: 'rgba(15, 23, 42, 0.95)',
        border: '1px solid #38bdf8',
        borderRadius: '12px',
        padding: '14px 20px',
        color: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        minWidth: '240px',
        boxShadow: '0 0 25px rgba(56, 189, 248, 0.4)'
      }}>
        <div style={{ fontSize: '13px', fontWeight: 900, color: '#38bdf8' }}>
          🎈 RADIOSONDE SOUNDING [B]
        </div>
        <div style={{ fontSize: '11px', color: '#94a3b8' }}>
          Summit Weather Observatory (3,750m)
        </div>
        <div style={{ fontSize: '12px', fontFamily: 'monospace' }}>
          ALTITUDE: <span style={{ color: '#22c55e', fontWeight: 'bold' }}>{alt}M</span>
        </div>
        <div style={{ fontSize: '11px', color: '#f59e0b' }}>
          WIND ALOFT: 48 KTS @ 280° NW (JETSTREAM)
        </div>
        <div style={{ fontSize: '11px', color: '#38bdf8' }}>
          POWDER FORECAST: +28CM CHAMPAGNE FRESH
        </div>
        {!launched && (
          <button
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new KeyboardEvent('keydown', { key: 'b' }));
              }
            }}
            style={{
              marginTop: '6px',
              background: 'linear-gradient(135deg, #0284c7, #0369a1)',
              border: 'none',
              color: '#ffffff',
              padding: '6px 14px',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: 900,
              cursor: 'pointer'
            }}
          >
            🚀 INFLATE & LAUNCH BALLOON (+4,000 PTS)
          </button>
        )}
      </div>
    </div>
  );
}
