// Session Logbook & Splits Timeline Component
// Chronological cards of all runs, chairlifts, and lodge breaks with GPX export

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { mountainTrackerService } from '../../services';
import { soundEngine } from '../SoundEngine';

export function SessionLogbook({ summary = null, onExportSocial }) {
  const session = summary || mountainTrackerService.getSessionSummary();

  const handleDownloadGPX = () => {
    soundEngine.playPop?.();
    const gpxString = mountainTrackerService.generateGPX();
    if (typeof document !== 'undefined') {
      const blob = new Blob([gpxString], { type: 'application/gpx+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${session.resortId}_session_${session.date}.gpx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Session Hero Banner */}
      <View style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View>
            <Text style={styles.resortName}>{session.resortName.toUpperCase()}</Text>
            <Text style={styles.sessionDate}>{session.date} • FULL MOUNTAIN LOGBOOK</Text>
          </View>
          <TouchableOpacity style={styles.gpxButton} onPress={handleDownloadGPX}>
            <Text style={styles.gpxText}>EXPORT GPX</Text>
          </TouchableOpacity>
        </View>

        {/* Big Overall Stats */}
        <View style={styles.statsSummaryGrid}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>TOTAL VERT</Text>
            <Text style={styles.summaryVal}>{session.totalVerticalDropFt.toLocaleString()} <Text style={styles.summarySub}>FT</Text></Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>DISTANCE</Text>
            <Text style={styles.summaryVal}>{session.totalDistanceMiles} <Text style={styles.summarySub}>MI</Text></Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>TOP SPEED</Text>
            <Text style={styles.summaryVal}>{session.maxSpeedMph} <Text style={styles.summarySub}>MPH</Text></Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>RUNS DONE</Text>
            <Text style={[styles.summaryVal, { color: '#38bdf8' }]}>{session.totalRuns}</Text>
          </View>
        </View>

        {/* 4-Way Time Breakdown Bar */}
        <View style={styles.timePillRow}>
          <View style={styles.timePill}>
            <Text style={styles.timePillIcon}>⏱️</Text>
            <Text style={styles.timePillVal}>{session.totalMountainTimeFormatted} Mountain</Text>
          </View>
          <View style={styles.timePill}>
            <Text style={styles.timePillIcon}>🏂</Text>
            <Text style={styles.timePillVal}>{session.totalRidingTimeFormatted} Riding</Text>
          </View>
          <View style={styles.timePill}>
            <Text style={styles.timePillIcon}>🚡</Text>
            <Text style={styles.timePillVal}>{session.totalLiftTimeFormatted} Lifts</Text>
          </View>
          <View style={styles.timePill}>
            <Text style={styles.timePillIcon}>☕</Text>
            <Text style={styles.timePillVal}>{session.totalRestingTimeFormatted} Breaks</Text>
          </View>
        </View>
      </View>

      {/* Chronological Run & Lift Timeline */}
      <Text style={styles.timelineSectionTitle}>CHRONOLOGICAL MOUNTAIN SPLITS & RUNS</Text>

      {session.runs.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>⛷️</Text>
          <Text style={styles.emptyText}>No runs completed yet today.</Text>
          <Text style={styles.emptySub}>Start recording and descend a trail to generate your timeline!</Text>
        </View>
      ) : (
        session.runs.map((run, idx) => (
          <View key={run.id} style={styles.timelineCard}>
            <View style={styles.timelineLeftAccent} />
            <View style={styles.timelineBody}>
              <View style={styles.cardHeader}>
                <View style={styles.runBadgeGroup}>
                  <Text style={styles.runNumberBadge}>RUN #{run.runNumber}</Text>
                  <Text style={styles.trailTitle}>{run.trailName}</Text>
                </View>
                <Text style={styles.difficultyTag}>{run.trailDifficulty}</Text>
              </View>

              <View style={styles.metricsRow}>
                <View style={styles.metricCol}>
                  <Text style={styles.metricSubhead}>DURATION</Text>
                  <Text style={styles.metricBig}>{run.durationFormatted}</Text>
                </View>
                <View style={styles.metricCol}>
                  <Text style={styles.metricSubhead}>AVG SPEED</Text>
                  <Text style={styles.metricBig}>{run.averageSpeedMph} mph</Text>
                </View>
                <View style={styles.metricCol}>
                  <Text style={styles.metricSubhead}>MAX SPEED</Text>
                  <Text style={styles.metricBig}>{run.maxSpeedMph} mph</Text>
                </View>
                <View style={styles.metricCol}>
                  <Text style={styles.metricSubhead}>VERT DROP</Text>
                  <Text style={styles.metricBig}>{run.vertDropFt} ft</Text>
                </View>
              </View>
            </View>
          </View>
        ))
      )}

      {/* Export to Social Card CTA */}
      <TouchableOpacity style={styles.exportBannerButton} onPress={onExportSocial}>
        <Text style={styles.exportBannerText}>🎨 CUSTOMIZE & EXPORT SOCIAL STATS CARD</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  heroCard: {
    backgroundColor: '#0b1329',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#1e3a8a',
    marginBottom: 20,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  resortName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 1,
  },
  sessionDate: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94a3b8',
    marginTop: 2,
  },
  gpxButton: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  gpxText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  statsSummaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748b',
    marginBottom: 2,
  },
  summaryVal: {
    fontSize: 18,
    fontWeight: '900',
    color: '#f8fafc',
    fontVariant: ['tabular-nums'],
  },
  summarySub: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: '700',
  },
  timePillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 5,
  },
  timePillIcon: { fontSize: 12 },
  timePillVal: {
    color: '#cbd5e1',
    fontSize: 10,
    fontWeight: '700',
  },
  timelineSectionTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#94a3b8',
    letterSpacing: 1,
    marginBottom: 12,
  },
  emptyCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 20,
  },
  emptyIcon: { fontSize: 32, marginBottom: 8 },
  emptyText: { color: '#f8fafc', fontSize: 15, fontWeight: '800' },
  emptySub: { color: '#64748b', fontSize: 12, textAlign: 'center', marginTop: 4 },
  timelineCard: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  timelineLeftAccent: {
    width: 6,
    backgroundColor: '#22c55e',
  },
  timelineBody: {
    flex: 1,
    padding: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  runBadgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  runNumberBadge: {
    backgroundColor: '#2563eb',
    color: '#fff',
    fontSize: 10,
    fontWeight: '900',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  trailTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
  difficultyTag: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '700',
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(11, 19, 41, 0.6)',
    padding: 10,
    borderRadius: 10,
  },
  metricCol: {
    alignItems: 'center',
  },
  metricSubhead: {
    fontSize: 8,
    fontWeight: '800',
    color: '#64748b',
    marginBottom: 2,
  },
  metricBig: {
    fontSize: 14,
    fontWeight: '900',
    color: '#38bdf8',
    fontVariant: ['tabular-nums'],
  },
  exportBannerButton: {
    backgroundColor: '#7c3aed',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  exportBannerText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1,
  },
});
