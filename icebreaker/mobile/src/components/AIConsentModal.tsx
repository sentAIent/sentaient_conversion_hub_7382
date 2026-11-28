import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const AI_CONSENT_KEY = 'icebreaker_ai_data_consent_v1';

export async function hasUserConsentedToAI(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(AI_CONSENT_KEY)) === 'granted';
  } catch {
    return false;
  }
}

interface AIConsentModalProps {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export function AIConsentModal({ visible, onAccept, onDecline }: AIConsentModalProps) {
  const handleAccept = async () => {
    await AsyncStorage.setItem(AI_CONSENT_KEY, 'granted').catch(() => {});
    onAccept();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onDecline}>
      <BlurView intensity={95} tint="dark" style={styles.backdrop}>
        <View style={styles.card}>
          <Ionicons name="shield-checkmark" size={32} color="#00ffcc" />
          <Text style={styles.title}>Third-Party AI Data Consent</Text>
          <Text style={styles.body}>
            To power AI Fit-Check, Nightlife Concierge, and Vibe Recommendations, Icebreaker sends your selected prompt or outfit photo to third-party AI providers (Google Gemini / OpenAI) for real-time processing. We do not sell your personal data or train public models on your private photos.
          </Text>
          <TouchableOpacity style={styles.acceptBtn} onPress={handleAccept}>
            <Text style={styles.acceptText}>I Consent & Continue</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.declineBtn} onPress={onDecline}>
            <Text style={styles.declineText}>Decline</Text>
          </TouchableOpacity>
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.8)' },
  card: { backgroundColor: '#12101f', borderRadius: 24, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(0,255,204,0.35)' },
  title: { color: '#fff', fontSize: 19, fontWeight: '900', marginTop: 12, textAlign: 'center' },
  body: { color: '#d1d5db', fontSize: 13, lineHeight: 20, marginTop: 10, textAlign: 'center' },
  acceptBtn: { width: '100%', backgroundColor: '#00ffcc', borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 18 },
  acceptText: { color: '#000', fontWeight: '900', fontSize: 14 },
  declineBtn: { width: '100%', paddingVertical: 12, alignItems: 'center', marginTop: 6 },
  declineText: { color: '#9ca3af', fontWeight: '700', fontSize: 13 },
});
