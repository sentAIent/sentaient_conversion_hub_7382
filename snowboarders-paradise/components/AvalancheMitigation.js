// High-Alpine Avalanche Mitigation Ops & Pneumatic Avalauncher System
// Hand-thrown dynamite satchel charges ([B]), fuse ballistics, controlled cornice triggers,
// and Base Village nitrogen gas Avalauncher artillery clearing high couloirs.

import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.dynamiteCharges = window.dynamiteCharges || 5;
  window.activeDynamiteList = [];
}

export function AvalancheMitigation({ active = true }) {
  const [dynamites, setDynamites] = useState([]);
  const [avalauncherPos] = useState({ x: 45, z: -860, y: 0 });

  // Keyboard trigger [Shift + B] to throw dynamite satchel (prevent conflict with Quiver [B])
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key.toLowerCase() === 'b' && e.shiftKey) {
        throwDynamiteSatchel();
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }
  }, []);

  const throwDynamiteSatchel = () => {
    if (typeof window === 'undefined') return;
    if ((window.dynamiteCharges || 0) <= 0) return;

    window.dynamiteCharges -= 1;
    const p = window.playerCurrentPos || { x: 0, y: 50, z: 0 };
    const rotY = window.playerCurrentRotY || 0;

    soundEngine.playDynamiteFuse(true);
    soundEngine.triggerHaptic('medium', 120);

    const forwardX = Math.sin(rotY);
    const forwardZ = Math.cos(rotY);

    const newCharge = {
      id: 'dyn_' + Date.now() + '_' + Math.random().toString().slice(2, 6),
      x: p.x,
      y: p.y + 1.2,
      z: p.z,
      vx: forwardX * 22,
      vy: 14,
      vz: forwardZ * 22,
      timer: 2.2, // seconds until detonation
      exploded: false,
    };

    setDynamites((prev) => [...prev, newCharge]);
  };

  useFrame((_, delta) => {
    if (!active) return;
    const dt = Math.min(delta, 0.1);

    setDynamites((prev) => {
      const nextList = [];
      prev.forEach((dyn) => {
        let { x, y, z, vx, vy, vz, timer, exploded } = dyn;
        timer -= dt;

        // Ballistic trajectory
        vy -= 22 * dt; // Gravity
        x += vx * dt;
        y += vy * dt;
        z += vz * dt;

        const groundY = getTerrainHeight(x, z);
        if (y < groundY + 0.3) {
          y = groundY + 0.3;
          vx *= 0.6;
          vz *= 0.6;
          vy = 0;
        }

        // Explode
        if (timer <= 0 && !exploded) {
          exploded = true;
          soundEngine.playAvalancheExplosion();
          soundEngine.triggerHaptic('heavy', 450);

          if (typeof window !== 'undefined') {
            window.totalScore = (window.totalScore || 0) + 2500;
            if (window.onTrickLanded) {
              window.onTrickLanded('💥 CONTROLLED AVALANCHE BLAST! +2,500', 2500);
            }

            // Clear nearby roadblocks or trigger safe slide
            if (window.roadblocks) {
              window.roadblocks.forEach((rb) => {
                if (Math.hypot(rb.x - x, rb.z - z) < 25) {
                  rb.destroyed = true;
                }
              });
            }
          }
          return; // remove
        }

        if (!exploded) {
          nextList.push({ ...dyn, x, y, z, vx, vy, vz, timer, exploded });
        }
      });
      return nextList;
    });
  });

  const launcherY = getTerrainHeight(avalauncherPos.x, avalauncherPos.z);

  return (
    <group>
      {/* 1. DYNAMITE SATCHELS IN FLIGHT */}
      {dynamites.map((dyn) => (
        <group key={dyn.id} position={[dyn.x, dyn.y, dyn.z]}>
          {/* 3 Red Dynamite Sticks bound together */}
          <mesh rotation={[0.4, 0.2, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.5, 8]} />
            <meshStandardMaterial color="#d32f2f" roughness={0.3} />
          </mesh>
          <mesh position={[0.08, 0, 0]} rotation={[0.4, 0.2, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.5, 8]} />
            <meshStandardMaterial color="#d32f2f" roughness={0.3} />
          </mesh>
          {/* Black electrical tape wrap */}
          <mesh position={[0.04, 0, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.15, 8]} />
            <meshStandardMaterial color="#111111" />
          </mesh>
          {/* Sizzling Fuse Spark */}
          <mesh position={[0, 0.35, 0]}>
            <sphereGeometry args={[0.05, 6, 6]} />
            <meshStandardMaterial color="#ffff00" emissive="#ff6600" emissiveIntensity={3.0} />
          </mesh>
          <pointLight color="#ff8800" intensity={1.5} distance={6} />
        </group>
      ))}

      {/* 2. BASE VILLAGE PNEUMATIC AVALAUNCHER CANNON */}
      <group position={[avalauncherPos.x, launcherY, avalauncherPos.z]}>
        {/* Steel Tripod Pedestal Mount */}
        <mesh position={[0, 0.8, 0]}>
          <cylinderGeometry args={[0.25, 0.6, 1.6, 8]} />
          <meshStandardMaterial color="#2d3748" metalness={0.8} />
        </mesh>
        {/* Compressed Nitrogen Reservoir Tank */}
        <mesh position={[-0.5, 0.8, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.22, 0.22, 1.0, 10]} />
          <meshStandardMaterial color="#f6ad55" metalness={0.7} />
        </mesh>
        {/* 10-Foot Long Launch Barrel pointing up to couloirs */}
        <group position={[0, 1.5, 0]} rotation={[-0.65, 0.15, 0]}>
          <mesh position={[0, 1.6, 0]}>
            <cylinderGeometry args={[0.14, 0.16, 3.2, 12]} />
            <meshStandardMaterial color="#1a202c" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
        {/* Warning Hazard Sign */}
        <mesh position={[0.9, 0.6, 0]}>
          <boxGeometry args={[0.6, 0.6, 0.05]} />
          <meshStandardMaterial color="#e53e3e" emissive="#e53e3e" emissiveIntensity={0.3} />
        </mesh>
      </group>
    </group>
  );
}

// 2D Overlay HUD for Dynamite Satchel Count & Avalauncher Trigger
export function AvalancheMitigationHUD() {
  const [charges, setCharges] = useState(5);
  const [nearAvalauncher, setNearAvalauncher] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window === 'undefined') return;
      setCharges(window.dynamiteCharges !== undefined ? window.dynamiteCharges : 5);
      const p = window.playerCurrentPos;
      if (p) {
        setNearAvalauncher(Math.hypot(45 - p.x, -860 - p.z) < 7.5);
      }
    }, 150);
    return () => clearInterval(interval);
  }, []);

  const fireAvalauncher = () => {
    soundEngine.playAvalauncherThump();
    soundEngine.triggerHaptic('heavy', 300);
    setTimeout(() => {
      soundEngine.playAvalancheExplosion();
      if (typeof window !== 'undefined' && window.onTrickLanded) {
        window.onTrickLanded('💥 AVALAUNCHER ARTILLERY DIRECT HIT! +3,000', 3000);
        window.totalScore = (window.totalScore || 0) + 3000;
      }
    }, 1400);
  };

  if (!nearAvalauncher && !window.dynamiteActive) return null;

  return (
    <View style={styles.hudWrapper} pointerEvents="box-none">
      {/* Dynamite Satchel Ammo Indicator */}
      {window.dynamiteActive && charges > 0 && (
        <View style={styles.dynamiteBadge}>
          <View style={styles.dynamiteIconBox}>
            <Text style={styles.dynamiteIcon}>🧨</Text>
          </View>
          <View>
            <Text style={styles.dynamiteTitle}>AVALANCHE DYNAMITE [SHIFT+B]</Text>
            <Text style={styles.dynamiteCount}>{charges} SATCHELS LOADED</Text>
          </View>
        </View>
      )}

      {/* Avalauncher Proximity Trigger */}
      {nearAvalauncher && (
        <TouchableOpacity style={styles.launcherPrompt} onPress={fireAvalauncher}>
          <Text style={styles.launcherKey}>[E]</Text>
          <Text style={styles.launcherText}>FIRE NITROGEN AVALAUNCHER CANNON</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hudWrapper: {
    position: 'absolute',
    bottom: 85,
    left: 20,
    zIndex: 960,
  },
  dynamiteBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(26, 18, 18, 0.92)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#e53e3e',
    shadowColor: '#e53e3e',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
  },
  dynamiteIconBox: {
    marginRight: 8,
  },
  dynamiteIcon: {
    fontSize: 20,
  },
  dynamiteTitle: {
    color: '#e53e3e',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  dynamiteCount: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 1,
  },
  launcherPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(246, 173, 85, 0.95)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 8,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  launcherKey: {
    color: '#000',
    backgroundColor: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 8,
  },
  launcherText: {
    color: '#1a202c',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
