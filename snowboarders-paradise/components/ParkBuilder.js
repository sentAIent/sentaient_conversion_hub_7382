// PistenBully Interactive ParkBuilder & Terrain Shaper
// Allows drivers of the PistenBully 600 snowcat to sculpt competition tabletop booters,
// hip jumps, super quarterpipes, and step-downs directly into the mountain snowpack.

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.customParkJumps = window.customParkJumps || [];
  window.isParkBuilderMode = false;
}

const JUMP_PRESETS = [
  { id: 'tabletop', name: '50-Foot Tabletop Booter', width: 9.0, length: 14.0, height: 4.5, icon: '🏔️' },
  { id: 'hip', name: 'Transfer Hip Jump', width: 10.0, length: 11.0, height: 4.0, icon: '📐' },
  { id: 'quarterpipe', name: '18-Foot Super Quarterpipe', width: 16.0, length: 7.0, height: 5.5, icon: '🏂' },
  { id: 'stepdown', name: 'Canyon Step-Down Kicker', width: 8.0, length: 12.0, height: 3.8, icon: '🚀' },
];

export function ParkBuilder({ active = true }) {
  const [jumps, setJumps] = useState([]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const k = e.key.toLowerCase();
      if (k === 'k' && e.shiftKey) {
        window.isParkBuilderMode = !window.isParkBuilderMode;
      } else if (window.isParkBuilderMode) {
        if (k === '1') dropJump(0);
        else if (k === '2') dropJump(1);
        else if (k === '3') dropJump(2);
        else if (k === '4') dropJump(3);
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }
  }, [jumps]);

  const dropJump = (presetIdx) => {
    const preset = JUMP_PRESETS[presetIdx];
    const p = window.playerCurrentPos;
    const rotY = window.playerCurrentRotY || (window.mountedSnowcatRot || 0);
    if (!p) return;

    // Drop 6 meters directly in front of snowcat / player
    const spawnX = p.x + Math.sin(rotY) * 6.5;
    const spawnZ = p.z + Math.cos(rotY) * 6.5;
    const spawnY = getTerrainHeight(spawnX, spawnZ);

    const newJump = {
      id: 'jump_' + Date.now() + '_' + Math.random().toString().slice(2, 6),
      type: preset.id,
      name: preset.name,
      x: spawnX,
      y: spawnY,
      z: spawnZ,
      rotY,
      width: preset.width,
      length: preset.length,
      height: preset.height,
    };

    soundEngine.playPop();
    soundEngine.triggerHaptic('heavy', 220);
    if (typeof window !== 'undefined') {
      window.customParkJumps.push(newJump);
      if (window.onTrickLanded) {
        window.onTrickLanded(`SHAPED ${preset.name.toUpperCase()}! 🚜✨`, 500);
      }
    }

    setJumps((prev) => [...prev, newJump]);
  };

  return (
    <group>
      {jumps.map((jump) => (
        <group key={jump.id} position={[jump.x, jump.y, jump.z]} rotation={[0, jump.rotY, 0]}>
          {jump.type === 'tabletop' && (
            <group>
              {/* Takeoff Wedge */}
              <mesh position={[0, jump.height * 0.45, 3]} rotation={[0.35, 0, 0]}>
                <boxGeometry args={[jump.width, 0.4, 7]} />
                <meshStandardMaterial color="#e3f2fd" roughness={0.3} />
              </mesh>
              {/* Flat Tabletop Deck */}
              <mesh position={[0, jump.height * 0.9, 0]}>
                <boxGeometry args={[jump.width, 0.4, 4.5]} />
                <meshStandardMaterial color="#bbdefb" roughness={0.25} />
              </mesh>
              {/* Smooth Knuckle Landing Slope */}
              <mesh position={[0, jump.height * 0.45, -3.5]} rotation={[-0.42, 0, 0]}>
                <boxGeometry args={[jump.width, 0.4, 8]} />
                <meshStandardMaterial color="#e3f2fd" roughness={0.3} />
              </mesh>
            </group>
          )}

          {jump.type === 'quarterpipe' && (
            <group>
              {/* Curved Quarterpipe Transition Wall */}
              <mesh position={[0, jump.height * 0.5, 0]} rotation={[0.65, 0, 0]}>
                <boxGeometry args={[jump.width, jump.height * 1.2, 0.5]} />
                <meshStandardMaterial color="#90caf9" roughness={0.2} metalness={0.1} />
              </mesh>
              {/* Top Coping Deck */}
              <mesh position={[0, jump.height, -1.2]}>
                <boxGeometry args={[jump.width, 0.3, 1.8]} />
                <meshStandardMaterial color="#e3f2fd" roughness={0.4} />
              </mesh>
              {/* Coping Steel Tube */}
              <mesh position={[0, jump.height + 0.15, -0.3]}>
                <cylinderGeometry args={[0.08, 0.08, jump.width, 10]} rotation={[0, 0, Math.PI / 2]} />
                <meshStandardMaterial color="#ffd700" metalness={0.9} />
              </mesh>
            </group>
          )}

          {jump.type === 'hip' && (
            <group rotation={[0, 0.4, 0]}>
              <mesh position={[0, jump.height * 0.5, 0]} rotation={[0.38, 0, 0]}>
                <boxGeometry args={[jump.width, 0.4, jump.length]} />
                <meshStandardMaterial color="#e3f2fd" roughness={0.3} />
              </mesh>
            </group>
          )}

          {jump.type === 'stepdown' && (
            <group>
              <mesh position={[0, jump.height * 0.6, 2.5]} rotation={[0.25, 0, 0]}>
                <boxGeometry args={[jump.width, 0.4, 5.5]} />
                <meshStandardMaterial color="#e3f2fd" roughness={0.3} />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  );
}

// 2D Overlay HUD for ParkBuilder Feature Selection
export function ParkBuilderHUD() {
  const [activeMode, setActiveMode] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window === 'undefined') return;
      setActiveMode(Boolean(window.isParkBuilderMode));
    }, 150);
    return () => clearInterval(interval);
  }, []);

  if (!activeMode) return null;

  return (
    <View style={styles.hudWrapper} pointerEvents="box-none">
      <View style={styles.paletteCard}>
        <View style={styles.headerRow}>
          <Text style={styles.paletteTitle}>PISTENBULLY PARKBUILDER SHAPER</Text>
          <Text style={styles.activeTag}>TERRAFORMING ACTIVE</Text>
        </View>

        <View style={styles.jumpRow}>
          {JUMP_PRESETS.map((p, idx) => (
            <View key={p.id} style={styles.presetItem}>
              <Text style={styles.keyBadge}>[{idx + 1}]</Text>
              <Text style={styles.presetIcon}>{p.icon}</Text>
              <Text style={styles.presetText}>{p.name}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.footerHint}>
          Press [1-4] to sculpt jump in front of plow • Press [K] to toggle ParkBuilder
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hudWrapper: {
    position: 'absolute',
    top: 180,
    alignSelf: 'center',
    zIndex: 960,
  },
  paletteCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 2,
    borderColor: '#38bdf8',
    shadowColor: '#38bdf8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    minWidth: 460,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 189, 248, 0.2)',
    paddingBottom: 6,
  },
  paletteTitle: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  activeTag: {
    color: '#00e676',
    fontSize: 9,
    fontWeight: '900',
  },
  jumpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 6,
  },
  presetItem: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 8,
    padding: 8,
    marginHorizontal: 3,
    borderWidth: 1,
    borderColor: '#334155',
  },
  keyBadge: {
    color: '#000',
    backgroundColor: '#38bdf8',
    fontSize: 10,
    fontWeight: '900',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
    marginBottom: 4,
  },
  presetIcon: {
    fontSize: 16,
    marginBottom: 2,
  },
  presetText: {
    color: '#ffffff',
    fontSize: 8,
    fontWeight: '800',
    textAlign: 'center',
  },
  footerHint: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 9,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 6,
  },
});
