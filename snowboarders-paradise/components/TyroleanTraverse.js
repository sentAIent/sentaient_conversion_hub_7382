import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isZiplineTraversing = false;
  window.ziplineProgress = 0;
  window.ziplineSpeed = 0;
}

export function TyroleanTraverse() {
  const towerAPos = useMemo(() => ({ x: -80, z: 180 }), []);
  const towerBPos = useMemo(() => ({ x: -30, z: 420 }), []);

  const groundYA = getTerrainHeight(towerAPos.x, towerAPos.z);
  const groundYB = getTerrainHeight(towerBPos.x, towerBPos.z);

  const startPt = useMemo(() => new THREE.Vector3(towerAPos.x, groundYA + 14, towerAPos.z), [towerAPos, groundYA]);
  const endPt = useMemo(() => new THREE.Vector3(towerBPos.x, groundYB + 8, towerBPos.z), [towerBPos, groundYB]);

  const [traversing, setTraversing] = useState(false);
  const progressRef = useRef(0);
  const trolleyRef = useRef();

  // Cable curve calculation with catenary sag
  const cableCurve = useMemo(() => {
    const mid = new THREE.Vector3()
      .addVectors(startPt, endPt)
      .multiplyScalar(0.5);
    mid.y -= 8.5; // Natural catenary cable sag
    return new THREE.QuadraticBezierCurve3(startPt, mid, endPt);
  }, [startPt, endPt]);

  const cableGeo = useMemo(() => {
    return new THREE.TubeGeometry(cableCurve, 40, 0.08, 6, false);
  }, [cableCurve]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'y' || e.key === 'Y') {
        const player = window.playerWorldPos;
        if (player) {
          const distA = Math.hypot(player.x - startPt.x, player.z - startPt.z);
          if (distA < 22 || traversing) {
            toggleTraverse();
          } else {
            if (window.setNotification) {
              window.setNotification("ℹ️ Approach Eagle Peak Launch Tower to clip onto Tyrolean Zipline");
            }
          }
        }
      } else if (e.key === ' ' && traversing) {
        // Space to detach & air-drop into steep bowl
        dropFromWire();
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [traversing, startPt]);

  const toggleTraverse = () => {
    if (!traversing) {
      setTraversing(true);
      progressRef.current = 0;
      window.isZiplineTraversing = true;
      soundEngine.playCarabinerUnclamp();
      soundEngine.playZiplineWhine();
      if (window.setNotification) {
        window.setNotification("🚡 TYROLEAN ZIPLINE ENGAGED: Accelerating across gorge! Press [SPACE] to Air-Drop");
      }
    } else {
      dropFromWire();
    }
  };

  const dropFromWire = () => {
    setTraversing(false);
    window.isZiplineTraversing = false;
    soundEngine.playCarabinerUnclamp();
    if (window.addPoints) window.addPoints(6000);
    if (window.setNotification) {
      window.setNotification("⚡ TYROLEAN AIR-DROP! Dropped out of canopy into steep powder (+6,000 PTS)");
    }
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);

    if (traversing) {
      // Speed increases down the slope from 0.08 to 0.25
      const currentSpeed = 0.1 + progressRef.current * 0.15;
      progressRef.current += dt * currentSpeed;
      window.ziplineProgress = progressRef.current;
      window.ziplineSpeed = Math.round(currentSpeed * 400);

      if (Math.random() < 0.05) {
        soundEngine.playPulleySpin();
      }

      if (progressRef.current >= 1.0) {
        progressRef.current = 1.0;
        setTraversing(false);
        window.isZiplineTraversing = false;
        soundEngine.playCarabinerUnclamp();
        if (window.setNotification) {
          window.setNotification("🏁 ARRIVED AT CLOUD REST COL: Zipline trolley locked at landing platform");
        }
      }

      const currentPos = cableCurve.getPoint(Math.min(1.0, progressRef.current));
      if (trolleyRef.current) {
        trolleyRef.current.position.copy(currentPos);
      }
      if (window.playerWorldPos) {
        window.playerWorldPos.x = currentPos.x;
        window.playerWorldPos.y = currentPos.y - 1.8;
        window.playerWorldPos.z = currentPos.z;
      }
    }
  });

  return (
    <group name="TyroleanTraverse">
      {/* Tower A (Launch) */}
      <group position={[startPt.x, groundYA, startPt.z]}>
        {/* Timber A-Frame Legs */}
        <mesh position={[-1.2, 7, 0]} rotation={[0, 0, 0.12]} castShadow receiveShadow>
          <cylinderGeometry args={[0.3, 0.45, 14, 8]} />
          <meshStandardMaterial color="#3e2723" roughness={0.9} />
        </mesh>
        <mesh position={[1.2, 7, 0]} rotation={[0, 0, -0.12]} castShadow receiveShadow>
          <cylinderGeometry args={[0.3, 0.45, 14, 8]} />
          <meshStandardMaterial color="#3e2723" roughness={0.9} />
        </mesh>
        {/* Steel Crossbars */}
        <mesh position={[0, 13.5, 0]}>
          <boxGeometry args={[3.2, 0.4, 0.4]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* Platform */}
        <mesh position={[0, 10, 0]} receiveShadow>
          <boxGeometry args={[4, 0.5, 4]} />
          <meshStandardMaterial color="#5d4037" roughness={0.8} />
        </mesh>
        {/* Amber Safety Strobe */}
        <mesh position={[0, 14.5, 0]}>
          <sphereGeometry args={[0.25, 12, 12]} />
          <meshBasicMaterial color="#f59e0b" />
        </mesh>
        <pointLight position={[0, 14.5, 0]} color="#f59e0b" intensity={2} distance={15} />
      </group>

      {/* Tower B (Landing) */}
      <group position={[endPt.x, groundYB, endPt.z]}>
        <mesh position={[-1, 4, 0]} rotation={[0, 0, 0.1]} castShadow receiveShadow>
          <cylinderGeometry args={[0.25, 0.4, 8, 8]} />
          <meshStandardMaterial color="#3e2723" roughness={0.9} />
        </mesh>
        <mesh position={[1, 4, 0]} rotation={[0, 0, -0.1]} castShadow receiveShadow>
          <cylinderGeometry args={[0.25, 0.4, 8, 8]} />
          <meshStandardMaterial color="#3e2723" roughness={0.9} />
        </mesh>
        <mesh position={[0, 7.8, 0]}>
          <boxGeometry args={[2.8, 0.35, 0.35]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 5, 0]} receiveShadow>
          <boxGeometry args={[3.5, 0.4, 3.5]} />
          <meshStandardMaterial color="#5d4037" roughness={0.8} />
        </mesh>
      </group>

      {/* High-Tension Steel Cable */}
      <mesh geometry={cableGeo}>
        <meshStandardMaterial color="#94a3b8" metalness={0.95} roughness={0.2} />
      </mesh>

      {/* Travelling Trolley Carriage */}
      <group ref={trolleyRef} position={[startPt.x, startPt.y, startPt.z]}>
        {/* Dual Pulley Wheels */}
        <mesh position={[-0.2, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.18, 0.18, 0.08, 16]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0.2, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.18, 0.18, 0.08, 16]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.2} />
        </mesh>
        {/* Hanger Arm & Carabiner */}
        <mesh position={[0, -0.5, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 1.1, 8]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

export function TyroleanHUD() {
  const [active, setActive] = useState(false);
  const [speed, setSpeed] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window !== 'undefined') {
        setActive(!!window.isZiplineTraversing);
        setSpeed(window.ziplineSpeed || 0);
        setProgress(Math.round((window.ziplineProgress || 0) * 100));
      }
    }, 100);
    return () => clearInterval(interval);
  }, []);

  if (!active) return null;

  return (
    <div style={{
      position: 'absolute',
      top: '90px',
      left: '50%',
      transform: 'translateX(-50%)',
      pointerEvents: 'auto',
      zIndex: 9999
    }}>
      <div style={{
        background: 'rgba(15, 23, 42, 0.92)',
        border: '1px solid #38bdf8',
        borderRadius: '12px',
        padding: '12px 24px',
        color: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '8px',
        boxShadow: '0 0 30px rgba(56, 189, 248, 0.45)'
      }}>
        <div style={{ fontSize: '13px', fontWeight: 900, color: '#38bdf8', letterSpacing: '1px' }}>
          🚡 TYROLEAN CANOPY TRAVERSE ACTIVE
        </div>
        <div style={{ display: 'flex', gap: '20px', fontSize: '12px', fontFamily: 'monospace' }}>
          <div>VELOCITY: <span style={{ color: '#f59e0b', fontWeight: 'bold' }}>{speed} KM/H</span></div>
          <div>SPAN: <span style={{ color: '#22c55e', fontWeight: 'bold' }}>{progress}%</span></div>
          <div>TENSION: <span style={{ color: '#38bdf8', fontWeight: 'bold' }}>18.4 kN</span></div>
        </div>
        <button
          onClick={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
            }
          }}
          style={{
            marginTop: '4px',
            background: 'linear-gradient(135deg, #ef4444, #dc2626)',
            border: 'none',
            color: '#ffffff',
            padding: '7px 18px',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: 900,
            cursor: 'pointer',
            boxShadow: '0 0 15px rgba(239, 68, 68, 0.5)'
          }}
        >
          ⚡ AIR-DROP & DETACH [SPACE] (+6,000 PTS)
        </button>
      </div>
    </div>
  );
}
