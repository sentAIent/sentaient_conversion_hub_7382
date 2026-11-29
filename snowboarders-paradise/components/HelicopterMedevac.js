import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SoundEngine } from './SoundEngine';

export function HelicopterMedevac() {
  const [medevacActive, setMedevacActive] = useState(false);
  const [winchProgress, setWinchProgress] = useState(0); // 0 (up) to 1 (ground)
  const heliPos = useRef(new THREE.Vector3(0, 50, 0));
  const rotorRef = useRef();

  useEffect(() => {
    window.triggerMedevac = () => {
      setMedevacActive(true);
      window.isMedevacActive = true;
      SoundEngine.playMedevacWinch?.();
      SoundEngine.triggerHaptic?.('heavy', 100);
      if (window.showBanner) {
        window.showBanner('🚑 AIR AMBULANCE DISPATCHED: TWIN-TURBINE HOIST EXTRACTION INCOMING!');
      }
    };
  }, []);

  useFrame((state, delta) => {
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;

    if (rotorRef.current) {
      rotorRef.current.rotation.y += delta * 35;
    }

    if (!medevacActive || !player) return;

    // Position helicopter 18m directly above player
    const targetHeliPos = new THREE.Vector3(player.x, player.y + 18, player.z);
    heliPos.current.lerp(targetHeliPos, delta * 2.5);

    // Winch cable descent
    if (winchProgress < 1.0) {
      setWinchProgress(p => Math.min(1.0, p + delta * 0.4));
    }
  });

  if (!medevacActive) return null;

  const cableLen = winchProgress * 16.5;

  return (
    <group position={heliPos.current.toArray()}>
      {/* 1. Air Ambulance Fuselage */}
      <mesh castShadow>
        <boxGeometry args={[2.4, 2.6, 7.5]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.4} />
      </mesh>

      {/* Red Cross Medical Emblems */}
      <mesh position={[1.22, 0.4, 0]}>
        <planeGeometry args={[1.4, 1.4]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[-1.22, 0.4, 0]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.4, 1.4]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.6} />
      </mesh>

      {/* Cockpit Canopy Bubble */}
      <mesh position={[0, 0.5, 3.2]} castShadow>
        <sphereGeometry args={[1.3, 16, 16]} />
        <meshStandardMaterial color="#0284c7" roughness={0.1} metalness={0.8} transparent opacity={0.7} />
      </mesh>

      {/* Tail Boom & Vertical Fin */}
      <mesh position={[0, 0.6, -5.5]}>
        <cylinderGeometry args={[0.3, 0.45, 5, 8]} rotation={[Math.PI / 2, 0, 0]} />
        <meshStandardMaterial color="#ef4444" />
      </mesh>

      {/* Main Rotor Hub & Spinning Blades */}
      <group position={[0, 1.8, 0]}>
        <mesh ref={rotorRef}>
          <boxGeometry args={[13, 0.08, 0.6]} />
          <meshStandardMaterial color="#0f172a" metalness={0.9} />
        </mesh>
      </group>

      {/* High-Intensity Downward Hoist Spotlight */}
      <spotLight
        position={[0, -0.5, 1]}
        target-position={[0, -20, 1]}
        color="#ffffff"
        intensity={5.0}
        angle={0.6}
        penumbra={0.4}
        distance={40}
      />

      {/* 2. Motorized Winch Boom & Steel Cable */}
      <group position={[1.3, 0.8, 1.2]}>
        {/* Winch Boom Arm */}
        <mesh position={[0.4, 0, 0]} rotation={[0, 0, -0.4]}>
          <cylinderGeometry args={[0.08, 0.08, 1.2, 8]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.8} />
        </mesh>

        {/* Dropping Steel Cable */}
        <mesh position={[0.8, -cableLen / 2, 0]}>
          <cylinderGeometry args={[0.02, 0.02, cableLen, 6]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} />
        </mesh>

        {/* Titanium Rescue Litter Basket / Harness at Cable Tip */}
        <group position={[0.8, -cableLen, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.9, 0.45, 2.0]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.6} roughness={0.4} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export function MedevacHUD({ isOpen, onClose }) {
  const [isActive, setIsActive] = useState(false);
  const [heartRate, setHeartRate] = useState(136);
  const [coreTemp, setCoreTemp] = useState(35.8);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setIsActive(Boolean(window.isMedevacActive));
      }
    }, 200);
    return () => clearInterval(timer);
  }, []);

  const triggerEvac = () => {
    if (window.triggerMedevac) window.triggerMedevac();
  };

  const completeRescue = () => {
    if (typeof window !== 'undefined') {
      window.isMedevacActive = false;
      if (window.showBanner) {
        window.showBanner('🏥 MEDEVAC COMPLETE: RIDER STABILIZED AT BASE TRAUMA INFIRMARY!');
      }
      if (window.addPoints) window.addPoints(4000);
    }
    setIsActive(false);
  };

  return (
    <>
      {/* Active Medevac Telemetry Widget */}
      {isActive && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          background: 'rgba(15, 6, 6, 0.94)',
          border: '2px solid #ef4444',
          borderRadius: '14px',
          padding: '16px 20px',
          color: '#fff',
          fontFamily: 'monospace',
          zIndex: 99992,
          boxShadow: '0 0 35px rgba(239, 68, 68, 0.5)',
          minWidth: '260px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 900, color: '#f87171' }}>AIR AMBULANCE MEDEVAC</span>
            <span style={{ fontSize: '9px', background: '#dc2626', padding: '2px 6px', borderRadius: '4px' }}>HOIST ON</span>
          </div>

          <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: '9px', color: '#94a3b8' }}>VITALS ECG</div>
              <div style={{ fontSize: '16px', fontWeight: 900, color: '#ef4444' }}>{heartRate} BPM</div>
            </div>
            <div>
              <div style={{ fontSize: '9px', color: '#94a3b8' }}>CORE TEMP</div>
              <div style={{ fontSize: '16px', fontWeight: 900, color: '#38bdf8' }}>{coreTemp}°C</div>
            </div>
          </div>

          <button
            onClick={completeRescue}
            style={{
              marginTop: '12px',
              width: '100%',
              background: '#ef4444',
              border: 'none',
              color: '#fff',
              padding: '8px 0',
              borderRadius: '8px',
              fontWeight: 900,
              fontSize: '11px',
              cursor: 'pointer'
            }}
          >
            WINCH INTO CABIN & EVAC
          </button>
        </div>
      )}

      {/* Medevac Dispatch Modal */}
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
            background: 'linear-gradient(145deg, #1c0a0a, #0d0404)',
            border: '2px solid #ef4444',
            borderRadius: '20px',
            width: '740px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9), 0 0 35px rgba(239, 68, 68, 0.4)',
            color: '#fff',
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '20px 28px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'rgba(239, 68, 68, 0.1)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span style={{ fontSize: '32px' }}>🚑</span>
                <div>
                  <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900, letterSpacing: '1px', color: '#f87171' }}>
                    ALPINE AIR AMBULANCE & MEDEVAC HOIST
                  </h2>
                  <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                    Twin-Turbine Emergency Hoist • Wilderness Trauma Protocol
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
              <div style={{
                background: 'rgba(239, 68, 68, 0.08)',
                border: '1px solid #ef4444',
                borderRadius: '14px',
                padding: '20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{ fontSize: '12px', color: '#94a3b8' }}>EMERGENCY WINCH EXTRACTION STATUS</div>
                  <div style={{ fontSize: '18px', fontWeight: 900, color: '#f87171', margin: '4px 0' }}>
                    {isActive ? 'EXTRACTION IN PROGRESS' : 'STANDBY AT HELIPAD'}
                  </div>
                  <div style={{ fontSize: '11px', color: '#cbd5e1' }}>
                    Dispatches high-angle hoist crew directly above rider's GPS beacon.
                  </div>
                </div>

                {!isActive ? (
                  <button
                    onClick={() => {
                      triggerEvac();
                      onClose();
                    }}
                    style={{
                      background: '#ef4444',
                      border: 'none',
                      color: '#fff',
                      padding: '12px 24px',
                      borderRadius: '10px',
                      fontWeight: 900,
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                  >
                    DISPATCH AIR AMBULANCE
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      completeRescue();
                      onClose();
                    }}
                    style={{
                      background: '#10b981',
                      border: 'none',
                      color: '#fff',
                      padding: '12px 24px',
                      borderRadius: '10px',
                      fontWeight: 900,
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                  >
                    EVAC TO VALLEY CLINIC
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
