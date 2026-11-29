import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isInsideIceCave = false;
  window.iciclesShatteredCount = 0;
}

export function GlacialIceCave() {
  const entrance = useMemo(() => ({ x: 25, z: 320 }), []);
  const exit = useMemo(() => ({ x: 45, z: 480 }), []);

  const groundIn = getTerrainHeight(entrance.x, entrance.z);
  const groundOut = getTerrainHeight(exit.x, exit.z);

  const [inside, setInside] = useState(false);
  const shatteredIcicles = useRef(new Set());

  // Generate 16 arched ribs along the tunnel
  const archPoints = useMemo(() => {
    return Array.from({ length: 14 }, (_, i) => {
      const t = i / 13;
      const x = THREE.MathUtils.lerp(entrance.x, exit.x, t);
      const z = THREE.MathUtils.lerp(entrance.z, exit.z, t);
      const y = getTerrainHeight(x, z) - 1.5;
      return { x, y, z, index: i };
    });
  }, [entrance, exit]);

  // Generate icicle hanging positions along the arches
  const icicles = useMemo(() => {
    const list = [];
    archPoints.forEach((pt, i) => {
      [-1.5, 0, 1.5].forEach((offsetX, j) => {
        list.push({
          id: `${i}-${j}`,
          x: pt.x + offsetX,
          y: pt.y + 4.8,
          z: pt.z + (Math.random() - 0.5) * 2,
          length: 1.2 + Math.random() * 0.8,
        });
      });
    });
    return list;
  }, [archPoints]);

  useFrame((state, delta) => {
    const player = window.playerWorldPos;
    if (!player) return;

    // Check if player is within cave bounds
    const minZ = entrance.z - 5;
    const maxZ = exit.z + 5;
    const midX = (entrance.x + exit.x) * 0.5;
    const inCave = player.z >= minZ && player.z <= maxZ && Math.abs(player.x - midX) < 16;

    if (inCave !== inside) {
      setInside(inCave);
      window.isInsideIceCave = inCave;
      if (inCave) {
        soundEngine.playIceCaveEchoCarve();
        if (window.setNotification) {
          window.setNotification("🧊 ENTERED SUB-GLACIAL ICE CAVE: Low-friction sapphire ice tunnel (-45m)");
        }
      }
    }

    if (inCave) {
      if (Math.random() < 0.03) {
        soundEngine.playCaveDripReverb();
      }

      // Check icicle collision
      icicles.forEach(icicle => {
        if (!shatteredIcicles.current.has(icicle.id)) {
          const d = Math.hypot(player.x - icicle.x, player.z - icicle.z);
          const dy = Math.abs(player.y - icicle.y);
          if (d < 2.0 && dy < 3.2) {
            shatteredIcicles.current.add(icicle.id);
            soundEngine.playIcicleShatter();
            window.iciclesShatteredCount = (window.iciclesShatteredCount || 0) + 1;
            if (window.addPoints) window.addPoints(200);
          }
        }
      });
    }
  });

  return (
    <group name="GlacialIceCave">
      {/* Curved Ice Tunnel Ribs */}
      {archPoints.map((pt, i) => (
        <group key={i} position={[pt.x, pt.y, pt.z]}>
          {/* Arch Ceiling Half-Torus / Torus Segment */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <torusGeometry args={[5.5, 1.2, 12, 16, Math.PI]} />
            <meshStandardMaterial
              color="#0284c7"
              emissive="#0369a1"
              emissiveIntensity={0.35}
              roughness={0.15}
              metalness={0.2}
              transparent
              opacity={0.88}
            />
          </mesh>

          {/* Glowing Ice Floor Slab */}
          <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[11, 14]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={0.2}
              roughness={0.05}
              metalness={0.4}
            />
          </mesh>

          {/* Subterranean Bioluminescent Light Node */}
          {i % 3 === 0 && (
            <pointLight position={[0, 3.5, 0]} color="#38bdf8" intensity={2.5} distance={18} />
          )}
        </group>
      ))}

      {/* Hanging Sharp Icicles */}
      {icicles.map(icicle => {
        if (shatteredIcicles.current.has(icicle.id)) return null;
        return (
          <mesh
            key={icicle.id}
            position={[icicle.x, icicle.y, icicle.z]}
            rotation={[Math.PI, 0, 0]}
          >
            <coneGeometry args={[0.15, icicle.length, 6]} />
            <meshStandardMaterial
              color="#e0f2fe"
              emissive="#7dd3fc"
              emissiveIntensity={0.4}
              roughness={0.1}
              transparent
              opacity={0.9}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export function GlacialIceCaveHUD() {
  const [inCave, setInCave] = useState(false);
  const [shattered, setShattered] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window !== 'undefined') {
        setInCave(!!window.isInsideIceCave);
        setShattered(window.iciclesShatteredCount || 0);
      }
    }, 120);
    return () => clearInterval(interval);
  }, []);

  if (!inCave) return null;

  return (
    <div style={{
      position: 'absolute',
      bottom: '120px',
      right: '20px',
      pointerEvents: 'auto',
      zIndex: 9999
    }}>
      <div style={{
        background: 'rgba(2, 6, 23, 0.94)',
        border: '1px solid #38bdf8',
        borderRadius: '12px',
        padding: '12px 20px',
        color: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        boxShadow: '0 0 30px rgba(56, 189, 248, 0.45)'
      }}>
        <div style={{ fontSize: '13px', fontWeight: 900, color: '#38bdf8' }}>
          🧊 SUB-GLACIAL ICE CAVERN [C]
        </div>
        <div style={{ display: 'flex', gap: '16px', fontSize: '11px', fontFamily: 'monospace' }}>
          <div>DEPTH: <span style={{ color: '#38bdf8', fontWeight: 'bold' }}>-45M</span></div>
          <div>FRICTION: <span style={{ color: '#22c55e', fontWeight: 'bold' }}>0.02 (ULTRA GLIDE)</span></div>
        </div>
        <div style={{ fontSize: '11px', color: '#f59e0b', fontWeight: 'bold' }}>
          💎 ICICLES SHATTERED: {shattered} (+{shattered * 200} PTS)
        </div>
      </div>
    </div>
  );
}
