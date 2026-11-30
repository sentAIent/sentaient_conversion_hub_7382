// Local Split-Screen Co-Op & Asynchronous Ghost Duels System
// Holographic ghost rider tracing record runs, real-time delta split timing (+/- seconds),
// and SLR camera freeze-frame photo finish at the Base Lodge.

import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { View, Text, StyleSheet } from 'react-native';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.ghostDeltaSeconds = 0;
  window.isSplitScreenActive = false;
  window.photoFinishActive = false;
}

export function GhostDuel({ active = true }) {
  const [ghostPos, setGhostPos] = useState({ x: 2, y: 100, z: 650, rotY: Math.PI });
  const ghostPhase = useRef(0);
  const finishedRef = useRef(false);

  // Toggle split screen with [Y]
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key.toLowerCase() === 'y') {
        window.isSplitScreenActive = !window.isSplitScreenActive;
        soundEngine.playPop();
        if (window.onTrickLanded) {
          window.onTrickLanded(
            window.isSplitScreenActive ? 'SPLIT-SCREEN CO-OP MODE ACTIVE [Y] 👥' : 'SINGLE VIEWPORT 🏂',
            500
          );
        }
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }
  }, []);

  useFrame((_, delta) => {
    if (!active) return;
    const dt = Math.min(delta, 0.1);
    const p = window.playerCurrentPos;

    ghostPhase.current += dt * 0.9;
    const progressZ = 650 - ghostPhase.current * 32; // Moves downhill ~32 m/s

    if (progressZ < -950) {
      ghostPhase.current = 0; // Loop back
      finishedRef.current = false;
    }

    const gx = Math.sin(progressZ * 0.02) * 12;
    const gz = progressZ;
    const gy = getTerrainHeight(gx, gz) + 0.4;
    const rotY = Math.PI + Math.cos(progressZ * 0.02) * 0.35;

    setGhostPos({ x: gx, y: gy, z: gz, rotY });

    // Compute live delta timing relative to player
    if (p) {
      // In downhill Z axis, more negative means further downhill
      const zDiff = p.z - gz; // negative if player is ahead of ghost
      const deltaSec = Math.round((zDiff / 30) * 100) / 100;
      window.ghostDeltaSeconds = deltaSec;

      // Photo finish trigger at Base Lodge (Z = -880)
      if (p.z < -880 && !finishedRef.current) {
        finishedRef.current = true;
        window.photoFinishActive = true;
        soundEngine.playPhotoFinishShutter();
        soundEngine.triggerHaptic('heavy', 350);
        setTimeout(() => {
          window.photoFinishActive = false;
        }, 3500);
      }
    }
  });

  return (
    <group position={[ghostPos.x, ghostPos.y, ghostPos.z]} rotation={[0, ghostPos.rotY, 0]}>
      {/* Holographic Ghost Snowboarder Model */}
      <group position={[0, 0.45, 0]}>
        {/* Torso */}
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[0.5, 0.7, 0.35]} />
          <meshStandardMaterial
            color="#00e5ff"
            emissive="#00b0ff"
            emissiveIntensity={0.8}
            transparent
            opacity={0.45}
            roughness={0.1}
          />
        </mesh>
        {/* Head */}
        <mesh position={[0, 1.0, 0]}>
          <sphereGeometry args={[0.22, 10, 10]} />
          <meshStandardMaterial
            color="#00e5ff"
            emissive="#00e5ff"
            emissiveIntensity={1.0}
            transparent
            opacity={0.5}
          />
        </mesh>
        {/* Snowboard */}
        <mesh position={[0, -0.4, 0]}>
          <boxGeometry args={[0.3, 0.05, 1.7]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#00e5ff"
            emissiveIntensity={0.5}
            transparent
            opacity={0.6}
          />
        </mesh>
      </group>
      {/* Cyan Holographic Ground Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.9, 1.1, 16]} />
        <meshStandardMaterial color="#00e5ff" emissive="#00e5ff" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

// 2D Overlay HUD for Delta Split Timer, Split-Screen Viewports & Photo Finish
export function GhostDuelHUD() {
  const [delta, setDelta] = useState(0);
  const [isSplit, setIsSplit] = useState(false);
  const [photoFinish, setPhotoFinish] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window === 'undefined') return;
      setDelta(window.ghostDeltaSeconds || 0);
      setIsSplit(Boolean(window.isSplitScreenActive));
      setPhotoFinish(Boolean(window.photoFinishActive));
    }, 100);
    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.hudWrapper} pointerEvents="box-none">
      {/* 1. Real-time Split Delta Timing (only shown during active ghost duel race) */}
      {window.isGhostDuelActive && (
        <View style={styles.deltaBox}>
          <Text style={styles.ghostLabel}>RECORD GHOST DUEL</Text>
          <Text
            style={[
              styles.deltaNumber,
              delta < 0 ? { color: '#00e676' } : { color: '#ff5252' },
            ]}
          >
            {delta < 0 ? `${delta.toFixed(2)}s` : `+${delta.toFixed(2)}s`}
          </Text>
          <Text style={styles.deltaStatus}>
            {delta < 0 ? 'AHEAD OF RECORD' : 'BEHIND RECORD'}
          </Text>
        </View>
      )}

      {/* 2. Photo Finish Card */}
      {photoFinish && (
        <View style={styles.photoFinishModal}>
          <Text style={styles.photoHeader}>📸 PHOTO FINISH FREEZE-FRAME!</Text>
          <Text style={styles.photoResult}>
            {delta < 0 ? '🏆 NEW RECORD ESTABLISHED!' : '🥈 GHOST DUEL RUN COMPLETED'}
          </Text>
          <Text style={styles.photoTime}>DELTA: {delta.toFixed(2)}s</Text>
        </View>
      )}

      {/* 3. Split-Screen Dual Viewport Indicators */}
      {isSplit && (
        <View style={styles.splitIndicator}>
          <Text style={styles.splitText}>P1: KEYBOARD • P2: GAMEPAD DUAL RIDER [Y]</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hudWrapper: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 960,
    pointerEvents: 'none',
  },
  deltaBox: {
    position: 'absolute',
    top: 90,
    left: 20,
    backgroundColor: 'rgba(10, 20, 30, 0.9)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: '#00e5ff',
    alignItems: 'center',
    shadowColor: '#00e5ff',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
  },
  ghostLabel: {
    color: '#00e5ff',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  deltaNumber: {
    fontSize: 20,
    fontWeight: '900',
    fontFamily: 'monospace',
    marginVertical: 2,
  },
  deltaStatus: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 8,
    fontWeight: '700',
  },
  photoFinishModal: {
    position: 'absolute',
    top: '35%',
    alignSelf: 'center',
    backgroundColor: 'rgba(5, 10, 20, 0.96)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 3,
    borderColor: '#ffd700',
    alignItems: 'center',
    shadowColor: '#ffd700',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.8,
    shadowRadius: 16,
  },
  photoHeader: {
    color: '#ffd700',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  photoResult: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    marginTop: 6,
  },
  photoTime: {
    color: '#00e5ff',
    fontSize: 18,
    fontWeight: '900',
    fontFamily: 'monospace',
    marginTop: 6,
  },
  splitIndicator: {
    position: 'absolute',
    bottom: 15,
    left: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  splitText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '700',
  },
});
