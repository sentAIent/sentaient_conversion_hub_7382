// Interactive Mountain Run Map Component
// Displays resort trails, lifts, and exact GPS run paths with speed heatmaps

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { RESORT_MOUNTAIN_REGISTRY } from '../../services';

export function MountainRunMap({ resortId = 'whistler', runs = [], onSelectRun }) {
  const resort = RESORT_MOUNTAIN_REGISTRY[resortId] || RESORT_MOUNTAIN_REGISTRY.whistler;
  const [selectedRunId, setSelectedRunId] = useState('ALL');
  const [displayMode, setDisplayMode] = useState('TRAILS'); // 'TRAILS', 'SPEED_HEATMAP'

  // Synthetic sample runs if no active session runs exist yet
  const displayRuns = runs.length > 0 ? runs : [
    {
      id: 'demo_run_1',
      runNumber: 1,
      trailName: 'Dave Murray Downhill',
      trailDifficulty: 'DOUBLE_BLACK',
      durationFormatted: '4m 12s',
      averageSpeedMph: 29.8,
      maxSpeedMph: 44.2,
      vertDropFt: 2140,
      path: [
        { x: 50, y: 40, speed: 20 },
        { x: 80, y: 75, speed: 32 },
        { x: 120, y: 130, speed: 44 },
        { x: 160, y: 190, speed: 38 },
        { x: 190, y: 250, speed: 24 },
      ],
    },
    {
      id: 'demo_run_2',
      runNumber: 2,
      trailName: 'Peak to Creek',
      trailDifficulty: 'BLACK',
      durationFormatted: '9m 45s',
      averageSpeedMph: 41.6,
      maxSpeedMph: 52.8,
      vertDropFt: 4978,
      path: [
        { x: 220, y: 30, speed: 25 },
        { x: 200, y: 90, speed: 45 },
        { x: 170, y: 160, speed: 52 },
        { x: 130, y: 220, speed: 48 },
        { x: 80, y: 280, speed: 35 },
      ],
    },
  ];

  const selectedRun = displayRuns.find(r => r.id === selectedRunId);

  return (
    <View style={styles.container}>
      {/* Top Controls: Run Filter & Map Layers */}
      <View style={styles.header}>
        <View>
          <Text style={styles.resortTitle}>{resort.name.toUpperCase()}</Text>
          <Text style={styles.subTitle}>Interactive Mountain Run Paths & Topo Map</Text>
        </View>

        <View style={styles.layerButtons}>
          <TouchableOpacity 
            style={[styles.layerBtn, displayMode === 'TRAILS' && styles.layerBtnActive]}
            onPress={() => setDisplayMode('TRAILS')}
          >
            <Text style={styles.layerBtnText}>Trails</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.layerBtn, displayMode === 'SPEED_HEATMAP' && styles.layerBtnActive]}
            onPress={() => setDisplayMode('SPEED_HEATMAP')}
          >
            <Text style={styles.layerBtnText}>Speed Heatmap</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 2D Vector Mountain Map Canvas */}
      <View style={styles.mapCanvas}>
        {/* Mountain Contour Background */}
        <View style={styles.peakSummitBadge}>
          <Text style={styles.summitText}>▲ Summit {resort.peakElevationM}m</Text>
        </View>
        <View style={styles.baseVillageBadge}>
          <Text style={styles.baseText}>▼ Base Village {resort.baseElevationM}m</Text>
        </View>

        {/* Trail Vectors Graphic Simulation */}
        <View style={styles.trailNetwork}>
          {resort.trails.map((t, idx) => (
            <View key={t.id} style={[styles.trailLine, { top: 40 + idx * 45, left: 30 + (idx % 2) * 50 }]}>
              <View style={[styles.diffMarker, t.difficulty === 'DOUBLE_BLACK' ? styles.markerDoubleBlack : (t.difficulty === 'BLACK' ? styles.markerBlack : styles.markerBlue)]} />
              <Text style={styles.trailLabel}>{t.name} ({Math.round(t.vertDropM * 3.28084)} ft vert)</Text>
            </View>
          ))}
        </View>

        {/* Lift Cableway Vector Lines */}
        <View style={styles.liftOverlay}>
          {resort.lifts.map((lift, i) => (
            <View key={lift.id} style={[styles.liftPath, { right: 20 + i * 40 }]}>
              <Text style={styles.liftIcon}>🚡</Text>
              <Text style={styles.liftLabel}>{lift.name}</Text>
            </View>
          ))}
        </View>

        {/* Exact GPS Run Paths Overlaid */}
        {displayRuns.map((run) => {
          if (selectedRunId !== 'ALL' && selectedRunId !== run.id) return null;
          return (
            <View key={run.id} style={styles.runBreadcrumbGroup}>
              {run.path && run.path.map((pt, pIdx) => (
                <View 
                  key={pIdx} 
                  style={[
                    styles.breadcrumbDot,
                    {
                      left: pt.x || (60 + pIdx * 30),
                      top: pt.y || (50 + pIdx * 45),
                      backgroundColor: displayMode === 'SPEED_HEATMAP' 
                        ? (pt.speed > 40 ? '#ef4444' : (pt.speed > 25 ? '#eab308' : '#38bdf8'))
                        : '#22c55e',
                    }
                  ]}
                />
              ))}
            </View>
          );
        })}
      </View>

      {/* Run Selector Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.runChipScroll}>
        <TouchableOpacity 
          style={[styles.runChip, selectedRunId === 'ALL' && styles.runChipActive]}
          onPress={() => setSelectedRunId('ALL')}
        >
          <Text style={[styles.runChipText, selectedRunId === 'ALL' && styles.runChipTextActive]}>
            All Runs ({displayRuns.length})
          </Text>
        </TouchableOpacity>

        {displayRuns.map(run => (
          <TouchableOpacity 
            key={run.id} 
            style={[styles.runChip, selectedRunId === run.id && styles.runChipActive]}
            onPress={() => setSelectedRunId(run.id)}
          >
            <Text style={[styles.runChipText, selectedRunId === run.id && styles.runChipTextActive]}>
              Run #{run.runNumber}: {run.trailName}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Selected Run Detailed Inspector Card */}
      {selectedRun && (
        <View style={styles.inspectorCard}>
          <View style={styles.inspectorHeader}>
            <Text style={styles.inspectorTitle}>RUN #{selectedRun.runNumber} — {selectedRun.trailName.toUpperCase()}</Text>
            <Text style={styles.inspectorBadge}>{selectedRun.trailDifficulty}</Text>
          </View>

          <View style={styles.inspectorGrid}>
            <View style={styles.inspectStat}>
              <Text style={styles.inspectStatLabel}>TOP-TO-BOTTOM TIME</Text>
              <Text style={styles.inspectStatVal}>{selectedRun.durationFormatted}</Text>
            </View>
            <View style={styles.inspectStat}>
              <Text style={styles.inspectStatLabel}>AVG SPEED</Text>
              <Text style={styles.inspectStatVal}>{selectedRun.averageSpeedMph} MPH</Text>
            </View>
            <View style={styles.inspectStat}>
              <Text style={styles.inspectStatLabel}>MAX SPEED</Text>
              <Text style={styles.inspectStatVal}>{selectedRun.maxSpeedMph} MPH</Text>
            </View>
            <View style={styles.inspectStat}>
              <Text style={styles.inspectStatLabel}>VERT DROP</Text>
              <Text style={styles.inspectStatVal}>{selectedRun.vertDropFt} FT</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  resortTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#f8fafc',
    letterSpacing: 1,
  },
  subTitle: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  layerButtons: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    overflow: 'hidden',
  },
  layerBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  layerBtnActive: {
    backgroundColor: '#0284c7',
  },
  layerBtnText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  mapCanvas: {
    height: 320,
    backgroundColor: '#0b1329',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1e3a8a',
    position: 'relative',
    overflow: 'hidden',
    marginBottom: 14,
  },
  peakSummitBadge: {
    position: 'absolute',
    top: 10,
    left: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  summitText: {
    color: '#38bdf8',
    fontSize: 10,
    fontWeight: '800',
  },
  baseVillageBadge: {
    position: 'absolute',
    bottom: 10,
    left: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  baseText: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '800',
  },
  trailNetwork: {
    position: 'absolute',
    inset: 0,
  },
  trailLine: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    opacity: 0.85,
  },
  diffMarker: {
    width: 8,
    height: 8,
  },
  markerDoubleBlack: { backgroundColor: '#000', borderWidth: 1, borderColor: '#fff' },
  markerBlack: { backgroundColor: '#0f172a', transform: [{ rotate: '45deg' }] },
  markerBlue: { backgroundColor: '#2563eb' },
  trailLabel: {
    color: '#cbd5e1',
    fontSize: 9,
    fontWeight: '600',
  },
  liftOverlay: {
    position: 'absolute',
    top: 20,
    bottom: 30,
    right: 10,
    flexDirection: 'row',
    gap: 15,
  },
  liftPath: {
    alignItems: 'center',
    justifyContent: 'space-between',
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(239, 68, 68, 0.6)',
    borderStyle: 'dashed',
    paddingLeft: 4,
  },
  liftIcon: { fontSize: 12 },
  liftLabel: {
    color: '#ef4444',
    fontSize: 8,
    fontWeight: '800',
    transform: [{ rotate: '90deg' }],
  },
  runBreadcrumbGroup: {
    position: 'absolute',
    inset: 0,
  },
  breadcrumbDot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 3,
  },
  runChipScroll: {
    flexGrow: 0,
    marginBottom: 12,
  },
  runChip: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  runChipActive: {
    backgroundColor: '#0284c7',
    borderColor: '#38bdf8',
  },
  runChipText: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '700',
  },
  runChipTextActive: {
    color: '#ffffff',
  },
  inspectorCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#38bdf8',
  },
  inspectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  inspectorTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#f8fafc',
    letterSpacing: 0.5,
  },
  inspectorBadge: {
    backgroundColor: '#1e3a8a',
    color: '#93c5fd',
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  inspectorGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  inspectStat: {
    alignItems: 'center',
  },
  inspectStatLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: '#64748b',
    marginBottom: 2,
  },
  inspectStatVal: {
    fontSize: 14,
    fontWeight: '900',
    color: '#38bdf8',
    fontVariant: ['tabular-nums'],
  },
});
