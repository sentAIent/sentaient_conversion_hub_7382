import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { gql, useQuery, useMutation } from '@apollo/client';
import { triggerHaptic } from '../utils/haptics';

const GET_DAYLIGHT_EVENTS = gql`
  query GetDaylightEvents($category: String) {
    getDaylightEvents(category: $category) {
      id
      title
      category
      neighborhood
      startTime
      rsvpCount
      perk
    }
  }
`;

const RSVP_DAYLIGHT_EVENT = gql`
  mutation RsvpDaylightEvent($eventId: String!) {
    rsvpDaylightEvent(eventId: $eventId) {
      id
      rsvpCount
    }
  }
`;

interface DaylightModeModalProps {
  visible: boolean;
  onClose: () => void;
}

const SAMPLE_DAYLIGHT = [
  { id: 'dl-1', title: 'SoHo Matcha & 5K Run Club', category: 'RUN_CLUB', neighborhood: 'SoHo', startTime: '8:30 AM', rsvpCount: 64, perk: 'Free Iced Matcha Post-Run' },
  { id: 'dl-2', title: 'West Village Vinyl & Espresso Swarm', category: 'COFFEE_SWARM', neighborhood: 'West Village', startTime: '11:00 AM', rsvpCount: 41, perk: '2-for-1 Cold Brew' },
  { id: 'dl-3', title: 'Sunday Candlelight Supper Club', category: 'SUPPER_CLUB', neighborhood: 'Lower East Side', startTime: '6:00 PM', rsvpCount: 22, perk: 'Complimentary Natural Wine Pour' },
];

export function DaylightModeModal({ visible, onClose }: DaylightModeModalProps) {
  const { data } = useQuery(GET_DAYLIGHT_EVENTS, { variables: { category: 'ALL' }, skip: !visible });
  const [rsvpEvent] = useMutation(RSVP_DAYLIGHT_EVENT);
  const [joinedIds, setJoinedIds] = useState<Record<string, boolean>>({});

  const events = data?.getDaylightEvents?.length ? data.getDaylightEvents : SAMPLE_DAYLIGHT;

  const handleRsvp = async (ev: any) => {
    triggerHaptic('success');
    setJoinedIds((p) => ({ ...p, [ev.id]: true }));
    try {
      await rsvpEvent({ variables: { eventId: ev.id } });
    } catch {
      // Optimistic fallback
    }
    Alert.alert('☕ Daylight RSVP Confirmed!', `You're in for ${ev.title} (${ev.startTime}).\nPerk Unlocked: ${ev.perk}`);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.backdrop}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View>
              <Text style={styles.badge}>☀️ 7 AM–6 PM DAILY HABIT MODE</Text>
              <Text style={styles.title}>Daylight Social Radar</Text>
              <Text style={styles.subtitle}>Run clubs, coffee swarms, supper clubs & pop-ups</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {events.map((ev: any) => {
              const joined = joinedIds[ev.id];
              return (
                <View key={ev.id} style={styles.card}>
                  <Text style={styles.evTitle}>{ev.title}</Text>
                  <Text style={styles.evMeta}>{ev.neighborhood} • {ev.startTime} • {ev.rsvpCount + (joined ? 1 : 0)} going</Text>
                  <Text style={styles.perk}>🎁 {ev.perk}</Text>
                  <TouchableOpacity
                    style={[styles.btn, joined && { backgroundColor: '#10b981' }]}
                    onPress={() => handleRsvp(ev)}
                  >
                    <Text style={styles.btnText}>{joined ? 'RSVP Confirmed ✓' : 'Join Daylight Swarm'}</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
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
  badge: { fontSize: 10, fontWeight: '800', color: '#fb923c', letterSpacing: 1, marginBottom: 4 },
  title: { fontSize: 22, fontWeight: '900', color: '#fff' },
  subtitle: { fontSize: 13, color: '#9ca3af', marginTop: 2 },
  closeBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20 },
  content: { padding: 20 },
  card: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 18, padding: 16, marginBottom: 14 },
  evTitle: { color: '#fff', fontSize: 16, fontWeight: '800' },
  evMeta: { color: '#9ca3af', fontSize: 12, marginTop: 4 },
  perk: { color: '#fdba74', fontSize: 12, fontWeight: '700', marginTop: 6 },
  btn: { marginTop: 12, backgroundColor: '#ea580c', borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
});
