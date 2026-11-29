import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isAvalauncherActive = false;
  window.fireAvalauncher = null;
}

export function Avalauncher() {
  const mountPos = useMemo(() => ({ x: 25, z: 650 }), []);
  const baseGroundY = getTerrainHeight(mountPos.x, mountPos.z);
  const barrelRef = useRef();
  const [aim, setAim] = useState({ pitch: 0.65, yaw: 0.1 }); // Radians
  const [activeShell, setActiveShell] = useState(null);

  // Key listeners for Avalauncher control when in proximity
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'q' || e.key === 'Q') {
        const player = window.playerWorldPos;
        if (player) {
          const d = Math.hypot(player.x - mountPos.x, player.z - mountPos.z);
          if (d < 8.0) {
            window.isAvalauncherActive = !window.isAvalauncherActive;
            if (window.setNotification) {
              window.setNotification(window.isAvalauncherActive
                ? "🎯 SKI PATROL AVALAUNCHER MANNED: [W/S] Elevate • [A/D] Traverse • [SPACE] Fire Nitrogen Mortar"
                : "Avalauncher control disengaged"
              );
            }
          }
        }
      }

      if (window.isAvalauncherActive) {
        if (e.key === 'w' || e.key === 'W') setAim(a => ({ ...a, pitch: Math.min(1.2, a.pitch + 0.05) }));
        if (e.key === 's' || e.key === 'S') setAim(a => ({ ...a, pitch: Math.max(0.2, a.pitch - 0.05) }));
        if (e.key === 'a' || e.key === 'A') setAim(a => ({ ...a, yaw: a.yaw - 0.05 }));
        if (e.key === 'd' || e.key === 'D') setAim(a => ({ ...a, yaw: a.yaw + 0.05 }));
        if (e.code === 'Space') {
          e.preventDefault();
          launchMortarShell();
        }
      }
    };

    window.fireAvalauncher = () => launchMortarShell();
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mountPos]);

  const launchMortarShell = () => {
    if (activeShell) return; // Only 1 active shell in flight
    soundEngine.playAvalauncherFire();
    const muzzleVelocity = 75;
    const startX = mountPos.x;
    const startY = baseGroundY + 3.0;
    const startZ = mountPos.z;

    const vx = Math.sin(aim.yaw) * Math.cos(aim.pitch) * muzzleVelocity;
    const vy = Math.sin(aim.pitch) * muzzleVelocity;
    const vz = -Math.cos(aim.yaw) * Math.cos(aim.pitch) * muzzleVelocity;

    setActiveShell({
      x: startX,
      y: startY,
      z: startZ,
      vx,
      vy,
      vz,
      life: 0,
    });
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);

    // Aim barrel
    if (barrelRef.current) {
      barrelRef.current.rotation.y = aim.yaw;
      barrelRef.current.rotation.x = -aim.pitch;
    }

    // Ballistic trajectory simulation
    if (activeShell) {
      const s = activeShell;
      s.life += dt;
      s.vy -= 9.81 * dt * 2.2; // Gravity
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;

      const groundAtShell = getTerrainHeight(s.x, s.z);
      if (s.y <= groundAtShell || s.life > 6.0) {
        // DETONATION
        soundEngine.playMortarDetonation();
        if (window.triggerAvalanche) {
          window.triggerAvalanche();
        }
        if (window.setNotification) {
          window.setNotification("💥 CONTROLLED RELEASE! Mortar detonation cleared unstable crown slab (+2,500 pts)");
        }
        if (window.addTrickScore) {
          window.addTrickScore(2500, "🎯 AVALANCHE CONTROL DETONATION");
        }
        setActiveShell(null);
      }
    }
  });

  return (
    <group position={[mountPos.x, baseGroundY, mountPos.z]}>
      {/* Heavy Steel Concrete Mounting Base */}
      <mesh position={[0, 0.4, 0]} receiveShadow>
        <cylinderGeometry args={[1.6, 1.9, 0.8, 12]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Nitrogen High-Pressure Gas Reservoir Bottles */}
      <mesh position={[-0.8, 0.9, -0.4]}>
        <cylinderGeometry args={[0.22, 0.22, 1.4, 8]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.6} />
      </mesh>
      <mesh position={[-0.8, 0.9, 0.4]}>
        <cylinderGeometry args={[0.22, 0.22, 1.4, 8]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.6} />
      </mesh>

      {/* Rotating Turret Pedestal */}
      <group position={[0, 1.2, 0]}>
        <mesh>
          <boxGeometry args={[0.8, 0.8, 0.8]} />
          <meshStandardMaterial color="#475569" metalness={0.9} />
        </mesh>

        {/* Elevating Mortar Launch Tube */}
        <group ref={barrelRef} position={[0, 0.4, 0]}>
          <mesh position={[0, 0, -1.8]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.22, 0.26, 3.8, 12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Muzzle Brake Ring */}
          <mesh position={[0, 0, -3.7]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 0.35, 12]} />
            <meshStandardMaterial color="#dc2626" metalness={0.8} />
          </mesh>
        </group>
      </group>

      {/* Live Mortar Shell in Flight */}
      {activeShell && (
        <mesh position={[activeShell.x - mountPos.x, activeShell.y - baseGroundY, activeShell.z - mountPos.z]}>
          <sphereGeometry args={[0.28, 8, 8]} />
          <meshStandardMaterial color="#ea580c" emissive="#f97316" emissiveIntensity={3.0} />
          <pointLight color="#f97316" intensity={3.5} distance={18} />
        </mesh>
      )}
    </group>
  );
}

// 2D Tactical Reticle HUD
export function AvalauncherHUD() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        setActive(Boolean(window.isAvalauncherActive));
      }
    }, 150);
    return () => clearInterval(timer);
  }, []);

  if (!active) return null;

  return (
    <div style={{
      position: 'fixed',
      top: '20px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 99999,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '8px',
      pointerEvents: 'auto',
      fontFamily: 'monospace'
    }}>
      <div style={{
        background: 'rgba(15, 23, 42, 0.95)',
        border: '2px solid #ea580c',
        borderRadius: '12px',
        padding: '12px 24px',
        color: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '6px',
        boxShadow: '0 0 30px rgba(234, 88, 12, 0.6)'
      }}>
        <div style={{ color: '#ea580c', fontWeight: 900, fontSize: '14px', letterSpacing: '1px' }}>
          🎯 SKI PATROL AVALAUNCHER • ARTILLERY CONTROL
        </div>
        <div style={{ fontSize: '11px', color: '#94a3b8' }}>
          Controls: [W/S] Angle • [A/D] Traverse • [SPACE] Launch Mortar • [Q] Step Away
        </div>
        <button
          onClick={() => {
            if (window.fireAvalauncher) window.fireAvalauncher();
          }}
          style={{
            marginTop: '4px',
            background: 'linear-gradient(135deg, #ea580c, #c2410c)',
            border: 'none',
            color: '#fff',
            padding: '8px 24px',
            borderRadius: '8px',
            fontWeight: 800,
            fontSize: '13px',
            cursor: 'pointer',
            boxShadow: '0 0 15px rgba(234, 88, 12, 0.5)'
          }}
        >
          💥 FIRE NITROGEN MORTAR [SPACE]
        </button>
      </div>
    </div>
  );
}
