import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

// Global transit state
if (typeof window !== 'undefined') {
  window.isTransitActive = false;
  window.currentTransitMode = null; // 'train' | 'plane'
  window.skipTransit = null;
}

export function ContinentalTransit() {
  const trainRef = useRef();
  const planeRef = useRef();
  const [transitState, setTransitState] = useState({
    active: false,
    mode: null,
    progress: 0,
    origin: '',
    destination: '',
    speed: 0,
  });

  // Track points along the mountain valley for Glacier Cogwheel Express
  const trainWaypoints = useMemo(() => [
    { x: -75, z: -780, name: 'Base Alpine Terminal' },
    { x: -60, z: -450, name: 'Pine Valley Viaduct' },
    { x: -45, z: -120, name: 'Glacier Cirque Tunnel' },
    { x: -30, z: 240, name: 'Dragon Ridge Switchback' },
    { x: -15, z: 580, name: 'High Summit Plateau' },
  ], []);

  // Floatplane waypoints connecting distant lakes / snow strips
  const planeWaypoints = useMemo(() => [
    { x: -85, z: 420, alt: 0, name: 'Glacier Blue Lake Dock' },
    { x: -40, z: 100, alt: 180, name: 'Alpine Cloud Pass' },
    { x: 30, z: -250, alt: 220, name: 'Continental Divide Crest' },
    { x: 75, z: -680, alt: 0, name: 'Lower Fjord Seaplane Slip' },
  ], []);

  // Universal Skip Trigger handler
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.skipTransit = () => {
        if (!window.isTransitActive) return;
        soundEngine.playTrainHorn();
        // Advance to 95% (final deceleration & stop sequence)
        setTransitState(prev => ({
          ...prev,
          progress: 0.95,
        }));
        if (window.setNotification) {
          window.setNotification("⏩ TRANSIT FAST-FORWARD: Arriving at destination platform");
        }
      };

      window.startTransit = (mode, destinationIdx) => {
        const waypoints = mode === 'train' ? trainWaypoints : planeWaypoints;
        const target = waypoints[destinationIdx] || waypoints[waypoints.length - 1];
        window.isTransitActive = true;
        window.currentTransitMode = mode;
        setTransitState({
          active: true,
          mode,
          progress: 0,
          origin: waypoints[0].name,
          destination: target.name,
          speed: mode === 'train' ? 18 : 55,
        });
        if (mode === 'train') {
          soundEngine.playTrainHorn();
        } else {
          soundEngine.playBushPlaneEngine(1.2);
        }
      };
    }
  }, [trainWaypoints, planeWaypoints]);

  // Movement & Sound Frame Loop
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);

    // 1. Glacier Cogwheel Train Idle & Active Travel
    if (trainRef.current) {
      const trainCycle = (state.clock.elapsedTime * 0.04) % 1.0;
      const t = transitState.active && transitState.mode === 'train' ? transitState.progress : trainCycle;
      const idx = Math.min(trainWaypoints.length - 2, Math.floor(t * (trainWaypoints.length - 1)));
      const segT = (t * (trainWaypoints.length - 1)) - idx;
      
      const p0 = trainWaypoints[idx];
      const p1 = trainWaypoints[idx + 1];
      const curX = THREE.MathUtils.lerp(p0.x, p1.x, segT);
      const curZ = THREE.MathUtils.lerp(p0.z, p1.z, segT);
      const curY = getTerrainHeight(curX, curZ) + 1.2;

      trainRef.current.position.set(curX, curY, curZ);
      const angle = Math.atan2(p1.x - p0.x, p1.z - p0.z);
      trainRef.current.rotation.y = angle;

      if (transitState.active && transitState.mode === 'train') {
        soundEngine.playTrainChug(1.0);
        const player = window.playerWorldPos;
        if (player) {
          player.x = curX;
          player.y = curY + 1.8;
          player.z = curZ;
          player.speed = 22;
        }
      }
    }

    // 2. Backcountry DHC-2 Floatplane
    if (planeRef.current) {
      const planeCycle = (state.clock.elapsedTime * 0.06) % 1.0;
      const t = transitState.active && transitState.mode === 'plane' ? transitState.progress : planeCycle;
      const idx = Math.min(planeWaypoints.length - 2, Math.floor(t * (planeWaypoints.length - 1)));
      const segT = (t * (planeWaypoints.length - 1)) - idx;

      const p0 = planeWaypoints[idx];
      const p1 = planeWaypoints[idx + 1];
      const curX = THREE.MathUtils.lerp(p0.x, p1.x, segT);
      const curZ = THREE.MathUtils.lerp(p0.z, p1.z, segT);
      const baseGroundY = getTerrainHeight(curX, curZ);
      const curAlt = THREE.MathUtils.lerp(p0.alt, p1.alt, segT);
      const curY = baseGroundY + Math.max(1.5, curAlt);

      planeRef.current.position.set(curX, curY, curZ);
      const angle = Math.atan2(p1.x - p0.x, p1.z - p0.z);
      planeRef.current.rotation.y = angle;
      planeRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 2) * 0.08;

      if (transitState.active && transitState.mode === 'plane') {
        soundEngine.playBushPlaneEngine(1.0);
        const player = window.playerWorldPos;
        if (player) {
          player.x = curX;
          player.y = curY - 0.5;
          player.z = curZ;
          player.speed = 45;
        }
      }
    }

    // Progress updates during active transit
    if (transitState.active) {
      setTransitState(prev => {
        const step = (dt * (prev.mode === 'train' ? 0.05 : 0.08));
        const nextProgress = prev.progress + step;
        if (nextProgress >= 1.0) {
          window.isTransitActive = false;
          window.currentTransitMode = null;
          soundEngine.playTrainHorn();
          if (window.setNotification) {
            window.setNotification(`🏔️ ARRIVED: Disembarked at ${prev.destination}`);
          }
          return { ...prev, active: false, progress: 1.0 };
        }
        return { ...prev, progress: nextProgress };
      });
    }
  });

  return (
    <group name="ContinentalTransit">
      {/* 1. Glacier Cogwheel Train (Locomotive + 2 Passenger Cars) */}
      <group ref={trainRef}>
        {/* Red Electric Alpine Locomotive */}
        <mesh position={[0, 1.4, 0]}>
          <boxGeometry args={[2.4, 2.2, 5.2]} />
          <meshStandardMaterial color="#dc2626" roughness={0.3} metalness={0.4} />
        </mesh>
        {/* Cab Windshield & Panoramas */}
        <mesh position={[0, 1.8, 2.2]}>
          <boxGeometry args={[2.2, 0.9, 0.9]} />
          <meshStandardMaterial color="#0284c7" roughness={0.1} transparent opacity={0.7} />
        </mesh>
        {/* Roof Pantograph for Electric Overhead Wires */}
        <mesh position={[0, 2.7, 0]}>
          <boxGeometry args={[1.2, 0.4, 1.8]} />
          <meshStandardMaterial color="#334155" metalness={0.8} />
        </mesh>
        {/* High-Intensity Headlight */}
        <spotLight position={[0, 1.4, 2.8]} color="#fef08a" intensity={4} distance={45} angle={0.4} />

        {/* Passenger Car 1 */}
        <mesh position={[0, 1.4, -5.8]}>
          <boxGeometry args={[2.4, 2.2, 5.0]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>
        {/* Passenger Car 2 */}
        <mesh position={[0, 1.4, -11.4]}>
          <boxGeometry args={[2.4, 2.2, 5.0]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>
      </group>

      {/* 2. DHC-2 Beaver Backcountry Bush Floatplane */}
      <group ref={planeRef}>
        {/* Main Aluminum Fuselage */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[1.6, 1.6, 5.4]} />
          <meshStandardMaterial color="#eab308" roughness={0.4} metalness={0.5} />
        </mesh>
        {/* High-Mounted Wingspan */}
        <mesh position={[0, 0.9, 0.6]}>
          <boxGeometry args={[11.5, 0.16, 1.8]} />
          <meshStandardMaterial color="#ca8a04" roughness={0.4} />
        </mesh>
        {/* Twin Floats with Snow Skis for Lake & Glacier Landings */}
        <mesh position={[-1.2, -1.2, 0.2]}>
          <boxGeometry args={[0.45, 0.4, 4.8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} />
        </mesh>
        <mesh position={[1.2, -1.2, 0.2]}>
          <boxGeometry args={[0.45, 0.4, 4.8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} />
        </mesh>
        {/* Propeller Spinner */}
        <mesh position={[0, 0, 2.9]}>
          <cylinderGeometry args={[0.2, 0.35, 0.4, 12]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} />
        </mesh>
      </group>
    </group>
  );
}

// 2D Overlay HUD with Instant Skip Transit Action
export function ContinentalTransitHUD() {
  const [active, setActive] = useState(false);
  const [mode, setMode] = useState('train');
  const [progress, setProgress] = useState(0);
  const [destination, setDestination] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setActive(Boolean(window.isTransitActive));
        setMode(window.currentTransitMode || 'train');
      }
    }, 200);
    return () => clearInterval(timer);
  }, []);

  if (!active) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '105px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 99999,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '8px',
      fontFamily: 'monospace',
      pointerEvents: 'auto'
    }}>
      <div style={{
        background: 'rgba(15, 23, 42, 0.92)',
        border: '1px solid #38bdf8',
        borderRadius: '12px',
        padding: '12px 24px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '6px',
        boxShadow: '0 0 25px rgba(56, 189, 248, 0.35)',
        color: '#f8fafc'
      }}>
        <div style={{ fontSize: '13px', fontWeight: 800, color: '#38bdf8', letterSpacing: '1px' }}>
          {mode === 'train' ? '🚂 GLACIER COGWHEEL TRANSIT IN PROGRESS' : '🛩️ BUSH FLOATPLANE CROSS-RANGE FLIGHT'}
        </div>
        <div style={{ fontSize: '11px', color: '#94a3b8' }}>
          Enjoy the high-altitude panoramic traverse or skip to arrival platform
        </div>

        {/* Universal Fast-Forward Skip Button */}
        <button
          onClick={() => {
            if (window.skipTransit) window.skipTransit();
          }}
          style={{
            marginTop: '4px',
            background: 'linear-gradient(135deg, #0284c7, #0369a1)',
            border: '1px solid #38bdf8',
            color: '#fff',
            padding: '8px 20px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: 800,
            letterSpacing: '1px',
            cursor: 'pointer',
            boxShadow: '0 0 15px rgba(56, 189, 248, 0.5)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <span>⏩</span>
          <span>SKIP TRANSIT (ARRIVE AT PLATFORM)</span>
        </button>
      </div>
    </div>
  );
}
