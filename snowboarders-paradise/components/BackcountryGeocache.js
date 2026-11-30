// Asynchronous Ghost Line Stash & Backcountry Geocaching System
// 6 Secret weatherproof military ammo can caches with GPS wrist altimeter/bearing radar,
// dual metal latch audio, rare loot (NOS canisters, gold whistles, retro boards), and persistence.

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

export const SECRET_GEOCACHES = [
  {
    id: 'needle_spine',
    name: 'Needle Peak Ridge Ammo Can',
    x: -120,
    z: 980,
    elevation: '3,480m',
    lootName: 'NOS Nitro Boost Tank & Red Bull Decal',
    rewardPts: 2500,
  },
  {
    id: 'ice_waterfall',
    name: 'Frozen Waterfall Alcove Crate',
    x: 35,
    z: 320,
    elevation: '2,650m',
    lootName: '18K Solid Gold Avalanche Whistle',
    rewardPts: 3000,
  },
  {
    id: 'pillow_forest',
    name: 'Hokkaido Pillow Clearing Box',
    x: -80,
    z: -80,
    elevation: '2,150m',
    lootName: 'Burton [ak] Carbon Topsheet Stash',
    rewardPts: 2000,
  },
  {
    id: 'bec_rosses',
    name: 'Bec des Rosses Couloir Cache',
    x: 90,
    z: -450,
    elevation: '3,220m',
    lootName: 'Arc’teryx GORE-TEX Pro Decal & Gold Chain',
    rewardPts: 3500,
  },
  {
    id: 'glacial_chasm',
    name: 'Glacial Chasm Overhang Crate',
    x: 140,
    z: 210,
    elevation: '2,780m',
    lootName: 'Oakley Prizm Polarized Lens Optics',
    rewardPts: 2800,
  },
  {
    id: 'radar_summit',
    name: 'Summit Radar Dome Peak Stash',
    x: -30,
    z: -620,
    elevation: '3,840m',
    lootName: '1994 Kemper Retro Swallowtail Snowboard',
    rewardPts: 5000,
  },
];

export function BackcountryGeocache({ playerPos, onCacheOpened }) {
  const [openedCaches, setOpenedCaches] = useState({});
  const lastRadarTime = useRef(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('snowboard_opened_geocaches');
      if (saved) setOpenedCaches(JSON.parse(saved));
    } catch (_) {}
  }, []);

  const openCache = (cache) => {
    if (openedCaches[cache.id]) return;
    soundEngine.playGeocacheOpen?.();
    soundEngine.playCashRegister?.();
    soundEngine.triggerHaptic?.('heavy', 250);

    const updated = { ...openedCaches, [cache.id]: true };
    setOpenedCaches(updated);
    try {
      localStorage.setItem('snowboard_opened_geocaches', JSON.stringify(updated));
    } catch (_) {}

    if (typeof window !== 'undefined') {
      window.totalScore = (window.totalScore || 0) + cache.rewardPts;
      if (window.onTrickLanded) {
        window.onTrickLanded(`GEOCACHE OPENED: ${cache.lootName}! 🎁`, cache.rewardPts);
      }
    }
    if (onCacheOpened) onCacheOpened(cache);
  };

  useFrame((state) => {
    const p = playerPos || (typeof window !== 'undefined' ? window.playerWorldPos : null);
    if (!p) return;

    // Find closest unopened geocache
    let closestDist = Infinity;
    let closestCache = null;

    SECRET_GEOCACHES.forEach((c) => {
      const dist = Math.hypot(c.x - p.x, c.z - p.z);
      if (dist < closestDist) {
        closestDist = dist;
        closestCache = c;
      }
    });

    if (closestCache && typeof window !== 'undefined') {
      window.closestGeocacheDist = Math.round(closestDist);
      window.closestGeocacheName = closestCache.name;

      // Radar pulse chirps when within 35m
      const now = state.clock.getElapsedTime();
      const pulseInterval = Math.max(0.2, closestDist / 25.0);
      if (closestDist < 35 && now - lastRadarTime.current > pulseInterval) {
        lastRadarTime.current = now;
        const proxNorm = Math.max(0, 1.0 - closestDist / 35.0);
        soundEngine.playRadarPulse?.(proxNorm);
      }

      // Auto-prompt interaction when within 3.5m
      if (closestDist < 3.5 && !openedCaches[closestCache.id]) {
        window.canOpenGeocache = true;
        window.activeGeocacheToOpen = closestCache;
      } else {
        window.canOpenGeocache = false;
        window.activeGeocacheToOpen = null;
      }
    }
  });

  return (
    <group>
      {SECRET_GEOCACHES.map((cache) => {
        const y = getTerrainHeight(cache.x, cache.z);
        const isOpened = Boolean(openedCaches[cache.id]);

        return (
          <group key={cache.id} position={[cache.x, y + 0.15, cache.z]}>
            {/* 3D Military Weatherproof Steel Ammo Can Box */}
            <mesh position={[0, 0.18, 0]}>
              <boxGeometry args={[0.55, 0.36, 0.85]} />
              <meshStandardMaterial
                color={isOpened ? '#475569' : '#15803d'}
                roughness={0.7}
                metalness={0.6}
              />
            </mesh>

            {/* Heavy Latch Lid */}
            <mesh position={[0, isOpened ? 0.42 : 0.36, isOpened ? 0.2 : 0]} rotation={[isOpened ? -0.4 : 0, 0, 0]}>
              <boxGeometry args={[0.58, 0.08, 0.88]} />
              <meshStandardMaterial color={isOpened ? '#64748b' : '#166534'} metalness={0.8} />
            </mesh>

            {/* Carrying Steel Handle */}
            <mesh position={[0, isOpened ? 0.48 : 0.42, isOpened ? 0.2 : 0]}>
              <boxGeometry args={[0.22, 0.06, 0.08]} />
              <meshStandardMaterial color="#334155" metalness={0.9} />
            </mesh>

            {/* Fluorescent Survey Marker Stake & Ribbon */}
            <mesh position={[0.4, 0.75, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 1.5, 6]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
            <mesh position={[0.4, 1.45, 0]}>
              <boxGeometry args={[0.35, 0.22, 0.02]} />
              <meshStandardMaterial
                color={isOpened ? '#94a3b8' : '#ec4899'}
                emissive={isOpened ? '#000000' : '#db2777'}
                emissiveIntensity={isOpened ? 0 : 0.8}
              />
            </mesh>

            {/* Glowing Locator Pulse (turns off when opened) */}
            {!isOpened && (
              <pointLight color="#22c55e" intensity={2.0} distance={18} position={[0, 0.6, 0]} />
            )}
          </group>
        );
      })}
    </group>
  );
}

// 2D Wrist GPS Altimeter & Geocache Radar HUD
export function GeocacheGPSHUD({ isOpen = false, onToggle }) {
  const [distance, setDistance] = useState(0);
  const [cacheName, setCacheName] = useState('Needle Peak Ridge Ammo Can');
  const [canOpen, setCanOpen] = useState(false);
  const [altitude, setAltitude] = useState(2400);
  const [heading, setHeading] = useState(180);
  const [openedCount, setOpenedCount] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window === 'undefined') return;
      setDistance(window.closestGeocacheDist || 0);
      setCacheName(window.closestGeocacheName || 'Needle Peak Ridge Ammo Can');
      setCanOpen(Boolean(window.canOpenGeocache));

      const p = window.playerWorldPos;
      if (p) {
        setAltitude(Math.round(p.y + 1420));
        const rotY = (window.playerCurrentRotY || 0) * (180 / Math.PI);
        setHeading(Math.round((rotY % 360 + 360) % 360));
      }

      try {
        const saved = localStorage.getItem('snowboard_opened_geocaches');
        if (saved) setOpenedCount(Object.keys(JSON.parse(saved)).length);
      } catch (_) {}
    }, 120);
    return () => clearInterval(interval);
  }, []);

  const handleOpenClick = () => {
    if (typeof window !== 'undefined' && window.activeGeocacheToOpen) {
      soundEngine.playGeocacheOpen?.();
      soundEngine.playCashRegister?.();
      soundEngine.triggerHaptic?.('heavy', 250);

      try {
        const saved = JSON.parse(localStorage.getItem('snowboard_opened_geocaches') || '{}');
        saved[window.activeGeocacheToOpen.id] = true;
        localStorage.setItem('snowboard_opened_geocaches', JSON.stringify(saved));
        setOpenedCount(Object.keys(saved).length);
      } catch (_) {}

      if (window.onTrickLanded) {
        window.onTrickLanded(`GEOCACHE REVEALED: ${window.activeGeocacheToOpen.lootName}! 🎁`, window.activeGeocacheToOpen.rewardPts);
      }
      window.canOpenGeocache = false;
      window.activeGeocacheToOpen = null;
    }
  };

  if (!isOpen) return null;

  return (
    <View style={styles.gpsContainer} pointerEvents="box-none">
      <View style={styles.gpsWatchFrame}>
        {/* Top Header */}
        <View style={styles.gpsHeader}>
          <Text style={styles.brandText}>SUUNTO CORE ALTIMETER</Text>
          <Text style={styles.cacheCountText}>{openedCount} / {SECRET_GEOCACHES.length} STASHES</Text>
        </View>

        {/* Primary Digital Display */}
        <View style={styles.displayRow}>
          <View style={styles.digitBox}>
            <Text style={styles.digitVal}>{altitude}m</Text>
            <Text style={styles.digitLbl}>BARO ALT</Text>
          </View>
          <View style={styles.digitBox}>
            <Text style={styles.digitVal}>{heading}°</Text>
            <Text style={styles.digitLbl}>COMPASS</Text>
          </View>
          <View style={styles.digitBox}>
            <Text style={[styles.digitVal, distance < 20 && { color: '#22c55e' }]}>{distance}m</Text>
            <Text style={styles.digitLbl}>RADAR DIST</Text>
          </View>
        </View>

        {/* Geocache Radar Tracker Box */}
        <View style={styles.radarCard}>
          <Text style={styles.radarTitle}>NEAREST SECRET STASH:</Text>
          <Text style={styles.radarCacheName}>{cacheName}</Text>
          <View style={styles.radarSignalBar}>
            <View
              style={[
                styles.radarSignalFill,
                { width: `${Math.max(5, Math.min(100, (1 - distance / 150) * 100))}%` },
                distance < 25 && { backgroundColor: '#22c55e' },
              ]}
            />
          </View>
        </View>

        {/* Interaction Button when close */}
        {canOpen && (
          <TouchableOpacity style={styles.openButton} onPress={handleOpenClick}>
            <Text style={styles.openButtonText}>🔓 UNLATCH AMMO CAN [OPEN STASH]</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gpsContainer: {
    position: 'absolute',
    bottom: 95,
    right: 20,
    zIndex: 925,
    pointerEvents: 'box-none',
  },
  gpsWatchFrame: {
    width: 310,
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#22c55e',
    shadowColor: '#22c55e',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  gpsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(34, 197, 94, 0.25)',
    paddingBottom: 6,
    marginBottom: 6,
  },
  brandText: {
    color: '#22c55e',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  cacheCountText: {
    color: '#a7f3d0',
    fontSize: 9,
    fontWeight: '800',
  },
  displayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginVertical: 4,
  },
  digitBox: {
    alignItems: 'center',
  },
  digitVal: {
    color: '#f8fafc',
    fontSize: 12,
    fontWeight: '900',
  },
  digitLbl: {
    color: '#64748b',
    fontSize: 7,
    fontWeight: '800',
    marginTop: 1,
  },
  radarCard: {
    backgroundColor: 'rgba(2, 44, 34, 0.7)',
    borderRadius: 8,
    padding: 8,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.4)',
  },
  radarTitle: {
    color: '#86efac',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  radarCacheName: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
    marginTop: 2,
  },
  radarSignalBar: {
    height: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 3,
    marginTop: 6,
    overflow: 'hidden',
  },
  radarSignalFill: {
    height: '100%',
    backgroundColor: '#06b6d4',
    borderRadius: 3,
  },
  openButton: {
    backgroundColor: 'rgba(34, 197, 94, 0.35)',
    borderRadius: 7,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#22c55e',
    marginTop: 4,
  },
  openButtonText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
});
