import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { SoundEngine } from './SoundEngine';

export function ZermattIcePalace() {
  const laserGroupRef = useRef();
  const [sittingOnThrone, setSittingOnThrone] = useState(false);
  const palaceX = -25;
  const palaceZ = 620;
  const raveZ = 540;

  // Fiber-optic twinkle dots
  const fiberDots = useMemo(() => {
    const list = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      list.push({
        x: Math.cos(a) * 7.5,
        y: 4.5 + Math.sin(i * 1.5) * 1.2,
        z: -12 + (i % 7) * 4.0,
        color: i % 2 === 0 ? '#38bdf8' : '#a855f7'
      });
    }
    return list;
  }, []);

  useFrame((state, delta) => {
    // Rotating Rave Laser Beams
    if (laserGroupRef.current) {
      laserGroupRef.current.rotation.y += delta * 1.8;
      laserGroupRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 2) * 0.2;
    }

    const player = typeof window !== 'undefined' ? window.playerWorldPos : null;
    if (!player) return;

    // Check proximity to Ice Throne (X = -25, Z = 605)
    const distToThrone = Math.hypot(player.x - palaceX, player.z - 605);
    if (distToThrone < 3.0) {
      window.nearIceThrone = true;
    } else {
      window.nearIceThrone = false;
    }

    // Check if player entered Subterranean Glacial Rave Club (Z in [510, 560], |X - palaceX| < 18)
    const inRave = player.z <= 560 && player.z >= 510 && Math.abs(player.x - palaceX) < 18;
    if (inRave && !window.inGlacialRave) {
      window.inGlacialRave = true;
      SoundEngine.startDJTrack('TECHNO');
      if (window.setNotification) window.setNotification("🪩 ENTERED SUBTERRANEAN GLACIAL RAVE! Techno live");
    } else if (!inRave && window.inGlacialRave) {
      window.inGlacialRave = false;
    }
  });

  const palaceGroundY = getTerrainHeight(palaceX, palaceZ);

  return (
    <group name="ZermattIcePalace">
      {/* ========================================================= */}
      {/* 1. MATTERHORN GLACIER PALACE (GLETSCHER-PALAST)          */}
      {/* ========================================================= */}
      <group position={[palaceX, palaceGroundY, palaceZ]}>
        {/* Grand Glacier Ice Tunnel Entrance Portal */}
        <mesh position={[0, 4.5, 0]} castShadow receiveShadow>
          <torusGeometry args={[8.5, 2.8, 12, 24, Math.PI]} />
          <meshPhysicalMaterial
            color="#38bdf8"
            transmission={0.88}
            roughness={0.08}
            metalness={0.1}
            transparent
            opacity={0.85}
          />
        </mesh>

        {/* Ice Tunnel Vault Ceiling */}
        <mesh position={[0, 5.0, -14]} rotation={[0, 0, 0]} receiveShadow>
          <cylinderGeometry args={[8.0, 8.0, 28, 16, 1, true, 0, Math.PI]} />
          <meshPhysicalMaterial
            color="#0284c7"
            transmission={0.85}
            roughness={0.15}
            metalness={0.1}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Glowing Fiber-Optic Ceiling Lights */}
        {fiberDots.map((dot, idx) => (
          <mesh key={`dot_${idx}`} position={[dot.x, dot.y, dot.z]}>
            <sphereGeometry args={[0.12, 6, 6]} />
            <meshBasicMaterial color={dot.color} />
          </mesh>
        ))}

        {/* 2. Crystalline Ice Throne Room (Z = -15 inside tunnel) */}
        <group position={[0, 0.5, -15]}>
          {/* Elevated Ice Dais Platform */}
          <mesh position={[0, 0.5, 0]} receiveShadow>
            <cylinderGeometry args={[3.5, 4.0, 1.0, 8]} />
            <meshStandardMaterial color="#bae6fd" roughness={0.2} metalness={0.4} />
          </mesh>
          {/* High-Backed Sculpted Ice Throne */}
          <mesh position={[0, 2.2, -0.6]} castShadow>
            <boxGeometry args={[2.2, 3.2, 0.8]} />
            <meshPhysicalMaterial color="#38bdf8" transmission={0.9} roughness={0.05} />
          </mesh>
          <mesh position={[0, 1.2, 0.2]} castShadow>
            <boxGeometry args={[1.8, 0.6, 1.2]} />
            <meshPhysicalMaterial color="#38bdf8" transmission={0.9} roughness={0.05} />
          </mesh>
          {/* Throne Glow */}
          <pointLight color="#38bdf8" intensity={2.0} distance={12} />
        </group>

        {/* 3. Hand-Carved Ice Sculptures */}
        {/* Matterhorn Crystal Pyramid Sculpture */}
        <group position={[-4.5, 1.8, -8]}>
          <mesh castShadow>
            <coneGeometry args={[1.6, 3.5, 4]} />
            <meshPhysicalMaterial color="#7dd3fc" transmission={0.92} roughness={0.05} />
          </mesh>
        </group>

        {/* Ice Alpine Ibex Sculpture with Curved Horns */}
        <group position={[4.5, 1.8, -8]} rotation={[0, -0.5, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.8, 1.4, 2.2]} />
            <meshPhysicalMaterial color="#7dd3fc" transmission={0.9} roughness={0.1} />
          </mesh>
          {/* Curved Horns */}
          <mesh position={[-0.3, 1.4, 0.6]} rotation={[-0.4, 0, -0.2]}>
            <cylinderGeometry args={[0.06, 0.12, 1.4, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0.3, 1.4, 0.6]} rotation={[-0.4, 0, 0.2]}>
            <cylinderGeometry args={[0.06, 0.12, 1.4, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      </group>

      {/* ========================================================= */}
      {/* 2. SUBTERRANEAN GLACIAL RAVE & UV NEON SLOPESTYLE         */}
      {/* ========================================================= */}
      <group position={[palaceX, getTerrainHeight(palaceX, raveZ) - 4, raveZ]}>
        {/* Cavern Hall Floor */}
        <mesh position={[0, -0.5, 0]} receiveShadow>
          <cylinderGeometry args={[20, 22, 1.5, 24]} />
          <meshStandardMaterial color="#020617" roughness={0.3} metalness={0.8} />
        </mesh>

        {/* Rotating 4-Beam Laser Show */}
        <group ref={laserGroupRef} position={[0, 9, 0]}>
          {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((angle, idx) => (
            <mesh key={`laser_${idx}`} rotation={[0.4, angle, 0]} position={[0, -3, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 28, 4]} />
              <meshBasicMaterial color={idx % 2 === 0 ? '#22c55e' : '#06b6d4'} />
            </mesh>
          ))}
          <pointLight color="#22c55e" intensity={3.0} distance={30} />
        </group>

        {/* Ice DJ Booth & Holographic Equalizer */}
        <group position={[0, 2, -12]}>
          <mesh castShadow>
            <boxGeometry args={[6, 1.8, 2]} />
            <meshPhysicalMaterial color="#38bdf8" transmission={0.85} roughness={0.1} />
          </mesh>
          {/* Twin Ice Vinyl Turntables */}
          <mesh position={[-1.5, 1.0, 0]}>
            <cylinderGeometry args={[0.7, 0.7, 0.1, 16]} />
            <meshBasicMaterial color="#ec4899" />
          </mesh>
          <mesh position={[1.5, 1.0, 0]}>
            <cylinderGeometry args={[0.7, 0.7, 0.1, 16]} />
            <meshBasicMaterial color="#06b6d4" />
          </mesh>
        </group>

        {/* UV Neon Slopestyle Glowing Rails */}
        {/* Left Glowing Cyan Rail */}
        <mesh position={[-8, 1.5, 0]} rotation={[0.15, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 18, 8]} />
          <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={2.5} />
        </mesh>
        {/* Center Rainbow Neon Flat-Down Rail */}
        <mesh position={[0, 1.8, 2]} rotation={[-0.2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 16, 8]} />
          <meshStandardMaterial color="#ec4899" emissive="#ec4899" emissiveIntensity={2.8} />
        </mesh>
        {/* Right Glowing Lime Rail */}
        <mesh position={[8, 1.5, 0]} rotation={[0.15, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 18, 8]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={2.5} />
        </mesh>
      </group>
    </group>
  );
}
