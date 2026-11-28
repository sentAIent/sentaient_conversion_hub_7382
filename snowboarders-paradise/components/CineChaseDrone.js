import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { soundEngine } from './SoundEngine';

export const DRONE_MODES = [
  { id: 'LOW_CHASE', label: 'LOW-CHASE (3M BEHIND)' },
  { id: 'OVERHEAD', label: 'OVERHEAD TOP-DOWN (12M)' },
  { id: 'ORBIT', label: '360° TRICK ORBIT' },
  { id: 'FRONT_CAM', label: 'FRONT REVERSE LEAD' },
];

if (typeof window !== 'undefined') {
  window.isChaseDroneActive = true;
  window.droneFlightMode = 'LOW_CHASE';
  window.droneFilmScore = 98;
}

export function CineChaseDrone() {
  const droneRef = useRef();
  const rotorRefs = useRef([]);
  const [active, setActive] = useState(true);
  const orbitAngle = useRef(0);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'd' || e.key === 'D') {
        setActive(prev => {
          const next = !prev;
          window.isChaseDroneActive = next;
          if (next) {
            soundEngine.playDroneMotorScream(1.1);
            if (window.setNotification) {
              window.setNotification("🛸 FPV CHASE DRONE DEPLOYED: Autonomous cine-quad chasing rider");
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
    if (!active || !droneRef.current) return;
    const dt = Math.min(delta, 0.1);
    const player = window.playerWorldPos;
    if (!player) return;

    // Spin 4 rotors
    rotorRefs.current.forEach(rotor => {
      if (rotor) rotor.rotation.y += dt * 35;
    });

    orbitAngle.current += dt * 1.8;

    const mode = window.droneFlightMode || 'LOW_CHASE';
    let targetX = player.x;
    let targetY = player.y + 2.5;
    let targetZ = player.z - 4.5;

    if (mode === 'OVERHEAD') {
      targetY = player.y + 12;
      targetZ = player.z;
    } else if (mode === 'ORBIT') {
      targetX = player.x + Math.cos(orbitAngle.current) * 5;
      targetZ = player.z + Math.sin(orbitAngle.current) * 5;
      targetY = player.y + 2.8;
    } else if (mode === 'FRONT_CAM') {
      targetZ = player.z + 4.5;
      targetY = player.y + 1.8;
    }

    droneRef.current.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), dt * 4.5);
    droneRef.current.lookAt(player.x, player.y + 1, player.z);

    if (Math.random() < 0.02) {
      soundEngine.playDroneMotorScream(0.9 + Math.random() * 0.3);
    }
  });

  if (!active) return null;

  return (
    <group ref={droneRef} name="CineChaseDrone" position={[0, 15, 0]}>
      {/* Central Carbon Fiber Body */}
      <mesh castShadow>
        <boxGeometry args={[0.5, 0.12, 0.5]} />
        <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.9} />
      </mesh>

      {/* 4K Cine Gimbal Camera */}
      <mesh position={[0, -0.1, 0.22]}>
        <sphereGeometry args={[0.1, 12, 12]} />
        <meshStandardMaterial color="#0284c7" metalness={0.9} roughness={0.1} />
      </mesh>

      {/* 4 Cross Arm Rotors */}
      {[
        [-0.35, 0.35],
        [0.35, 0.35],
        [-0.35, -0.35],
        [0.35, -0.35],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0.08, z]}>
          <mesh>
            <cylinderGeometry args={[0.04, 0.04, 0.1, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.8} />
          </mesh>
          {/* Spinning Propeller Blade */}
          <mesh ref={el => (rotorRefs.current[i] = el)} position={[0, 0.06, 0]}>
            <boxGeometry args={[0.5, 0.015, 0.04]} />
            <meshStandardMaterial color="#38bdf8" transparent opacity={0.6} />
          </mesh>
          {/* LED Nav Light */}
          <mesh position={[0, -0.06, 0]}>
            <sphereGeometry args={[0.03, 6, 6]} />
            <meshBasicMaterial color={i < 2 ? '#22c55e' : '#ef4444'} />
          </mesh>
        </group>
      ))}

      <pointLight color="#38bdf8" intensity={1.5} distance={6} />
    </group>
  );
}

export function CineDroneHUD() {
  const [active, setActive] = useState(true);
  const [mode, setMode] = useState('LOW_CHASE');
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'd' || e.key === 'D') {
        setIsOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window !== 'undefined') {
        setActive(!!window.isChaseDroneActive);
        setMode(window.droneFlightMode || 'LOW_CHASE');
      }
    }, 150);
    return () => clearInterval(interval);
  }, []);

  const switchMode = (newMode) => {
    setMode(newMode);
    if (typeof window !== 'undefined') {
      window.droneFlightMode = newMode;
      soundEngine.playDronePropWash();
    }
  };

  const captureShot = () => {
    soundEngine.playCameraShutter();
    if (window.addPoints) window.addPoints(2500);
    if (window.setNotification) {
      window.setNotification("📸 4K CINEMATIC FRAME CAPTURED: 99/100 TGR Feature Worthy! (+2,500 PTS)");
    }
  };

  if (!isOpen && !active) return null;

  return (
    <div style={{
      position: 'absolute',
      top: '160px',
      right: '20px',
      pointerEvents: 'auto',
      zIndex: 9999
    }}>
      <div style={{
        background: 'rgba(15, 23, 42, 0.95)',
        border: '1px solid #38bdf8',
        borderRadius: '12px',
        padding: '14px 18px',
        color: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        minWidth: '220px',
        boxShadow: '0 0 25px rgba(56, 189, 248, 0.4)'
      }}>
        <div style={{ fontSize: '13px', fontWeight: 900, color: '#38bdf8', display: 'flex', justifyContent: 'space-between' }}>
          <span>🛸 FPV CINE-CHASE [D]</span>
          <span style={{ color: '#22c55e', fontSize: '11px' }}>4K 120FPS</span>
        </div>

        <div style={{ fontSize: '11px', color: '#94a3b8' }}>
          SHUTTER 180° • ND32 FILTER • 99/100 TGR SCORE
        </div>

        {/* Flight Mode Switchers */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
          {DRONE_MODES.map(m => (
            <button
              key={m.id}
              onClick={() => switchMode(m.id)}
              style={{
                background: mode === m.id ? '#0284c7' : 'rgba(30, 41, 59, 0.8)',
                border: mode === m.id ? '1px solid #38bdf8' : '1px solid #475569',
                color: '#ffffff',
                padding: '5px 8px',
                borderRadius: '6px',
                fontSize: '10px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        <button
          onClick={captureShot}
          style={{
            marginTop: '4px',
            background: 'linear-gradient(135deg, #f59e0b, #d97706)',
            border: 'none',
            color: '#0f172a',
            padding: '7px 14px',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: 900,
            cursor: 'pointer'
          }}
        >
          📸 SNAPSHOT CINE FRAME (+2,500 PTS)
        </button>
      </div>
    </div>
  );
}
