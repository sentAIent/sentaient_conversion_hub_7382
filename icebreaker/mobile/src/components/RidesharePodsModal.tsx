import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { triggerHaptic } from '../utils/haptics';

interface RidesharePodsModalProps {
  visible: boolean;
  onClose: () => void;
  currentVenue?: string;
}

interface PodMember {
  id: string;
  name: string;
  avatarUrl: string;
  isVerified: boolean;
  distance: string;
}

const NEIGHBORHOODS = [
  { id: 'williamsburg', name: 'Williamsburg / Greenpoint', estCostSolo: 76, estCostPod: 19 },
  { id: 'les', name: 'Lower East Side / East Village', estCostSolo: 68, estCostPod: 17 },
  { id: 'bushwick', name: 'Bushwick / Ridgewood', estCostSolo: 84, estCostPod: 21 },
  { id: 'downtown', name: 'SoHo / Tribeca / FiDi', estCostSolo: 72, estCostPod: 18 },
  { id: 'uptown', name: 'Upper West / Harlem', estCostSolo: 92, estCostPod: 23 },
];

const INITIAL_MEMBERS: PodMember[] = [
  {
    id: 'u1',
    name: 'Maya S.',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    isVerified: true,
    distance: 'Inside venue (Main Bar)',
  },
  {
    id: 'u2',
    name: 'Jordan L.',
    avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
    isVerified: true,
    distance: 'Patio (15m away)',
  },
  {
    id: 'u3',
    name: 'Chloe K.',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150',
    isVerified: true,
    distance: 'Coat Check (25m away)',
  },
];

export function RidesharePodsModal({
  visible,
  onClose,
  currentVenue = 'Neon Underground',
}: RidesharePodsModalProps) {
  const [selectedNeighborhood, setSelectedNeighborhood] = useState(NEIGHBORHOODS[0]);
  const [femaleOnly, setFemaleOnly] = useState(false);
  const [hasJoined, setHasJoined] = useState(false);
  const [members, setMembers] = useState<PodMember[]>(INITIAL_MEMBERS);

  const handleJoinPod = () => {
    triggerHaptic('success');
    setHasJoined(true);
    Alert.alert(
      '🚗 Rideshare Pod Locked!',
      `You joined the ${selectedNeighborhood.name} pod!\n\nDriver: Carlos (Black Suburban)\nETA: 4 mins at Venue Main Exit.\nYour locked fare: $${selectedNeighborhood.estCostPod}.00 (Saved $${selectedNeighborhood.estCostSolo - selectedNeighborhood.estCostPod}.00)`,
      [{ text: 'Awesome! Open Live Map', onPress: () => {} }]
    );
  };

  const handleReset = () => {
    setHasJoined(false);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleReset}>
      <BlurView intensity={95} tint="dark" style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <View style={styles.badgeRow}>
                <View style={styles.surgeBadge}>
                  <Ionicons name="flash" size={12} color="#000" />
                  <Text style={styles.surgeBadgeText}>SURGE-BUSTER • 2:00 AM</Text>
                </View>
              </View>
              <Text style={styles.title}>Rideshare Pods</Text>
              <Text style={styles.subtitle}>Leaving from {currentVenue}</Text>
            </View>
            <TouchableOpacity onPress={handleReset} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Safety Mode Toggle */}
            <View style={styles.safetyCard}>
              <View style={styles.safetyInfo}>
                <Ionicons name="shield-checkmark" size={20} color="#00ffcc" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.safetyTitle}>Female-Only Pod Matching</Text>
                  <Text style={styles.safetyDesc}>Only match with verified female nightlife guests.</Text>
                </View>
              </View>
              <Switch
                value={femaleOnly}
                onValueChange={(val) => {
                  triggerHaptic('light');
                  setFemaleOnly(val);
                }}
                trackColor={{ false: '#334155', true: '#00ffcc' }}
                thumbColor="#fff"
              />
            </View>

            {/* Neighborhood Destination Selector */}
            <Text style={styles.sectionHeader}>SELECT YOUR DROP-OFF ZONE</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.neighborhoodScroll}>
              {NEIGHBORHOODS.map((nh) => {
                const isSelected = selectedNeighborhood.id === nh.id;
                return (
                  <TouchableOpacity
                    key={nh.id}
                    style={[styles.nhChip, isSelected && styles.nhChipActive]}
                    onPress={() => {
                      triggerHaptic('light');
                      setSelectedNeighborhood(nh);
                    }}
                  >
                    <Text style={[styles.nhText, isSelected && styles.nhTextActive]}>{nh.name}</Text>
                    <Text style={[styles.nhSavings, isSelected && styles.nhSavingsActive]}>
                      ${nh.estCostPod} <Text style={{ fontSize: 10 }}>(-75%)</Text>
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Savings Comparison Card */}
            <View style={styles.savingsCard}>
              <View style={styles.savingsRow}>
                <View>
                  <Text style={styles.savingsLabel}>SOLO UBER XL</Text>
                  <Text style={styles.soloPrice}>${selectedNeighborhood.estCostSolo}.00</Text>
                </View>
                <Ionicons name="arrow-forward" size={20} color="#64748b" />
                <View>
                  <Text style={styles.savingsLabel}>YOUR POD SHARE</Text>
                  <Text style={styles.podPrice}>${selectedNeighborhood.estCostPod}.00</Text>
                </View>
                <View style={styles.savingsBadge}>
                  <Text style={styles.savingsBadgeText}>SAVE ${selectedNeighborhood.estCostSolo - selectedNeighborhood.estCostPod}</Text>
                </View>
              </View>
            </View>

            {/* Current Pod Members */}
            <Text style={styles.sectionHeader}>VERIFIED POD MEMBERS IN VENUE ({members.length}/4 SPOTS)</Text>
            <View style={styles.membersList}>
              {members.map((m) => (
                <View key={m.id} style={styles.memberRow}>
                  <Image source={{ uri: m.avatarUrl }} style={styles.avatar} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Text style={styles.memberName}>{m.name}</Text>
                      {m.isVerified && <Ionicons name="checkmark-circle" size={14} color="#00ffcc" />}
                    </View>
                    <Text style={styles.memberLoc}>{m.distance}</Text>
                  </View>
                  <View style={styles.readyBadge}>
                    <Text style={styles.readyText}>READY</Text>
                  </View>
                </View>
              ))}

              {/* Empty Pod Spot */}
              <View style={styles.emptySpotRow}>
                <View style={styles.emptyAvatar}>
                  <Ionicons name="person-add" size={18} color="#00ffcc" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.emptyTitle}>You (Spot #4)</Text>
                  <Text style={styles.emptySubtitle}>Locks in the 75% savings for everyone</Text>
                </View>
              </View>
            </View>

            {/* Rendezvous Instructions */}
            <View style={styles.rendezvousCard}>
              <Ionicons name="location" size={18} color="#ff9100" />
              <Text style={styles.rendezvousText}>
                Rendezvous Point: <Text style={{ color: '#fff', fontWeight: '800' }}>Venue Front Coat Check / Main Doors</Text>. Driver will text group chat on arrival.
              </Text>
            </View>
          </ScrollView>

          {/* Action Button */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.joinBtn, hasJoined && styles.joinedBtn]}
              onPress={handleJoinPod}
              disabled={hasJoined}
            >
              <Ionicons name={hasJoined ? 'checkmark-circle' : 'car'} size={20} color="#000" />
              <Text style={styles.joinBtnText}>
                {hasJoined ? 'Pod Confirmed • Car Arriving (4m)' : `Lock In & Split Ride ($${selectedNeighborhood.estCostPod}.00)`}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
  },
  modalContainer: {
    backgroundColor: '#0a0a14',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '90%',
    paddingBottom: 36,
    borderTopWidth: 1.5,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.3)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  badgeRow: {
    marginBottom: 6,
  },
  surgeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ff9100',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
    alignSelf: 'flex-start',
  },
  surgeBadgeText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '900',
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  content: {
    paddingHorizontal: 20,
  },
  safetyCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 255, 204, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.25)',
    borderRadius: 14,
    padding: 14,
    marginTop: 16,
    marginBottom: 16,
  },
  safetyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 10,
  },
  safetyTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
  },
  safetyDesc: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  sectionHeader: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
    marginTop: 6,
  },
  neighborhoodScroll: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  nhChip: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  nhChipActive: {
    backgroundColor: 'rgba(0, 255, 204, 0.15)',
    borderColor: '#00ffcc',
  },
  nhText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '700',
  },
  nhTextActive: {
    color: '#fff',
  },
  nhSavings: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 4,
  },
  nhSavingsActive: {
    color: '#00ffcc',
  },
  savingsCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 16,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  savingsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  savingsLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 2,
  },
  soloPrice: {
    color: '#ef4444',
    fontSize: 18,
    fontWeight: '900',
    textDecorationLine: 'line-through',
  },
  podPrice: {
    color: '#00ffcc',
    fontSize: 22,
    fontWeight: '900',
  },
  savingsBadge: {
    backgroundColor: 'rgba(0, 255, 204, 0.15)',
    borderWidth: 1,
    borderColor: '#00ffcc',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  savingsBadgeText: {
    color: '#00ffcc',
    fontSize: 11,
    fontWeight: '900',
  },
  membersList: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    gap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#00ffcc',
  },
  memberName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  memberLoc: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  readyBadge: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  readyText: {
    color: '#22c55e',
    fontSize: 10,
    fontWeight: '900',
  },
  emptySpotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 10,
    gap: 12,
  },
  emptyAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#00ffcc',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 255, 204, 0.05)',
  },
  emptyTitle: {
    color: '#00ffcc',
    fontSize: 13,
    fontWeight: '800',
  },
  emptySubtitle: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 1,
  },
  rendezvousCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1c1917',
    borderWidth: 1,
    borderColor: 'rgba(255, 145, 0, 0.4)',
    borderRadius: 12,
    padding: 12,
    gap: 10,
    marginBottom: 20,
  },
  rendezvousText: {
    color: '#d6d3d1',
    fontSize: 12,
    lineHeight: 16,
    flex: 1,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
  },
  joinedBtn: {
    backgroundColor: '#22c55e',
  },
  joinBtnText: {
    color: '#000',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
});
