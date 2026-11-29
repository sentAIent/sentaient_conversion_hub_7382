
// Friend Radar & Private Squad Leaderboard Component
// Live Member Positions, Statuses, and Daily/Season Vert Leaderboards

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { shredderSocialService } from '../../services';
import { soundEngine } from '../SoundEngine';

export function FriendRadar() {
  const [squad, setSquad] = useState(shredderSocialService.getSquadLeaderboard());
  const [lastPing, setLastPing] = useState(null);

  const handleSendPing = (msg) => {
    soundEngine.playPop?.();
    setLastPing(msg);
    setTimeout(() => setLastPing(null), 3000);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Radar Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>📡 SQUAD RADAR & LIVE LEADERBOARD</Text>
          <Text style={styles.subTitle}>Real-time Mountain Coordinates & Squad Telemetry</Text>
        </View>
      </View>

      {/* Quick Squad Ping Buttons */}
      <Text style={styles.sectionLabel}>QUICK MOUNTAIN PINGS</Text>
      <View style={styles.pingRow}>
        {[
          '📍 At Mid-Mountain Lodge',
          '🚡 Meeting at Lift 4',
          '🏂 Dropping into Symphony Bowl',
          '☕ Break for Lunch',
        ].map((ping, idx) => (
          <TouchableOpacity key={idx} style={styles.pingBtn} onPress={() => handleSendPing(ping)}>
            <Text style={styles.pingText}>{ping}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {lastPing && (
        <View style={styles.pingNotice}>
          <Text style={styles.pingNoticeText}>✓ PING BROADCASTED TO SQUAD: "{lastPing}"</Text>
        </View>
      )}

      {/* Live Mountain Squad Leaderboard */}
      <Text style={styles.sectionLabel}>TODAY'S VERTICAL & SPEED LEADERBOARD</Text>
      <View style={styles.squadList}>
        {squad.map((member, idx) => (
          <View key={member.id} style={styles.memberCard}>
            <View style={styles.rankBadge}>
              <Text style={styles.rankNum}>#{idx + 1}</Text>
            </View>

            <View style={styles.memberInfo}>
              <Text style={styles.memberName}>{member.name}</Text>
              <Text style={styles.memberStatus}>📍 {member.status}</Text>
            </View>

            <View style={styles.memberStats}>
              <Text style={styles.memberVert}>{member.vertFt.toLocaleString()} FT</Text>
              <Text style={styles.memberSpeed}>{member.topSpeedMph} MPH • {member.runs} runs</Text>
            </View>
          </View>
        ))}
      </View>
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
  header: {
    backgroundColor: '#0b1329',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e3a8a',
    marginBottom: 16,
  },
  title: {
    fontSize: 15,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 1,
  },
  subTitle: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1,
    marginBottom: 8,
    marginTop: 10,
  },
  pingRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  pingBtn: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  pingText: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '700',
  },
  pingNotice: {
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#22c55e',
    marginBottom: 14,
  },
  pingNoticeText: {
    color: '#22c55e',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },
  squadList: {
    gap: 10,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rankNum: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '900',
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#f8fafc',
  },
  memberStatus: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 2,
  },
  memberStats: {
    alignItems: 'flex-end',
  },
  memberVert: {
    fontSize: 16,
    fontWeight: '900',
    color: '#22c55e',
    fontVariant: ['tabular-nums'],
  },
  memberSpeed: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 2,
  },
});
