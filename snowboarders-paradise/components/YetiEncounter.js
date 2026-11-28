import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { SoundEngine } from './SoundEngine';

// Global Yeti Encounter State
if (typeof window !== 'undefined') {
  window.ridingYeti = false;
  window.nearYeti = false;
  window.yetiPacified = false;
}

export function YetiEncounter() {
  const yetiGroupRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const [pacified, setPacified] = useState(false);
  const [hits, setHits] = useState(0);
  const [boulderActive, setBoulderActive] = useState(false);
  const boulderRef = useRef({ x: -70, y: 0, z: -40, vx: 0, vy: 0, vz: 0, active: false });
  const boulderMeshRef = useRef();
  const roarCooldown = useRef(0);
  const boulderTimer = useRef(3.0);
  const secretLeapAwarded = useRef(false);

  // Yeti base coordinates in remote off-piste glade
  const yetiX = -70;
  const yetiZ = -40;

  // 12 Giant Deep Powder Footprints leading to Yeti den
  const footprints = useMemo(() => {
    const list = [];
    for (let i = 0; i < 12; i++) {
      const z = 60 - i * 8.5;
      const x = yetiX + (i % 2 === 0 ? -1.2 : 1.2);
      const y = getTerrainHeight(x, z);
      list.push({ id: i, x, y, z, rotY: 0.15 * (i % 2 === 0 ? 1 : -1) });
    }
    return list;
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
    if (!player || !yetiGroupRef.current) return;

    const yetiGroundY = getTerrainHeight(yetiX, yetiZ);
    const distToYeti = Math.hypot(player.x - yetiX, player.z - yetiZ);

    // Audio Roar Trigger
    if (distToYeti < 45.0 && !pacified) {
      if (roarCooldown.current <= 0) {
        SoundEngine.playYetiRoar();
        SoundEngine.triggerHaptic('heavy', 250);
        roarCooldown.current = 8.0;
      }
    }
    if (roarCooldown.current > 0) roarCooldown.current -= dt;

    // Check Secret "YETI LEAP" Achievement
    if (!secretLeapAwarded.current && player.isAirborne) {
      const horizontalDist = Math.hypot(player.x - yetiX, player.z - yetiZ);
      if (horizontalDist < 6.0 && player.y > yetiGroundY + 4.5) {
        secretLeapAwarded.current = true;
        if (window.addTrickScore) window.addTrickScore(10000, "🏆 SECRET: YETI LEAP!");
        SoundEngine.playCrowdCheer(3.0);
        SoundEngine.triggerHaptic('heavy', 300);
      }
    }

    // Snowball Combat against Yeti
    if (typeof window !== 'undefined' && window.projectiles && window.projectiles.length > 0 && !pacified) {
      window.projectiles.forEach((proj) => {
        if (proj.dead) return;
        const d = Math.hypot(proj.x - yetiX, (proj.y || 0) - (yetiGroundY + 2.5), proj.z - yetiZ);
        if (d < 3.2) {
          proj.dead = true;
          SoundEngine.playSnowballHit();
          SoundEngine.playBoulderImpact();
          const newHits = hits + 1;
          setHits(newHits);
          if (newHits >= 3) {
            setPacified(true);
            window.yetiPacified = true;
            if (window.setNotification) window.setNotification("❄️ YETI PACIFIED! Press [E] to ride shoulders");
          }
        }
      });
    }

    // Boulder Tossing Attack Loop (only when angry and player nearby)
    if (!pacified && distToYeti < 40.0 && distToYeti > 8.0) {
      boulderTimer.current -= dt;
      if (boulderTimer.current <= 0) {
        boulderTimer.current = 4.5;
        // Launch boulder towards player
        const b = boulderRef.current;
        b.x = yetiX;
        b.y = yetiGroundY + 3.0;
        b.z = yetiZ;
        const dx = player.x - yetiX;
        const dz = player.z - yetiZ;
        const horizDist = Math.hypot(dx, dz);
        b.vx = (dx / horizDist) * 22;
        b.vy = 8.0;
        b.vz = (dz / horizDist) * 22;
        b.active = true;
        setBoulderActive(true);
        SoundEngine.playSnowballThrow();
      }
    }

    // Update active flying boulder physics
    if (boulderRef.current.active) {
      const b = boulderRef.current;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.vy -= 18.0 * dt; // gravity

      const groundY = getTerrainHeight(b.x, b.z);
      if (b.y <= groundY + 0.8) {
        // Boulder ground impact
        b.active = false;
        setBoulderActive(false);
        SoundEngine.playBoulderImpact();
        SoundEngine.triggerHaptic('medium', 120);
        // Check splash damage on player
        if (Math.hypot(player.x - b.x, player.z - b.z) < 4.0) {
          player.speed = Math.max(0, player.speed - 15);
          SoundEngine.triggerHaptic('heavy', 250);
          if (window.setNotification) window.setNotification("💥 BOULDER SPLASH! Speed reduced");
        }
      }
      if (boulderMeshRef.current) {
        boulderMeshRef.current.position.set(b.x, b.y, b.z);
        boulderMeshRef.current.rotation.x += dt * 6;
      }
    }

    // Yeti Animation (Idle chest-pound or friendly wave)
    if (leftArmRef.current && rightArmRef.current) {
      if (pacified) {
        // Friendly wave
        rightArmRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 6) * 0.4 + 1.2;
        leftArmRef.current.rotation.z = -0.3;
      } else {
        // Chest pound
        const pound = Math.sin(state.clock.elapsedTime * 8);
        leftArmRef.current.rotation.x = pound * 0.5;
        rightArmRef.current.rotation.x = -pound * 0.5;
      }
    }

    // Yeti Shoulder Riding Physics
    if (window.ridingYeti) {
      // Move Yeti bounding downhill at 28 m/s
      yetiGroupRef.current.position.z -= dt * 28.0;
      yetiGroupRef.current.position.x = yetiX + Math.sin(state.clock.elapsedTime * 3) * 6;
      const curY = getTerrainHeight(yetiGroupRef.current.position.x, yetiGroupRef.current.position.z);
      yetiGroupRef.current.position.y = curY;

      // Lock player onto Yeti's shoulders
      player.x = yetiGroupRef.current.position.x;
      player.y = curY + 4.2; // Atop Yeti shoulders
      player.z = yetiGroupRef.current.position.z;
      player.speed = 28.0;

      // Heavy footsteps haptics
      if (Math.sin(state.clock.elapsedTime * 6) > 0.8) {
        SoundEngine.triggerHaptic('light', 60);
      }
    } else {
      yetiGroupRef.current.position.set(yetiX, yetiGroundY, yetiZ);
      yetiGroupRef.current.lookAt(player.x, yetiGroundY, player.z);
    }

    window.nearYeti = distToYeti < 8.0;
  });

  return (
    <group name="YetiEncounter">
      {/* 1. Deep Powder Footprints */}
      {footprints.map((fp) => (
        <group key={`fp_${fp.id}`} position={[fp.x, fp.y + 0.05, fp.z]} rotation={[-Math.PI / 2, 0, fp.rotY]}>
          <mesh receiveShadow>
            <circleGeometry args={[0.7, 12]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.9} />
          </mesh>
          {/* Claw Toe Marks */}
          {[-0.3, -0.1, 0.1, 0.3].map((cx, cIdx) => (
            <mesh key={`claw_${cIdx}`} position={[cx, 0.6, 0.01]}>
              <circleGeometry args={[0.12, 8]} />
              <meshStandardMaterial color="#94a3b8" />
            </mesh>
          ))}
        </group>
      ))}

      {/* 2. 4-Meter 3D Animated Yeti Creature */}
      <group ref={yetiGroupRef} position={[yetiX, 0, yetiZ]}>
        {/* Shaggy Lower Body & Massive Legs */}
        <mesh position={[-0.8, 1.1, 0]} castShadow>
          <cylinderGeometry args={[0.5, 0.7, 2.2, 8]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.9} />
        </mesh>
        <mesh position={[0.8, 1.1, 0]} castShadow>
          <cylinderGeometry args={[0.5, 0.7, 2.2, 8]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.9} />
        </mesh>

        {/* Muscular Shaggy Torso */}
        <mesh position={[0, 2.6, 0]} castShadow>
          <boxGeometry args={[2.2, 1.8, 1.4]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
        </mesh>

        {/* Broad Shoulders */}
        <mesh position={[0, 3.4, 0]} castShadow>
          <boxGeometry args={[2.8, 0.8, 1.5]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.9} />
        </mesh>

        {/* Left Arm & Claw */}
        <group ref={leftArmRef} position={[-1.6, 3.4, 0]}>
          <mesh position={[0, -1.1, 0]} castShadow>
            <cylinderGeometry args={[0.35, 0.3, 2.2, 8]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
          </mesh>
          {/* Hand Claw */}
          <mesh position={[0, -2.3, 0]}>
            <sphereGeometry args={[0.35, 8, 8]} />
            <meshStandardMaterial color="#64748b" />
          </mesh>
        </group>

        {/* Right Arm & Claw */}
        <group ref={rightArmRef} position={[1.6, 3.4, 0]}>
          <mesh position={[0, -1.1, 0]} castShadow>
            <cylinderGeometry args={[0.35, 0.3, 2.2, 8]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
          </mesh>
          {/* Hand Claw */}
          <mesh position={[0, -2.3, 0]}>
            <sphereGeometry args={[0.35, 8, 8]} />
            <meshStandardMaterial color="#64748b" />
          </mesh>
        </group>

        {/* Fierce Yeti Head */}
        <group position={[0, 4.0, 0.2]}>
          <mesh castShadow>
            <sphereGeometry args={[0.65, 12, 12]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.8} />
          </mesh>
          {/* Glowing Ice Blue Eyes */}
          <mesh position={[-0.22, 0.15, 0.55]}>
            <sphereGeometry args={[0.1, 8, 8]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          <mesh position={[0.22, 0.15, 0.55]}>
            <sphereGeometry args={[0.1, 8, 8]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          {/* Fanged Jaw */}
          <mesh position={[0, -0.25, 0.5]}>
            <boxGeometry args={[0.5, 0.3, 0.3]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        </group>
      </group>

      {/* 3. Flying Snow Boulder */}
      {boulderActive && (
        <mesh ref={boulderMeshRef} castShadow>
          <dodecahedronGeometry args={[1.3, 1]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
        </mesh>
      )}
    </group>
  );
}

/**
 * 2D HUD Prompt for Yeti Encounters & Shoulder Mount
 */
export function YetiHUD() {
  const [near, setNear] = useState(false);
  const [riding, setRiding] = useState(false);
  const [isPacified, setIsPacified] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setNear(Boolean(window.nearYeti));
        setRiding(Boolean(window.ridingYeti));
        setIsPacified(Boolean(window.yetiPacified));
      }
    }, 100);
    return () => clearInterval(timer);
  }, []);

  const toggleRide = () => {
    if (typeof window === 'undefined') return;
    if (window.ridingYeti) {
      window.ridingYeti = false;
      SoundEngine.playGrindDismount();
      if (window.playerWorldPos) {
        window.playerWorldPos.isAirborne = true;
      }
    } else if (window.nearYeti) {
      window.ridingYeti = true;
      SoundEngine.playStomp(1.5);
      SoundEngine.triggerHaptic('heavy', 200);
    }
  };

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'e' || e.key === 'E') {
        if (window.ridingYeti || (window.nearYeti && window.yetiPacified)) {
          toggleRide();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  if (!near && !riding) return null;

  return (
    <div style={{
      position: 'fixed',
      top: '140px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 99998,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      pointerEvents: 'auto',
      fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {near && !riding && (
        <button
          onClick={toggleRide}
          style={{
            background: isPacified ? 'linear-gradient(135deg, #10b981, #059669)' : 'linear-gradient(135deg, #ef4444, #b91c1c)',
            border: '2px solid #ffffff',
            color: '#fff',
            padding: '10px 24px',
            borderRadius: '12px',
            fontWeight: 900,
            fontSize: '14px',
            cursor: 'pointer',
            boxShadow: '0 0 25px rgba(255, 255, 255, 0.6)'
          }}
        >
          {isPacified ? '🐾 PRESS [E] TO RIDE YETI SHOULDERS (30 M/S DOWNPOUR!)' : '⚠️ BEWARE YETI! THROW 3 SNOWBALLS [F] TO PACIFY'}
        </button>
      )}

      {riding && (
        <div style={{
          background: 'rgba(15, 23, 42, 0.94)',
          border: '2px solid #38bdf8',
          borderRadius: '14px',
          padding: '12px 26px',
          color: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '6px'
        }}>
          <div style={{ fontSize: '15px', fontWeight: 900, color: '#38bdf8' }}>
            🐾 RIDING THE LEGENDARY YETI
          </div>
          <button
            onClick={toggleRide}
            style={{
              background: '#f97316',
              border: 'none',
              color: '#fff',
              padding: '6px 16px',
              borderRadius: '8px',
              fontWeight: 800,
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            [E] or [SPACE] DISMOUNT
          </button>
        </div>
      )}
    </div>
  );
}
