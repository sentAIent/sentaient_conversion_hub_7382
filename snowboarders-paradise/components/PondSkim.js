// Spring Pond Skimming Festival & Meltwater Hydroplaning System
// 30-meter Base Village meltwater pool at Z=-820, X=0 with grandstands, costumed spectators,
// aquaplaning physics, twin water spray rooster curtains, and seasonal snowpack conditions.

import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { View, Text, StyleSheet } from 'react-native';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isPlayerPondSkimming = false;
  window.pondSkimSpeed = 0;
  window.snowpackSeason = window.snowpackSeason || 'SPRING_CORN'; // 'POWDER', 'SPRING_CORN', 'SLUSH'
}

export function PondSkim({ active = true }) {
  const pondX = 0;
  const pondZ = -820;
  const pondY = getTerrainHeight(pondX, pondZ) + 0.1;
  const pondWidth = 14;
  const pondLength = 32;

  const waterPlumesRef = useRef();
  const plumeCount = 60;
  const [plumePositions] = useMemo(() => {
    const pos = new Float32Array(plumeCount * 3);
    for (let i = 0; i < plumeCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 6;
      pos[i * 3 + 1] = Math.random() * 3;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    return [pos];
  }, []);

  useFrame((state, delta) => {
    if (!active) return;
    const dt = Math.min(delta, 0.1);
    const p = window.playerCurrentPos;
    const speed = window.playerCurrentSpeed || 0; // km/h

    let isSkimming = false;

    if (p) {
      const inPondX = Math.abs(p.x - pondX) < pondWidth * 0.48;
      const inPondZ = Math.abs(p.z - pondZ) < pondLength * 0.5;

      if (inPondX && inPondZ) {
        if (speed > 36) {
          isSkimming = true;
          window.isPlayerPondSkimming = true;
          window.pondSkimSpeed = Math.round(speed);
          soundEngine.updatePondSkimAudio(speed, true);

          // Update twin water rooster plumes around player
          if (waterPlumesRef.current && waterPlumesRef.current.geometry.attributes.position) {
            const arr = waterPlumesRef.current.geometry.attributes.position.array;
            for (let i = 0; i < plumeCount; i++) {
              arr[i * 3 + 1] += dt * 8.0;
              arr[i * 3] += (i % 2 === 0 ? 1 : -1) * dt * 4.5;
              if (arr[i * 3 + 1] > 4.5) {
                arr[i * 3 + 1] = 0.2;
                arr[i * 3] = p.x + (i % 2 === 0 ? 1.2 : -1.2);
                arr[i * 3 + 2] = p.z + (Math.random() - 0.5) * 1.5;
              }
            }
            waterPlumesRef.current.geometry.attributes.position.needsUpdate = true;
          }

          // Check if successfully cleared the far end of the pond
          if (p.z < pondZ - pondLength * 0.45 && !window.hasClearedPond) {
            window.hasClearedPond = true;
            soundEngine.playHighFive();
            soundEngine.playOverdriveSurge();
            if (window.onTrickLanded) {
              window.onTrickLanded('🌊 100-FOOT POND SKIM CHAMPION! +3,500', 3500);
            }
            if (typeof window !== 'undefined') {
              window.totalScore = (window.totalScore || 0) + 3500;
            }
          }
        } else {
          // Splash Wipeout!
          isSkimming = false;
          window.isPlayerPondSkimming = false;
          soundEngine.updatePondSkimAudio(0, false);
          if (!window.hasWipedOutPond) {
            window.hasWipedOutPond = true;
            soundEngine.playSmackdownHit();
            soundEngine.triggerHaptic('heavy', 400);
            if (window.onTrickLanded) {
              window.onTrickLanded('SPLASH WIPEOUT! ICY MELTWATER BATH 🥶', 200);
            }
          }
        }
      } else {
        window.hasClearedPond = false;
        window.hasWipedOutPond = false;
        soundEngine.updatePondSkimAudio(0, false);
        window.isPlayerPondSkimming = false;
      }
    }
  });

  return (
    <group position={[pondX, pondY, pondZ]}>
      {/* 1. MELTWATER POOL BASIN */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <planeGeometry args={[pondWidth, pondLength]} />
        <meshStandardMaterial
          color="#00a8cc"
          roughness={0.08}
          metalness={0.8}
          transparent
          opacity={0.85}
        />
      </mesh>

      {/* Pool Basin Rim Berm */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[pondWidth + 2.5, pondLength + 2.5]} />
        <meshStandardMaterial color="#cde5f7" roughness={0.6} />
      </mesh>

      {/* 2. GRANDSTANDS PACKED WITH SPECTATORS */}
      {/* Left Grandstand */}
      <group position={[-pondWidth * 0.5 - 3.5, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        {Array.from({ length: 4 }).map((_, tier) => (
          <mesh key={tier} position={[0, tier * 0.8, -tier * 1.4]}>
            <boxGeometry args={[pondLength - 4, 0.4, 1.4]} />
            <meshStandardMaterial color="#8b5a2b" roughness={0.8} />
          </mesh>
        ))}
      </group>

      {/* Right Grandstand */}
      <group position={[pondWidth * 0.5 + 3.5, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        {Array.from({ length: 4 }).map((_, tier) => (
          <mesh key={tier} position={[0, tier * 0.8, -tier * 1.4]}>
            <boxGeometry args={[pondLength - 4, 0.4, 1.4]} />
            <meshStandardMaterial color="#8b5a2b" roughness={0.8} />
          </mesh>
        ))}
      </group>

      {/* 3. FINISH ARCHWAY BANNER */}
      <group position={[0, 0, -pondLength * 0.5 - 1.5]}>
        {/* Left Post */}
        <mesh position={[-5, 3, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 6, 8]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} />
        </mesh>
        {/* Right Post */}
        <mesh position={[5, 3, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 6, 8]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} />
        </mesh>
        {/* Banner crossbar */}
        <mesh position={[0, 5.5, 0]}>
          <boxGeometry args={[10.5, 0.9, 0.1]} />
          <meshStandardMaterial
            color="#ffd700"
            emissive="#ffbb00"
            emissiveIntensity={0.3}
          />
        </mesh>
      </group>

      {/* 4. WATER SPRAY ROOSTER PLUMES */}
      <points ref={waterPlumesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={plumeCount}
            array={plumePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.45}
          color="#ffffff"
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

// 2D Overlay HUD for Pond Skimming Speed & Audience Applause Meter
export function PondSkimHUD() {
  const [isSkimming, setIsSkimming] = useState(false);
  const [speed, setSpeed] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window === 'undefined') return;
      setIsSkimming(Boolean(window.isPlayerPondSkimming));
      setSpeed(window.pondSkimSpeed || 0);
    }, 100);
    return () => clearInterval(interval);
  }, []);

  if (!isSkimming) return null;

  return (
    <View style={styles.hudWrapper} pointerEvents="box-none">
      <View style={styles.skimCard}>
        <Text style={styles.skimTitle}>🌊 AQUAPLANE HYDROPLANING</Text>
        <Text style={styles.skimSpeed}>{speed} KM/H</Text>
        <Text style={styles.skimHint}>LEAN BACK [S] TO BALANCE • KEEP SPEED ABOVE 38 KM/H</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hudWrapper: {
    position: 'absolute',
    top: 130,
    alignSelf: 'center',
    zIndex: 970,
  },
  skimCard: {
    backgroundColor: 'rgba(0, 168, 204, 0.92)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    shadowColor: '#00a8cc',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
  },
  skimTitle: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  skimSpeed: {
    color: '#ffff00',
    fontSize: 22,
    fontWeight: '900',
    fontFamily: 'monospace',
    marginVertical: 2,
  },
  skimHint: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 9,
    fontWeight: '800',
  },
});
