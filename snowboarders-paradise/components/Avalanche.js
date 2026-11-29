import React, { useRef, useState, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

export function Avalanche({ active = false, onTrigger = null, onEscape = null, onWipeout = null }) {
  const meshRef = useRef();
  const particleGroupRef = useRef();
  const [isActive, setIsActive] = useState(active);
  const [wipedOut, setWipedOut] = useState(false);
  const [escaped, setEscaped] = useState(false);

  const avalancheZ = useRef(2000);
  const avalancheSpeed = useRef(35);

  // Sync external active prop
  useEffect(() => {
    if (active && !isActive) {
      triggerAvalanche();
    }
  }, [active]);

  // Expose trigger to global window so cliff drops or keys can start it
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.triggerAvalanche = () => triggerAvalanche();
    }
  }, []);

  const triggerAvalanche = () => {
    const player = (typeof window !== 'undefined' && window.playerWorldPos)
      ? window.playerWorldPos
      : { x: 0, y: 1000, z: 900 };

    avalancheZ.current = player.z + 110;
    avalancheSpeed.current = 32;
    setIsActive(true);
    setWipedOut(false);
    setEscaped(false);
    soundEngine.playAvalancheCrack();

    if (typeof window !== 'undefined') {
      window.avalancheTriggered = true;
      window.avalancheState = { active: true, z: avalancheZ.current, dist: 110 };
    }
    if (onTrigger) onTrigger();
  };

  // Curling tidal-wave snow slab geometry
  const geo = useMemo(() => new THREE.PlaneGeometry(360, 90, 48, 16), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.95,
    metalness: 0.05,
    side: THREE.DoubleSide,
    emissive: '#dbeafe',
    emissiveIntensity: 0.15,
  }), []);

  // Billowing snow dust particles
  const particleCount = 120;
  const particlesGeo = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 320;
      pos[i * 3 + 1] = Math.random() * 50;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 40;
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return bg;
  }, []);

  useFrame((state, delta) => {
    if (!isActive || wipedOut || escaped) return;

    const dt = Math.min(delta, 0.05);
    const player = (typeof window !== 'undefined' && window.playerWorldPos)
      ? window.playerWorldPos
      : null;

    const playerZ = player ? player.z : state.camera.position.z;
    const playerX = player ? player.x : 0;

    // Accelerate avalanche down slope (up to 46 m/s)
    avalancheSpeed.current = Math.min(46, avalancheSpeed.current + dt * 0.8);
    avalancheZ.current -= avalancheSpeed.current * dt;

    const distToPlayer = playerZ - avalancheZ.current; // Positive = avalanche is behind player

    if (typeof window !== 'undefined') {
      window.avalancheState = {
        active: true,
        z: avalancheZ.current,
        dist: Math.max(0, distToPlayer),
      };
    }

    // Position the avalanche mesh on terrain behind the player
    if (meshRef.current) {
      const terrainY = getTerrainHeight(playerX, avalancheZ.current);
      meshRef.current.position.set(playerX * 0.5, terrainY + 28, avalancheZ.current);
      meshRef.current.rotation.x = -Math.PI / 3; // Leaning forward like a cascading wave

      // Turbulent undulating snow slab vertices
      const time = state.clock.getElapsedTime();
      const pos = meshRef.current.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        pos.setZ(i, Math.sin(vx * 0.04 + time * 6) * 14 + Math.cos(vy * 0.05 + time * 4) * 8);
      }
      meshRef.current.geometry.attributes.position.needsUpdate = true;
    }

    // Billowing particle animation
    if (particleGroupRef.current && particleGroupRef.current.geometry) {
      const pArr = particleGroupRef.current.geometry.attributes.position.array;
      for (let i = 0; i < particleCount; i++) {
        pArr[i * 3 + 1] += (Math.random() * 8) * dt;
        pArr[i * 3 + 2] -= (Math.random() * 15) * dt;
        if (pArr[i * 3 + 1] > 55) {
          pArr[i * 3 + 1] = 0;
          pArr[i * 3] = (Math.random() - 0.5) * 320;
          pArr[i * 3 + 2] = (Math.random() - 0.5) * 40;
        }
      }
      particleGroupRef.current.geometry.attributes.position.needsUpdate = true;
    }

    // Check Escape: player reached resort base canyon
    if (playerZ <= -800) {
      setEscaped(true);
      setIsActive(false);
      if (typeof window !== 'undefined') {
        window.avalancheTriggered = false;
        window.totalScore = (window.totalScore || 0) + 2500;
        window.avalancheState = { active: false, z: 0, dist: 9999 };
      }
      if (onEscape) onEscape();
      return;
    }

    // Check Wipeout: avalanche reached the player
    if (distToPlayer <= 2.5) {
      setWipedOut(true);
      setIsActive(false);
      if (typeof window !== 'undefined') {
        window.timeScale = 0.25;
        window.avalancheState = { active: false, z: 0, dist: 0 };
        setTimeout(() => {
          window.timeScale = 1.0;
        }, 1500);
      }
      if (onWipeout) onWipeout();
    }
  });

  if (!isActive) return null;

  return (
    <group>
      {/* Dynamic 3D Snow Wall */}
      <mesh ref={meshRef} geometry={geo} material={mat} castShadow receiveShadow>
        {/* Billowing Fog / Snow Mist Points */}
        <points ref={particleGroupRef} geometry={particlesGeo}>
          <pointsMaterial size={4.5} color="#f8fafc" transparent opacity={0.65} depthWrite={false} />
        </points>
      </mesh>
    </group>
  );
}
