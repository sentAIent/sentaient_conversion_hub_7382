import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SoundEngine } from './SoundEngine';

export function CinemaDrone() {
  const [active, setActive] = useState(true);
  const [flightMode, setFlightMode] = useState('LEAD'); // 'LEAD', 'FLANK', 'TOPO', 'DRIFT'
  const dronePos = useRef(new THREE.Vector3(0, 20, 0));
  const rotorRefs = useRef([]);

  useEffect(() => {
    window.cinemaDroneOps = {
      isActive: active,
      mode: flightMode,
      setMode: (m) => setFlightMode(m),
      toggleActive: () => setActive(p => !p)
    };
  }, [active, flightMode]);

  useFrame((state, delta) => {
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
    if (!player || !active) return;

    // Spin 4 rotors
    rotorRefs.current.forEach((rotor, i) => {
      if (rotor) rotor.rotation.y += delta * 45 * (i % 2 === 0 ? 1 : -1);
    });

    // Calculate autonomous target position based on flight mode
    let target = new THREE.Vector3();
    if (flightMode === 'LEAD') {
      // 7m ahead of rider facing backward
      target.set(player.x, player.y + 2.2, player.z - 7.5);
    } else if (flightMode === 'FLANK') {
      // 4.5m to the left/right and slightly ahead
      target.set(player.x + 4.5, player.y + 1.8, player.z - 2.5);
    } else if (flightMode === 'TOPO') {
      // 22m directly overhead looking straight down
      target.set(player.x, player.y + 22, player.z);
    } else if (flightMode === 'DRIFT') {
      // Sweeping banked orbit
      const angle = state.clock.elapsedTime * 1.5;
      target.set(
        player.x + Math.sin(angle) * 6,
        player.y + 3.0 + Math.cos(angle * 0.5) * 1.5,
        player.z + Math.cos(angle) * 6
      );
    }

    dronePos.current.lerp(target, delta * 3.5);
  });

  if (!active) return null;

  return (
    <group position={dronePos.current.toArray()}>
      {/* 1. Carbon Fiber Drone Frame Body */}
      <mesh castShadow>
        <boxGeometry args={[0.55, 0.16, 0.65]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.8} />
      </mesh>

      {/* 4 Carbon Arms */}
      {[
        [-0.45, 0, 0.45],
        [0.45, 0, 0.45],
        [-0.45, 0, -0.45],
        [0.45, 0, -0.45]
      ].map((armPos, idx) => (
        <group key={idx} position={armPos}>
          {/* Arm Strut */}
          <mesh rotation={[0, Math.PI / 4 * (idx % 2 === 0 ? 1 : -1), 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.6, 6]} rotation={[0, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
          {/* Motor Bell */}
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.1, 8]} />
            <meshStandardMaterial color="#38bdf8" metalness={0.9} />
          </mesh>
          {/* 3-Blade Propeller */}
          <mesh ref={el => rotorRefs.current[idx] = el} position={[0, 0.14, 0]}>
            <boxGeometry args={[0.55, 0.015, 0.06]} />
            <meshStandardMaterial color="#0284c7" transparent opacity={0.8} />
          </mesh>
        </group>
      ))}

      {/* 2. 3-Axis Gimbal & 4K Camera Lens */}
      <group position={[0, -0.15, 0.28]}>
        <mesh>
          <sphereGeometry args={[0.12, 12, 12]} />
          <meshStandardMaterial color="#020617" roughness={0.1} metalness={0.9} />
        </mesh>
        {/* Optical Glass Lens */}
        <mesh position={[0, 0, 0.1]}>
          <circleGeometry args={[0.06, 16]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={1.2} />
        </mesh>
        {/* Blinking Red Tally Recording LED */}
        <mesh position={[0.08, 0.08, 0.08]}>
          <sphereGeometry args={[0.02, 6, 6]} />
          <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={2.5} />
        </mesh>
      </group>
    </group>
  );
}

export function CinemaDroneHUD({ isOpen, onClose }) {
  const [flightMode, setFlightMode] = useState('LEAD');
  const [battery, setBattery] = useState(88);
  const [speed, setSpeed] = useState(62);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined' && window.playerCurrentSpeed) {
        setSpeed(Math.round(window.playerCurrentSpeed));
      }
    }, 200);
    return () => clearInterval(timer);
  }, []);

  const selectMode = (mode) => {
    setFlightMode(mode);
    if (window.cinemaDroneOps && window.cinemaDroneOps.setMode) {
      window.cinemaDroneOps.setMode(mode);
    }
    SoundEngine.playDroneRotors?.();
    SoundEngine.triggerHaptic?.('light', 30);
    if (window.showBanner) {
      window.showBanner(`🚁 CINEMA DRONE: ${mode} CHASE VECTOR LOCKED!`);
    }
  };

  const bookmarkClip = () => {
    SoundEngine.triggerHaptic?.('medium', 60);
    if (window.showBanner) {
      window.showBanner('🎬 4K PRO REEL BOOKMARK SAVED TO ICEBREAKER STUDIO!');
    }
    if (window.addPoints) window.addPoints(1000);
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Floating Drone Controller Quick Dock on Bottom-Center */}
      <div style={{
        position: 'fixed',
        bottom: '24px',
        left: '50%',
        transform: 'translateX(-50%)',
        background: 'rgba(9, 14, 26, 0.92)',
        border: '2px solid #0284c7',
        borderRadius: '16px',
        padding: '8px 16px',
        color: '#fff',
        fontFamily: 'monospace',
        zIndex: 99990,
        boxShadow: '0 0 25px rgba(2, 132, 199, 0.45)',
        display: 'flex',
        alignItems: 'center',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            background: '#ef4444',
            boxShadow: '0 0 8px #ef4444'
          }} />
          <span style={{ fontSize: '11px', fontWeight: 900, color: '#38bdf8' }}>4K CHASE DRONE</span>
        </div>

        {/* Mode Selector Buttons */}
        <div style={{ display: 'flex', gap: '6px' }}>
          {[
            { id: 'LEAD', label: 'LEAD CHASE' },
            { id: 'FLANK', label: 'FLANK CARVE' },
            { id: 'TOPO', label: 'BIRDS-EYE' },
            { id: 'DRIFT', label: 'FPV DRIFT' }
          ].map(m => (
            <button
              key={m.id}
              onClick={() => selectMode(m.id)}
              style={{
                background: flightMode === m.id ? '#0284c7' : '#1e293b',
                border: 'none',
                color: flightMode === m.id ? '#ffffff' : '#94a3b8',
                padding: '5px 10px',
                borderRadius: '6px',
                fontSize: '10px',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        <button
          onClick={bookmarkClip}
          style={{
            background: 'linear-gradient(135deg, #f59e0b, #d97706)',
            border: 'none',
            color: '#fff',
            padding: '5px 12px',
            borderRadius: '6px',
            fontSize: '10px',
            fontWeight: 900,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}
        >
          <span>📸</span>
          <span>BOOKMARK</span>
        </button>
      </div>

      {/* Drone Settings Modal */}
      {isOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(5, 10, 20, 0.85)',
          backdropFilter: 'blur(8px)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: 'linear-gradient(145deg, #091524, #040912)',
            border: '2px solid #0284c7',
            borderRadius: '20px',
            width: '720px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9), 0 0 35px rgba(2, 132, 199, 0.35)',
            color: '#fff',
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '20px 28px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'rgba(2, 132, 199, 0.1)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span style={{ fontSize: '32px' }}>🚁</span>
                <div>
                  <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900, letterSpacing: '1px', color: '#38bdf8' }}>
                    AUTONOMOUS AI CINEMA CHASE DRONE
                  </h2>
                  <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                    Carbon-Fiber Quad-Rotor • 3-Axis Gimbal • 4K HDR Follow-Cam
                  </div>
                </div>
              </div>
              <button
                onClick={onClose}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: 'none',
                  color: '#fff',
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  fontSize: '18px',
                  cursor: 'pointer'
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: '24px 28px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                {[
                  { id: 'LEAD', title: 'Lead Chase Vector', desc: 'Flies 7.5m in front of rider facing backward. Captures direct powder spray roosts and face expressions.' },
                  { id: 'FLANK', title: 'Flank Carve Orbit', desc: 'Maintains low banking altitude along the active edge to emphasize turn dynamics and snow trenching.' },
                  { id: 'TOPO', title: 'High-Angle Birds-Eye', desc: 'Soars 22m overhead mapping extreme exposure cliff drops and couloir entry lines.' },
                  { id: 'DRIFT', title: 'FPV Acro Drift', desc: 'High-speed aerobatic racing flight path weaving through tree gaps and kicker transitions.' }
                ].map(mode => (
                  <div
                    key={mode.id}
                    onClick={() => selectMode(mode.id)}
                    style={{
                      background: flightMode === mode.id ? 'rgba(2, 132, 199, 0.15)' : 'rgba(255, 255, 255, 0.02)',
                      border: flightMode === mode.id ? '1px solid #0284c7' : '1px solid rgba(255, 255, 255, 0.06)',
                      borderRadius: '12px',
                      padding: '16px',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: '14px', color: flightMode === mode.id ? '#38bdf8' : '#f8fafc' }}>
                      {mode.title}
                    </div>
                    <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '6px', lineHeight: '1.4' }}>
                      {mode.desc}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
