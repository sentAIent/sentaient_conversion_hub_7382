// High-Alpine Yurt Refuge & Hot Wax Board Tuning Bench Hub ("Dawn Patrol Camp")
// Backcountry yurt refuge at X=-95, Z=380 with cast-iron wood stove, hot wax tuning bench,
// 4 wax compounds (High-Fluor, Cold Moly, Graphite, Hydrophobic Slush), and Dawn Patrol sleep cycle.

import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.activeWaxCompound = window.activeWaxCompound || 'none';
  window.refugeSkyOverride = window.refugeSkyOverride || null;
}

const WAX_COMPOUNDS = [
  {
    id: 'high_fluor',
    name: 'High-Fluor Speed Wax',
    color: '#ff007f',
    speedBuff: 1.15,
    gripBuff: 1.05,
    desc: '+15% Top speed & friction reduction on cold powder.',
  },
  {
    id: 'cold_moly',
    name: 'Cold Molybdenum Hard',
    color: '#00e5ff',
    speedBuff: 1.06,
    gripBuff: 1.25,
    desc: '+25% Edge bite & carve hold on icy windswept ridges.',
  },
  {
    id: 'graphite',
    name: 'Graphite Anti-Static',
    color: '#333333',
    speedBuff: 1.10,
    gripBuff: 1.10,
    desc: 'Dissipates friction & static build-up on dirty snowpack.',
  },
  {
    id: 'slush_hydro',
    name: 'Hydrophobic Spring Slush',
    color: '#ffd700',
    speedBuff: 1.20,
    gripBuff: 1.0,
    desc: 'Ultimate water repellency for wet snow & Pond Skimming.',
  },
];

export function AlpineRefuge({ active = true }) {
  const refugeX = -95;
  const refugeZ = 380;
  const refugeY = getTerrainHeight(refugeX, refugeZ);

  // Chimney smoke particles
  const smokeRef = useRef();
  const smokeCount = 35;
  const [smokePositions] = useMemo(() => {
    const pos = new Float32Array(smokeCount * 3);
    for (let i = 0; i < smokeCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 0.4;
      pos[i * 3 + 1] = 5.2 + (i / smokeCount) * 4.0;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
    }
    return [pos];
  }, []);

  useFrame((state, delta) => {
    if (!active) return;
    const dt = Math.min(delta, 0.1);

    // Animate chimney smoke rising from stove
    if (smokeRef.current && smokeRef.current.geometry.attributes.position) {
      const arr = smokeRef.current.geometry.attributes.position.array;
      for (let i = 0; i < smokeCount; i++) {
        arr[i * 3 + 1] += dt * 1.8;
        arr[i * 3] += (Math.random() - 0.45) * dt * 0.6;
        arr[i * 3 + 2] += (Math.random() - 0.45) * dt * 0.6;
        if (arr[i * 3 + 1] > 10.0) {
          arr[i * 3 + 1] = 5.2;
          arr[i * 3] = (Math.random() - 0.5) * 0.3;
          arr[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
        }
      }
      smokeRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <group position={[refugeX, refugeY, refugeZ]}>
      {/* 1. CIRCULAR CANVAS YURT REFUSAL */}
      <group position={[0, 0, 0]}>
        {/* Timber Foundation Deck */}
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[5.2, 5.4, 0.4, 16]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.9} />
        </mesh>
        {/* Lattice Circular Wall */}
        <mesh position={[0, 1.8, 0]}>
          <cylinderGeometry args={[4.8, 5.0, 2.8, 16, 1, true]} />
          <meshStandardMaterial color="#ece3d4" roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        {/* Conical Canvas Roof */}
        <mesh position={[0, 4.0, 0]}>
          <coneGeometry args={[5.2, 2.0, 16]} />
          <meshStandardMaterial color="#dcd0b8" roughness={0.7} />
        </mesh>
        {/* Roof Crown Toono Ring */}
        <mesh position={[0, 5.0, 0]}>
          <cylinderGeometry args={[0.7, 0.7, 0.25, 12]} />
          <meshStandardMaterial color="#8b4513" metalness={0.2} />
        </mesh>
        {/* Cast-Iron Stove Flue Pipe */}
        <mesh position={[0.8, 5.4, 0.6]}>
          <cylinderGeometry args={[0.1, 0.1, 2.2, 8]} />
          <meshStandardMaterial color="#1a1a1a" metalness={0.9} />
        </mesh>
        {/* Wooden Entrance Doorframe */}
        <mesh position={[0, 1.5, 4.9]}>
          <boxGeometry args={[1.5, 2.4, 0.4]} />
          <meshStandardMaterial color="#654321" roughness={0.7} />
        </mesh>
        {/* Doorway Warm Hearth Lantern */}
        <group position={[1.1, 2.2, 5.2]}>
          <mesh>
            <boxGeometry args={[0.2, 0.3, 0.2]} />
            <meshStandardMaterial color="#ffbb44" emissive="#ff9900" emissiveIntensity={1.5} />
          </mesh>
          <pointLight color="#ff8800" intensity={2.5} distance={14} />
        </group>
      </group>

      {/* 2. CHIMNEY SMOKE PARTICLES */}
      <points ref={smokeRef} position={[0.8, 0, 0.6]}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={smokeCount}
            array={smokePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.65}
          color="#cccccc"
          transparent
          opacity={0.35}
          blending={THREE.NormalBlending}
        />
      </points>

      {/* 3. HOT WAX BOARD TUNING BENCH (Outside under timber porch) */}
      <group position={[3.8, 0.4, 3.2]} rotation={[0, -0.4, 0]}>
        {/* Heavy Carpenter Workbench */}
        <mesh position={[0, 0.8, 0]}>
          <boxGeometry args={[2.8, 0.16, 0.9]} />
          <meshStandardMaterial color="#4a2e18" roughness={0.8} />
        </mesh>
        {/* Bench Legs */}
        {[-1.2, 1.2].map((bx, i) => (
          <mesh key={i} position={[bx, 0.4, 0]}>
            <boxGeometry args={[0.18, 0.8, 0.75]} />
            <meshStandardMaterial color="#331e0f" />
          </mesh>
        ))}
        {/* Clamped Snowboard resting in vice */}
        <mesh position={[0, 0.95, 0]}>
          <boxGeometry args={[2.2, 0.04, 0.35]} />
          <meshStandardMaterial color="#ff0055" metalness={0.6} roughness={0.2} />
        </mesh>
        {/* Wax Tuning Iron & Scraper */}
        <mesh position={[0.6, 0.95, 0.2]}>
          <boxGeometry args={[0.25, 0.15, 0.18]} />
          <meshStandardMaterial color="#222222" metalness={0.8} />
        </mesh>
        {/* Colored Wax Bars */}
        {WAX_COMPOUNDS.map((w, idx) => (
          <mesh key={w.id} position={[-0.8 + idx * 0.25, 0.91, -0.2]}>
            <boxGeometry args={[0.18, 0.06, 0.12]} />
            <meshStandardMaterial color={w.color} roughness={0.3} />
          </mesh>
        ))}
      </group>

      {/* 4. HEARTH FIREPLACE GLOW (Inside Yurt) */}
      <pointLight position={[0, 1.2, 0]} color="#ff6600" intensity={3.5} distance={18} />
    </group>
  );
}

// 2D Overlay HUD for Wax Tuning Bench & Dawn Patrol Sleep Cycle
export function AlpineRefugeHUD() {
  const [nearRefuge, setNearRefuge] = useState(false);
  const [activeWax, setActiveWax] = useState('none');
  const [waxMenuOpen, setWaxMenuOpen] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window === 'undefined') return;
      const p = window.playerCurrentPos;
      if (p) {
        const dist = Math.hypot(-95 - p.x, 380 - p.z);
        setNearRefuge(dist < 14.0);
      }
      setActiveWax(window.activeWaxCompound || 'none');
    }, 150);
    return () => clearInterval(interval);
  }, []);

  // Keyboard shortcut [T] for Wax Bench, [R] for Hearth Rest
  useEffect(() => {
    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (k === 't' && nearRefuge) {
        setWaxMenuOpen((prev) => !prev);
      } else if (k === 'r' && nearRefuge) {
        restByHearth();
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }
  }, [nearRefuge]);

  const applyWax = (compound) => {
    if (typeof window === 'undefined') return;
    window.activeWaxCompound = compound.id;
    window.playerWaxBuff = { speed: compound.speedBuff, grip: compound.gripBuff };
    setActiveWax(compound.id);
    soundEngine.playWaxScrape();
    soundEngine.triggerHaptic('medium', 180);
    if (window.onTrickLanded) {
      window.onTrickLanded(`HOT WAXED: ${compound.name.toUpperCase()}! 🧈⚡`, 800);
    }
    setWaxMenuOpen(false);
  };

  const restByHearth = () => {
    if (typeof window === 'undefined') return;
    soundEngine.playHearthFire();
    soundEngine.triggerHaptic('heavy', 250);

    // Cycle Sky: Dawn Patrol -> Bluebird Noon -> Aurora
    const nextMode =
      window.refugeSkyOverride === 'DAWN'
        ? 'DAY'
        : window.refugeSkyOverride === 'DAY'
        ? 'NIGHT'
        : 'DAWN';
    window.refugeSkyOverride = nextMode;

    const label =
      nextMode === 'DAWN'
        ? '5:00 AM DAWN PATROL (FIRST TRACKS ALPENGLOW) 🌅'
        : nextMode === 'DAY'
        ? '12:00 PM BLUEBIRD NOON ☀️'
        : '12:00 AM NORTHERN LIGHTS AURORA BOREALIS 🌌';

    if (window.onTrickLanded) {
      window.onTrickLanded(label, 1000);
    }
  };

  if (!nearRefuge) return null;

  return (
    <View style={styles.hudWrapper} pointerEvents="box-none">
      {/* Proximity Action Bar */}
      <View style={styles.promptBar}>
        <TouchableOpacity style={styles.promptBtn} onPress={() => setWaxMenuOpen(!waxMenuOpen)}>
          <Text style={styles.promptKey}>[T]</Text>
          <Text style={styles.promptTitle}>HOT WAX TUNING BENCH</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.promptBtn} onPress={restByHearth}>
          <Text style={styles.promptKey}>[R]</Text>
          <Text style={styles.promptTitle}>REST BY HEARTH / DAWN PATROL</Text>
        </TouchableOpacity>
      </View>

      {/* Wax Tuning Menu Modal */}
      {waxMenuOpen && (
        <View style={styles.waxModal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>BACKCOUNTRY HOT WAX TUNING BENCH</Text>
            <TouchableOpacity onPress={() => setWaxMenuOpen(false)}>
              <Text style={styles.closeBtn}>✕</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.modalSub}>
            Hot scrape and iron specialized wax into your base for custom friction and edge bite.
          </Text>

          <View style={styles.compoundGrid}>
            {WAX_COMPOUNDS.map((comp) => {
              const isSelected = activeWax === comp.id;
              return (
                <TouchableOpacity
                  key={comp.id}
                  style={[styles.compCard, isSelected && styles.compCardSelected]}
                  onPress={() => applyWax(comp)}
                >
                  <View style={[styles.colorBar, { backgroundColor: comp.color }]} />
                  <Text style={styles.compName}>{comp.name}</Text>
                  <Text style={styles.compDesc}>{comp.desc}</Text>
                  {isSelected && <Text style={styles.activePill}>CURRENTLY WAXED</Text>}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hudWrapper: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 960,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 40,
  },
  promptBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(20, 16, 12, 0.92)',
    borderRadius: 12,
    padding: 8,
    borderWidth: 2,
    borderColor: '#ff9900',
    shadowColor: '#ff9900',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  promptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 10,
    backgroundColor: 'rgba(40, 30, 20, 0.8)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  promptKey: {
    color: '#000',
    backgroundColor: '#ffaa00',
    fontWeight: '900',
    fontSize: 13,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 8,
  },
  promptTitle: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  waxModal: {
    position: 'absolute',
    bottom: 110,
    width: 480,
    backgroundColor: 'rgba(22, 18, 14, 0.96)',
    borderRadius: 14,
    padding: 16,
    borderWidth: 2,
    borderColor: '#ff9900',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    color: '#ffaa00',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
  },
  closeBtn: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 16,
    fontWeight: '900',
  },
  modalSub: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 10,
    marginTop: 4,
    marginBottom: 12,
  },
  compoundGrid: {
    flexDirection: 'column',
  },
  compCard: {
    backgroundColor: '#1b1612',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#382b20',
  },
  compCardSelected: {
    borderColor: '#ffaa00',
    backgroundColor: 'rgba(255, 170, 0, 0.12)',
  },
  colorBar: {
    height: 4,
    borderRadius: 2,
    marginBottom: 6,
  },
  compName: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
  },
  compDesc: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 10,
    marginTop: 2,
  },
  activePill: {
    alignSelf: 'flex-start',
    color: '#ffaa00',
    fontSize: 9,
    fontWeight: '900',
    marginTop: 4,
  },
});
