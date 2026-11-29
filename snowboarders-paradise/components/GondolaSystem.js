import React, { useRef, useMemo, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { SoundEngine } from './SoundEngine';

// Global Gondola Riding State
if (typeof window !== 'undefined') {
  window.playerRidingGondola = false;
  window.mountedGondolaPos = null;
}

// 8 Tower Positions along the mountain run (from Base Z=-700 to Summit Z=560)
const TOWER_Z_COORDS = [-700, -520, -340, -160, 40, 220, 400, 560];
const CABLE_X_UP = 38.0;
const CABLE_X_DOWN = 42.0;
const BASE_Z = -820;
const SUMMIT_Z = 680;
const TOTAL_SPAN = SUMMIT_Z - BASE_Z; // 1500 meters

export function GondolaSystem() {
  const [isRiding, setIsRiding] = useState(false);
  const cabinsGroupRef = useRef();
  const cableSpeed = 14.0; // meters per second
  const cabinsRef = useRef([]);

  // Calculate tower anchor points with terrain clearance
  const towers = useMemo(() => {
    return TOWER_Z_COORDS.map((z, idx) => {
      const midX = (CABLE_X_UP + CABLE_X_DOWN) * 0.5;
      const groundY = getTerrainHeight(midX, z);
      const towerHeight = 22.0 + (idx % 2 === 0 ? 4.0 : 0.0);
      return {
        id: idx,
        x: midX,
        y: groundY,
        z,
        height: towerHeight,
        topY: groundY + towerHeight
      };
    });
  }, []);

  // 10 Gondola cabins circulating continuously
  const cabinConfigs = useMemo(() => {
    const list = [];
    const colors = ['#dc2626', '#2563eb', '#eab308', '#059669', '#9333ea', '#ea580c', '#06b6d4', '#e11d48', '#4f46e5', '#d97706'];
    for (let i = 0; i < 10; i++) {
      const initialProgress = i / 10;
      list.push({
        id: i,
        color: colors[i % colors.length],
        progress: initialProgress, // 0 to 1 (0..0.5 going UP, 0.5..1.0 going DOWN)
        isChairlift: i % 2 === 1 // Alternating 4-seater open chairlift vs enclosed bubble gondola
      });
    }
    return list;
  }, []);

  // Helper to compute 3D point along the continuous cable loop
  const getCablePosition = (prog) => {
    const p = (prog % 1.0 + 1.0) % 1.0;
    let x, z;
    if (p < 0.5) {
      // Uphill track
      const u = p / 0.5;
      z = BASE_Z + u * TOTAL_SPAN;
      x = CABLE_X_UP;
    } else {
      // Downhill track
      const u = (p - 0.5) / 0.5;
      z = SUMMIT_Z - u * TOTAL_SPAN;
      x = CABLE_X_DOWN;
    }
    const groundY = getTerrainHeight(x, z);
    const cableY = groundY + 16.0; // Suspended 16m above snow
    return new THREE.Vector3(x, cableY, z);
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const speed = cableSpeed * dt;

    // Advance cabins along loop
    cabinConfigs.forEach((c, idx) => {
      c.progress = (c.progress + speed / (TOTAL_SPAN * 2)) % 1.0;
      const mesh = cabinsRef.current[idx];
      if (mesh) {
        const pos = getCablePosition(c.progress);
        mesh.position.copy(pos);
        // Face forward along cable direction
        mesh.rotation.y = c.progress < 0.5 ? Math.PI : 0;
        // Subtle cabin sway in alpine breeze
        mesh.rotation.z = Math.sin(state.clock.elapsedTime * 2.5 + idx) * 0.04;

        // Check if player is riding this specific cabin
        if (window.playerRidingGondola && window.activeCabinId === idx) {
          window.mountedGondolaPos = { x: pos.x, y: pos.y - 2.8, z: pos.z };
        }
      }
    });

    // Proximity detection for boarding
    if (typeof window !== 'undefined' && window.playerWorldPos && !window.playerRidingGondola) {
      const p = window.playerWorldPos;
      let nearestCabin = null;
      let minDist = 999;

      cabinConfigs.forEach((c, idx) => {
        const mesh = cabinsRef.current[idx];
        if (mesh) {
          const dist = Math.hypot(p.x - mesh.position.x, p.z - mesh.position.z, p.y - mesh.position.y);
          if (dist < minDist) {
            minDist = dist;
            nearestCabin = { id: idx, dist };
          }
        }
      });

      if (nearestCabin && minDist < 6.5) {
        window.nearGondola = nearestCabin.id;
      } else {
        window.nearGondola = null;
      }
    }

    // Snowball sniping at chairlift skiers
    if (typeof window !== 'undefined' && window.projectiles && window.projectiles.length > 0) {
      window.projectiles.forEach((proj) => {
        if (proj.dead) return;
        cabinConfigs.forEach((c, idx) => {
          if (!c.isChairlift) return;
          const mesh = cabinsRef.current[idx];
          if (!mesh) return;
          const d = Math.hypot(proj.x - mesh.position.x, (proj.y || 0) - (mesh.position.y - 1.8), proj.z - mesh.position.z);
          if (d < 3.2) {
            proj.dead = true;
            SoundEngine.playSnowballHit();
            if (!window.droppedLoot) window.droppedLoot = [];
            const isGold = Math.random() < 0.25;
            window.droppedLoot.push({
              id: Math.random().toString(),
              type: isGold ? 'gold_chain' : 'silver_chain',
              position: [mesh.position.x, getTerrainHeight(mesh.position.x, mesh.position.z), mesh.position.z]
            });
            window.droppedLoot.push({
              id: Math.random().toString(),
              type: 'poles',
              position: [mesh.position.x + 0.8, getTerrainHeight(mesh.position.x, mesh.position.z), mesh.position.z]
            });
            if (window.addTrickScore) window.addTrickScore(750, 'CHAIRLIFT SNIPER!');
          }
        });
      });
    }

    // Mid-air Cable 50-50 Grind detection
    if (typeof window !== 'undefined' && window.playerWorldPos) {
      const p = window.playerWorldPos;
      if (p.isAirborne && p.z >= BASE_Z && p.z <= SUMMIT_Z) {
        const distUp = Math.abs(p.x - CABLE_X_UP);
        const distDown = Math.abs(p.x - CABLE_X_DOWN);
        const nearUp = distUp < 2.0;
        const nearDown = distDown < 2.0;
        if (nearUp || nearDown) {
          const cableX = nearUp ? CABLE_X_UP : CABLE_X_DOWN;
          const cableY = getTerrainHeight(cableX, p.z) + 16.0;
          if (Math.abs(p.y - cableY) < 1.6) {
            window.cableGrindHit = {
              x: cableX,
              y: cableY,
              dir: nearUp ? 1 : -1,
              tangent: new THREE.Vector3(0, 0, nearUp ? 1 : -1)
            };
          } else {
            window.cableGrindHit = null;
          }
        } else {
          window.cableGrindHit = null;
        }
      } else {
        window.cableGrindHit = null;
      }
    }

    // Audio update
    SoundEngine.updateGondolaCableAudio({ isRiding: Boolean(window.playerRidingGondola), speed: cableSpeed });
  });

  return (
    <group name="GondolaSystem">
      {/* 1. Base Terminal Station (Z = -820) */}
      <group position={[(CABLE_X_UP + CABLE_X_DOWN) * 0.5, getTerrainHeight((CABLE_X_UP + CABLE_X_DOWN) * 0.5, BASE_Z), BASE_Z]}>
        {/* Terminal House */}
        <mesh position={[0, 4.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[14, 9, 20]} />
          <meshStandardMaterial color="#1e293b" roughness={0.7} />
        </mesh>
        {/* Bullwheel Drive Motor */}
        <mesh position={[0, 7.5, -4]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[3.8, 3.8, 0.8, 24]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Glowing Resort Cableway Sign */}
        <mesh position={[0, 7.8, 10.1]}>
          <planeGeometry args={[10, 1.4]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
      </group>

      {/* 2. Summit Top Terminal Station (Z = 680) */}
      <group position={[(CABLE_X_UP + CABLE_X_DOWN) * 0.5, getTerrainHeight((CABLE_X_UP + CABLE_X_DOWN) * 0.5, SUMMIT_Z), SUMMIT_Z]}>
        <mesh position={[0, 4.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[14, 9, 20]} />
          <meshStandardMaterial color="#1e293b" roughness={0.7} />
        </mesh>
        {/* Return Bullwheel */}
        <mesh position={[0, 7.5, 4]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[3.8, 3.8, 0.8, 24]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* 3. 8 Steel Lattice Pylon Towers */}
      {towers.map(t => (
        <group key={"tower_" + t.id} position={[t.x, t.y, t.z]}>
          {/* Concrete Base Footing */}
          <mesh position={[0, 1.2, 0]} receiveShadow>
            <cylinderGeometry args={[2.2, 2.8, 2.4, 8]} />
            <meshStandardMaterial color="#64748b" roughness={0.95} />
          </mesh>
          {/* Main Lattice Steel Column */}
          <mesh position={[0, t.height * 0.5 + 1.2, 0]} castShadow>
            <cylinderGeometry args={[0.9, 1.5, t.height, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* Horizontal T-Crossarm */}
          <mesh position={[0, t.height + 0.8, 0]} castShadow>
            <boxGeometry args={[8.5, 0.9, 1.2]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* Left Sheave Guide Wheels (Uphill Track) */}
          <mesh position={[-2.2, t.height + 0.3, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.7, 0.7, 1.8, 12]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Right Sheave Guide Wheels (Downhill Track) */}
          <mesh position={[2.2, t.height + 0.3, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.7, 0.7, 1.8, 12]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Blinking Red Aviation Safety Beacon */}
          <mesh position={[0, t.height + 2.0, 0]}>
            <sphereGeometry args={[0.25, 8, 8]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        </group>
      ))}

      {/* 4. Moving 3D Panoramic Gondola Cabins */}
      <group ref={cabinsGroupRef}>
        {cabinConfigs.map((c, idx) => (
          <group
            key={"cabin_" + c.id}
            ref={el => cabinsRef.current[idx] = el}
            position={[CABLE_X_UP, 100, BASE_Z]}
          >
            {/* Cable Grip Clamp */}
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.4, 0.4, 0.8]} />
              <meshStandardMaterial color="#0f172a" metalness={0.9} />
            </mesh>
            {/* Curved Hanger Arm */}
            <mesh position={[0, -1.2, 0]}>
              <cylinderGeometry args={[0.08, 0.08, 2.2, 8]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.8} />
            </mesh>
            {c.isChairlift ? (
              /* 4-Seater Open Chairlift */
              <group position={[0, -2.6, 0]}>
                {/* Overhead Crossbar & Safety Bar */}
                <mesh position={[0, 0.9, 0]}>
                  <boxGeometry args={[2.8, 0.08, 0.08]} />
                  <meshStandardMaterial color="#334155" metalness={0.8} />
                </mesh>
                {/* Padded 4-Seater Bench */}
                <mesh position={[0, -0.2, 0.1]} castShadow receiveShadow>
                  <boxGeometry args={[2.8, 0.15, 0.8]} />
                  <meshStandardMaterial color="#0284c7" roughness={0.6} />
                </mesh>
                {/* Ergonomic Backrest */}
                <mesh position={[0, 0.35, -0.28]} castShadow>
                  <boxGeometry args={[2.8, 0.8, 0.12]} />
                  <meshStandardMaterial color="#0369a1" roughness={0.6} />
                </mesh>
                {/* Safety Lap Bar with Foot Rests */}
                <mesh position={[0, 0.1, 0.55]}>
                  <boxGeometry args={[2.7, 0.06, 0.06]} />
                  <meshStandardMaterial color="#f59e0b" metalness={0.8} />
                </mesh>
                {/* 3 Seated Skiers */}
                {[-0.8, 0, 0.8].map((skierX, sIdx) => (
                  <group key={`skier_${sIdx}`} position={[skierX, 0, 0]}>
                    {/* Skier Jacket Torso */}
                    <mesh position={[0, 0.35, 0]} castShadow>
                      <boxGeometry args={[0.5, 0.6, 0.4]} />
                      <meshStandardMaterial color={sIdx === 0 ? '#ef4444' : sIdx === 1 ? '#eab308' : '#10b981'} />
                    </mesh>
                    {/* Head / Helmet */}
                    <mesh position={[0, 0.78, 0]}>
                      <sphereGeometry args={[0.2, 10, 10]} />
                      <meshStandardMaterial color="#0f172a" />
                    </mesh>
                    {/* Mirrored Goggles */}
                    <mesh position={[0, 0.8, 0.16]}>
                      <boxGeometry args={[0.28, 0.1, 0.1]} />
                      <meshBasicMaterial color="#38bdf8" />
                    </mesh>
                    {/* Dangling Legs */}
                    <mesh position={[-0.12, -0.45, 0.38]}>
                      <boxGeometry args={[0.14, 0.6, 0.16]} />
                      <meshStandardMaterial color="#1e293b" />
                    </mesh>
                    <mesh position={[0.12, -0.45, 0.38]}>
                      <boxGeometry args={[0.14, 0.6, 0.16]} />
                      <meshStandardMaterial color="#1e293b" />
                    </mesh>
                    {/* Skis Hanging Downwards */}
                    <mesh position={[-0.12, -0.85, 0.42]} rotation={[0.4, 0, 0]}>
                      <boxGeometry args={[0.12, 0.04, 1.8]} />
                      <meshStandardMaterial color="#f97316" metalness={0.5} />
                    </mesh>
                    <mesh position={[0.12, -0.85, 0.42]} rotation={[0.4, 0, 0]}>
                      <boxGeometry args={[0.12, 0.04, 1.8]} />
                      <meshStandardMaterial color="#f97316" metalness={0.5} />
                    </mesh>
                  </group>
                ))}
              </group>
            ) : (
              /* Aerodynamic Enclosed Passenger Cabin */
              <group position={[0, -2.8, 0]}>
                {/* Outer Shell */}
                <mesh castShadow receiveShadow>
                  <boxGeometry args={[2.2, 2.1, 3.2]} />
                  <meshStandardMaterial color={c.color} roughness={0.2} metalness={0.7} />
                </mesh>
                {/* Tinted Panoramic Wrap-Around Windows */}
                <mesh position={[0, 0.15, 0]}>
                  <boxGeometry args={[2.24, 1.1, 3.0]} />
                  <meshPhysicalMaterial
                    color="#38bdf8"
                    transmission={0.85}
                    roughness={0.05}
                    metalness={0.1}
                    transparent
                    opacity={0.75}
                  />
                </mesh>
                {/* Roof Cap */}
                <mesh position={[0, 1.15, 0]}>
                  <boxGeometry args={[2.1, 0.2, 3.1]} />
                  <meshStandardMaterial color="#f8fafc" roughness={0.4} />
                </mesh>
              </group>
            )}
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * 2D Interactive Gondola HUD: Boarding Prompt, Panoramic Mode & Bail Out
 */
export function GondolaHUD() {
  const [canBoard, setCanBoard] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window !== 'undefined') {
        setCanBoard(window.nearGondola !== null && window.nearGondola !== undefined && !window.playerRidingGondola);
        setIsMounted(Boolean(window.playerRidingGondola));
      }
    }, 80);
    return () => clearInterval(interval);
  }, []);

  const handleBoard = () => {
    if (typeof window === 'undefined') return;
    if (!window.playerRidingGondola && window.nearGondola !== null) {
      window.playerRidingGondola = true;
      window.activeCabinId = window.nearGondola;
      SoundEngine.playGondolaEnter();
      window.activeTransit = {
        type: 'GONDOLA',
        label: 'RESORT GONDOLA',
        isActive: true,
        skip: () => {
          if (window.playerWorldPos) {
            window.playerWorldPos.x = CABLE_X_UP;
            window.playerWorldPos.y = getTerrainHeight(CABLE_X_UP, SUMMIT_Z - 40) + 12;
            window.playerWorldPos.z = SUMMIT_Z - 40;
          }
          if (window.gondolaCabinsRef && window.activeCabinId !== null) {
            const cab = window.gondolaCabinsRef[window.activeCabinId];
            if (cab) cab.progress = 0.48;
          }
          SoundEngine.playGondolaTowerPass?.();
        }
      };
    }
  };

  const handleBail = () => {
    if (typeof window === 'undefined') return;
    if (window.playerRidingGondola) {
      window.playerRidingGondola = false;
      window.activeCabinId = null;
      if (window.activeTransit && window.activeTransit.type === 'GONDOLA') {
        window.activeTransit = null;
      }
      SoundEngine.playGondolaEnter();
      // Drop rider into snow with forward velocity
      if (window.playerWorldPos) {
        window.playerWorldPos.isAirborne = true;
      }
    }
  };

  // Keyboard shortcut listener for 'G'
  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'g' || e.key === 'G') {
        if (window.playerRidingGondola) {
          handleBail();
        } else if (window.nearGondola !== null) {
          handleBoard();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  if (!canBoard && !isMounted) return null;

  return (
    <div style={{
      position: 'fixed',
      top: '90px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 99999,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      pointerEvents: 'auto',
      fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {canBoard && (
        <button
          onClick={handleBoard}
          style={{
            background: 'linear-gradient(135deg, #0284c7, #0369a1)',
            border: '2px solid #38bdf8',
            color: '#fff',
            padding: '10px 24px',
            borderRadius: '12px',
            fontWeight: 900,
            fontSize: '15px',
            letterSpacing: '1px',
            cursor: 'pointer',
            boxShadow: '0 0 25px rgba(56, 189, 248, 0.6)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <span>🚡</span>
          <span>PRESS [G] TO BOARD GONDOLA (RIDE TO SUMMIT)</span>
        </button>
      )}

      {isMounted && (
        <div style={{
          background: 'rgba(15, 23, 42, 0.92)',
          border: '1px solid #38bdf8',
          borderRadius: '14px',
          padding: '12px 28px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '6px',
          boxShadow: '0 0 30px rgba(56, 189, 248, 0.4)',
          backdropFilter: 'blur(8px)',
          color: '#f8fafc'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 800, color: '#38bdf8' }}>
            <span>🚡</span>
            <span>RIDING RESORT PANORAMIC GONDOLA</span>
          </div>
          <div style={{ fontSize: '12px', color: '#94a3b8' }}>
            Scenic Mountain Ascending Mode Active
          </div>
          <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
            <button
              onClick={() => {
                if (window.playerWorldPos) {
                  // Instant teleport to Summit unload platform with flash deceleration
                  window.playerWorldPos.x = 40;
                  window.playerWorldPos.z = 680;
                  window.playerWorldPos.y = getTerrainHeight(40, 680) + 1.2;
                  handleBail();
                  if (window.setNotification) {
                    window.setNotification("⏩ GONDOLA SKIP: Arrived at Summit Horn unload station");
                  }
                }
              }}
              style={{
                background: 'linear-gradient(135deg, #0284c7, #0369a1)',
                border: 'none',
                color: '#fff',
                padding: '6px 14px',
                borderRadius: '8px',
                fontWeight: 800,
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              ⏩ SKIP TO SUMMIT
            </button>
            <button
              onClick={handleBail}
              style={{
                background: 'linear-gradient(135deg, #ea580c, #c2410c)',
                border: 'none',
                color: '#fff',
                padding: '6px 14px',
                borderRadius: '8px',
                fontWeight: 800,
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              [SPACE] BAIL OUT
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
