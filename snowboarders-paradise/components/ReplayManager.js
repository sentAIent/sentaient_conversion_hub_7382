import React, { useRef, useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { getZoneConfig } from './ZoneData';

const MAX_REPLAY_FRAMES = 900; // 45 seconds at 20Hz

// Global Replay Buffer accessible by recorder and playback systems
if (typeof window !== 'undefined' && !window.replayBuffer) {
  window.replayBuffer = [];
  window.isReplaying = false;
  window.replayIndex = 0;
  window.replaySpeed = 1.0;
  window.replayCameraMode = 'DRONE_ORBIT'; // DRONE_ORBIT, FISHEYE_FOLLOW, HELI_TELEPHOTO, BULLET_TIME
}

// 1. Replay 3D Camera Director & Recorder Component (Mounted inside R3F Canvas)
export function ReplayCameraDirector({ isReplaying = false, cameraMode = 'DRONE_ORBIT' }) {
  const recordTimer = useRef(0);
  const orbitAngle = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    // 1. RECORDING: If not replaying, continuously record player telemetry
    if (!isReplaying) {
      recordTimer.current += dt;
      if (recordTimer.current >= 0.05) {
        recordTimer.current = 0;
        const player = (typeof window !== 'undefined' && window.playerWorldPos)
          ? window.playerWorldPos
          : null;

        if (player) {
          const buf = window.replayBuffer;
          buf.push({
            x: player.x,
            y: player.y,
            z: player.z,
            rotY: player.rotationY || 0,
            speed: player.speed || 0,
            isAirborne: player.isAirborne || false,
            score: player.score || 0,
            time: state.clock.getElapsedTime(),
          });

          if (buf.length > MAX_REPLAY_FRAMES) {
            buf.shift();
          }
        }
      }
      return;
    }

    // 2. PLAYBACK: Advance replay timeline index and manipulate camera
    const buf = window.replayBuffer;
    if (!buf || buf.length === 0) return;

    const playSpeed = window.replaySpeed !== undefined ? window.replaySpeed : 1.0;
    if (playSpeed > 0) {
      window.replayIndex = (window.replayIndex + playSpeed) % buf.length;
    }

    const frameIdx = Math.floor(window.replayIndex);
    const frame = buf[frameIdx] || buf[0];
    if (!frame) return;

    orbitAngle.current += dt * 0.6;

    // Camera Modes
    if (cameraMode === 'DRONE_ORBIT') {
      // 360-degree free orbit around the player at 12m radius
      const radius = 12;
      const cx = frame.x + Math.sin(orbitAngle.current) * radius;
      const cz = frame.z + Math.cos(orbitAngle.current) * radius;
      const cy = Math.max(frame.y + 4.5, getTerrainHeight(cx, cz) + 2.5);

      state.camera.fov = 65;
      state.camera.position.set(cx, cy, cz);
      state.camera.lookAt(frame.x, frame.y + 1.2, frame.z);
      state.camera.updateProjectionMatrix();

    } else if (cameraMode === 'FISHEYE_FOLLOW') {
      // Ultra-wide (FOV 95) low-angle action cam right behind tail edge
      const forwardX = Math.sin(frame.rotY);
      const forwardZ = Math.cos(frame.rotY);
      const cx = frame.x - forwardX * 3.8;
      const cz = frame.z - forwardZ * 3.8;
      const cy = Math.max(frame.y + 1.2, getTerrainHeight(cx, cz) + 0.8);

      state.camera.fov = 95;
      state.camera.position.set(cx, cy, cz);
      state.camera.lookAt(frame.x + forwardX * 6, frame.y + 0.5, frame.z + forwardZ * 6);
      state.camera.updateProjectionMatrix();

    } else if (cameraMode === 'HELI_TELEPHOTO') {
      // High-altitude ridge telephoto tracking shot (FOV 26)
      const cx = frame.x - 45;
      const cz = frame.z + 55;
      const cy = Math.max(frame.y + 35, getTerrainHeight(cx, cz) + 12);

      state.camera.fov = 26;
      state.camera.position.set(cx, cy, cz);
      state.camera.lookAt(frame.x, frame.y, frame.z);
      state.camera.updateProjectionMatrix();

    } else if (cameraMode === 'BULLET_TIME') {
      // Frozen matrix slow-motion tight orbit (FOV 55)
      const radius = 6.5;
      const cx = frame.x + Math.sin(orbitAngle.current * 1.5) * radius;
      const cz = frame.z + Math.cos(orbitAngle.current * 1.5) * radius;
      const cy = frame.y + 1.8;

      state.camera.fov = 55;
      state.camera.position.set(cx, cy, cz);
      state.camera.lookAt(frame.x, frame.y + 1.0, frame.z);
      state.camera.updateProjectionMatrix();
    }
  });

  return null;
}

// 2. Replay & Photo Studio HUD Overlay
export function ReplayStudioHUD({
  visible = false,
  zoneId = 'alaska',
  onClose = null,
}) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [camMode, setCamMode] = useState('DRONE_ORBIT');
  const [progressPct, setProgressPct] = useState(0);
  const [capturedFlash, setCapturedFlash] = useState(false);

  const cfg = getZoneConfig(zoneId);

  useEffect(() => {
    let animId;
    const update = () => {
      if (typeof window !== 'undefined' && window.replayBuffer && window.replayBuffer.length > 0) {
        const pct = Math.round((window.replayIndex / window.replayBuffer.length) * 100);
        setProgressPct(pct);
      }
      animId = requestAnimationFrame(update);
    };
    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, []);

  if (!visible) return null;

  const togglePlay = () => {
    if (isPlaying) {
      window.replaySpeed = 0;
      setIsPlaying(false);
    } else {
      window.replaySpeed = speed;
      setIsPlaying(true);
    }
  };

  const handleSetSpeed = (s) => {
    setSpeed(s);
    window.replaySpeed = s;
    setIsPlaying(s > 0);
  };

  const handleSelectCam = (mode) => {
    setCamMode(mode);
    window.replayCameraMode = mode;
  };

  const handleCapturePhoto = () => {
    setCapturedFlash(true);
    setTimeout(() => setCapturedFlash(false), 300);
  };

  return (
    <View style={styles.overlayContainer}>
      {/* Flash effect on snapshot capture */}
      {capturedFlash && <View style={styles.flashEffect} />}

      {/* Top Bar: Replay Mode Header & Close */}
      <View style={styles.topBar}>
        <View style={styles.titleBadge}>
          <Text style={styles.titleText}>🎬 REPLAY THEATER & PHOTO STUDIO</Text>
          <Text style={styles.subtitleText}>{cfg.name} • {cfg.continent}</Text>
        </View>

        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Text style={styles.closeBtnText}>✕ EXIT REPLAY [P]</Text>
        </TouchableOpacity>
      </View>

      {/* Photo Postcard Watermark Stamp Overlay */}
      <View style={styles.postcardStamp}>
        <Text style={styles.stampLogo}>SNOWBOARDER'S PARADISE</Text>
        <Text style={styles.stampDestination}>{cfg.name.toUpperCase()} // {cfg.elevation}</Text>
        <Text style={styles.stampStats}>{cfg.country} • {cfg.tagline}</Text>
      </View>

      {/* Bottom Timeline & Camera Director Dock */}
      <View style={styles.bottomDock}>
        {/* Timeline Progress Bar */}
        <View style={styles.timelineBar}>
          <View style={[styles.timelineProgress, { width: `${progressPct}%` }]} />
        </View>

        <View style={styles.controlsRow}>
          {/* Playback Controls */}
          <View style={styles.playbackGroup}>
            <TouchableOpacity style={styles.controlBtn} onPress={togglePlay}>
              <Text style={styles.btnText}>{isPlaying ? '⏸ PAUSE' : '▶ PLAY'}</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.speedBtn, speed === 0.2 && styles.activeBtn]} 
              onPress={() => handleSetSpeed(0.2)}
            >
              <Text style={styles.speedBtnText}>0.2x</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.speedBtn, speed === 0.5 && styles.activeBtn]} 
              onPress={() => handleSetSpeed(0.5)}
            >
              <Text style={styles.speedBtnText}>0.5x</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.speedBtn, speed === 1.0 && styles.activeBtn]} 
              onPress={() => handleSetSpeed(1.0)}
            >
              <Text style={styles.speedBtnText}>1.0x</Text>
            </TouchableOpacity>
          </View>

          {/* Camera Director Lenses */}
          <View style={styles.cameraGroup}>
            <TouchableOpacity 
              style={[styles.camBtn, camMode === 'DRONE_ORBIT' && styles.activeBtn]} 
              onPress={() => handleSelectCam('DRONE_ORBIT')}
            >
              <Text style={styles.camBtnText}>🚁 DRONE (360°)</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.camBtn, camMode === 'FISHEYE_FOLLOW' && styles.activeBtn]} 
              onPress={() => handleSelectCam('FISHEYE_FOLLOW')}
            >
              <Text style={styles.camBtnText}>🐟 FISHEYE</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.camBtn, camMode === 'HELI_TELEPHOTO' && styles.activeBtn]} 
              onPress={() => handleSelectCam('HELI_TELEPHOTO')}
            >
              <Text style={styles.camBtnText}>🔭 HELI ZOOM</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.camBtn, camMode === 'BULLET_TIME' && styles.activeBtn]} 
              onPress={() => handleSelectCam('BULLET_TIME')}
            >
              <Text style={styles.camBtnText}>⚡ MATRIX</Text>
            </TouchableOpacity>
          </View>

          {/* Snapshot Postcard Button */}
          <TouchableOpacity style={styles.captureBtn} onPress={handleCapturePhoto}>
            <Text style={styles.captureBtnText}>📸 CAPTURE POSTCARD</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlayContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    justifyContent: 'space-between',
    padding: 20,
    pointerEvents: 'box-none',
  },
  flashEffect: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: '#ffffff',
    opacity: 0.85,
    pointerEvents: 'none',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  titleBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
  },
  titleText: {
    color: '#38bdf8',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1.0,
  },
  subtitleText: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  closeBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.85)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fca5a5',
  },
  closeBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  postcardStamp: {
    position: 'absolute',
    bottom: 120,
    right: 24,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'flex-end',
    pointerEvents: 'none',
  },
  stampLogo: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  stampDestination: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
    marginTop: 2,
  },
  stampStats: {
    color: '#94a3b8',
    fontSize: 10,
    marginTop: 2,
  },
  bottomDock: {
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  timelineBar: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 3,
    marginBottom: 14,
    overflow: 'hidden',
  },
  timelineProgress: {
    height: '100%',
    backgroundColor: '#00ffff',
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  playbackGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  controlBtn: {
    backgroundColor: '#0284c7',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  btnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  speedBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  speedBtnText: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '700',
  },
  cameraGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  camBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  camBtnText: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '700',
  },
  activeBtn: {
    backgroundColor: '#38bdf8',
  },
  captureBtn: {
    backgroundColor: '#eab308',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  captureBtnText: {
    color: '#0f172a',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
});
