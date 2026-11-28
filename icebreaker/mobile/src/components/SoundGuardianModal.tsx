import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { triggerHaptic } from '../utils/haptics';

interface SoundGuardianModalProps {
  visible: boolean;
  onClose: () => void;
  venueName?: string;
}

interface SoundZone {
  id: string;
  name: string;
  dbLevel: number;
  status: 'safe' | 'moderate' | 'loud';
  description: string;
}

const VENUE_ZONES: SoundZone[] = [
  {
    id: 'z1',
    name: 'Main Dance Floor & DJ Stage',
    dbLevel: 106,
    status: 'loud',
    description: '15 min recommended continuous exposure. Acoustic earplugs advised.',
  },
  {
    id: 'z2',
    name: 'VIP Mezzanine & Back Bar',
    dbLevel: 91,
    status: 'moderate',
    description: 'Comfortable conversation volume with clear acoustics.',
  },
  {
    id: 'z3',
    name: 'Outdoor Heated Garden Patio',
    dbLevel: 72,
    status: 'safe',
    description: 'Conversation safe zone • Ambient background lounge beats.',
  },
];

export function SoundGuardianModal({
  visible,
  onClose,
  venueName = 'Neon Underground',
}: SoundGuardianModalProps) {
  const [currentDb] = useState(104);
  const [earplugsClaimed, setEarplugsClaimed] = useState(false);

  const handleClaimEarplugs = () => {
    triggerHaptic('success');
    setEarplugsClaimed(true);
    Alert.alert(
      '🎧 Free Earplugs Voucher Unlocked!',
      `Show this voucher to coat check or any bartender at ${venueName} to collect your complimentary pair of Icebreaker Hi-Fi Acoustic Earplugs.`,
      [{ text: 'Got It' }]
    );
  };

  const handleGuideToPatio = () => {
    triggerHaptic('light');
    Alert.alert(
      '🌿 Quiet Patio Located (72 dB)',
      'Head past the left bar and through the glass double doors into the outdoor heated garden patio. Perfect spot to rest your ears and talk!'
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <View style={styles.guardianBadge}>
                <Ionicons name="shield-checkmark" size={12} color="#000" />
                <Text style={styles.guardianBadgeText}>EAR HEALTH GUARDIAN</Text>
              </View>
              <Text style={styles.title}>Sound & Decibel Meter</Text>
              <Text style={styles.subtitle}>{venueName} • Real-Time Acoustics</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Decibel Hero Gauge */}
            <View style={styles.meterCard}>
              <Text style={styles.meterLabel}>CURRENT SOUND EXPOSURE</Text>
              <View style={styles.meterRow}>
                <Text style={styles.meterNumber}>{currentDb}</Text>
                <Text style={styles.meterUnit}>dB</Text>
              </View>
              <View style={styles.warningTag}>
                <Ionicons name="warning" size={14} color="#ff9100" />
                <Text style={styles.warningTagText}>High Volume • 20 Min Safe Window</Text>
              </View>
              <Text style={styles.meterHint}>
                Continuous exposure above 100 dB can cause temporary hearing fatigue. Take periodic patio breaks!
              </Text>
            </View>

            {/* Free Acoustic Earplugs Perk */}
            <View style={styles.earplugCard}>
              <View style={styles.earplugInfo}>
                <Text style={{ fontSize: 28 }}>🎧</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.earplugTitle}>Free Hi-Fi Acoustic Earplugs</Text>
                  <Text style={styles.earplugDesc}>
                    Reduces harsh frequencies while keeping music crisp & clear. Available at coat check.
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.earplugBtn, earplugsClaimed && styles.earplugClaimedBtn]}
                onPress={handleClaimEarplugs}
                disabled={earplugsClaimed}
              >
                <Ionicons
                  name={earplugsClaimed ? 'checkmark-circle' : 'gift'}
                  size={16}
                  color={earplugsClaimed ? '#000' : '#000'}
                />
                <Text style={styles.earplugBtnText}>
                  {earplugsClaimed ? 'Voucher Ready (Claim at Coat Check)' : 'Claim Free Earplug Voucher'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Venue Sound Zones */}
            <Text style={styles.sectionHeader}>VENUE SOUND ZONES & QUIET SPOTS</Text>
            <View style={styles.zonesList}>
              {VENUE_ZONES.map((zone) => {
                const color =
                  zone.status === 'safe'
                    ? '#00ffcc'
                    : zone.status === 'moderate'
                    ? '#ff9100'
                    : '#ef4444';
                return (
                  <View key={zone.id} style={styles.zoneCard}>
                    <View style={styles.zoneHeader}>
                      <Text style={styles.zoneName}>{zone.name}</Text>
                      <View style={[styles.dbBadge, { borderColor: color }]}>
                        <Text style={[styles.dbBadgeText, { color }]}>{zone.dbLevel} dB</Text>
                      </View>
                    </View>
                    <Text style={styles.zoneDesc}>{zone.description}</Text>
                  </View>
                );
              })}
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.guidePatioBtn} onPress={handleGuideToPatio}>
              <Ionicons name="leaf" size={18} color="#000" />
              <Text style={styles.guidePatioText}>Guide Me to Quiet Patio Zone (72 dB)</Text>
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
    borderColor: 'rgba(0, 255, 204, 0.35)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  guardianBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00ffcc',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  guardianBadgeText: {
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
  meterCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 145, 0, 0.4)',
    padding: 20,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 16,
  },
  meterLabel: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  meterRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginVertical: 4,
  },
  meterNumber: {
    color: '#ff9100',
    fontSize: 48,
    fontWeight: '900',
  },
  meterUnit: {
    color: '#64748b',
    fontSize: 20,
    fontWeight: '800',
  },
  warningTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 145, 0, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 6,
    marginBottom: 10,
  },
  warningTagText: {
    color: '#ff9100',
    fontSize: 11,
    fontWeight: '800',
  },
  meterHint: {
    color: '#94a3b8',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 15,
  },
  earplugCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 16,
  },
  earplugInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  earplugTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  earplugDesc: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
    lineHeight: 15,
  },
  earplugBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  earplugClaimedBtn: {
    backgroundColor: '#22c55e',
  },
  earplugBtnText: {
    color: '#000',
    fontSize: 12,
    fontWeight: '900',
  },
  sectionHeader: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  zonesList: {
    gap: 10,
    marginBottom: 20,
  },
  zoneCard: {
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  zoneHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  zoneName: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
    marginRight: 8,
  },
  dbBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  dbBadgeText: {
    fontSize: 11,
    fontWeight: '900',
  },
  zoneDesc: {
    color: '#64748b',
    fontSize: 11,
    lineHeight: 15,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  guidePatioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    paddingVertical: 15,
    borderRadius: 14,
    gap: 8,
  },
  guidePatioText: {
    color: '#00ffcc',
    fontSize: 14,
    fontWeight: '900',
  },
});
