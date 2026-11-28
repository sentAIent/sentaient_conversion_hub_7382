import React, { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { View, StyleSheet } from 'react-native';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { getZoneConfig } from './ZoneData';

// 1. Procedural 3D Ridge Spindrift Wind Particle Plumes
export function SpindriftWeather({ zoneId = 'alaska' }) {
  const pointsRef = useRef();
  const cfg = getZoneConfig(zoneId);

  // 3 Key Cornice Ridge Lines: Summit Drop (Z=600), Eagle Cliff (Z=50), Lower Chute (Z=-460)
  const corniceCount = 450;
  const { positions, velocities } = useMemo(() => {
    const pos = new Float32Array(corniceCount * 3);
    const vel = [];

    const ridges = [600, 50, -460];

    for (let i = 0; i < corniceCount; i++) {
      const ridgeZ = ridges[i % ridges.length];
      const x = (Math.random() - 0.5) * 120;
      const z = ridgeZ + (Math.random() - 0.5) * 20;
      const y = getTerrainHeight(x, z) + Math.random() * 4;

      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      vel.push({
        vx: (Math.random() - 0.3) * 6,
        vy: 1.5 + Math.random() * 3,
        vz: -(4 + Math.random() * 8), // Blown down-mountain
        baseX: x,
        baseZ: z,
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { positions: pos, velocities: vel, geo };
  }, [zoneId]);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    const dt = Math.min(delta, 0.05);
    const pos = pointsRef.current.geometry.attributes.position.array;

    for (let i = 0; i < corniceCount; i++) {
      const v = velocities[i];
      pos[i * 3] += v.vx * dt;
      pos[i * 3 + 1] += v.vy * dt;
      pos[i * 3 + 2] += v.vz * dt;

      // Reset when particle drifts too far down-wind
      if (pos[i * 3 + 1] > getTerrainHeight(pos[i * 3], pos[i * 3 + 2]) + 18 || Math.abs(pos[i * 3 + 2] - v.baseZ) > 45) {
        const x = v.baseX + (Math.random() - 0.5) * 10;
        const z = v.baseZ + (Math.random() - 0.5) * 5;
        pos[i * 3] = x;
        pos[i * 3 + 1] = getTerrainHeight(x, z);
        pos[i * 3 + 2] = z;
      }
    }

    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={corniceCount}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={2.8}
        color={cfg.snowSunlit || '#ffffff'}
        transparent
        opacity={0.35}
        depthWrite={false}
      />
    </points>
  );
}

// 2. Goggle Lens Moisture & Ice Frost HUD Overlay
export function GoggleLensHUD({ zoneId = 'alaska' }) {
  const [frostOpacity, setFrostOpacity] = useState(0.08);

  useEffect(() => {
    let animId;
    const update = () => {
      if (typeof window !== 'undefined') {
        const player = window.playerWorldPos;
        if (player) {
          const speed = player.speed || 0;
          // When moving at high speed (>70 km/h), aerodynamic wind dries the goggle lens
          // When slow or carving in powder, moisture and frost build up on edges
          const targetFrost = speed > 22 ? 0.04 : 0.22;
          setFrostOpacity(prev => prev + (targetFrost - prev) * 0.02);
        }
      }
      animId = requestAnimationFrame(update);
    };
    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, [zoneId]);

  const tint = (typeof window !== 'undefined' && (window.playerGoggleTint || window.playerGoggleColor)) || null;

  return (
    <>
      {tint && tint !== 'none' && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: tint.startsWith('#') ? `${tint}26` : tint,
            pointerEvents: 'none',
          }}
        />
      )}
      <View style={[styles.lensContainer, { opacity: frostOpacity }]} pointerEvents="none">
        {/* Curved Frost Vignette Edges */}
        <View style={styles.frostVignette} />
        {/* Water & Ice Crystal Droplets */}
        <View style={styles.droplet1} />
        <View style={styles.droplet2} />
        <View style={styles.droplet3} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  lensContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
  },
  frostVignette: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    borderWidth: 14,
    borderColor: 'rgba(224, 242, 254, 0.5)',
    borderRadius: 24,
    boxShadow: 'inset 0 0 60px rgba(186, 230, 253, 0.45)',
  },
  droplet1: {
    position: 'absolute',
    top: '18%',
    left: '12%',
    width: 8,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    transform: [{ rotate: '15deg' }],
  },
  droplet2: {
    position: 'absolute',
    bottom: '22%',
    right: '15%',
    width: 10,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
    transform: [{ rotate: '-20deg' }],
  },
  droplet3: {
    position: 'absolute',
    top: '35%',
    right: '8%',
    width: 6,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
});
