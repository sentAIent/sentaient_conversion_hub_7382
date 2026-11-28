import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { gql, useMutation } from '@apollo/client';
import { triggerHaptic } from '../utils/haptics';

const SNAP_DISPOSABLE_PHOTO = gql`
  mutation SnapDisposablePhoto($venueId: String!, $caption: String, $imageUrl: String) {
    snapDisposablePhoto(venueId: $venueId, caption: $caption, imageUrl: $imageUrl) {
      id
      shotsTaken
      maxShots
      developed
    }
  }
`;

interface DisposableCameraModalProps {
  visible: boolean;
  onClose: () => void;
  venueName?: string;
  venueId?: string;
}

export function DisposableCameraModal({ visible, onClose, venueName = 'Neon Underground', venueId = 'venue-1' }: DisposableCameraModalProps) {
  const [shotsTaken, setShotsTaken] = useState(4);
  const maxShots = 12;
  const [developed, setDeveloped] = useState(false);
  const [snapPhoto] = useMutation(SNAP_DISPOSABLE_PHOTO);

  const handleSnap = async () => {
    if (shotsTaken >= maxShots) {
      Alert.alert('🎞️ Roll Complete!', 'All 12 exposures used! Your crew film roll develops together at 11:00 AM Sunday.');
      return;
    }
    let capturedUri: string | undefined;
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (perm.status === 'granted') {
        const res = await ImagePicker.launchCameraAsync({ quality: 0.7 });
        if (!res.canceled && res.assets?.[0]?.uri) capturedUri = res.assets[0].uri;
      }
    } catch {
      // Simulator fallback
    }
    triggerHaptic('medium');
    setShotsTaken((p) => p + 1);
    try {
      await snapPhoto({ variables: { venueId, caption: `Flash exposure #${shotsTaken + 1} at ${venueName}`, imageUrl: capturedUri } });
    } catch {
      // Offline optimistic fallback
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.backdrop}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View>
              <Text style={styles.badge}>📸 12-SHOT FILM MODE • 11 AM REVEAL</Text>
              <Text style={styles.title}>Disposable Film Camera</Text>
              <Text style={styles.subtitle}>No previews or retakes until Sunday 11:00 AM</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <View style={styles.viewfinder}>
              <Ionicons name="flash" size={28} color="#facc15" />
              <Text style={styles.counterText}>
                {shotsTaken} / {maxShots} EXPOSURES USED
              </Text>
              <Text style={styles.lockNote}>
                {developed ? 'Film Roll Developed!' : '🎞️ Sealed Canister • Unlocks Sunday 11:00 AM'}
              </Text>
            </View>

            <TouchableOpacity style={styles.shutterBtn} onPress={handleSnap}>
              <Ionicons name="camera" size={20} color="#000" />
              <Text style={styles.shutterText}>Snap Flash Exposure ({maxShots - shotsTaken} left)</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.developBtn} onPress={() => setDeveloped(true)}>
              <Text style={styles.developText}>Preview 11:00 AM Crew Roll Reveal</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.75)' },
  container: { backgroundColor: '#0e0c18', borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '75%', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 22, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  badge: { fontSize: 10, fontWeight: '800', color: '#facc15', letterSpacing: 1, marginBottom: 4 },
  title: { fontSize: 22, fontWeight: '900', color: '#fff' },
  subtitle: { fontSize: 13, color: '#9ca3af', marginTop: 2 },
  closeBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20 },
  content: { padding: 20 },
  viewfinder: { backgroundColor: '#171326', borderRadius: 20, padding: 28, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(250,204,21,0.3)', marginBottom: 16 },
  counterText: { color: '#fff', fontSize: 20, fontWeight: '900', marginTop: 10 },
  lockNote: { color: '#9ca3af', fontSize: 12, marginTop: 6 },
  shutterBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, backgroundColor: '#facc15', borderRadius: 14, paddingVertical: 14 },
  shutterText: { color: '#000', fontWeight: '900', fontSize: 14 },
  developBtn: { marginTop: 12, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
  developText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});
