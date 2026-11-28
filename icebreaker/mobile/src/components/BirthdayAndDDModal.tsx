import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { gql, useQuery, useMutation } from '@apollo/client';
import { triggerHaptic } from '../utils/haptics';

const GET_PERK_THRESHOLDS = gql`
  query GetBirthdayAndDDConfig($venueId: String!) {
    getVenuePerkConfig(venueId: $venueId) {
      birthdayPerkText
      birthdayMinCrew
      ddPerkText
      ddMinCrew
    }
  }
`;

const CREATE_BIRTHDAY_POOL = gql`
  mutation CreateBirthdayPool($venueId: String!, $honoreeName: String!, $targetAmount: Float!, $crewSize: Int!) {
    createBirthdayPool(venueId: $venueId, honoreeName: $honoreeName, targetAmount: $targetAmount, crewSize: $crewSize) {
      id
      perkUnlocked
      perkText
      minCrewThreshold
    }
  }
`;

const CLAIM_DD_PASS = gql`
  mutation ClaimDesignatedDriverPass($venueId: String!, $crewSize: Int!) {
    claimDesignatedDriverPass(venueId: $venueId, crewSize: $crewSize) {
      id
      perkSummary
      status
    }
  }
`;

interface BirthdayAndDDModalProps {
  visible: boolean;
  onClose: () => void;
  venueId?: string;
  venueName?: string;
}

export function BirthdayAndDDModal({ visible, onClose, venueId = 'venue-1', venueName = 'Neon Underground' }: BirthdayAndDDModalProps) {
  const { data } = useQuery(GET_PERK_THRESHOLDS, { variables: { venueId }, skip: !visible });
  const [createPool] = useMutation(CREATE_BIRTHDAY_POOL);
  const [claimDD] = useMutation(CLAIM_DD_PASS);

  const [crewSize, setCrewSize] = useState(4);
  const [poolUnlocked, setPoolUnlocked] = useState(false);
  const [ddActive, setDdActive] = useState(false);

  const bdayPerk = data?.getVenuePerkConfig?.birthdayPerkText ?? 'Free Champagne Sparkler + VIP Line-Skip';
  const bdayMin = data?.getVenuePerkConfig?.birthdayMinCrew ?? 4;
  const ddPerk = data?.getVenuePerkConfig?.ddPerkText ?? 'Free Unlimited Mocktails & Red Bulls + Priority Valet';
  const ddMin = data?.getVenuePerkConfig?.ddMinCrew ?? 2;

  const handleStartBirthdayPool = async () => {
    triggerHaptic('success');
    const unlocked = crewSize >= bdayMin;
    setPoolUnlocked(unlocked);
    try {
      await createPool({ variables: { venueId, honoreeName: 'Alex’s Birthday', targetAmount: 250, crewSize } });
    } catch {
      // Offline optimistic fallback
    }
    Alert.alert(
      unlocked ? '🎂 Birthday Perk Unlocked!' : '🎂 Birthday Pool Created',
      unlocked
        ? `Crew size (${crewSize}) meets the ${bdayMin}+ guest threshold!\nUnlocked: ${bdayPerk}`
        : `Add ${bdayMin - crewSize} more friend(s) to unlock: ${bdayPerk}`
    );
  };

  const handleClaimDD = async () => {
    if (crewSize < ddMin) {
      Alert.alert('Threshold Not Met', `Requires ${ddMin}+ crew members checked in to unlock: ${ddPerk}`);
      return;
    }
    triggerHaptic('success');
    setDdActive(true);
    try {
      await claimDD({ variables: { venueId, crewSize } });
    } catch {
      // Offline optimistic fallback
    }
    Alert.alert('🚘 Verified DD Badge Active!', `Unlocked at ${venueName}:\n${ddPerk}`);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.backdrop}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View>
              <Text style={styles.badge}>🎂 CREW CELEBRATIONS & SOBER WINGMAN</Text>
              <Text style={styles.title}>Birthday Pool & DD Perks</Text>
              <Text style={styles.subtitle}>{venueName} • Transparent venue unlock thresholds</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <View style={styles.crewRow}>
              <Text style={styles.crewLabel}>Your Checked-In Crew Size: <Text style={{ color: '#00ffcc' }}>{crewSize}</Text></Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity style={styles.stepBtn} onPress={() => setCrewSize((c) => Math.max(1, c - 1))}>
                  <Text style={styles.stepText}>-</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.stepBtn} onPress={() => setCrewSize((c) => c + 1)}>
                  <Text style={styles.stepText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>🎂 Birthday & Milestone Gift Pool</Text>
              <Text style={styles.perkText}>Reward: {bdayPerk}</Text>
              <Text style={styles.thresholdText}>
                Threshold: Requires {bdayMin}+ crew members ({crewSize >= bdayMin ? '✓ Threshold Met!' : `${bdayMin - crewSize} more needed`})
              </Text>
              <TouchableOpacity style={styles.bdayBtn} onPress={handleStartBirthdayPool}>
                <Text style={styles.btnText}>{poolUnlocked ? 'Pool Active & Perk Unlocked ✓' : 'Launch $250 Birthday Crew Pool'}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>🚘 Designated Driver (DD) Rewards</Text>
              <Text style={styles.perkText}>Reward: {ddPerk}</Text>
              <Text style={styles.thresholdText}>
                Threshold: Requires {ddMin}+ crew members ({crewSize >= ddMin ? '✓ Threshold Met!' : `${ddMin - crewSize} more needed`})
              </Text>
              <TouchableOpacity style={[styles.ddBtn, ddActive && { backgroundColor: '#10b981' }]} onPress={handleClaimDD}>
                <Text style={[styles.btnText, { color: '#000' }]}>{ddActive ? 'Verified DD Badge Active ✓' : 'Claim Free DD & Mocktail Pass'}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.75)' },
  container: { backgroundColor: '#0e0c18', borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '82%', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 22, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  badge: { fontSize: 10, fontWeight: '800', color: '#fbbf24', letterSpacing: 1, marginBottom: 4 },
  title: { fontSize: 22, fontWeight: '900', color: '#fff' },
  subtitle: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  closeBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20 },
  content: { padding: 20 },
  crewRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', padding: 14, borderRadius: 14, marginBottom: 14 },
  crewLabel: { color: '#fff', fontSize: 14, fontWeight: '800' },
  stepBtn: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#1f2937', alignItems: 'center', justifyContent: 'center' },
  stepText: { color: '#fff', fontSize: 18, fontWeight: '900' },
  card: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 18, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  cardTitle: { color: '#fff', fontSize: 16, fontWeight: '800' },
  perkText: { color: '#00ffcc', fontSize: 13, fontWeight: '700', marginTop: 6 },
  thresholdText: { color: '#fbbf24', fontSize: 12, marginTop: 4 },
  bdayBtn: { marginTop: 12, backgroundColor: '#7c3aed', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  ddBtn: { marginTop: 12, backgroundColor: '#00ffcc', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '900', fontSize: 13 },
});
