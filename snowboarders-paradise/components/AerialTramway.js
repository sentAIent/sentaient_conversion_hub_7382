import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { soundEngine } from './SoundEngine';

export const TRAM_BASE_POS = new THREE.Vector3(15, 12, -840);
export const TRAM_SUMMIT_POS = new THREE.Vector3(-40, 520, 780);

export const TRAM_TOWERS = [
  new THREE.Vector3(2, 140, -420),
  new THREE.Vector3(-15, 310, 160),
  new THREE.Vector3(-30, 440, 580)
];

export function AerialTramway({ playerPos, zoneId = 'alaska', onSummitPlunge }) {
  const [boarded, setBoarded] = useState(false);
  const [onRoof, setOnRoof] = useState(false);
  const [transitProgress, setTransitProgress] = useState(0.1); // 0 to 1
  const [direction, setDirection] = useState(1); // 1 = uphill, -1 = downhill
  const tramGroupRef = useRef();
  const counterTramRef = useRef();

  const isEnabled = useMemo(() => {
    if (typeof window !== 'undefined' && window.tramEverywhereEnabled) return true;
    const verticalZones = ['alaska', 'zermatt', 'chamonix', 'whistler', 'himalayas', 'jackson'];
    return verticalZones.includes(zoneId?.toLowerCase());
  }, [zoneId]);

  // Keyboard shortcut [T] to toggle tram boarding when close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key.toUpperCase() === 'T' && isEnabled) {
        if (!tramGroupRef.current) return;
        const tramPos = tramGroupRef.current.position;
        const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
        if (!player) return;
        const dist = Math.hypot(player.x - tramPos.x, player.z - tramPos.z);
        if (dist < 18 || boarded) {
          setBoarded(prev => {
            const next = !prev;
            if (next) {
              soundEngine.playTramDepartureHorn();
              if (typeof window !== 'undefined') window.isRidingTram = true;
            } else {
              if (typeof window !== 'undefined') window.isRidingTram = false;
            }
            return next;
          });
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [boarded, isEnabled]);

  useEffect(() => {
    if (boarded) {
      window.activeTransit = {
        type: 'TRAMWAY',
        label: 'AERIAL TRAMWAY',
        isActive: true,
        skip: () => {
          setTransitProgress(0.95);
          soundEngine.playTramDepartureHorn?.();
        }
      };
    } else {
      if (window.activeTransit && window.activeTransit.type === 'TRAMWAY') {
        window.activeTransit = null;
      }
    }
  }, [boarded]);

  // Tramway Cable Transit Animation Loop
  useFrame(({ clock }, delta) => {
    if (!isEnabled) return;
    const time = clock.getElapsedTime();

    // Advance cable car along catenary line
    const speed = 0.025; // Completes run in ~40 seconds
    setTransitProgress(prev => {
      let next = prev + direction * speed * delta;
      if (next >= 0.98) {
        next = 0.98;
        setDirection(-1);
        soundEngine.playTramDepartureHorn();
      } else if (next <= 0.02) {
        next = 0.02;
        setDirection(1);
        soundEngine.playTramDepartureHorn();
      }
      return next;
    });

    // Calculate Car 1 (Main) position
    const p1 = new THREE.Vector3().lerpVectors(TRAM_BASE_POS, TRAM_SUMMIT_POS, transitProgress);
    // Add realistic catenary cable sag
    const sag = Math.sin(transitProgress * Math.PI) * -18;
    p1.y += sag;

    // Crosswind cabin sway
    const sway = Math.sin(time * 2.2) * 0.045;

    if (tramGroupRef.current) {
      tramGroupRef.current.position.copy(p1);
      tramGroupRef.current.rotation.z = sway;
      tramGroupRef.current.rotation.y = Math.atan2(
        TRAM_SUMMIT_POS.x - TRAM_BASE_POS.x,
        TRAM_SUMMIT_POS.z - TRAM_BASE_POS.z
      );
    }

    // Counter-balanced Car 2 (descending)
    const counterProg = 1.0 - transitProgress;
    const p2 = new THREE.Vector3().lerpVectors(TRAM_BASE_POS, TRAM_SUMMIT_POS, counterProg);
    p2.y += Math.sin(counterProg * Math.PI) * -18;
    p2.x += 12; // Flanking parallel track cable

    if (counterTramRef.current) {
      counterTramRef.current.position.copy(p2);
      counterTramRef.current.rotation.z = -sway;
    }

    // Periodic cable rumble when crossing support towers
    TRAM_TOWERS.forEach(tower => {
      const distToTower = p1.distanceTo(tower);
      if (distToTower < 25) {
        if (Math.random() < 0.04) {
          soundEngine.playTramCableRumble(1.2);
        }
      }
    });

    // If player is boarded, lock their position inside or on roof
    if (boarded && typeof window !== 'undefined' && window.playerWorldPos) {
      const playerY = onRoof ? p1.y + 4.2 : p1.y + 0.2;
      window.playerWorldPos.x = p1.x;
      window.playerWorldPos.y = playerY;
      window.playerWorldPos.z = p1.z;
      if (window.setPlayerGrounded) window.setPlayerGrounded(true);
    }
  });

  if (!isEnabled) return null;

  return (
    <group>
      {/* 1. Track Cables (Catenary Lines) */}
      <mesh>
        <cylinderGeometry args={[0.08, 0.08, TRAM_BASE_POS.distanceTo(TRAM_SUMMIT_POS), 8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.3} />
      </mesh>

      {/* 2. Steel Lattice Support Towers */}
      {TRAM_TOWERS.map((pos, idx) => (
        <group key={idx} position={[pos.x, pos.y - 45, pos.z]}>
          {/* Main Lattice Tower Mast */}
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[2.5, 5.0, 90, 4]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.4} wireframe={false} />
          </mesh>
          {/* Crossbeam T-Arm */}
          <mesh position={[0, 44, 0]}>
            <boxGeometry args={[18, 2.2, 3.5]} />
            <meshStandardMaterial color="#dc2626" metalness={0.5} roughness={0.5} />
          </mesh>
          {/* Guide Sheave Wheels */}
          {[-7, 7].map((offset, sIdx) => (
            <mesh key={sIdx} position={[offset, 45.5, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[1.2, 1.2, 0.8, 16]} />
              <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 3. Base Village Terminal Station */}
      <group position={[TRAM_BASE_POS.x, TRAM_BASE_POS.y - 2, TRAM_BASE_POS.z]}>
        <mesh receiveShadow>
          <boxGeometry args={[22, 12, 32]} />
          <meshStandardMaterial color="#334155" metalness={0.3} roughness={0.7} />
        </mesh>
        <mesh position={[0, 8, 0]}>
          <coneGeometry args={[16, 6, 4]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
      </group>

      {/* 4. Summit Aiguille Needle Terminal Platform */}
      <group position={[TRAM_SUMMIT_POS.x, TRAM_SUMMIT_POS.y - 4, TRAM_SUMMIT_POS.z]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[14, 18, 14, 8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.4} roughness={0.6} />
        </mesh>
        {/* Summit Viewing Bridge */}
        <mesh position={[0, 8, 12]}>
          <boxGeometry args={[6, 1.5, 20]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>

      {/* 5. Tram Car 1: The Main 100-Passenger Cabin */}
      <group ref={tramGroupRef} position={[TRAM_BASE_POS.x, TRAM_BASE_POS.y, TRAM_BASE_POS.z]}>
        {/* Suspension Hanger Arm */}
        <mesh position={[0, 3.8, 0]}>
          <boxGeometry args={[0.6, 4.5, 0.8]} />
          <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Trolley Wheel Truck on Cable */}
        <mesh position={[0, 6.2, 0]}>
          <boxGeometry args={[1.4, 0.8, 3.5]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} />
        </mesh>

        {/* Main Cabin Body */}
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <boxGeometry args={[5.2, 3.6, 7.8]} />
          <meshStandardMaterial color="#dc2626" metalness={0.4} roughness={0.5} />
        </mesh>

        {/* Panoramic Tinted Windows */}
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[5.3, 1.8, 7.6]} />
          <meshStandardMaterial
            color="#38bdf8"
            transparent
            opacity={0.65}
            roughness={0.1}
            metalness={0.9}
          />
        </mesh>

        {/* Roof Observation Deck & Railings */}
        <mesh position={[0, 2.3, 0]}>
          <boxGeometry args={[4.8, 0.3, 7.4]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0, 2.9, 0]}>
          <boxGeometry args={[4.7, 0.9, 7.3]} />
          <meshStandardMaterial color="#facc15" wireframe />
        </mesh>

        {/* Interior Amber Cabin Illumination */}
        <pointLight position={[0, 0.8, 0]} color="#fef08a" intensity={2.0} distance={12} />
      </group>

      {/* 6. Tram Car 2: Counter-Balanced Cabin */}
      <group ref={counterTramRef} position={[TRAM_SUMMIT_POS.x + 12, TRAM_SUMMIT_POS.y, TRAM_SUMMIT_POS.z]}>
        <mesh position={[0, 3.8, 0]}>
          <boxGeometry args={[0.6, 4.5, 0.8]} />
          <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[5.2, 3.6, 7.8]} />
          <meshStandardMaterial color="#0284c7" metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[5.3, 1.8, 7.6]} />
          <meshStandardMaterial color="#38bdf8" transparent opacity={0.65} roughness={0.1} />
        </mesh>
      </group>
    </group>
  );
}

// 2D Aerial Sky Tramway HUD Overlay
export function TramwayHUD({
  altitude = 2840,
  progress = 50,
  isBoarded = false,
  onRoof = false,
  onToggleBoard = () => {},
  onToggleRoof = () => {},
  onPlunge = () => {}
}) {
  if (!isBoarded) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: 80,
        right: 20,
        background: 'rgba(15, 23, 42, 0.94)',
        backdropFilter: 'blur(14px)',
        border: '1px solid rgba(220, 38, 38, 0.5)',
        borderRadius: 16,
        padding: '14px 18px',
        color: '#f8fafc',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        minWidth: 260,
        boxShadow: '0 8px 32px rgba(220, 38, 38, 0.3)',
        zIndex: 100
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ fontSize: 11, fontWeight: 900, color: '#ef4444', letterSpacing: '0.08em' }}>
          🚡 AIGUILLE SKY TRAM (4,200M)
        </div>
        <span
          style={{
            fontSize: 9,
            background: isBoarded ? '#10b981' : '#334155',
            padding: '2px 6px',
            borderRadius: 4,
            fontWeight: 800
          }}
        >
          {isBoarded ? (onRoof ? 'ROOF DECK' : 'IN CABIN') : 'APPROACHING'}
        </span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 8 }}>
        <span>ALTITUDE: <strong>{Math.round(altitude)}m</strong></span>
        <span>TRANSIT: <strong>{Math.round(progress)}%</strong></span>
      </div>

      <div style={{ height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 3, overflow: 'hidden', marginBottom: 12 }}>
        <div
          style={{
            height: '100%',
            width: `${progress}%`,
            background: 'linear-gradient(90deg, #ef4444, #f97316)',
            transition: 'width 0.2s ease'
          }}
        />
      </div>

      <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
        <button
          onClick={onToggleBoard}
          style={{
            flex: 1,
            padding: '8px 10px',
            background: isBoarded ? '#334155' : 'linear-gradient(135deg, #ef4444, #dc2626)',
            border: 'none',
            borderRadius: 8,
            color: '#ffffff',
            fontWeight: 900,
            fontSize: 10,
            cursor: 'pointer'
          }}
        >
          {isBoarded ? 'STEP OFF TRAM' : 'BOARD TRAM [T]'}
        </button>

        {isBoarded && (
          <button
            onClick={onToggleRoof}
            style={{
              padding: '8px 10px',
              background: '#0284c7',
              border: 'none',
              borderRadius: 8,
              color: '#ffffff',
              fontWeight: 900,
              fontSize: 10,
              cursor: 'pointer'
            }}
          >
            {onRoof ? 'INSIDE' : 'ROOF'}
          </button>
        )}
      </div>

      {isBoarded && (
        <button
          onClick={onPlunge}
          style={{
            width: '100%',
            padding: '8px 10px',
            background: 'linear-gradient(135deg, #f59e0b, #d97706)',
            border: 'none',
            borderRadius: 8,
            color: '#ffffff',
            fontWeight: 900,
            fontSize: 10,
            cursor: 'pointer',
            boxShadow: '0 4px 15px rgba(245, 158, 11, 0.4)'
          }}
        >
          ⚡ PLUNGE INTO 55° COULOIR (+4,000 PTS)
        </button>
      )}
    </div>
  );
}
