
// Shredder Lift Line & Rider Matchmaking Component
// Nearby Rider Cards, Carpools & Mountain Meetups

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { shredderSocialService } from '../../services';
import { soundEngine } from '../SoundEngine';

export function ShredderLiftLine() {
  const [activeTab, setActiveTab] = useState('RIDERS'); // 'RIDERS', 'CARPOOLS'
  const [mountainFilter, setMountainFilter] = useState('ALL');
  const [riders, setRiders] = useState(shredderSocialService.getRiders());
  const [carpools, setCarpools] = useState(shredderSocialService.getCarpools());
  const [connectedRiders, setConnectedRiders] = useState({});

  const handleConnect = (riderId) => {
    soundEngine.playPop?.();
    setConnectedRiders(p => ({ ...p, [riderId]: true }));
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Platform Banner */}
      <View style={styles.banner}>
        <View>
          <Text style={styles.bannerTitle}>🎿 SHREDDER LIFT LINE</Text>
          <Text style={styles.bannerSub}>Find Riding Partners, Park Crews & Alpine Carpools</Text>
        </View>

        <View style={styles.tabToggleRow}>
          <TouchableOpacity 
            style={[styles.toggleBtn, activeTab === 'RIDERS' && styles.toggleBtnActive]} 
            onPress={() => setActiveTab('RIDERS')}
          >
            <Text style={styles.toggleText}>Riders ({riders.length})</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.toggleBtn, activeTab === 'CARPOOLS' && styles.toggleBtnActive]} 
            onPress={() => setActiveTab('CARPOOLS')}
          >
            <Text style={styles.toggleText}>Carpools ({carpools.length})</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* RIDERS TAB */}
      {activeTab === 'RIDERS' && (
        <View style={styles.cardStream}>
          {riders.map((rider) => (
            <View key={rider.id} style={styles.riderCard}>
              <View style={styles.riderHeader}>
                <Text style={styles.riderAvatar}>{rider.avatar}</Text>
                <View style={styles.riderMeta}>
                  <View style={styles.riderNameLine}>
                    <Text style={styles.riderName}>{rider.name}</Text>
                    {rider.isOnline && <View style={styles.onlineDot} />}
                  </View>
                  <Text style={styles.riderTag}>{rider.tag} • {rider.passType}</Text>
                </View>
                <View style={styles.badgePill}>
                  <Text style={styles.badgeText}>{rider.badge}</Text>
                </View>
              </View>

              <Text style={styles.bioText}>"{rider.bio}"</Text>

              {/* Rider Attributes */}
              <View style={styles.attributesRow}>
                <View style={styles.attrPill}>
                  <Text style={styles.attrLabel}>STANCE</Text>
                  <Text style={styles.attrVal}>{rider.stance}</Text>
                </View>
                <View style={styles.attrPill}>
                  <Text style={styles.attrLabel}>STYLE</Text>
                  <Text style={styles.attrVal}>{rider.style}</Text>
                </View>
                <View style={styles.attrPill}>
                  <Text style={styles.attrLabel}>DAYS ON SNOW</Text>
                  <Text style={[styles.attrVal, { color: '#38bdf8' }]}>{rider.daysOnSnow}</Text>
                </View>
              </View>

              {/* Action */}
              <TouchableOpacity 
                style={[styles.connectButton, connectedRiders[rider.id] && styles.connectedButton]}
                onPress={() => handleConnect(rider.id)}
              >
                <Text style={styles.connectText}>
                  {connectedRiders[rider.id] ? '✓ CONNECTED • HIT UP ON LIFT 4' : 'HIT UP FOR LAPS'}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* CARPOOLS TAB */}
      {activeTab === 'CARPOOLS' && (
        <View style={styles.cardStream}>
          {carpools.map((cp) => (
            <View key={cp.id} style={styles.carpoolCard}>
              <View style={styles.cpHeader}>
                <View>
                  <Text style={styles.cpDest}>{cp.destinationResort.toUpperCase()}</Text>
                  <Text style={styles.cpDepart}>Departing: {cp.departureLocation}</Text>
                </View>
                <View style={styles.seatsBadge}>
                  <Text style={styles.seatsText}>{cp.seatsAvailable} SEATS LEFT</Text>
                </View>
              </View>

              <View style={styles.cpDetailsGrid}>
                <Text style={styles.cpDetailItem}>⏱️ {cp.departureTime}</Text>
                <Text style={styles.cpDetailItem}>🏂 {cp.gearCapacity}</Text>
                <Text style={styles.cpDetailItem}>☕ {cp.passShare}</Text>
              </View>

              <Text style={styles.cpNotes}>Rig: {cp.notes}</Text>

              <TouchableOpacity style={styles.requestSeatButton} onPress={() => soundEngine.playPop?.()}>
                <Text style={styles.requestSeatText}>REQUEST CARPOOL SPOT</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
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
  banner: {
    backgroundColor: '#0b1329',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e3a8a',
    marginBottom: 16,
  },
  bannerTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 1,
  },
  bannerSub: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 2,
    marginBottom: 12,
  },
  tabToggleRow: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    borderRadius: 10,
    padding: 3,
    borderWidth: 1,
    borderColor: '#334155',
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  toggleBtnActive: {
    backgroundColor: '#0284c7',
  },
  toggleText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  cardStream: {
    gap: 14,
  },
  riderCard: {
    backgroundColor: '#0f172a',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  riderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  riderAvatar: {
    fontSize: 28,
    marginRight: 10,
  },
  riderMeta: {
    flex: 1,
  },
  riderNameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  riderName: {
    fontSize: 14,
    fontWeight: '900',
    color: '#f8fafc',
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22c55e',
  },
  riderTag: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '600',
  },
  badgePill: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#0284c7',
  },
  badgeText: {
    color: '#38bdf8',
    fontSize: 9,
    fontWeight: '800',
  },
  bioText: {
    color: '#cbd5e1',
    fontSize: 12,
    lineHeight: 16,
    fontStyle: 'italic',
    marginBottom: 12,
  },
  attributesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(11, 19, 41, 0.6)',
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  attrPill: {
    alignItems: 'center',
  },
  attrLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: '#64748b',
    marginBottom: 2,
  },
  attrVal: {
    fontSize: 11,
    fontWeight: '800',
    color: '#f8fafc',
  },
  connectButton: {
    backgroundColor: '#0284c7',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  connectedButton: {
    backgroundColor: '#16a34a',
  },
  connectText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  carpoolCard: {
    backgroundColor: '#0f172a',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  cpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cpDest: {
    fontSize: 14,
    fontWeight: '900',
    color: '#f8fafc',
    letterSpacing: 0.5,
  },
  cpDepart: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 2,
  },
  seatsBadge: {
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#22c55e',
  },
  seatsText: {
    color: '#22c55e',
    fontSize: 9,
    fontWeight: '800',
  },
  cpDetailsGrid: {
    backgroundColor: 'rgba(11, 19, 41, 0.6)',
    padding: 10,
    borderRadius: 10,
    gap: 4,
    marginBottom: 10,
  },
  cpDetailItem: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '600',
  },
  cpNotes: {
    color: '#64748b',
    fontSize: 10,
    marginBottom: 12,
  },
  requestSeatButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  requestSeatText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
