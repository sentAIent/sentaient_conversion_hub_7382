// Multi-Day Backcountry Hut-to-Hut Traverse & Expedition Campaign
// 4-Stage Haute Route / Continental Traverse linking Valley Staging to Summit Heli-Lodge,
// with 3D trail marker cairns, wood stove hearth resting (+20% wax speed buff), and Avalanche Bulletin.

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { soundEngine } from './SoundEngine';

export const TRAVERSE_STAGES = [
  {
    id: 1,
    name: 'Valley Staging Trailhead',
    x: 0,
    z: 750,
    elevation: '1,420m',
    desc: 'Base valley expedition staging camp & route registration.',
  },
  {
    id: 2,
    name: 'Dawn Patrol Yurt & Wax Bench',
    x: -95,
    z: 380,
    elevation: '2,240m',
    desc: 'Mid-mountain yurt refuge with cast-iron wood stove & ski wax bench.',
  },
  {
    id: 3,
    name: 'High-Angle Portaledge Bivouac',
    x: 120,
    z: 100,
    elevation: '2,890m',
    desc: 'Suspended nylon cliff bivouac overlooking 50° glaciated couloir.',
  },
  {
    id: 4,
    name: 'Summit Heli-Lodge & Barrel Sauna',
    x: -40,
    z: -350,
    elevation: '3,550m',
    desc: 'Highest alpine refuge with geothermal barrel sauna & panoramic spine views.',
  },
];

export function BackcountryTraverse({ playerPos, onStageComplete }) {
  const [currentStageIdx, setCurrentStageIdx] = useState(0);
  const [hasRestedAtCurrentHut, setHasRestedAtCurrentHut] = useState(false);

  useFrame((state, delta) => {
    const p = playerPos || (typeof window !== 'undefined' ? window.playerWorldPos : null);
    if (!p) return;

    const targetStage = TRAVERSE_STAGES[currentStageIdx];
    if (targetStage) {
      const dist = Math.hypot(targetStage.x - p.x, targetStage.z - p.z);
      if (dist < 14.0) {
        if (!hasRestedAtCurrentHut) {
          setHasRestedAtCurrentHut(true);
          soundEngine.playCarabinerSnap?.();
          soundEngine.playFireplaceCrackling?.();
          if (typeof window !== 'undefined') {
            window.activeWaxCompound = 'high_fluor';
            window.traverseCurrentStage = targetStage.name;
            if (window.onTrickLanded) {
              window.onTrickLanded(`EXPEDITION CHECKPOINT: ${targetStage.name}! 🏔️`, 1500);
            }
          }
          if (onStageComplete) onStageComplete(targetStage);
        }
      } else if (dist > 35.0 && hasRestedAtCurrentHut) {
        // Advanced past current hut, arm next stage
        if (currentStageIdx < TRAVERSE_STAGES.length - 1) {
          setCurrentStageIdx((prev) => prev + 1);
          setHasRestedAtCurrentHut(false);
        }
      }
    }
  });

  return (
    <group>
      {/* 3D Alpine Trail Marker Cairns & Directional Wooden Signposts */}
      {TRAVERSE_STAGES.map((stg) => {
        const y = getTerrainHeight(stg.x, stg.z);
        return (
          <group key={stg.id} position={[stg.x, y, stg.z]}>
            {/* Stone Cairn Base */}
            <mesh position={[0, 0.4, 0]}>
              <cylinderGeometry args={[0.5, 0.8, 0.8, 7]} />
              <meshStandardMaterial color="#64748b" roughness={0.95} />
            </mesh>
            <mesh position={[0, 0.9, 0]}>
              <cylinderGeometry args={[0.3, 0.45, 0.6, 6]} />
              <meshStandardMaterial color="#475569" roughness={0.9} />
            </mesh>

            {/* Timber Trail Signpost */}
            <mesh position={[0, 1.6, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 1.4, 8]} />
              <meshStandardMaterial color="#78350f" roughness={0.8} />
            </mesh>

            {/* High-Visibility Reflective Orange Trail Marker Flag */}
            <mesh position={[0.25, 2.1, 0]}>
              <boxGeometry args={[0.5, 0.3, 0.04]} />
              <meshStandardMaterial color="#ea580c" emissive="#c2410c" emissiveIntensity={0.6} />
            </mesh>

            {/* Directional Arrow Board */}
            <mesh position={[0, 1.8, 0.15]}>
              <boxGeometry args={[1.2, 0.35, 0.08]} />
              <meshStandardMaterial color="#b45309" roughness={0.7} />
            </mesh>

            {/* Golden Hearth Cabin Glow Beacon */}
            <pointLight color="#f59e0b" intensity={2.5} distance={24} position={[0, 2.2, 0]} />
          </group>
        );
      })}
    </group>
  );
}

// 2D Expedition Traverse & Avalanche Bulletin HUD
export function BackcountryTraverseHUD({ isOpen = false, onToggle }) {
  const [activeStage, setActiveStage] = useState(TRAVERSE_STAGES[0]);
  const [distToHut, setDistToHut] = useState(0);
  const [elevationGain, setElevationGain] = useState(1420);
  const [avalancheRisk, setAvalancheRisk] = useState('CONSIDERABLE');
  const [snowpackName, setSnowpackName] = useState('Champagne Powder');
  const [hasWaxBuff, setHasWaxBuff] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof window === 'undefined') return;
      const p = window.playerWorldPos;
      if (p) {
        setElevationGain(Math.round(p.y + 1420));
        const target = TRAVERSE_STAGES.find((s) => s.name === window.traverseCurrentStage) || TRAVERSE_STAGES[1];
        setActiveStage(target);
        const d = Math.round(Math.hypot(target.x - p.x, target.z - p.z));
        setDistToHut(d);
      }
      setSnowpackName(window.snowpackCondition || 'Champagne Powder');
      setHasWaxBuff(Boolean(window.activeWaxCompound && window.activeWaxCompound !== 'none'));
    }, 150);
    return () => clearInterval(interval);
  }, []);

  const handleRestHearth = () => {
    soundEngine.playFireplaceCrackling?.();
    soundEngine.playCarabinerSnap?.();
    if (typeof window !== 'undefined') {
      window.activeWaxCompound = 'high_fluor';
      window.playerStamina = 100;
      if (window.showBanner) {
        window.showBanner('🔥 WARMED BY HEARTH: STAMINA RESTORED & +20% HOT WAX SPEED BUFF!');
      }
    }
  };

  if (!isOpen) return null;

  return (
    <View style={styles.hudContainer} pointerEvents="box-none">
      <View style={styles.traverseCard}>
        {/* Header */}
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>🏔️ HAUTE ROUTE CONTINENTAL TRAVERSE</Text>
          <View style={[styles.riskBadge, avalancheRisk === 'CONSIDERABLE' ? styles.riskOrange : styles.riskGreen]}>
            <Text style={styles.riskText}>AVALANCHE: {avalancheRisk}</Text>
          </View>
        </View>

        {/* Route Progress Dots */}
        <View style={styles.stagesRow}>
          {TRAVERSE_STAGES.map((stg, idx) => (
            <View key={stg.id} style={styles.stageDotContainer}>
              <View style={[styles.stageDot, activeStage.id >= stg.id && styles.stageDotActive]} />
              <Text style={styles.stageNumber}>S{idx + 1}</Text>
            </View>
          ))}
        </View>

        {/* Current Target Landmark */}
        <View style={styles.targetBox}>
          <Text style={styles.targetLabel}>NEXT REFUGE CHECKPOINT:</Text>
          <Text style={styles.targetName}>{activeStage.name}</Text>
          <Text style={styles.targetDetails}>
            {distToHut}m DISTANCE • ELEVATION: {activeStage.elevation}
          </Text>
        </View>

        {/* Telemetry Row */}
        <View style={styles.telemetryRow}>
          <View style={styles.telemetryItem}>
            <Text style={styles.telemetryVal}>{elevationGain}m</Text>
            <Text style={styles.telemetryLbl}>TOTAL ALTITUDE</Text>
          </View>
          <View style={styles.telemetryItem}>
            <Text style={styles.telemetryVal}>{snowpackName.split(' ')[0]}</Text>
            <Text style={styles.telemetryLbl}>SURFACE PACK</Text>
          </View>
          <View style={styles.telemetryItem}>
            <Text style={[styles.telemetryVal, hasWaxBuff && { color: '#00e5ff' }]}>
              {hasWaxBuff ? '+20% BUFF' : 'DRY WAX'}
            </Text>
            <Text style={styles.telemetryLbl}>GLIDE TUNE</Text>
          </View>
        </View>

        {/* Rest by Wood Stove Hearth Button */}
        <TouchableOpacity style={styles.restButton} onPress={handleRestHearth}>
          <Text style={styles.restButtonText}>🔥 REST BY CABIN HEARTH (+20% WAX BUFF)</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hudContainer: {
    position: 'absolute',
    top: 75,
    right: 20,
    zIndex: 920,
    pointerEvents: 'box-none',
  },
  traverseCard: {
    width: 320,
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#f59e0b',
    shadowColor: '#f59e0b',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerTitle: {
    color: '#f59e0b',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  riskBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  riskOrange: {
    backgroundColor: 'rgba(234, 88, 12, 0.3)',
    borderWidth: 1,
    borderColor: '#ea580c',
  },
  riskGreen: {
    backgroundColor: 'rgba(16, 185, 129, 0.3)',
    borderWidth: 1,
    borderColor: '#10b981',
  },
  riskText: {
    color: '#ffffff',
    fontSize: 8,
    fontWeight: '900',
  },
  stagesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginVertical: 6,
  },
  stageDotContainer: {
    alignItems: 'center',
  },
  stageDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#334155',
    borderWidth: 1.5,
    borderColor: '#64748b',
    marginBottom: 2,
  },
  stageDotActive: {
    backgroundColor: '#f59e0b',
    borderColor: '#ffffff',
  },
  stageNumber: {
    color: '#94a3b8',
    fontSize: 8,
    fontWeight: '700',
  },
  targetBox: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 8,
    padding: 8,
    marginVertical: 4,
    borderLeftWidth: 3,
    borderLeftColor: '#f59e0b',
  },
  targetLabel: {
    color: '#94a3b8',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  targetName: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
    marginTop: 2,
  },
  targetDetails: {
    color: '#cbd5e1',
    fontSize: 9,
    fontWeight: '600',
    marginTop: 2,
  },
  telemetryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 6,
    paddingHorizontal: 4,
  },
  telemetryItem: {
    alignItems: 'center',
  },
  telemetryVal: {
    color: '#f8fafc',
    fontSize: 11,
    fontWeight: '900',
  },
  telemetryLbl: {
    color: '#64748b',
    fontSize: 7,
    fontWeight: '800',
    marginTop: 1,
  },
  restButton: {
    backgroundColor: 'rgba(180, 83, 9, 0.4)',
    borderRadius: 6,
    paddingVertical: 7,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f59e0b',
    marginTop: 4,
  },
  restButtonText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
