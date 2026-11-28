import React, { useState, useEffect } from 'react';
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

interface SecretSpeakeasyModalProps {
  visible: boolean;
  onClose: () => void;
  userKarma?: number;
}

interface AfterHoursSpot {
  id: string;
  name: string;
  type: string;
  distance: string;
  hours: string;
  entrySecret: string;
  vibe: string;
}

const AFTER_HOURS_SPOTS: AfterHoursSpot[] = [
  {
    id: 'ah-1',
    name: 'The Boiler Vault',
    type: 'Warehouse Techno Afters',
    distance: '0.4 mi away',
    hours: '2:30 AM – 7:00 AM',
    entrySecret: 'Keypad Code: 7382# (Service Elevator)',
    vibe: '🔥 Hard Techno & Low Lighting',
  },
  {
    id: 'ah-2',
    name: 'The Velvet Library',
    type: 'Secret Mezcal Speakeasy',
    distance: '0.2 mi away',
    hours: 'Midnight – 4:00 AM',
    entrySecret: 'Whisper "Midnight Viper" behind bookshelf',
    vibe: '🍸 Vinyl Jazz & Artisanal Mezcal',
  },
  {
    id: 'ah-3',
    name: 'Corner Noodle & Vinyl Den',
    type: 'Late Night Safe Haven',
    distance: '0.3 mi away',
    hours: 'Open 24 Hours',
    entrySecret: 'Show Icebreaker App for 20% off Bowls',
    vibe: '🍜 Warm Broth, Lo-Fi Beats & Friends',
  },
];

export function SecretSpeakeasyModal({
  visible,
  onClose,
  userKarma = 94,
}: SecretSpeakeasyModalProps) {
  const [activeTab, setActiveTab] = useState<'password' | 'afterhours'>('password');
  const [secondsRemaining, setSecondsRemaining] = useState(1124); // 18m 44s
  const [passwordCopied, setPasswordCopied] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const interval = setInterval(() => {
      setSecondsRemaining((prev) => (prev > 0 ? prev - 1 : 1200));
    }, 1000);
    return () => clearInterval(interval);
  }, [visible]);

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleCopyPassword = () => {
    triggerHaptic('success');
    setPasswordCopied(true);
    Alert.alert(
      '🗝️ Secret Password Copied!',
      'Password "MIDNIGHT VIPER" copied to clipboard.\n\nInstructions: Walk into the alleyway behind 142 Mercer St. Look for the black door with the red lantern. Whisper "Midnight Viper" to the doorman for entry.',
      [{ text: 'Navigate to Alley' }]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <View style={styles.karmaBadge}>
                <Ionicons name="key" size={12} color="#000" />
                <Text style={styles.karmaBadgeText}>VIBE KARMA: {userKarma} (ELITE UNLOCKED)</Text>
              </View>
              <Text style={styles.title}>The Secret Password</Text>
              <Text style={styles.subtitle}>Exclusive speakeasy drop & after-hours radar</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          {/* Tab Selector */}
          <View style={styles.tabBar}>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'password' && styles.tabBtnActive]}
              onPress={() => {
                triggerHaptic('light');
                setActiveTab('password');
              }}
            >
              <Text style={[styles.tabText, activeTab === 'password' && styles.tabTextActive]}>
                🗝️ Tonight's Password Drop
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'afterhours' && styles.tabBtnActive]}
              onPress={() => {
                triggerHaptic('light');
                setActiveTab('afterhours');
              }}
            >
              <Text style={[styles.tabText, activeTab === 'afterhours' && styles.tabTextActive]}>
                🌙 After-Hours Radar
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {activeTab === 'password' ? (
              <>
                {/* Ephemeral Password Card */}
                <View style={styles.passwordCard}>
                  <View style={styles.timerRow}>
                    <View style={styles.pulsingRedDot} />
                    <Text style={styles.timerText}>EXPIRES IN {formatTimer(secondsRemaining)}</Text>
                  </View>

                  <Text style={styles.secretLabel}>SECRET DOOR ENTRY PHRASE</Text>
                  <Text style={styles.passwordText}>MIDNIGHT VIPER</Text>
                  <Text style={styles.locationTag}>📍 The Velvet Library • 142 Mercer Alley</Text>

                  <View style={styles.instructionsBox}>
                    <Text style={styles.instructionsTitle}>DOORMAN INSTRUCTIONS:</Text>
                    <Text style={styles.instructionsBody}>
                      1. Enter the alley behind Mercer St via the cobblestone lane.{'\n'}
                      2. Locate the unmarked steel door beneath the single red lantern.{'\n'}
                      3. Knock 3 times. When the slot slides open, whisper: <Text style={{ color: '#00ffcc', fontWeight: '800' }}>"Midnight Viper"</Text>.
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.copyBtn, passwordCopied && styles.copiedBtn]}
                    onPress={handleCopyPassword}
                  >
                    <Ionicons name={passwordCopied ? 'checkmark-circle' : 'copy'} size={18} color="#000" />
                    <Text style={styles.copyBtnText}>
                      {passwordCopied ? 'Password & Map Directions Ready' : 'Copy Password & Alley Map'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Secret Venue Perks */}
                <Text style={styles.sectionHeader}>EXCLUSIVE ICEBREAKER PERKS BEHIND THE DOOR</Text>
                <View style={styles.perkCard}>
                  <View style={styles.perkRow}>
                    <Text style={styles.perkEmoji}>🥃</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.perkTitle}>Complimentary Welcome Mezcal</Text>
                      <Text style={styles.perkDesc}>Smoked artisanal pour on secret entry confirmation</Text>
                    </View>
                  </View>
                  <View style={[styles.perkRow, { borderBottomWidth: 0 }]}>
                    <Text style={styles.perkEmoji}>🪑</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.perkTitle}>Guaranteed Hidden Booth Seating</Text>
                      <Text style={styles.perkDesc}>Priority seating reserved for app members with 90+ Vibe Karma</Text>
                    </View>
                  </View>
                </View>
              </>
            ) : (
              <>
                {/* After Hours Mode */}
                <View style={styles.afterHoursBanner}>
                  <Ionicons name="moon" size={18} color="#a855f7" />
                  <Text style={styles.afterHoursBannerText}>
                    Active 2:00 AM – 6:00 AM. Verified late-night safe havens, underground sets, and 24-hr diners.
                  </Text>
                </View>

                <View style={styles.spotsList}>
                  {AFTER_HOURS_SPOTS.map((spot) => (
                    <View key={spot.id} style={styles.spotCard}>
                      <View style={styles.spotHeader}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.spotName}>{spot.name}</Text>
                          <Text style={styles.spotType}>{spot.type} • {spot.distance}</Text>
                        </View>
                        <View style={styles.hoursBadge}>
                          <Text style={styles.hoursText}>{spot.hours}</Text>
                        </View>
                      </View>

                      <Text style={styles.spotVibe}>{spot.vibe}</Text>

                      <View style={styles.secretBox}>
                        <Ionicons name="lock-open" size={14} color="#00ffcc" />
                        <Text style={styles.secretText}>{spot.entrySecret}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </>
            )}
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.directionsBtn}
              onPress={() => {
                triggerHaptic('medium');
                Alert.alert(
                  '🗺️ Secret Alleyway GPS Active',
                  'Navigating to 142 Mercer Alley. Keep your app open to present your Vibe Karma badge at the door.'
                );
              }}
            >
              <Ionicons name="navigate" size={18} color="#000" />
              <Text style={styles.directionsBtnText}>Guide Me to Secret Door (0.2 mi)</Text>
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
    borderColor: 'rgba(255, 145, 0, 0.4)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  karmaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ff9100',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  karmaBadgeText: {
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
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 10,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#1e293b',
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: 'rgba(255, 145, 0, 0.2)',
    borderWidth: 1,
    borderColor: '#ff9100',
  },
  tabText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '700',
  },
  tabTextActive: {
    color: '#fff',
    fontWeight: '800',
  },
  content: {
    paddingHorizontal: 20,
  },
  passwordCard: {
    backgroundColor: '#17111f',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 145, 0, 0.5)',
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  pulsingRedDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
  },
  timerText: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  secretLabel: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  passwordText: {
    color: '#00ffcc',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 2,
    marginVertical: 8,
    textShadowColor: 'rgba(0, 255, 204, 0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  locationTag: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 14,
  },
  instructionsBox: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 12,
    width: '100%',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  instructionsTitle: {
    color: '#ff9100',
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 4,
  },
  instructionsBody: {
    color: '#cbd5e1',
    fontSize: 12,
    lineHeight: 18,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ff9100',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    width: '100%',
  },
  copiedBtn: {
    backgroundColor: '#22c55e',
  },
  copyBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
  },
  sectionHeader: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  perkCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 20,
  },
  perkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    gap: 12,
  },
  perkEmoji: {
    fontSize: 24,
  },
  perkTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  perkDesc: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  afterHoursBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(168, 85, 247, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.3)',
    borderRadius: 14,
    padding: 14,
    gap: 10,
    marginBottom: 16,
  },
  afterHoursBannerText: {
    color: '#d8b4fe',
    fontSize: 12,
    lineHeight: 16,
    flex: 1,
  },
  spotsList: {
    gap: 12,
    marginBottom: 20,
  },
  spotCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 14,
  },
  spotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  spotName: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
  spotType: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  hoursBadge: {
    backgroundColor: 'rgba(0, 255, 204, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  hoursText: {
    color: '#00ffcc',
    fontSize: 10,
    fontWeight: '800',
  },
  spotVibe: {
    color: '#94a3b8',
    fontSize: 12,
    marginBottom: 10,
  },
  secretBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#030712',
    padding: 10,
    borderRadius: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.2)',
  },
  secretText: {
    color: '#00ffcc',
    fontSize: 12,
    fontWeight: '700',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  directionsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    paddingVertical: 15,
    borderRadius: 14,
    gap: 8,
  },
  directionsBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
  },
});
