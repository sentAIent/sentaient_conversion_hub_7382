import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SoundEngine } from './SoundEngine';

export function CogwheelRailway() {
  const [trainPhase, setTrainPhase] = useState('IDLE'); // 'IDLE', 'BOARDED', 'ASCENDING', 'ARRIVING'
  const [progress, setProgress] = useState(0); // 0 (base) to 1 (summit)
  const trainRef = useRef();

  const baseStationZ = -820;
  const summitStationZ = 450;
  const trackX = -32;

  // Hook into window.activeTransit
  useEffect(() => {
    if (trainPhase === 'ASCENDING' || trainPhase === 'BOARDED') {
      window.activeTransit = {
        type: 'COG_RAILWAY',
        label: 'COGWHEEL RAILWAY',
        isActive: true,
        skip: () => {
          setTrainPhase('ARRIVING');
          setProgress(0.93);
          SoundEngine.playTrainConductorWhistle?.();
        }
      };
    } else if (trainPhase === 'IDLE') {
      if (window.activeTransit && window.activeTransit.type === 'COG_RAILWAY') {
        window.activeTransit = null;
      }
    }
  }, [trainPhase]);

  // Global trigger train boarding
  useEffect(() => {
    window.startCogwheelTrip = () => {
      setTrainPhase('BOARDED');
      setProgress(0);
      SoundEngine.playTrainConductorWhistle?.();
      SoundEngine.triggerHaptic?.('heavy', 80);
      if (window.showBanner) {
        window.showBanner('🚂 GORNERGRAT COGWHEEL RAILWAY: CONDUCTOR WHISTLE BLOWN, DEPARTING BASE!');
      }
      setTimeout(() => {
        setTrainPhase('ASCENDING');
        SoundEngine.playRackRailHum?.();
      }, 1800);
    };
  }, []);

  useFrame((state, delta) => {
    if (!trainRef.current) return;

    if (trainPhase === 'ASCENDING') {
      setProgress(p => {
        const next = p + delta * 0.045; // ~22s scenic climb
        if (next >= 0.93) {
          setTrainPhase('ARRIVING');
          SoundEngine.playTrainConductorWhistle?.();
          return 0.93;
        }
        return next;
      });

      const z = baseStationZ + progress * (summitStationZ - baseStationZ);
      const y = 14 + progress * 80;
      trainRef.current.position.set(trackX, y, z);

      if (typeof window !== 'undefined' && window.playerWorldPos) {
        window.playerWorldPos.x = trackX;
        window.playerWorldPos.y = y + 1.2;
        window.playerWorldPos.z = z;
      }
    } else if (trainPhase === 'ARRIVING') {
      setProgress(p => {
        const next = p + delta * 0.035;
        if (next >= 1.0) {
          setTrainPhase('IDLE');
          if (window.showBanner) {
            window.showBanner('🏔️ COGWHEEL SUMMIT ARRIVAL: 3,200M GLACIER RIDGE UNLOADED!');
          }
          if (window.addPoints) window.addPoints(3000);
          return 0;
        }
        return next;
      });

      const z = baseStationZ + progress * (summitStationZ - baseStationZ);
      const y = 14 + progress * 80;
      trainRef.current.position.set(trackX, y, z);
    } else if (trainPhase === 'IDLE') {
      trainRef.current.position.set(trackX, 14, baseStationZ);
    }
  });

  return (
    <group>
      {/* 1. Continuous Steel Toothed Rack Rail Track (Z = -820 to 450) */}
      <group position={[trackX, 14, (baseStationZ + summitStationZ) / 2]}>
        {/* Left & Right Running Rails */}
        <mesh position={[-1.2, 0.1, 0]}>
          <boxGeometry args={[0.12, 0.2, (summitStationZ - baseStationZ)]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[1.2, 0.1, 0]}>
          <boxGeometry args={[0.12, 0.2, (summitStationZ - baseStationZ)]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Center Toothed Strub/Abt Rack Rail */}
        <mesh position={[0, 0.2, 0]}>
          <boxGeometry args={[0.25, 0.3, (summitStationZ - baseStationZ)]} />
          <meshStandardMaterial color="#334155" metalness={0.8} />
        </mesh>
      </group>

      {/* 2. Red Swiss Alpine Electric Locomotive & Panoramic Passenger Carriage */}
      <group ref={trainRef} position={[trackX, 14, baseStationZ]}>
        {/* Main Carriage Fuselage */}
        <mesh position={[0, 2.2, 0]} castShadow>
          <boxGeometry args={[3.2, 3.4, 18]} />
          <meshStandardMaterial color="#dc2626" roughness={0.3} metalness={0.4} />
        </mesh>

        {/* Panoramic Glass Curve Vista Ceiling */}
        <mesh position={[0, 3.8, 0]}>
          <cylinderGeometry args={[1.5, 1.5, 17.6, 16, 1, false, -Math.PI / 2, Math.PI]} rotation={[0, 0, Math.PI / 2]} />
          <meshStandardMaterial
            color="#38bdf8"
            roughness={0.1}
            metalness={0.8}
            transparent
            opacity={0.65}
          />
        </mesh>

        {/* Roof Electric Pantograph Arm */}
        <group position={[0, 4.4, 6]}>
          <mesh rotation={[0.4, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 1.8, 6]} />
            <meshStandardMaterial color="#0f172a" metalness={0.9} />
          </mesh>
          <mesh position={[0, 0.8, 0.4]}>
            <boxGeometry args={[2.2, 0.06, 0.15]} />
            <meshStandardMaterial color="#475569" />
          </mesh>
        </group>

        {/* Warm Golden Interior Passenger Lights */}
        <pointLight position={[0, 2.5, 0]} color="#fef08a" intensity={2.2} distance={15} />

        {/* High-Intensity Forward Headlight */}
        <spotLight
          position={[0, 2.0, 9.2]}
          target-position={[0, 0, 25]}
          color="#fffbeb"
          intensity={4.0}
          distance={45}
        />
      </group>
    </group>
  );
}

export function CogwheelRailwayHUD({ isOpen, onClose }) {
  const [inTransit, setInTransit] = useState(false);
  const [altitude, setAltitude] = useState(2150);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined' && window.activeTransit) {
        setInTransit(window.activeTransit.type === 'COG_RAILWAY');
      } else {
        setInTransit(false);
      }
    }, 200);
    return () => clearInterval(timer);
  }, []);

  const handleBoardTrain = () => {
    if (window.startCogwheelTrip) {
      window.startCogwheelTrip();
    }
    if (onClose) onClose();
  };

  return (
    <>
      {/* Live Train Altitude Tracker Overlay during trip */}
      {inTransit && (
        <div style={{
          position: 'fixed',
          top: '90px',
          right: '24px',
          background: 'rgba(9, 14, 26, 0.94)',
          border: '2px solid #ef4444',
          borderRadius: '12px',
          padding: '12px 18px',
          color: '#fff',
          fontFamily: 'monospace',
          zIndex: 99990,
          boxShadow: '0 0 25px rgba(239, 68, 68, 0.4)',
          minWidth: '220px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 900, color: '#f87171' }}>GORNERGRAT EXPRESS</span>
            <span style={{ fontSize: '9px', background: '#dc2626', padding: '2px 6px', borderRadius: '4px' }}>CLIMBING</span>
          </div>

          <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: '9px', color: '#94a3b8' }}>ELEVATION</div>
              <div style={{ fontSize: '15px', fontWeight: 900, color: '#f8fafc' }}>{altitude} M</div>
            </div>
            <div>
              <div style={{ fontSize: '9px', color: '#94a3b8' }}>GRADIENT</div>
              <div style={{ fontSize: '15px', fontWeight: 900, color: '#f8fafc' }}>28% RACK</div>
            </div>
          </div>
        </div>
      )}

      {/* Train Departure Modal */}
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
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9), 0 0 35px rgba(239, 68, 68, 0.35)',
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
                <span style={{ fontSize: '32px' }}>🚂</span>
                <div>
                  <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900, letterSpacing: '1px', color: '#f87171' }}>
                    ALPINE COGWHEEL MOUNTAIN RAILWAY
                  </h2>
                  <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                    Gornergrat Electric Rack System • Base to 3,200m Summit Vista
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
                  <div style={{ fontSize: '12px', color: '#94a3b8' }}>SCHEDULED TRAIN DEPARTURE</div>
                  <div style={{ fontSize: '18px', fontWeight: 900, color: '#f8fafc', margin: '4px 0' }}>
                    BASE VILLAGE STATION TO 3,200M SUMMIT
                  </div>
                  <div style={{ fontSize: '11px', color: '#f87171' }}>
                    Scenic panoramic glass ceiling climb with instant skip support.
                  </div>
                </div>

                <button
                  onClick={handleBoardTrain}
                  style={{
                    background: '#dc2626',
                    border: 'none',
                    color: '#fff',
                    padding: '12px 24px',
                    borderRadius: '10px',
                    fontWeight: 900,
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  BOARD COG TRAIN
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
