// Live Mountain Tracker HUD Component
// Slopes-Grade Glare-Resistant Telemetry Dashboard

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { mountainTrackerService, TRACKER_STATES, RESORT_MOUNTAIN_REGISTRY } from '../../services';
import { soundEngine } from '../SoundEngine';

export function LiveMountainTracker({ onOpenMap, onOpenLogbook, onOpenSocialCard }) {
  const [telemetry, setTelemetry] = useState(mountainTrackerService.getLiveTelemetry());
  const [isSimulating, setIsSimulating] = useState(false);

  useEffect(() => {
    const unsubscribe = mountainTrackerService.subscribe((data) => {
      setTelemetry(data);
    });
    return () => unsubscribe();
  }, []);

  // Simulation loop for testing on-mountain runs with sub-second accuracy
  useEffect(() => {
    let simInterval = null;
    if (isSimulating) {
      let simStep = 0;
      let curAlt = 2200;
      let curLat = 50.1163;
      let curLng = -122.9574;

      simInterval = setInterval(() => {
        simStep++;
        let speed = 0;
        let alt = curAlt;

        // Simulate Run 1 (descending)
        if (simStep <= 18) {
          speed = 12 + Math.sin(simStep * 0.5) * 4 + (simStep * 0.8); // 12-26 m/s (~40-60 mph)
          alt -= 35;
          curLat += 0.0003;
          curLng += 0.0002;
        } 
        // Simulate Pause / Rest at mid-mountain lodge
        else if (simStep <= 24) {
          speed = 0.5;
        } 
        // Simulate Chairlift Ascent
        else if (simStep <= 38) {
          speed = 4.2; // 4.2 m/s chairlift speed
          alt += 25;
          curLat -= 0.0002;
          curLng -= 0.0001;
        } 
        // Simulate Run 2 (steep bowl descent)
        else {
          speed = 18 + Math.cos(simStep * 0.6) * 6;
          alt -= 45;
          curLat += 0.0004;
        }

        curAlt = Math.max(680, alt);
        mountainTrackerService.feedPositionUpdate({
          lat: curLat,
          lng: curLng,
          altitudeM: curAlt,
          speedMps: speed,
          timestamp: Date.now(),
        });
      }, 1000);
    }
    return () => {
      if (simInterval) clearInterval(simInterval);
    };
  }, [isSimulating]);

  const handleStart = () => {
    soundEngine.playPop?.();
    mountainTrackerService.startSession();
  };

  const handlePause = () => {
    soundEngine.playCarabinerSnap?.();
    if (telemetry.state === TRACKER_STATES.PAUSED) {
      mountainTrackerService.resumeSession();
    } else {
      mountainTrackerService.pauseSession();
    }
  };

  const handleStop = async () => {
    soundEngine.playPhotoFinishShutter?.();
    setIsSimulating(false);
    await mountainTrackerService.stopSession();
    if (onOpenLogbook) onOpenLogbook();
  };

  const toggleSimulate = () => {
    if (!isSimulating && telemetry.state === TRACKER_STATES.STOPPED) {
      mountainTrackerService.startSession();
    }
    setIsSimulating(p => !p);
  };

  const isRunning = telemetry.state === TRACKER_STATES.DESCENDING_RUN;
  const isLifting = telemetry.state === TRACKER_STATES.ASCENDING_LIFT;
  const isResting = telemetry.state === TRACKER_STATES.RESTING_BREAK;
  const isPaused = telemetry.state === TRACKER_STATES.PAUSED;
  const isStopped = telemetry.state === TRACKER_STATES.STOPPED;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Top Banner: Resort & Status */}
      <View style={styles.headerCard}>
        <View style={styles.headerLeft}>
          <Text style={styles.resortName}>{telemetry.resortName.toUpperCase()}</Text>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, isRunning ? styles.dotGreen : (isLifting ? styles.dotCyan : (isResting ? styles.dotOrange : styles.dotGray))]} />
            <Text style={styles.statusText}>
              {isRunning ? 'DESCENDING RUN IN PROGRESS' : (isLifting ? 'ASCENDING CHAIRLIFT' : (isResting ? 'RESTING / BREAK AT LODGE' : (isPaused ? 'SESSION PAUSED' : 'READY TO RECORD')))}
            </Text>
          </View>
        </View>

        <TouchableOpacity 
          style={[styles.simButton, isSimulating && styles.simButtonActive]} 
          onPress={toggleSimulate}
        >
          <Text style={styles.simButtonText}>{isSimulating ? 'SIM: ON' : 'TEST GPS SIM'}</Text>
        </TouchableOpacity>
      </View>

      {/* Main Glare-Resistant Telemetry Readout */}
      <View style={styles.primaryMetricGrid}>
        {/* Instantaneous Speed */}
        <View style={styles.largeMetricBox}>
          <Text style={styles.metricLabel}>CURRENT SPEED</Text>
          <View style={styles.speedRow}>
            <Text style={styles.giantSpeed}>{telemetry.currentSpeedMph}</Text>
            <Text style={styles.unitText}>MPH</Text>
          </View>
          <Text style={styles.metricSub}>{telemetry.currentSpeedKmh} KM/H • MAX {telemetry.maxSpeedMph} MPH</Text>
        </View>

        {/* Acceleration & G-Force */}
        <View style={styles.largeMetricBox}>
          <Text style={styles.metricLabel}>DYNAMICS & G-FORCE</Text>
          <View style={styles.speedRow}>
            <Text style={styles.giantSpeed}>{telemetry.currentGForce}</Text>
            <Text style={styles.unitText}>G</Text>
          </View>
          <Text style={styles.metricSub}>ACCEL: {telemetry.currentAccelerationMps2} m/s² • PEAK {telemetry.maxGForce}G</Text>
        </View>
      </View>

      {/* Secondary Metrics Row: Vertical Drop, Distance, Altitude */}
      <View style={styles.secondaryGrid}>
        <View style={styles.secondaryBox}>
          <Text style={styles.smallLabel}>TOTAL VERTICAL</Text>
          <Text style={styles.mediumValue}>{telemetry.totalVerticalDropFt.toLocaleString()} <Text style={styles.subUnit}>FT</Text></Text>
          <Text style={styles.captionText}>{telemetry.totalVerticalDropM.toLocaleString()} M descended</Text>
        </View>

        <View style={styles.secondaryBox}>
          <Text style={styles.smallLabel}>DISTANCE</Text>
          <Text style={styles.mediumValue}>{telemetry.totalDistanceMiles} <Text style={styles.subUnit}>MI</Text></Text>
          <Text style={styles.captionText}>{telemetry.totalDistanceKm} KM covered</Text>
        </View>

        <View style={styles.secondaryBox}>
          <Text style={styles.smallLabel}>ELEVATION</Text>
          <Text style={styles.mediumValue}>{telemetry.currentElevationFt.toLocaleString()} <Text style={styles.subUnit}>FT</Text></Text>
          <Text style={styles.captionText}>Peak {telemetry.peakElevationFt.toLocaleString()} ft</Text>
        </View>

        <View style={styles.secondaryBox}>
          <Text style={styles.smallLabel}>RUNS DONE</Text>
          <Text style={[styles.mediumValue, { color: '#38bdf8' }]}>{telemetry.completedRunsCount}</Text>
          <Text style={styles.captionText}>{telemetry.completedLiftsCount} lifts ridden</Text>
        </View>
      </View>

      {/* Active Run Banner (If in run: Top-to-Bottom Stopwatch & Rolling Avg Speed) */}
      {telemetry.currentRun && (
        <View style={styles.activeRunCard}>
          <View style={styles.runHeader}>
            <Text style={styles.runBadge}>RUN #{telemetry.currentRun.runNumber}</Text>
            <Text style={styles.trailName}>{telemetry.currentRun.trailName}</Text>
            <Text style={[styles.diffTag, { backgroundColor: telemetry.currentRun.trailDifficulty === 'DOUBLE_BLACK' ? '#000' : '#1e3a8a' }]}>
              {telemetry.currentRun.trailDifficulty}
            </Text>
          </View>

          <View style={styles.runStatsRow}>
            <View style={styles.runStatCol}>
              <Text style={styles.runStatLabel}>RUN DURATION</Text>
              <Text style={styles.runStatVal}>{telemetry.currentRun.durationFormatted}</Text>
            </View>
            <View style={styles.runStatCol}>
              <Text style={styles.runStatLabel}>RUN AVG SPEED</Text>
              <Text style={styles.runStatVal}>{telemetry.currentRun.averageSpeedMph} mph</Text>
            </View>
            <View style={styles.runStatCol}>
              <Text style={styles.runStatLabel}>RUN VERTICAL</Text>
              <Text style={styles.runStatVal}>{telemetry.currentRun.currentVertDropFt} ft</Text>
            </View>
          </View>
        </View>
      )}

      {/* Active Lift Banner (If ascending lift) */}
      {telemetry.currentLift && (
        <View style={[styles.activeRunCard, { borderColor: '#06b6d4' }]}>
          <View style={styles.runHeader}>
            <Text style={[styles.runBadge, { backgroundColor: '#06b6d4' }]}>LIFT #{telemetry.currentLift.liftNumber}</Text>
            <Text style={styles.trailName}>{telemetry.currentLift.name}</Text>
            <Text style={styles.diffTag}>{telemetry.currentLift.type}</Text>
          </View>
          <View style={styles.runStatsRow}>
            <View style={styles.runStatCol}>
              <Text style={styles.runStatLabel}>ASCENT TIME</Text>
              <Text style={styles.runStatVal}>{telemetry.currentLift.durationFormatted}</Text>
            </View>
            <View style={styles.runStatCol}>
              <Text style={styles.runStatLabel}>VERT GAIN</Text>
              <Text style={styles.runStatVal}>+{telemetry.currentLift.vertGainFt} ft</Text>
            </View>
          </View>
        </View>
      )}

      {/* Exhaustive 4-Way Time Categorization Matrix */}
      <View style={styles.timeBreakdownCard}>
        <Text style={styles.sectionTitle}>⏱️ EXHAUSTIVE TIME ON MOUNTAIN</Text>
        
        <View style={styles.timeGrid}>
          <View style={styles.timeItem}>
            <Text style={styles.timeItemIcon}>🏔️</Text>
            <Text style={styles.timeItemVal}>{telemetry.totalMountainTimeFormatted}</Text>
            <Text style={styles.timeItemLabel}>TOTAL MOUNTAIN</Text>
          </View>

          <View style={styles.timeItem}>
            <Text style={styles.timeItemIcon}>🏂</Text>
            <Text style={[styles.timeItemVal, { color: '#22c55e' }]}>{telemetry.totalRidingTimeFormatted}</Text>
            <Text style={styles.timeItemLabel}>TIME RIDING</Text>
          </View>

          <View style={styles.timeItem}>
            <Text style={styles.timeItemIcon}>🚡</Text>
            <Text style={[styles.timeItemVal, { color: '#38bdf8' }]}>{telemetry.totalLiftTimeFormatted}</Text>
            <Text style={styles.timeItemLabel}>TIME ON LIFTS</Text>
          </View>

          <View style={styles.timeItem}>
            <Text style={styles.timeItemIcon}>☕</Text>
            <Text style={[styles.timeItemVal, { color: '#f59e0b' }]}>{telemetry.totalRestingTimeFormatted}</Text>
            <Text style={styles.timeItemLabel}>REST & LODGE BREAKS</Text>
          </View>
        </View>
      </View>

      {/* Main Control Action Dock */}
      <View style={styles.controlDock}>
        {isStopped ? (
          <TouchableOpacity style={styles.primaryActionButton} onPress={handleStart}>
            <Text style={styles.actionButtonText}>▶ START RECORDING</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.actionButtonGroup}>
            <TouchableOpacity style={styles.pauseButton} onPress={handlePause}>
              <Text style={styles.actionButtonText}>{isPaused ? '▶ RESUME' : '⏸ PAUSE'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.stopButton} onPress={handleStop}>
              <Text style={styles.actionButtonText}>⏹ FINISH DAY</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Quick Navigation Links */}
      <View style={styles.navRow}>
        <TouchableOpacity style={styles.navLinkButton} onPress={onOpenMap}>
          <Text style={styles.navLinkText}>🗺️ Mountain Trail Map & Paths</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navLinkButton} onPress={onOpenLogbook}>
          <Text style={styles.navLinkText}>📖 Day Logbook & Splits</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.navLinkButton, { backgroundColor: '#7c3aed' }]} onPress={onOpenSocialCard}>
          <Text style={styles.navLinkText}>🎨 Social Media Export Studio</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  headerCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 16,
  },
  headerLeft: {
    flex: 1,
  },
  resortName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#f8fafc',
    letterSpacing: 1,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  dotGreen: { backgroundColor: '#22c55e' },
  dotCyan: { backgroundColor: '#06b6d4' },
  dotOrange: { backgroundColor: '#f59e0b' },
  dotGray: { backgroundColor: '#64748b' },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 0.5,
  },
  simButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#1e293b',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#38bdf8',
  },
  simButtonActive: {
    backgroundColor: '#0284c7',
  },
  simButtonText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
  },
  primaryMetricGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  largeMetricBox: {
    flex: 1,
    backgroundColor: '#0b1329',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 1,
    marginBottom: 6,
  },
  speedRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  giantSpeed: {
    fontSize: 48,
    fontWeight: '900',
    color: '#ffffff',
    fontVariant: ['tabular-nums'],
  },
  unitText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#38bdf8',
    marginLeft: 6,
  },
  metricSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 6,
    fontWeight: '600',
  },
  secondaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  secondaryBox: {
    width: '48%',
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  smallLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.5,
  },
  mediumValue: {
    fontSize: 22,
    fontWeight: '900',
    color: '#f8fafc',
    marginVertical: 4,
    fontVariant: ['tabular-nums'],
  },
  subUnit: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '700',
  },
  captionText: {
    fontSize: 10,
    color: '#94a3b8',
  },
  activeRunCard: {
    backgroundColor: '#0c1a30',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#3b82f6',
    marginBottom: 16,
  },
  runHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  runBadge: {
    backgroundColor: '#2563eb',
    color: '#fff',
    fontSize: 10,
    fontWeight: '900',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  trailName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
    flex: 1,
  },
  diffTag: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#334155',
  },
  runStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  runStatCol: {
    alignItems: 'center',
  },
  runStatLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 2,
  },
  runStatVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#38bdf8',
    fontVariant: ['tabular-nums'],
  },
  timeBreakdownCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#94a3b8',
    letterSpacing: 1,
    marginBottom: 14,
  },
  timeGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timeItem: {
    alignItems: 'center',
    flex: 1,
  },
  timeItemIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  timeItemVal: {
    fontSize: 15,
    fontWeight: '900',
    color: '#f8fafc',
    marginBottom: 2,
    fontVariant: ['tabular-nums'],
  },
  timeItemLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: '#64748b',
    textAlign: 'center',
  },
  controlDock: {
    marginBottom: 20,
  },
  primaryActionButton: {
    backgroundColor: '#0284c7',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  actionButtonGroup: {
    flexDirection: 'row',
    gap: 12,
  },
  pauseButton: {
    flex: 1,
    backgroundColor: '#eab308',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
  },
  stopButton: {
    flex: 1,
    backgroundColor: '#ef4444',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1,
  },
  navRow: {
    gap: 10,
  },
  navLinkButton: {
    backgroundColor: '#1e293b',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  navLinkText: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '700',
  },
});
