// Alpine Sailplane Aerotow & Silent Ridge Soaring System
// Procedural Schleicher ASK 21 glider, aerotow launch behind helicopter/snowcat,
// 34:1 aerodynamic glide physics, ridge lift thermals, and acoustic variometer audio.

import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { View, Text, StyleSheet } from 'react-native';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isPilotingGlider = false;
  window.gliderAirspeed = 0;
  window.gliderAltitude = 0;
  window.gliderClimbRate = 0;
}

export function AlpineGlider({ active = true }) {
  const [glider, setGlider] = useState({
    x: 0,
    y: 110,
    z: 800,
    vx: 0,
    vy: 0,
    vz: 0,
    pitch: 0,
    roll: 0,
    yaw: Math.PI,
    isMounted: false,
    isTowed: false,
    spoilersDeployed: false,
  });

  const keysPressed = useRef({});

  useEffect(() => {
    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      keysPressed.current[k] = true;
      if (k === 'g') {
        toggleGliderBoard();
      } else if (k === ' ' && glider.isMounted) {
        toggleTowRelease();
      }
    };
    const onKeyUp = (e) => {
      keysPressed.current[e.key.toLowerCase()] = false;
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      };
    }
  }, [glider]);

  const toggleGliderBoard = () => {
    const p = window.playerCurrentPos;
    if (glider.isMounted) {
      // Dismount / drop on snowboard
      window.isPilotingGlider = false;
      soundEngine.updateGliderAudio(0, 0, false);
      soundEngine.playPop();
      if (window.onTrickLanded) {
        window.onTrickLanded('HIGH-RIDGE GLIDER DROP! 🏂⚡', 1500);
      }
      setGlider((prev) => ({ ...prev, isMounted: false, isTowed: false }));
      return;
    }

    if (!p) return;
    const dist = Math.hypot(glider.x - p.x, glider.z - p.z);
    if (dist < 8.0) {
      window.isPilotingGlider = true;
      soundEngine.playSnowmobileMount();
      if (window.onTrickLanded) {
        window.onTrickLanded('SCHLEICHER ASK 21 COCKPIT READY! 🪂', 1000);
      }
      setGlider((prev) => ({ ...prev, isMounted: true }));
    }
  };

  const toggleTowRelease = () => {
    setGlider((prev) => {
      if (prev.isTowed) {
        soundEngine.playPop();
        if (window.onTrickLanded) {
          window.onTrickLanded('TOWLINE RELEASED! SILENT SOARING 🕊️', 800);
        }
        return { ...prev, isTowed: false };
      } else {
        soundEngine.playSnowmobileMount();
        return { ...prev, isTowed: true };
      }
    });
  };

  useFrame((_, delta) => {
    if (!active) return;
    const dt = Math.min(delta, 0.1);
    const keys = keysPressed.current;

    setGlider((prev) => {
      let { x, y, z, vx, vy, vz, pitch, roll, yaw, isMounted, isTowed, spoilersDeployed } = prev;
      const groundY = getTerrainHeight(x, z);

      if (isMounted) {
        const pitchUp = keys['s'] || keys['arrowdown'];
        const pitchDown = keys['w'] || keys['arrowup'];
        const bankLeft = keys['a'] || keys['arrowleft'];
        const bankRight = keys['d'] || keys['arrowright'];
        const spoilers = keys['b'];

        spoilersDeployed = Boolean(spoilers);

        // Cyclic Controls
        if (pitchUp) pitch = THREE.MathUtils.lerp(pitch, -0.25, dt * 3.5);
        else if (pitchDown) pitch = THREE.MathUtils.lerp(pitch, 0.35, dt * 3.5);
        else pitch = THREE.MathUtils.lerp(pitch, 0.05, dt * 2.0); // Natural slight glide dive

        if (bankLeft) {
          roll = THREE.MathUtils.lerp(roll, -0.4, dt * 4);
          yaw += dt * 1.2;
        } else if (bankRight) {
          roll = THREE.MathUtils.lerp(roll, 0.4, dt * 4);
          yaw -= dt * 1.2;
        } else {
          roll = THREE.MathUtils.lerp(roll, 0, dt * 3);
        }

        const forwardX = Math.sin(yaw);
        const forwardZ = Math.cos(yaw);

        if (isTowed) {
          // Aerotow climb behind helicopter/snowcat
          vx = forwardX * 28;
          vz = forwardZ * 28;
          vy = 12; // Steady climb
        } else {
          // Pure 34:1 Glider Aerodynamics
          const speed = Math.hypot(vx, vz);
          const targetSpeed = 24 + pitch * 35 - (spoilersDeployed ? 12 : 0);

          vx = THREE.MathUtils.lerp(vx, forwardX * targetSpeed, dt * 2.0);
          vz = THREE.MathUtils.lerp(vz, forwardZ * targetSpeed, dt * 2.0);

          // Sink rate & Ridge Lift
          let naturalSink = -0.7 - (spoilersDeployed ? 2.5 : 0); // -0.7 m/s sink

          // Windward cliff updraft check (Ridge lift)
          if (groundY > y - 40 && speed > 15) {
            naturalSink += 4.5; // +3.8 m/s climb in mountain thermals!
          }

          vy = THREE.MathUtils.lerp(vy, naturalSink, dt * 2.5);
        }

        x += vx * dt;
        y += vy * dt;
        z += vz * dt;

        // Ground landing
        if (y < groundY + 1.2) {
          y = groundY + 1.2;
          vy = Math.max(0, vy);
          vx *= 0.94;
          vz *= 0.94;
        }

        const airspeed = Math.hypot(vx, vz) * 3.6;
        const climbRate = Math.round(vy * 10) / 10;

        window.gliderAirspeed = Math.round(airspeed);
        window.gliderAltitude = Math.round(y - groundY);
        window.gliderClimbRate = climbRate;

        // Sync player position for camera
        window.playerCurrentPos = window.playerCurrentPos || {};
        window.playerCurrentPos.x = x;
        window.playerCurrentPos.y = y;
        window.playerCurrentPos.z = z;
        window.playerCurrentRotY = yaw;

        soundEngine.updateGliderAudio(airspeed, climbRate, true);

        return { ...prev, x, y, z, vx, vy, vz, pitch, roll, yaw, isMounted, isTowed, spoilersDeployed };
      } else {
        y = groundY + 1.2;
        return { ...prev, y };
      }
    });
  });

  return (
    <group position={[glider.x, glider.y, glider.z]} rotation={[glider.pitch, glider.yaw, glider.roll]}>
      {/* SCHLEICHER ASK 21 High-Performance Sailplane Model */}
      {/* Sleek Streamlined Fuselage */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.35, 0.55, 7.5, 12]} rotation={[Math.PI / 2, 0, 0]} />
        <meshStandardMaterial color="#f8f9fa" roughness={0.15} metalness={0.1} />
      </mesh>

      {/* Tandem Canopy Cockpit Bubble */}
      <mesh position={[0, 0.35, 1.4]}>
        <cylinderGeometry args={[0.28, 0.4, 2.8, 10]} rotation={[Math.PI / 2, 0, 0]} />
        <meshStandardMaterial
          color="#0d233a"
          roughness={0.05}
          metalness={0.9}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* 17-Meter High-Aspect-Ratio Wings */}
      <mesh position={[0, 0.1, 0.6]}>
        <boxGeometry args={[17.0, 0.08, 1.2]} />
        <meshStandardMaterial color="#ffffff" roughness={0.2} />
      </mesh>
      {/* High-Visibility Red Wingtips */}
      <mesh position={[-8.3, 0.1, 0.6]}>
        <boxGeometry args={[0.5, 0.09, 1.2]} />
        <meshStandardMaterial color="#e53935" />
      </mesh>
      <mesh position={[8.3, 0.1, 0.6]}>
        <boxGeometry args={[0.5, 0.09, 1.2]} />
        <meshStandardMaterial color="#e53935" />
      </mesh>

      {/* T-Tail Horizontal Stabilizer */}
      <group position={[0, 1.2, -3.4]}>
        <mesh>
          <boxGeometry args={[3.2, 0.06, 0.6]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0, -0.6, 0]}>
          <boxGeometry args={[0.08, 1.2, 0.7]} />
          <meshStandardMaterial color="#e53935" />
        </mesh>
      </group>

      {/* Center Landing Monowheel */}
      <mesh position={[0, -0.45, 0.6]}>
        <cylinderGeometry args={[0.2, 0.2, 0.15, 12]} rotation={[0, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#222222" roughness={0.8} />
      </mesh>
    </group>
  );
}

// 2D Overlay HUD for Glider Avionics & Acoustic Variometer Rate
export function GliderCockpitHUD() {
  const [isMounted, setIsMounted] = useState(false);
  const [airspeed, setAirspeed] = useState(0);
  const [alt, setAlt] = useState(0);
  const [climb, setClimb] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window === 'undefined') return;
      setIsMounted(Boolean(window.isPilotingGlider));
      setAirspeed(window.gliderAirspeed || 0);
      setAlt(window.gliderAltitude || 0);
      setClimb(window.gliderClimbRate || 0);
    }, 100);
    return () => clearInterval(interval);
  }, []);

  if (!isMounted) return null;

  return (
    <View style={styles.hudWrapper} pointerEvents="box-none">
      <View style={styles.avionicsBox}>
        <View style={styles.header}>
          <Text style={styles.title}>SCHLEICHER ASK 21 SAILPLANE</Text>
          <View style={styles.soarBadge}>
            <Text style={styles.soarText}>34:1 GLIDE RATIO</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{airspeed}</Text>
            <Text style={styles.statLbl}>KM/H AIRSPEED</Text>
          </View>
          <View style={styles.stat}>
            <Text style={[styles.statVal, climb > 0 && { color: '#00e676' }, climb < 0 && { color: '#ff5252' }]}>
              {climb > 0 ? `+${climb}` : climb} m/s
            </Text>
            <Text style={styles.statLbl}>VARIOMETER LIFT</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{alt}m</Text>
            <Text style={styles.statLbl}>AGL ALTITUDE</Text>
          </View>
        </View>

        <Text style={styles.hint}>
          SPACE: Aerotow Hitch/Release • B: Dive Brakes • G: Jettison Snowboard Drop
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hudWrapper: {
    position: 'absolute',
    top: 30,
    alignSelf: 'center',
    zIndex: 970,
  },
  avionicsBox: {
    backgroundColor: 'rgba(10, 25, 47, 0.92)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 2,
    borderColor: '#64ffda',
    minWidth: 420,
    shadowColor: '#64ffda',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(100, 255, 218, 0.2)',
    paddingBottom: 6,
  },
  title: {
    color: '#64ffda',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  soarBadge: {
    backgroundColor: '#00b4d8',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  soarText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '900',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 8,
  },
  stat: {
    alignItems: 'center',
  },
  statVal: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
    fontFamily: 'monospace',
  },
  statLbl: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 8,
    fontWeight: '700',
    marginTop: 2,
  },
  hint: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 9,
    fontWeight: '600',
    textAlign: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: 6,
  },
});
