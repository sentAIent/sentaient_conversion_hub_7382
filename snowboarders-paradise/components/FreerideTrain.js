// Synchronized Freeride Train & Powder Spray Drafting Engine
// AI legend freeride train carving in tight spine formation, aerodynamic slipstream drafting zone
// (+25 km/h surge, zero drag, compounding TRAIN DRAFT multiplier), and mid-air tandem high-fives ([F]).

import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { View, Text, StyleSheet } from 'react-native';
import * as THREE from 'three';
import { getTerrainHeight, getTerrainNormal } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.isInFreerideSlipstream = false;
  window.freerideTrainMultiplier = 1.0;
  window.canTandemHighFive = false;
}

export function FreerideTrain({ active = true }) {
  // 3 AI Freeride Train Leaders carving together
  const [trainRiders, setTrainRiders] = useState(() => [
    {
      id: 'train_rider_1',
      name: 'Travis Rice',
      jacketColor: '#e65100',
      boardColor: '#ff9800',
      x: -4,
      z: 500,
      y: 0,
      speed: 28,
      carvePhase: 0,
      rotY: Math.PI,
      isAirborne: false,
    },
    {
      id: 'train_rider_2',
      name: 'Chloe Kim',
      jacketColor: '#00bcd4',
      boardColor: '#e91e63',
      x: 3,
      z: 518,
      y: 0,
      speed: 28,
      carvePhase: 1.2,
      rotY: Math.PI,
      isAirborne: false,
    },
    {
      id: 'train_rider_3',
      name: 'Torstein Horgmo',
      jacketColor: '#9c27b0',
      boardColor: '#00e676',
      x: -1,
      z: 536,
      y: 0,
      speed: 28,
      carvePhase: 2.4,
      rotY: Math.PI,
      isAirborne: false,
    },
  ]);

  const lastHighFiveTime = useRef(0);

  // Keyboard handler for Mid-Air Tandem High-Five [F]
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key.toLowerCase() === 'f') {
        attemptTandemHighFive();
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }
  }, [trainRiders]);

  const attemptTandemHighFive = () => {
    const playerPos = window.playerCurrentPos;
    if (!playerPos) return;

    const now = Date.now();
    if (now - lastHighFiveTime.current < 1200) return;

    // Check proximity to any rider
    let highFived = false;
    trainRiders.forEach((rider) => {
      if (!highFived) {
        const dist = Math.hypot(rider.x - playerPos.x, rider.z - playerPos.z);
        if (dist < 5.5) {
          highFived = true;
          lastHighFiveTime.current = now;
          soundEngine.playHighFive();
          soundEngine.triggerHaptic('heavy', 280);
          if (typeof window !== 'undefined') {
            window.totalScore = (window.totalScore || 0) + 2500;
            if (window.onTrickLanded) {
              window.onTrickLanded(`TANDEM HIGH-FIVE W/ ${rider.name.toUpperCase()}! 🧤✨`, 2500);
            }
          }
        }
      }
    });
  };

  useFrame((state, delta) => {
    if (!active) return;
    const dt = Math.min(delta, 0.1);
    const playerPos = window.playerCurrentPos || { x: 0, y: 0, z: 0 };

    let inSlipstream = false;
    let canHighFive = false;

    setTrainRiders((prev) =>
      prev.map((rider, idx) => {
        let { x, z, carvePhase, speed, rotY } = rider;

        // Downhill spine carving trajectory
        carvePhase += dt * 2.2;
        const targetX = Math.sin(carvePhase) * 14 + (idx % 2 === 0 ? -3 : 3);
        x = THREE.MathUtils.lerp(x, targetX, dt * 2.5);

        // Move downhill
        z -= speed * dt;
        if (z < -950) {
          z = 600 + idx * 18; // Loop back to summit
        }

        const y = getTerrainHeight(x, z);
        rotY = Math.PI + Math.cos(carvePhase) * 0.45;

        // Proximity detection for Player drafting
        // Slipstream cone is directly behind rider (0 to 14 meters behind, +- 3.5m lateral)
        const dx = playerPos.x - x;
        const dz = playerPos.z - z; // positive if player is uphill (behind rider moving negative Z)

        if (dz > 0.5 && dz < 14.0 && Math.abs(dx) < 3.8) {
          inSlipstream = true;
        }

        // Tandem high-five proximity
        if (Math.hypot(dx, dz) < 5.0) {
          canHighFive = true;
        }

        return { ...rider, x, y, z, carvePhase, rotY };
      })
    );

    // Global slipstream state for Player.js
    window.isInFreerideSlipstream = inSlipstream;
    window.canTandemHighFive = canHighFive;

    if (inSlipstream) {
      window.freerideTrainMultiplier = Math.min(5.0, (window.freerideTrainMultiplier || 1.0) + dt * 1.0);
    } else {
      window.freerideTrainMultiplier = THREE.MathUtils.lerp(window.freerideTrainMultiplier || 1.0, 1.0, dt * 2.0);
    }
  });

  return (
    <group>
      {trainRiders.map((rider) => (
        <group key={rider.id} position={[rider.x, rider.y, rider.z]} rotation={[0, rider.rotY, 0]}>
          {/* AI Snowboarder Model */}
          <group position={[0, 0.45, 0]}>
            {/* Torso */}
            <mesh position={[0, 0.5, 0]}>
              <boxGeometry args={[0.5, 0.7, 0.35]} />
              <meshStandardMaterial color={rider.jacketColor} roughness={0.5} />
            </mesh>
            {/* Helmet & Goggles */}
            <mesh position={[0, 1.0, 0]}>
              <sphereGeometry args={[0.22, 10, 10]} />
              <meshStandardMaterial color="#1a1a1a" roughness={0.3} />
            </mesh>
            <mesh position={[0, 1.0, 0.18]}>
              <boxGeometry args={[0.26, 0.1, 0.08]} />
              <meshStandardMaterial color="#00e5ff" emissive="#00e5ff" emissiveIntensity={0.6} />
            </mesh>
            {/* Snowboard */}
            <mesh position={[0, -0.4, 0]}>
              <boxGeometry args={[0.3, 0.05, 1.7]} />
              <meshStandardMaterial color={rider.boardColor} roughness={0.2} metalness={0.5} />
            </mesh>
          </group>

          {/* Aerodynamic Wind Tunnel Slipstream Drafting Cone */}
          <group position={[0, 0.6, 6.0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[2.5, 12, 12, 1, true]} />
              <meshStandardMaterial
                color="#00ffff"
                emissive="#00e5ff"
                emissiveIntensity={0.35}
                transparent
                opacity={0.2}
                roughness={0.1}
                wireframe={false}
              />
            </mesh>
          </group>

          {/* Powder Spray Rooster Tail */}
          <mesh position={[0, 0.2, 1.2]} rotation={[-0.4, 0, 0]}>
            <coneGeometry args={[0.6, 2.2, 8]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.65} roughness={0.1} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// 2D Overlay HUD for Freeride Train Drafting & Tandem High-Five Prompt
export function FreerideTrainHUD() {
  const [inSlipstream, setInSlipstream] = useState(false);
  const [trainMult, setTrainMult] = useState(1.0);
  const [canHighFive, setCanHighFive] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window === 'undefined') return;
      setInSlipstream(Boolean(window.isInFreerideSlipstream));
      setTrainMult(window.freerideTrainMultiplier || 1.0);
      setCanHighFive(Boolean(window.canTandemHighFive));
    }, 100);
    return () => clearInterval(interval);
  }, []);

  if (!inSlipstream && !canHighFive) return null;

  return (
    <View style={styles.trainHUDContainer} pointerEvents="box-none">
      {inSlipstream && (
        <View style={styles.draftBadge}>
          <Text style={styles.draftTitle}>TRAIN SLIPSTREAM DRAFTING</Text>
          <Text style={styles.draftBoost}>+25 KM/H SURGE • ZERO DRAG</Text>
          <Text style={styles.draftMult}>COMBO MULTIPLIER x{trainMult.toFixed(1)}</Text>
        </View>
      )}

      {canHighFive && (
        <View style={styles.highFivePrompt}>
          <Text style={styles.highFiveKey}>[F]</Text>
          <Text style={styles.highFiveText}>TANDEM HIGH-FIVE! (+2,500 PTS)</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  trainHUDContainer: {
    position: 'absolute',
    top: 90,
    right: 20,
    zIndex: 960,
    alignItems: 'flex-end',
  },
  draftBadge: {
    backgroundColor: 'rgba(0, 229, 255, 0.9)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#00e5ff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
  },
  draftTitle: {
    color: '#051824',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  draftBoost: {
    color: '#00364d',
    fontSize: 9,
    fontWeight: '800',
    marginTop: 2,
  },
  draftMult: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
    marginTop: 4,
  },
  highFivePrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 153, 0, 0.95)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#ffdd00',
  },
  highFiveKey: {
    color: '#000',
    backgroundColor: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 8,
  },
  highFiveText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
});
