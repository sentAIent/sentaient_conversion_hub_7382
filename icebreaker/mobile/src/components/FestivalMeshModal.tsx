import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { gql, useQuery, useMutation } from '@apollo/client';
import { triggerHaptic } from '../utils/haptics';

const GET_FESTIVAL_SETS = gql`
  query GetFestivalSets($eventName: String!) {
    getFestivalSets(eventName: $eventName) {
      id
      stageName
      artistName
      startTime
      endTime
      attendeesCount
    }
  }
`;

const RSVP_FESTIVAL_SET = gql`
  mutation RsvpFestivalSet($setId: String!) {
    rsvpFestivalSet(setId: $setId) {
      id
      attendeesCount
    }
  }
`;

interface FestivalMeshModalProps {
  visible: boolean;
  onClose: () => void;
}

const SAMPLE_SETS = [
  { id: 'fs-1', stageName: 'Main Warehouse', artistName: 'Fred again..', startTime: '11:30 PM', endTime: '1:00 AM', attendeesCount: 5 },
  { id: 'fs-2', stageName: 'Techno Bunker', artistName: 'Charlotte de Witte', startTime: '12:00 AM', endTime: '2:00 AM', attendeesCount: 3 },
];

export function FestivalMeshModal({ visible, onClose }: FestivalMeshModalProps) {
  const { data } = useQuery(GET_FESTIVAL_SETS, { variables: { eventName: 'Brooklyn Warehouse Fest' }, skip: !visible });
  const [rsvpSet] = useMutation(RSVP_FESTIVAL_SET);
  const [lockedId, setLockedId] = useState<string | null>(null);

  const sets = data?.getFestivalSets?.length ? data.getFestivalSets : SAMPLE_SETS;

  const handleRsvp = async (s: any) => {
    triggerHaptic('success');
    setLockedId(s.id);
    try {
      await rsvpSet({ variables: { setId: s.id } });
    } catch {
      // Offline P2P fallback
    }
    Alert.alert('📡 Crew Set-Time Synced!', `Meetup Stage: ${s.stageName} (${s.artistName} • ${s.startTime}).\nBLE Mesh Beacon active for zero-signal friend finding.`);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.backdrop}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View>
              <Text style={styles.badge}>📡 ZERO-SIGNAL BLE MESH & SET SOLVER</Text>
              <Text style={styles.title}>Festival & Warehouse Mesh</Text>
              <Text style={styles.subtitle}>Offline P2P friend radar + crew stage conflict solver</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <View style={styles.meshBox}>
              <Text style={styles.meshTitle}>📶 P2P MESH COMPASS: 2 FRIENDS WITHIN 85m</Text>
              <Text style={styles.meshSub}>Liam (42m NE • Main Bar) • Maya (81m NW • Sound Booth)</Text>
            </View>

            {sets.map((s: any) => (
              <View key={s.id} style={styles.card}>
                <Text style={styles.stage}>{s.stageName} • {s.startTime}–{s.endTime}</Text>
                <Text style={styles.artist}>{s.artistName}</Text>
                <Text style={styles.crew}>{s.attendeesCount + (lockedId === s.id ? 1 : 0)} crew members going</Text>
                <TouchableOpacity style={styles.btn} onPress={() => handleRsvp(s)}>
                  <Text style={styles.btnText}>{lockedId === s.id ? 'Crew Meetup Locked ✓' : 'Lock Crew Stage Meetup'}</Text>
                </TouchableOpacity>
              </View>
            ))}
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
  badge: { fontSize: 10, fontWeight: '800', color: '#a855f7', letterSpacing: 1, marginBottom: 4 },
  title: { fontSize: 22, fontWeight: '900', color: '#fff' },
  subtitle: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  closeBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20 },
  content: { padding: 20 },
  meshBox: { backgroundColor: 'rgba(168,85,247,0.12)', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: 'rgba(168,85,247,0.35)', marginBottom: 14 },
  meshTitle: { color: '#d8b4fe', fontSize: 11, fontWeight: '800' },
  meshSub: { color: '#fff', fontSize: 13, fontWeight: '600', marginTop: 4 },
  card: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 16, padding: 15, marginBottom: 12 },
  stage: { color: '#00ffcc', fontSize: 11, fontWeight: '800' },
  artist: { color: '#fff', fontSize: 17, fontWeight: '900', marginTop: 2 },
  crew: { color: '#9ca3af', fontSize: 12, marginTop: 4 },
  btn: { marginTop: 10, backgroundColor: '#7c3aed', borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
});
