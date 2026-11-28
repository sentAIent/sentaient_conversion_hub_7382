import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { gql, useQuery, useMutation } from '@apollo/client';
import { triggerHaptic } from '../utils/haptics';

const GET_LINE_PULSES = gql`
  query GetLinePulses($venueId: String!) {
    getLinePulses(venueId: $venueId) {
      id
      waitMinutes
      coverFee
      doorVibe
      createdAt
    }
    getVenuePerkConfig(venueId: $venueId) {
      linePulseRewardPts
      linePulseCooldownMins
    }
  }
`;

const SUBMIT_LINE_PULSE = gql`
  mutation SubmitLinePulse($venueId: String!, $waitMinutes: Int!, $coverFee: Float!, $doorVibe: String!) {
    submitLinePulse(venueId: $venueId, waitMinutes: $waitMinutes, coverFee: $coverFee, doorVibe: $doorVibe) {
      id
      rewardGranted
    }
  }
`;

interface LinePulseModalProps {
  visible: boolean;
  onClose: () => void;
  venueId?: string;
  venueName?: string;
}

export function LinePulseModal({ visible, onClose, venueId = 'venue-1', venueName = 'Neon Underground' }: LinePulseModalProps) {
  const { data } = useQuery(GET_LINE_PULSES, { variables: { venueId }, skip: !visible });
  const [submitPulse] = useMutation(SUBMIT_LINE_PULSE);
  const [waitMinutes, setWaitMinutes] = useState(20);
  const [coverFee, setCoverFee] = useState(25);
  const [doorVibe, setDoorVibe] = useState('CHILL');

  const rewardPts = data?.getVenuePerkConfig?.linePulseRewardPts ?? 50;
  const cooldownMins = data?.getVenuePerkConfig?.linePulseCooldownMins ?? 30;
  const pulses = data?.getLinePulses?.length
    ? data.getLinePulses
    : [{ id: 'lp-1', waitMinutes: 18, coverFee: 25, doorVibe: 'CHILL', createdAt: '3m ago' }];

  const handleReport = async () => {
    triggerHaptic('success');
    let earned = rewardPts;
    try {
      const res = await submitPulse({ variables: { venueId, waitMinutes, coverFee, doorVibe } });
      if (res?.data?.submitLinePulse?.rewardGranted) earned = res.data.submitLinePulse.rewardGranted;
    } catch {
      // Offline optimistic fallback
    }
    Alert.alert('🚦 Line Pulse Shared!', `Earned +${earned} Night Owl Points!\nReported: ${waitMinutes} min wait • $${coverFee} cover • ${doorVibe}`);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.backdrop}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View>
              <Text style={styles.badge}>🚦 WAZE FOR CLUB LINES</Text>
              <Text style={styles.title}>Live Line & Cover Pulse</Text>
              <Text style={styles.subtitle}>{venueName} • Earn +{rewardPts} pts per report ({cooldownMins}m cooldown)</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <View style={styles.latestBox}>
              <Text style={styles.latestTitle}>LIVE DOOR GROUND-TRUTH</Text>
              <Text style={styles.latestVal}>
                {pulses[0].waitMinutes} min line • ${pulses[0].coverFee} cover • {pulses[0].doorVibe}
              </Text>
            </View>

            <Text style={styles.label}>LINE WAIT TIME</Text>
            <View style={styles.chipRow}>
              {[5, 20, 45].map((m) => (
                <TouchableOpacity key={m} style={[styles.chip, waitMinutes === m && styles.chipActive]} onPress={() => setWaitMinutes(m)}>
                  <Text style={styles.chipText}>{m === 45 ? '45m+' : `${m}m`}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>CURRENT DOOR COVER</Text>
            <View style={styles.chipRow}>
              {[0, 25, 40].map((c) => (
                <TouchableOpacity key={c} style={[styles.chip, coverFee === c && styles.chipActive]} onPress={() => setCoverFee(c)}>
                  <Text style={styles.chipText}>{c === 0 ? 'Free' : `$${c}`}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>BOUNCER / DOOR VIBE</Text>
            <View style={styles.chipRow}>
              {['CHILL', 'STRICT', 'VIP_ONLY'].map((v) => (
                <TouchableOpacity key={v} style={[styles.chip, doorVibe === v && styles.chipActive]} onPress={() => setDoorVibe(v)}>
                  <Text style={styles.chipText}>{v}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.submitBtn} onPress={handleReport}>
              <Text style={styles.submitText}>Report Door Status (+{rewardPts} Pts)</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.75)' },
  container: { backgroundColor: '#0e0c18', borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '80%', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 22, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  badge: { fontSize: 10, fontWeight: '800', color: '#38bdf8', letterSpacing: 1, marginBottom: 4 },
  title: { fontSize: 22, fontWeight: '900', color: '#fff' },
  subtitle: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  closeBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20 },
  content: { padding: 20 },
  latestBox: { backgroundColor: 'rgba(56,189,248,0.1)', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: 'rgba(56,189,248,0.35)', marginBottom: 16 },
  latestTitle: { color: '#38bdf8', fontSize: 10, fontWeight: '800' },
  latestVal: { color: '#fff', fontSize: 16, fontWeight: '800', marginTop: 4 },
  label: { color: '#9ca3af', fontSize: 11, fontWeight: '800', marginTop: 10, marginBottom: 8 },
  chipRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  chip: { flex: 1, paddingVertical: 10, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  chipActive: { borderColor: '#00ffcc', backgroundColor: 'rgba(0,255,204,0.14)' },
  chipText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  submitBtn: { marginTop: 18, backgroundColor: '#00ffcc', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  submitText: { color: '#000', fontWeight: '900', fontSize: 14 },
});
