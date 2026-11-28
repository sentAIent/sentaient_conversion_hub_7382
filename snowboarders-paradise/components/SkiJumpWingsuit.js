import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { SoundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isWingsuitActive = false;
  window.lastSkiJumpScore = null;
}

export function SkiJumpWingsuit() {
  const [jumpScore, setJumpScore] = useState(null);
  const takeoffPos = useRef(new THREE.Vector3(-50, 0, 620));
  const isJumpingSkiFlying = useRef(false);
  const flightStartPos = useRef(null);
  const wingsuitMeshRef = useRef();

  const jumpX = -50;
  const inRunStart = 760;
  const takeoffLipZ = 620;
  const outRunEnd = 420;

  // Key listener for Wingsuit [P]
  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'p' || e.key === 'P') {
        const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
        if (player && player.isAirborne) {
          window.isWingsuitActive = !window.isWingsuitActive;
          SoundEngine.triggerHaptic('heavy', 180);
          if (window.isWingsuitActive) {
            SoundEngine.playSkiJumpLaunch();
            if (window.setNotification) window.setNotification("🦅 PRO WINGSUIT DEPLOYED! [W/S] Pitch • [A/D] Bank");
          }
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
    if (!player) return;

    // 1. Olympic K-185 Takeoff Detection
    const distToLip = Math.hypot(player.x - jumpX, player.z - takeoffLipZ);
    if (!isJumpingSkiFlying.current && distToLip < 4.0 && player.speed > 16) {
      isJumpingSkiFlying.current = true;
      flightStartPos.current = new THREE.Vector3(player.x, player.y, player.z);
      SoundEngine.playSkiJumpLaunch();
      SoundEngine.playCrowdCheer(3.5);
      SoundEngine.triggerHaptic('heavy', 300);
      if (window.setNotification) window.setNotification("🚀 K-185 OLYMPIC SKI FLYING LAUNCH!");
    }

    // 2. Flight Tracking & Landing Distance Measurement
    if (isJumpingSkiFlying.current && flightStartPos.current) {
      if (!player.isAirborne) {
        // Landed! Calculate distance
        const flightDist = flightStartPos.current.distanceTo(new THREE.Vector3(player.x, player.y, player.z));
        const distanceMeters = Math.round(flightDist * 1.6);
        const stylePts = (18.0 + Math.random() * 2.0).toFixed(1);
        const totalScore = Math.round(distanceMeters * 2 + parseFloat(stylePts) * 10);

        setJumpScore({
          distance: distanceMeters,
          style: stylePts,
          total: totalScore,
          isRecord: distanceMeters > 220
        });

        if (distanceMeters > 220) {
          SoundEngine.playCrowdCheer(4.0);
          SoundEngine.triggerHaptic('heavy', 400);
        }

        isJumpingSkiFlying.current = false;
        flightStartPos.current = null;
      }
    }

    // 3. Deployable Wingsuit Physics & Audio
    if (window.isWingsuitActive) {
      if (!player.isAirborne) {
        // Touchdown on snow retracts wingsuit
        window.isWingsuitActive = false;
        SoundEngine.updateWingsuitAudio(false);
      } else {
        // Wingsuit Aerodynamic Lift & Gliding Physics
        SoundEngine.updateWingsuitAudio(true, Math.round(player.speed * 3.6));
      }
    } else {
      SoundEngine.updateWingsuitAudio(false);
    }
  });

  return (
    <group name="SkiJumpWingsuit">
      {/* 1. Olympic K-185 Giant In-Run Tower & Ramp Structure */}
      <group position={[jumpX, getTerrainHeight(jumpX, (inRunStart + takeoffLipZ) * 0.5), (inRunStart + takeoffLipZ) * 0.5]}>
        {/* Curved Steel In-Run Chute */}
        <mesh position={[0, 16, 0]} rotation={[0.4, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[9, 0.8, 150]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
        </mesh>

        {/* Ice Tracks along In-Run */}
        {[-2.2, 2.2].map((tx, idx) => (
          <mesh key={`track_${idx}`} position={[tx, 16.5, 0]} rotation={[0.4, 0, 0]}>
            <boxGeometry args={[0.3, 0.2, 150]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.1} metalness={0.9} />
          </mesh>
        ))}

        {/* Support Steel Lattice Towers */}
        {[-50, 0, 50].map((pz, idx) => (
          <mesh key={`pylon_${idx}`} position={[0, 8, pz]}>
            <cylinderGeometry args={[0.6, 1.2, 26, 8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.9} />
          </mesh>
        ))}

        {/* Start Gate House at Summit ($Z = 760$) */}
        <group position={[0, 32, 70]}>
          <mesh castShadow>
            <boxGeometry args={[12, 6, 8]} />
            <meshStandardMaterial color="#0284c7" />
          </mesh>
          <mesh position={[0, 0, 4.1]}>
            <planeGeometry args={[10, 2]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
        </group>

        {/* Takeoff Table Curved Lip at $Z = 620$ */}
        <group position={[0, 4.5, -68]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[10, 1.2, 6]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
          </mesh>
          {/* Neon Takeoff Edge */}
          <mesh position={[0, 0.65, -2.8]}>
            <boxGeometry args={[10, 0.1, 0.4]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        </group>
      </group>

      {/* 2. Landing Hill Distance Laser Markers */}
      {[
        { dist: 100, z: 540, color: '#38bdf8' },
        { dist: 150, z: 490, color: '#22c55e' },
        { dist: 200, z: 440, color: '#eab308' }, // K-Point
        { dist: 250, z: 390, color: '#ef4444' }, // World Record
      ].map((line, idx) => {
        const y = getTerrainHeight(jumpX, line.z);
        return (
          <group key={`line_${idx}`} position={[jumpX, y + 0.15, line.z]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[32, 1.2]} />
              <meshBasicMaterial color={line.color} side={THREE.DoubleSide} />
            </mesh>
          </group>
        );
      })}

      {/* 3. Electronic LED Scoreboard Billboard */}
      <group position={[jumpX + 22, getTerrainHeight(jumpX + 22, 500) + 8, 500]} rotation={[0, -0.6, 0]}>
        <mesh castShadow>
          <boxGeometry args={[14, 8, 1.2]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0, 0, 0.65]}>
          <planeGeometry args={[13, 7]} />
          <meshBasicMaterial color="#020617" />
        </mesh>
      </group>
    </group>
  );
}

/**
 * 2D HUD Scorecard for Ski Jump Flights and Wingsuit Status
 */
export function SkiJumpHUD() {
  const [wingsuitOn, setWingsuitOn] = useState(false);
  const [score, setScore] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setWingsuitOn(Boolean(window.isWingsuitActive));
      }
    }, 80);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      {/* Wingsuit Active HUD Indicator */}
      {wingsuitOn && (
        <div style={{
          position: 'fixed',
          top: '90px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 99998,
          background: 'rgba(15, 23, 42, 0.94)',
          border: '2px solid #06b6d4',
          borderRadius: '16px',
          padding: '10px 24px',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          boxShadow: '0 0 30px rgba(6, 182, 212, 0.6)',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        }}>
          <span style={{ fontSize: '20px' }}>🦅</span>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 900, color: '#38bdf8' }}>
              PRO WINGSUIT GLIDE ACTIVE
            </div>
            <div style={{ fontSize: '10px', color: '#94a3b8' }}>
              [W/S] Dive & Pull Up • [A/D] Bank Turns • Smooth snow landing auto-retracts
            </div>
          </div>
        </div>
      )}
    </>
  );
}
