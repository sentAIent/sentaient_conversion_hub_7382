import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Dimensions,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { triggerHaptic } from '../utils/haptics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface VIPPassModalProps {
  visible: boolean;
  onClose: () => void;
  passDetails?: {
    venueName: string;
    holderName: string;
    passType: string;
    passId: string;
    validDate: string;
  };
}

export function VIPPassModal({ visible, onClose, passDetails }: VIPPassModalProps) {
  const [currentTime, setCurrentTime] = useState(new Date());

  // Holographic border pulse animation
  const glow = useSharedValue(0.4);

  useEffect(() => {
    glow.value = withRepeat(
      withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, []);

  // Real-time ticking clock down to milliseconds (anti-screenshot proof)
  useEffect(() => {
    if (!visible) return;
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 75);
    return () => clearInterval(interval);
  }, [visible]);

  const animatedBorderStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
    borderColor: '#00ffcc',
    shadowOpacity: glow.value * 0.9,
  }));

  const pass = passDetails || {
    venueName: 'The Electric Rooftop',
    holderName: 'Alex Reviewer',
    passType: 'VIP LINE-SKIP ACCESS',
    passId: 'VIP-7849-X9',
    validDate: 'TONIGHT • ADMIT 1',
  };

  const handleShare = async () => {
    try {
      triggerHaptic('light');
      await Share.share({
        message: `⚡ I just unlocked a VIP Line-Skip Pass for ${pass.venueName} on Icebreaker! Get yours here: https://sentaient.com/icebreaker`,
      });
    } catch (e: any) {}
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={90} tint="dark" style={styles.container}>
        <View style={styles.cardContainer}>
          {/* Holographic Glowing Anti-Screenshot Border */}
          <Animated.View style={[styles.passCard, animatedBorderStyle]}>
            {/* Header */}
            <View style={styles.passHeader}>
              <View style={styles.badgeRow}>
                <View style={styles.verifiedBadge}>
                  <Ionicons name="shield-checkmark" size={14} color="#000" />
                  <Text style={styles.verifiedBadgeText}>VERIFIED SINGLE ENTRY</Text>
                </View>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <Ionicons name="close" size={22} color="#fff" />
                </TouchableOpacity>
              </View>
              <Text style={styles.venueTitle}>{pass.venueName}</Text>
              <Text style={styles.passTypeSubtitle}>{pass.passType}</Text>
            </View>

            {/* Anti-Screenshot Live Timestamp Banner */}
            <View style={styles.liveClockBanner}>
              <View style={styles.liveBlinker} />
              <Text style={styles.liveClockText}>
                LIVE SECURITY CLOCK: {currentTime.toLocaleTimeString()} :{' '}
                {String(currentTime.getMilliseconds()).padStart(3, '0')}
              </Text>
            </View>

            {/* QR Code Graphic Box */}
            <View style={styles.qrContainer}>
              <View style={styles.mockQr}>
                <Ionicons name="qr-code" size={170} color="#00ffcc" />
              </View>
              <Text style={styles.scanInstruction}>
                Present to bouncer or host at VIP door
              </Text>
            </View>

            {/* Pass Metadata */}
            <View style={styles.metaRow}>
              <View>
                <Text style={styles.metaLabel}>PASS HOLDER</Text>
                <Text style={styles.metaValue}>{pass.holderName}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.metaLabel}>PASS ID</Text>
                <Text style={styles.metaValueMono}>{pass.passId}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.metaRow}>
              <View>
                <Text style={styles.metaLabel}>VALIDITY</Text>
                <Text style={[styles.metaValue, { color: '#00ffcc' }]}>{pass.validDate}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.metaLabel}>STATUS</Text>
                <Text style={[styles.metaValue, { color: '#00E676' }]}>ACTIVE</Text>
              </View>
            </View>

            {/* Actions */}
            <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
              <Ionicons name="share-outline" size={18} color="#000" style={{ marginRight: 6 }} />
              <Text style={styles.shareBtnText}>Share Pass / Invite Crew</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  cardContainer: {
    width: '100%',
    maxWidth: 380,
  },
  passCard: {
    backgroundColor: '#0e0e17',
    borderRadius: 24,
    padding: 24,
    borderWidth: 2,
    borderColor: '#00ffcc',
    shadowColor: '#00ffcc',
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 18,
    elevation: 10,
  },
  passHeader: {
    marginBottom: 16,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00ffcc',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  verifiedBadgeText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  closeBtn: {
    padding: 4,
  },
  venueTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -0.5,
  },
  passTypeSubtitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ff9100',
    letterSpacing: 1.5,
    marginTop: 2,
  },
  liveClockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 23, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 23, 68, 0.4)',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginBottom: 18,
    gap: 6,
  },
  liveBlinker: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ff1744',
  },
  liveClockText: {
    color: '#ff5252',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  qrContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 20,
  },
  mockQr: {
    padding: 8,
  },
  scanInstruction: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 6,
    textAlign: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 4,
  },
  metaLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  metaValue: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  metaValueMono: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 12,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 16,
  },
  shareBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '800',
  },
});
