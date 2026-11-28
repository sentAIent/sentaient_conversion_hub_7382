// Category 5 Whiteout Blizzard & BCA Avalanche Transceiver Beacon System
// Procedural horizontal spindrift storm particles, goggle frost buildup with manual squeegee wipe ([W]),
// and BCA Digital Avalanche Transceiver ([X]) with 3-antenna LED guidance, acoustic chirps, and buried rescue.

import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isBlizzardActive = false;
  window.blizzardIntensity = 0;
  window.goggleFrostLevel = 0;
  window.isBeaconActive = false;
  window.nearestVictimDist = 999;
  window.beaconArrowDirection = 0; // -1 left, 0 center, 1 right
}

export function BlizzardSurvival({ active = true }) {
  const [blizzardActive, setBlizzardActive] = useState(false);
  const [beaconActive, setBeaconActive] = useState(false);

  // Buried Avalanche Victims & Emergency Supply Crates
  const [buriedTargets, setBuriedTargets] = useState(() => [
    {
      id: 'victim_chugach_1',
      x: -65,
      z: 780,
      y: 0,
      type: 'skier',
      name: 'Buried Freerider (Lukas)',
      rescued: false,
    },
    {
      id: 'victim_chugach_2',
      x: 45,
      z: 210,
      y: 0,
      type: 'crate',
      name: 'Emergency Supply Crate',
      rescued: false,
    },
    {
      id: 'victim_verbier_1',
      x: -30,
      z: -420,
      y: 0,
      type: 'skier',
      name: 'Buried Snowboarder (Elena)',
      rescued: false,
    },
  ]);

  const lastBeepTime = useRef(0);
  const particlesRef = useRef();
  const particleCount = 1800;

  // Spindrift particle geometry buffer
  const [positions, velocities] = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const vel = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 120;
      pos[i * 3 + 1] = Math.random() * 25;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 120;

      vel[i * 3] = 25 + Math.random() * 35; // Gale crosswind
      vel[i * 3 + 1] = -2 - Math.random() * 4;
      vel[i * 3 + 2] = -15 - Math.random() * 20;
    }
    return [pos, vel];
  }, []);

  // Keyboard toggles: [O] Toggle Blizzard, [X] Toggle Beacon, [W] Wipe Goggles, [G] Dig Rescue
  useEffect(() => {
    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'o') {
        const next = !window.isBlizzardActive;
        window.isBlizzardActive = next;
        setBlizzardActive(next);
        if (window.onTrickLanded) {
          window.onTrickLanded(next ? 'CATEGORY 5 WHITEOUT BLIZZARD! ❄️' : 'BLIZZARD CLEARED ☀️', 500);
        }
      } else if (k === 'x') {
        const next = !window.isBeaconActive;
        window.isBeaconActive = next;
        setBeaconActive(next);
        soundEngine.playBeaconBeep(25);
      } else if (k === 'w') {
        // Wipe goggles
        if (window.goggleFrostLevel > 0.05) {
          window.goggleFrostLevel = 0;
          soundEngine.playGoggleWipe();
        }
      } else if (k === 'g' || k === 'e') {
        // Attempt rescue
        checkDigRescue();
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }
  }, [buriedTargets]);

  const checkDigRescue = () => {
    const playerPos = window.playerCurrentPos;
    if (!playerPos) return;

    setBuriedTargets((prev) =>
      prev.map((target) => {
        if (!target.rescued) {
          const dist = Math.hypot(target.x - playerPos.x, target.z - playerPos.z);
          if (dist < 4.5) {
            soundEngine.playStomp(1.5);
            soundEngine.playHighFive();
            soundEngine.triggerHaptic('heavy', 350);
            if (typeof window !== 'undefined') {
              const pts = target.type === 'skier' ? 3000 : 1800;
              window.totalScore = (window.totalScore || 0) + pts;
              if (window.onTrickLanded) {
                window.onTrickLanded(
                  target.type === 'skier' ? 'RESCUED BURIED RIDER! 🐕‍🦺' : 'AVALANCHE CACHE UNLOCKED! 💎',
                  pts
                );
              }
            }
            return { ...target, rescued: true };
          }
        }
        return target;
      })
    );
  };

  useFrame((state, delta) => {
    if (!active) return;
    const dt = Math.min(delta, 0.1);
    const playerPos = window.playerCurrentPos || { x: 0, y: 0, z: 0 };
    const playerYaw = (window.playerCurrentRotY || 0);

    // Dynamic blizzard intensity ramping
    if (window.isBlizzardActive) {
      window.blizzardIntensity = Math.min(1.0, window.blizzardIntensity + dt * 0.15);
      // Goggle frost buildup
      window.goggleFrostLevel = Math.min(0.92, (window.goggleFrostLevel || 0) + dt * 0.04);
    } else {
      window.blizzardIntensity = Math.max(0, window.blizzardIntensity - dt * 0.25);
      window.goggleFrostLevel = Math.max(0, (window.goggleFrostLevel || 0) - dt * 0.08);
    }

    soundEngine.updateBlizzardAudio(window.isBlizzardActive, window.blizzardIntensity);

    // Update horizontal spindrift particle sheet around player
    if (particlesRef.current && particlesRef.current.geometry.attributes.position) {
      const pArr = particlesRef.current.geometry.attributes.position.array;
      const intensity = window.blizzardIntensity;

      if (intensity > 0.01) {
        for (let i = 0; i < particleCount; i++) {
          pArr[i * 3] += velocities[i * 3] * dt * (1 + intensity * 1.5);
          pArr[i * 3 + 1] += velocities[i * 3 + 1] * dt * (1 + intensity * 0.5);
          pArr[i * 3 + 2] += velocities[i * 3 + 2] * dt * (1 + intensity * 1.5);

          // Wrap around player
          if (Math.abs(pArr[i * 3] - playerPos.x) > 60) {
            pArr[i * 3] = playerPos.x - 55 + (Math.random() - 0.5) * 10;
          }
          if (pArr[i * 3 + 1] < playerPos.y - 2) {
            pArr[i * 3 + 1] = playerPos.y + 18 + Math.random() * 8;
          }
          if (Math.abs(pArr[i * 3 + 2] - playerPos.z) > 60) {
            pArr[i * 3 + 2] = playerPos.z + 55 + (Math.random() - 0.5) * 10;
          }
        }
        particlesRef.current.geometry.attributes.position.needsUpdate = true;
      }
    }

    // BCA Digital Transceiver Beacon Vector Math
    if (window.isBeaconActive) {
      let nearestDist = 999;
      let nearestTarget = null;

      buriedTargets.forEach((target) => {
        if (!target.rescued) {
          const d = Math.hypot(target.x - playerPos.x, target.z - playerPos.z);
          if (d < nearestDist) {
            nearestDist = d;
            nearestTarget = target;
          }
        }
      });

      window.nearestVictimDist = Math.round(nearestDist * 10) / 10;

      if (nearestTarget) {
        const dx = nearestTarget.x - playerPos.x;
        const dz = nearestTarget.z - playerPos.z;
        const targetAngle = Math.atan2(dx, dz);
        let angleDiff = targetAngle - playerYaw;

        // Normalize to -PI to PI
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

        if (angleDiff < -0.3) {
          window.beaconArrowDirection = -1; // Left
        } else if (angleDiff > 0.3) {
          window.beaconArrowDirection = 1; // Right
        } else {
          window.beaconArrowDirection = 0; // Center
        }

        // Acoustic Pulse chirps
        const now = state.clock.getElapsedTime();
        const beepInterval = Math.max(0.18, Math.min(1.5, nearestDist * 0.035));
        if (now - lastBeepTime.current >= beepInterval) {
          lastBeepTime.current = now;
          soundEngine.playBeaconBeep(nearestDist);
        }
      }
    }
  });

  return (
    <group>
      {/* 3D Spindrift Blizzard Particles */}
      <points ref={particlesRef} visible={blizzardActive || window.blizzardIntensity > 0.01}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={particleCount}
            array={positions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.22}
          color="#ffffff"
          transparent
          opacity={Math.min(0.85, 0.2 + window.blizzardIntensity * 0.65)}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Buried Avalanche Targets (Transceiver Markers in Snow) */}
      {buriedTargets.map((target) => {
        const y = getTerrainHeight(target.x, target.z);
        return (
          <group key={target.id} position={[target.x, y, target.z]}>
            {!target.rescued ? (
              // Snow Mound with Transceiver Red LED Blinking
              <group>
                <mesh position={[0, 0.3, 0]}>
                  <sphereGeometry args={[1.2, 8, 8]} />
                  <meshStandardMaterial color="#f0f5fa" roughness={0.9} />
                </mesh>
                {/* Embedded Transceiver Antenna Tip */}
                <mesh position={[0, 0.8, 0]}>
                  <cylinderGeometry args={[0.04, 0.04, 0.9, 6]} />
                  <meshStandardMaterial color="#ff4444" emissive="#ff0000" emissiveIntensity={1.2} />
                </mesh>
                {/* Ski pole poking out */}
                <mesh position={[0.4, 0.7, 0.2]} rotation={[0.4, 0.2, 0.3]}>
                  <cylinderGeometry args={[0.03, 0.03, 1.6, 6]} />
                  <meshStandardMaterial color="#ffaa00" metalness={0.8} />
                </mesh>
              </group>
            ) : (
              // Rescued Skier / Open Crate
              <group>
                <mesh position={[0, 0.5, 0]}>
                  <boxGeometry args={[1.4, 0.8, 1.4]} />
                  <meshStandardMaterial color="#22cc55" roughness={0.4} />
                </mesh>
                <pointLight color="#22cc55" intensity={2} distance={8} />
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
}

// 2D Overlay for Goggle Frost, Manual Squeegee Wipe & BCA Transceiver HUD
export function BlizzardBeaconHUD() {
  const [frostLevel, setFrostLevel] = useState(0);
  const [isBeacon, setIsBeacon] = useState(false);
  const [dist, setDist] = useState(999);
  const [arrowDir, setArrowDir] = useState(0);
  const [isBlizzard, setIsBlizzard] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window === 'undefined') return;
      setFrostLevel(window.goggleFrostLevel || 0);
      setIsBeacon(Boolean(window.isBeaconActive));
      setDist(window.nearestVictimDist || 999);
      setArrowDir(window.beaconArrowDirection || 0);
      setIsBlizzard(Boolean(window.isBlizzardActive));
    }, 100);
    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.hudWrapper} pointerEvents="box-none">
      {/* 1. GOGGLE FROST VIGNETTE OVERLAY */}
      {frostLevel > 0.02 && (
        <View
          style={[
            styles.frostOverlay,
            {
              opacity: frostLevel,
              borderColor: 'rgba(230, 245, 255, 0.85)',
              borderWidth: 15 + frostLevel * 45,
            },
          ]}
          pointerEvents="none"
        >
          {frostLevel > 0.4 && (
            <View style={styles.wipePrompt}>
              <Text style={styles.wipeKey}>[W]</Text>
              <Text style={styles.wipeText}>SQUEEGEE GOGGLES ({Math.round(frostLevel * 100)}% FROST)</Text>
            </View>
          )}
        </View>
      )}

      {/* 2. BCA DIGITAL AVALANCHE TRANSCEIVER HUD */}
      {isBeacon && (
        <View style={styles.beaconContainer}>
          <View style={styles.beaconDevice}>
            <View style={styles.beaconHeader}>
              <Text style={styles.beaconBrand}>BCA TRACKER 4</Text>
              <View style={styles.searchBadge}>
                <Text style={styles.searchBadgeText}>SEARCH 457 kHz</Text>
              </View>
            </View>

            {/* Directional 3-Antenna LED Arrows */}
            <View style={styles.arrowRow}>
              <View
                style={[
                  styles.arrowBox,
                  arrowDir === -1 && styles.arrowActive,
                ]}
              >
                <Text style={[styles.arrowIcon, arrowDir === -1 && styles.arrowIconActive]}>
                  ◀
                </Text>
              </View>
              <View
                style={[
                  styles.arrowBox,
                  arrowDir === 0 && styles.arrowActive,
                ]}
              >
                <Text style={[styles.arrowIcon, arrowDir === 0 && styles.arrowIconActive]}>
                  ▲
                </Text>
              </View>
              <View
                style={[
                  styles.arrowBox,
                  arrowDir === 1 && styles.arrowActive,
                ]}
              >
                <Text style={[styles.arrowIcon, arrowDir === 1 && styles.arrowIconActive]}>
                  ▶
                </Text>
              </View>
            </View>

            {/* Distance LCD Display */}
            <View style={styles.distanceDisplay}>
              <Text style={styles.distNumber}>
                {dist < 999 ? dist.toFixed(1) : '--.-'}
              </Text>
              <Text style={styles.distUnit}>METERS</Text>
            </View>

            {/* Proximity Rescue Alert */}
            {dist < 4.5 && (
              <View style={styles.digAlert}>
                <Text style={styles.digText}>PROXIMITY BURIAL DETECTED!</Text>
                <Text style={styles.digAction}>PRESS [G] OR [E] TO DIG RESCUE</Text>
              </View>
            )}

            <View style={styles.beaconFooter}>
              <Text style={styles.footerHint}>[X] Stow Beacon • [O] Toggle Storm</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hudWrapper: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 950,
  },
  frostOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(215, 238, 255, 0.15)',
  },
  wipePrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(10, 20, 30, 0.85)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#70c5ff',
  },
  wipeKey: {
    color: '#000',
    backgroundColor: '#70c5ff',
    fontWeight: '900',
    fontSize: 13,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 8,
  },
  wipeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  beaconContainer: {
    position: 'absolute',
    top: 70,
    left: 20,
    zIndex: 960,
  },
  beaconDevice: {
    width: 220,
    backgroundColor: '#1a1d24',
    borderRadius: 14,
    borderWidth: 3,
    borderColor: '#ff6600',
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
  },
  beaconHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  beaconBrand: {
    color: '#ff6600',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  searchBadge: {
    backgroundColor: '#ff2200',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  searchBadgeText: {
    color: '#ffffff',
    fontSize: 8,
    fontWeight: '900',
  },
  arrowRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 6,
  },
  arrowBox: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#262a33',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3a404d',
  },
  arrowActive: {
    backgroundColor: '#ff2200',
    borderColor: '#ffdd00',
    shadowColor: '#ff2200',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
  },
  arrowIcon: {
    color: '#555f70',
    fontSize: 20,
    fontWeight: '900',
  },
  arrowIconActive: {
    color: '#ffffff',
  },
  distanceDisplay: {
    backgroundColor: '#0c0e12',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    marginVertical: 6,
    borderWidth: 1,
    borderColor: '#262a33',
  },
  distNumber: {
    color: '#ff3300',
    fontSize: 32,
    fontWeight: '900',
    fontFamily: 'monospace',
  },
  distUnit: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },
  digAlert: {
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    borderRadius: 6,
    padding: 6,
    alignItems: 'center',
    marginVertical: 4,
    borderWidth: 1,
    borderColor: '#ffdd00',
  },
  digText: {
    color: '#ffdd00',
    fontSize: 10,
    fontWeight: '900',
  },
  digAction: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
    marginTop: 2,
  },
  beaconFooter: {
    alignItems: 'center',
    marginTop: 4,
  },
  footerHint: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 8,
    fontWeight: '600',
  },
});
