// PistenBully Heavy Snowcat Groomer ("Grand Theft Snowcat")
// Procedural 3D PistenBully 600 with twin caterpillar tracks, 12-way hydraulic plow blade,
// rear corduroy snow tiller, amber warning beacons, roadblock ramming, vehicle hijacking,
// and 3D corduroy groomed track generation granting +40% speed boost.

import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as THREE from 'three';
import { getTerrainHeight, getTerrainNormal } from './Terrain';
import { soundEngine } from './SoundEngine';

// Global shared state for corduroy tracks and player mounting
if (typeof window !== 'undefined') {
  window.playerRidingSnowcat = false;
  window.mountedSnowcatPos = null;
  window.mountedSnowcatRot = 0;
  window.corduroyTracks = window.corduroyTracks || [];
  window.snowcatMetersGroomed = window.snowcatMetersGroomed || 0;
}

export function SnowcatGroomer({ active = true }) {
  const [snowcats, setSnowcats] = useState(() => [
    {
      id: 'pistenbully_resort_1',
      x: 12,
      z: 480,
      y: 0,
      speed: 0,
      rotY: Math.PI,
      isMounted: false,
      isPlowing: true,
      beaconPhase: 0,
      tillerAngle: 0,
      lastDropPos: { x: 12, z: 480 },
    },
    {
      id: 'pistenbully_resort_2',
      x: -24,
      z: 140,
      y: 0,
      speed: 0,
      rotY: Math.PI,
      isMounted: false,
      isPlowing: true,
      beaconPhase: Math.PI * 0.5,
      tillerAngle: 0,
      lastDropPos: { x: -24, z: 140 },
    },
  ]);

  const [corduroySegments, setCorduroySegments] = useState([]);
  const keysPressed = useRef({});
  const snowcatGroupRefs = useRef({});

  // Input listeners for vehicle hijack / steering
  useEffect(() => {
    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      keysPressed.current[k] = true;
      if (k === 'e') {
        toggleSnowcatHijack();
      }
    };
    const onKeyUp = (e) => {
      keysPressed.current[k] = false;
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      };
    }
  }, [snowcats]);

  const toggleSnowcatHijack = () => {
    if (typeof window === 'undefined') return;
    const playerPos = window.playerCurrentPos;

    // If currently mounted, dismount
    if (window.playerRidingSnowcat) {
      window.playerRidingSnowcat = false;
      window.mountedSnowcatPos = null;
      soundEngine.updateSnowcatDieselAudio(0, false, false);
      soundEngine.playSnowmobileMount();
      setSnowcats((prev) =>
        prev.map((c) => (c.isMounted ? { ...c, isMounted: false, speed: 0 } : c))
      );
      return;
    }

    if (!playerPos) return;

    // Check distance to nearby snowcats
    setSnowcats((prev) => {
      let mountedAny = false;
      const updated = prev.map((cat) => {
        const dist = Math.hypot(cat.x - playerPos.x, cat.z - playerPos.z);
        if (!mountedAny && dist < 6.5) {
          mountedAny = true;
          window.playerRidingSnowcat = true;
          window.mountedSnowcatPos = { x: cat.x, y: cat.y, z: cat.z };
          window.mountedSnowcatRot = cat.rotY;
          soundEngine.playSnowmobileMount();
          if (window.onTrickLanded) {
            window.onTrickLanded('GRAND THEFT PISTENBULLY! 🚜', 1200);
          }
          return { ...cat, isMounted: true };
        }
        return cat;
      });
      return updated;
    });
  };

  useFrame((_, delta) => {
    if (!active) return;
    const dt = Math.min(delta, 0.1);
    const keys = keysPressed.current;

    setSnowcats((prevCats) =>
      prevCats.map((cat) => {
        let { x, z, rotY, speed, isMounted, beaconPhase, tillerAngle, lastDropPos } = cat;
        beaconPhase = (beaconPhase + dt * 8) % (Math.PI * 2);

        if (isMounted) {
          // Player Driving Controls
          const turnLeft = keys['a'] || keys['arrowleft'];
          const turnRight = keys['d'] || keys['arrowright'];
          const accel = keys['w'] || keys['arrowup'];
          const brake = keys['s'] || keys['arrowdown'];

          // Heavy caterpillar differential steering
          if (turnLeft) rotY += dt * 1.6;
          if (turnRight) rotY -= dt * 1.6;

          // Heavy diesel acceleration
          if (accel) {
            speed = Math.min(speed + dt * 18, 42); // 42 km/h top speed
          } else if (brake) {
            speed = Math.max(speed - dt * 26, -14); // Reverse
          } else {
            // High track friction coast down
            speed = Math.sign(speed) * Math.max(0, Math.abs(speed) - dt * 22);
          }

          // Move caterpillar chassis
          const moveSpeed = speed / 3.6; // m/s
          x += Math.sin(rotY) * moveSpeed * dt;
          z += Math.cos(rotY) * moveSpeed * dt;
          const y = getTerrainHeight(x, z);

          // Update tiller spinning animation
          tillerAngle += (speed / 10) * dt * 25;

          // Sync with player position and sound
          window.mountedSnowcatPos = { x, y, z };
          window.mountedSnowcatRot = rotY;
          window.playerCurrentPos = window.playerCurrentPos || {};
          window.playerCurrentPos.x = x;
          window.playerCurrentPos.y = y;
          window.playerCurrentPos.z = z;

          soundEngine.updateSnowcatDieselAudio(Math.abs(speed), true, true);

          // Ram roadblocks and obstacles
          if (window.roadblocks && window.roadblocks.length > 0 && Math.abs(speed) > 15) {
            window.roadblocks.forEach((rb) => {
              if (!rb.destroyed) {
                const distRb = Math.hypot(rb.x - x, rb.z - z);
                if (distRb < 5.0) {
                  rb.destroyed = true;
                  soundEngine.playSmackdownHit();
                  soundEngine.triggerHaptic('heavy', 300);
                  if (typeof window !== 'undefined') {
                    window.totalScore = (window.totalScore || 0) + 1500;
                    if (window.onTrickLanded) {
                      window.onTrickLanded('BULLY CRUSH! 🚜💥', 1500);
                    }
                  }
                }
              }
            });
          }

          // Generate 3D Corduroy Groomed Tracks behind the rear tiller
          const dropDist = Math.hypot(x - lastDropPos.x, z - lastDropPos.z);
          if (dropDist >= 2.2 && Math.abs(speed) > 2) {
            lastDropPos = { x, z };
            window.snowcatMetersGroomed += Math.round(dropDist);

            // Tiller position is 3.8m behind snowcat chassis
            const tillerX = x - Math.sin(rotY) * 3.8;
            const tillerZ = z - Math.cos(rotY) * 3.8;
            const tillerY = getTerrainHeight(tillerX, tillerZ) + 0.08;

            const newTrack = {
              id: 'corduroy_' + Date.now() + '_' + Math.random().toString().slice(2, 6),
              x: tillerX,
              y: tillerY,
              z: tillerZ,
              rotY,
              width: 5.4,
              length: 2.6,
            };

            // Maintain rolling ring buffer
            if (!window.corduroyTracks) window.corduroyTracks = [];
            window.corduroyTracks.push(newTrack);
            if (window.corduroyTracks.length > 180) {
              window.corduroyTracks.shift();
            }

            setCorduroySegments((prev) => {
              const next = [...prev, newTrack];
              if (next.length > 180) next.shift();
              return next;
            });
          }

          return { ...cat, x, z, y, rotY, speed, beaconPhase, tillerAngle, lastDropPos };
        } else {
          // Autonomous Idle Patrol / Hill Grooming
          const y = getTerrainHeight(x, z);
          tillerAngle += dt * 3;
          return { ...cat, y, beaconPhase, tillerAngle };
        }
      })
    );
  });

  return (
    <group>
      {/* 3D Rendered Corduroy Groomed Track Ribbons */}
      {corduroySegments.map((track) => (
        <group key={track.id} position={[track.x, track.y, track.z]} rotation={[0, track.rotY, 0]}>
          {/* Main groomed snow bed */}
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[track.width, track.length]} />
            <meshStandardMaterial
              color="#d9ebf8"
              roughness={0.25}
              metalness={0.08}
              polygonOffset
              polygonOffsetFactor={-1}
            />
          </mesh>
          {/* Fine corduroy comb teeth ridges */}
          {[-2.0, -1.2, -0.4, 0.4, 1.2, 2.0].map((rx, idx) => (
            <mesh key={idx} position={[rx, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.15, track.length]} />
              <meshStandardMaterial
                color="#8ec5ec"
                roughness={0.15}
                emissive="#94cbed"
                emissiveIntensity={0.2}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* 3D PistenBully 600 Snowcats */}
      {snowcats.map((cat) => (
        <group
          key={cat.id}
          ref={(el) => (snowcatGroupRefs.current[cat.id] = el)}
          position={[cat.x, cat.y, cat.z]}
          rotation={[0, cat.rotY, 0]}
        >
          {/* Main Red Chassis Body */}
          <mesh position={[0, 1.3, 0]}>
            <boxGeometry args={[2.8, 1.5, 3.8]} />
            <meshStandardMaterial color="#c01525" roughness={0.3} metalness={0.4} />
          </mesh>

          {/* Panoramic Cabin Cockpit */}
          <mesh position={[0, 2.3, 0.4]}>
            <boxGeometry args={[2.4, 1.1, 2.0]} />
            <meshStandardMaterial
              color="#1a2530"
              roughness={0.1}
              metalness={0.8}
              transparent
              opacity={0.85}
            />
          </mesh>

          {/* Cabin Sunshade Visor & Rollcage */}
          <mesh position={[0, 2.9, 0.5]}>
            <boxGeometry args={[2.6, 0.12, 2.2]} />
            <meshStandardMaterial color="#222222" roughness={0.5} />
          </mesh>

          {/* High-Mounted Dual Exhaust Stacks */}
          <mesh position={[-1.1, 2.4, -1.4]}>
            <cylinderGeometry args={[0.1, 0.1, 1.8, 8]} />
            <meshStandardMaterial color="#333333" metalness={0.9} />
          </mesh>
          <mesh position={[1.1, 2.4, -1.4]}>
            <cylinderGeometry args={[0.1, 0.1, 1.8, 8]} />
            <meshStandardMaterial color="#333333" metalness={0.9} />
          </mesh>

          {/* Left Caterpillar Tank Tread */}
          <group position={[-1.75, 0.55, 0]}>
            <mesh>
              <boxGeometry args={[0.7, 1.0, 4.4]} />
              <meshStandardMaterial color="#1b1c1e" roughness={0.8} />
            </mesh>
            {[-1.6, -0.8, 0, 0.8, 1.6].map((wz, idx) => (
              <mesh key={idx} position={[0, 0, wz]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.38, 0.38, 0.74, 12]} />
                <meshStandardMaterial color="#a01420" metalness={0.5} />
              </mesh>
            ))}
          </group>

          {/* Right Caterpillar Tank Tread */}
          <group position={[1.75, 0.55, 0]}>
            <mesh>
              <boxGeometry args={[0.7, 1.0, 4.4]} />
              <meshStandardMaterial color="#1b1c1e" roughness={0.8} />
            </mesh>
            {[-1.6, -0.8, 0, 0.8, 1.6].map((wz, idx) => (
              <mesh key={idx} position={[0, 0, wz]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.38, 0.38, 0.74, 12]} />
                <meshStandardMaterial color="#a01420" metalness={0.5} />
              </mesh>
            ))}
          </group>

          {/* Front 12-Way Hydraulic Snow Plow Blade */}
          <group position={[0, 0.8, 2.7]}>
            <mesh position={[-1.0, 0.2, -0.4]}>
              <boxGeometry args={[0.18, 0.25, 0.9]} />
              <meshStandardMaterial color="#444444" metalness={0.8} />
            </mesh>
            <mesh position={[1.0, 0.2, -0.4]}>
              <boxGeometry args={[0.18, 0.25, 0.9]} />
              <meshStandardMaterial color="#444444" metalness={0.8} />
            </mesh>
            <mesh position={[0, 0.2, 0.1]}>
              <boxGeometry args={[4.8, 1.1, 0.22]} />
              <meshStandardMaterial color="#e5e5e5" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.7, 0.12]}>
              <boxGeometry args={[4.8, 0.15, 0.23]} />
              <meshStandardMaterial
                color="#f0c000"
                emissive="#e6b800"
                emissiveIntensity={0.3}
              />
            </mesh>
            <mesh position={[-2.45, 0.2, -0.2]} rotation={[0, 0.45, 0]}>
              <boxGeometry args={[0.6, 1.1, 0.18]} />
              <meshStandardMaterial color="#dcdcdc" metalness={0.9} />
            </mesh>
            <mesh position={[2.45, 0.2, -0.2]} rotation={[0, -0.45, 0]}>
              <boxGeometry args={[0.6, 1.1, 0.18]} />
              <meshStandardMaterial color="#dcdcdc" metalness={0.9} />
            </mesh>
          </group>

          {/* Rear Corduroy Finisher Snow Tiller */}
          <group position={[0, 0.5, -2.8]}>
            <mesh position={[-1.2, 0.3, 0.5]}>
              <boxGeometry args={[0.16, 0.2, 1.1]} />
              <meshStandardMaterial color="#555555" metalness={0.7} />
            </mesh>
            <mesh position={[1.2, 0.3, 0.5]}>
              <boxGeometry args={[0.16, 0.2, 1.1]} />
              <meshStandardMaterial color="#555555" metalness={0.7} />
            </mesh>
            <mesh position={[0, 0.1, 0]} rotation={[cat.tillerAngle, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.3, 0.3, 5.0, 12]} />
              <meshStandardMaterial color="#e0a000" roughness={0.4} />
            </mesh>
            <mesh position={[0, -0.15, -0.55]} rotation={[-0.35, 0, 0]}>
              <boxGeometry args={[5.2, 0.12, 0.9]} />
              <meshStandardMaterial color="#f5c010" roughness={0.6} />
            </mesh>
          </group>

          {/* Dual Roof Rotating Amber Warning Beacons */}
          <group position={[-0.8, 3.1, 0.4]}>
            <mesh>
              <cylinderGeometry args={[0.16, 0.16, 0.22, 12]} />
              <meshStandardMaterial
                color="#ff8c00"
                emissive="#ff9900"
                emissiveIntensity={0.8 + Math.sin(cat.beaconPhase) * 0.7}
              />
            </mesh>
            <pointLight color="#ff8800" intensity={1.5} distance={15} />
          </group>
          <group position={[0.8, 3.1, 0.4]}>
            <mesh>
              <cylinderGeometry args={[0.16, 0.16, 0.22, 12]} />
              <meshStandardMaterial
                color="#ff8c00"
                emissive="#ff9900"
                emissiveIntensity={0.8 + Math.cos(cat.beaconPhase) * 0.7}
              />
            </mesh>
            <pointLight color="#ff8800" intensity={1.5} distance={15} />
          </group>

          {/* Headlights */}
          <group position={[0, 1.7, 1.95]}>
            <mesh position={[-0.9, 0, 0]}>
              <boxGeometry args={[0.35, 0.25, 0.1]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1.5} />
            </mesh>
            <mesh position={[0.9, 0, 0]}>
              <boxGeometry args={[0.35, 0.25, 0.1]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1.5} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

// 2D Overlay HUD Component for Snowcat Cockpit / Hijack Prompt
export function SnowcatHUD() {
  const [isMounted, setIsMounted] = useState(false);
  const [metersGroomed, setMetersGroomed] = useState(0);
  const [showHijackPrompt, setShowHijackPrompt] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window === 'undefined') return;
      const mounted = Boolean(window.playerRidingSnowcat);
      setIsMounted(mounted);
      setMetersGroomed(window.snowcatMetersGroomed || 0);

      const playerPos = window.playerCurrentPos;
      if (!mounted && playerPos) {
        const canHijack =
          (Math.hypot(12 - playerPos.x, 480 - playerPos.z) < 7.0) ||
          (Math.hypot(-24 - playerPos.x, 140 - playerPos.z) < 7.0);
        setShowHijackPrompt(canHijack);
      } else {
        setShowHijackPrompt(false);
      }
    }, 100);
    return () => clearInterval(interval);
  }, []);

  if (!isMounted && !showHijackPrompt) return null;

  if (showHijackPrompt && !isMounted) {
    return (
      <View style={styles.promptContainer}>
        <View style={styles.promptBadge}>
          <Text style={styles.promptKey}>[E]</Text>
          <Text style={styles.promptText}>HIJACK PISTENBULLY 600 GROOMER</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.hudContainer}>
      <View style={styles.cockpitPanel}>
        <View style={styles.headerRow}>
          <Text style={styles.brandTitle}>PISTENBULLY 600 POLAR</Text>
          <View style={styles.liveIndicator}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>GROOMING ACTIVE</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>CORDUROY LAID</Text>
            <Text style={styles.statValue}>{metersGroomed}m</Text>
            <Text style={styles.statSub}>+40% SPEED CARVE ZONE</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>PLOW BLADE</Text>
            <Text style={styles.statValue}>12-WAY HYD</Text>
            <Text style={styles.statSub}>RAMS TIMBER ROADBLOCKS</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>STEERING</Text>
            <Text style={styles.statValue}>W / A / S / D</Text>
            <Text style={styles.statSub}>DUAL TANK TREADS</Text>
          </View>
        </View>

        <View style={styles.bottomRow}>
          <Text style={styles.hintText}>Lay corduroy for snowboarders! Press [E] to Dismount</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  promptContainer: {
    position: 'absolute',
    bottom: 120,
    alignSelf: 'center',
    zIndex: 999,
  },
  promptBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(192, 21, 37, 0.95)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#ffdd00',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
  },
  promptKey: {
    color: '#000',
    backgroundColor: '#ffdd00',
    fontSize: 14,
    fontWeight: '900',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    marginRight: 10,
  },
  promptText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
  },
  hudContainer: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    zIndex: 999,
  },
  cockpitPanel: {
    backgroundColor: 'rgba(18, 20, 26, 0.92)',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(192, 21, 37, 0.8)',
    minWidth: 420,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    paddingBottom: 6,
  },
  brandTitle: {
    color: '#ff4d4d',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00ff66',
    marginRight: 6,
  },
  liveText: {
    color: '#00ff66',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  statLabel: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  statValue: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 2,
  },
  statSub: {
    color: '#ffbb00',
    fontSize: 8,
    fontWeight: '700',
  },
  bottomRow: {
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: 6,
  },
  hintText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 10,
    fontWeight: '600',
  },
});
