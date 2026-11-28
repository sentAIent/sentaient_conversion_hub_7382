import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface CrowdPulseCardProps {
  venueName?: string;
  peakTime?: string;
}

export function CrowdPulseCard({
  venueName = 'This Venue',
  peakTime = '12:15 AM',
}: CrowdPulseCardProps) {
  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.badge}>
          <Ionicons name="analytics" size={12} color="#000" />
          <Text style={styles.badgeText}>LIVE CROWD PULSE</Text>
        </View>
        <Text style={styles.peakText}>Peak Energy: {peakTime}</Text>
      </View>

      <Text style={styles.title}>Audience Demographic & Vibe</Text>
      <Text style={styles.subtitle}>Privacy-preserving real-time aggregate of checked-in guests</Text>

      {/* Age Demographic Bar */}
      <View style={styles.demoSection}>
        <View style={styles.labelRow}>
          <Text style={styles.demoLabel}>AGE BREAKDOWN</Text>
          <Text style={styles.demoHighlight}>64% (21–25) • 28% (26–30) • 8% (31+)</Text>
        </View>
        <View style={styles.progressBarContainer}>
          <View style={[styles.progressSegment, { width: '64%', backgroundColor: '#00ffcc' }]} />
          <View style={[styles.progressSegment, { width: '28%', backgroundColor: '#a855f7' }]} />
          <View style={[styles.progressSegment, { width: '8%', backgroundColor: '#ff9100' }]} />
        </View>
      </View>

      {/* Gender Balance & Social Chemistry */}
      <View style={styles.ratioRow}>
        <View style={styles.ratioItem}>
          <Text style={styles.ratioValue}>52% 👩 / 48% 👨</Text>
          <Text style={styles.ratioLabel}>Crowd Ratio (Balanced)</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.ratioItem}>
          <Text style={styles.ratioValue}>94% Match</Text>
          <Text style={styles.ratioLabel}>Social Vibe Alignment</Text>
        </View>
      </View>

      {/* Vibe Fingerprint Badges */}
      <View style={styles.badgesContainer}>
        <View style={styles.vibeBadge}>
          <Text style={styles.vibeBadgeText}>#ElectronicVibes</Text>
        </View>
        <View style={[styles.vibeBadge, { borderColor: 'rgba(168, 85, 247, 0.4)' }]}>
          <Text style={[styles.vibeBadgeText, { color: '#d8b4fe' }]}>#CreativeTech</Text>
        </View>
        <View style={[styles.vibeBadge, { borderColor: 'rgba(255, 145, 0, 0.4)' }]}>
          <Text style={[styles.vibeBadgeText, { color: '#fed7aa' }]}>#CraftCocktails</Text>
        </View>
        <View style={styles.vibeBadge}>
          <Text style={styles.vibeBadgeText}>#HighEnergy</Text>
        </View>
      </View>

      {/* Hourly Energy Curve Timeline */}
      <View style={styles.timelineContainer}>
        <Text style={styles.timelineLabel}>ESTIMATED HOURLY RUSH CURVE</Text>
        <View style={styles.timelineGraph}>
          <View style={styles.timelineBarCol}>
            <View style={[styles.timelineBar, { height: 18, backgroundColor: '#334155' }]} />
            <Text style={styles.timelineTime}>10PM</Text>
          </View>
          <View style={styles.timelineBarCol}>
            <View style={[styles.timelineBar, { height: 32, backgroundColor: '#334155' }]} />
            <Text style={styles.timelineTime}>11PM</Text>
          </View>
          <View style={styles.timelineBarCol}>
            <View style={[styles.timelineBar, { height: 48, backgroundColor: '#00ffcc' }]} />
            <Text style={[styles.timelineTime, { color: '#00ffcc', fontWeight: '800' }]}>12AM 🔥</Text>
          </View>
          <View style={styles.timelineBarCol}>
            <View style={[styles.timelineBar, { height: 40, backgroundColor: '#a855f7' }]} />
            <Text style={styles.timelineTime}>1AM</Text>
          </View>
          <View style={styles.timelineBarCol}>
            <View style={[styles.timelineBar, { height: 22, backgroundColor: '#334155' }]} />
            <Text style={styles.timelineTime}>2AM</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#0c0c16',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 255, 204, 0.35)',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00ffcc',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  badgeText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '900',
  },
  peakText: {
    color: '#ff9100',
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 2,
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 11,
    marginBottom: 14,
  },
  demoSection: {
    marginBottom: 12,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  demoLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
  },
  demoHighlight: {
    color: '#cbd5e1',
    fontSize: 10,
    fontWeight: '700',
  },
  progressBarContainer: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: '#1e293b',
  },
  progressSegment: {
    height: '100%',
  },
  ratioRow: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 10,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
  },
  ratioItem: {
    flex: 1,
    alignItems: 'center',
  },
  ratioValue: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
  },
  ratioLabel: {
    color: '#64748b',
    fontSize: 10,
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: '#334155',
  },
  badgesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  vibeBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.3)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  vibeBadgeText: {
    color: '#00ffcc',
    fontSize: 11,
    fontWeight: '700',
  },
  timelineContainer: {
    backgroundColor: '#070a13',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  timelineLabel: {
    color: '#64748b',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  timelineGraph: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    height: 60,
  },
  timelineBarCol: {
    alignItems: 'center',
    gap: 4,
  },
  timelineBar: {
    width: 28,
    borderRadius: 4,
  },
  timelineTime: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '600',
  },
});
