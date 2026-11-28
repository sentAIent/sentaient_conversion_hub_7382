import React from 'react';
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
import { triggerHaptic } from '../utils/haptics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface NightRecapModalProps {
  visible: boolean;
  onClose: () => void;
  recapData?: {
    userName: string;
    venuesHit: number;
    swarmsUnlocked: number;
    moneySaved: number;
    connectionsMade: number;
    topVibe: string;
    archetype: string;
    inviteCode: string;
  };
}

export function NightRecapModal({ visible, onClose, recapData }: NightRecapModalProps) {
  const data = recapData || {
    userName: 'Alex',
    venuesHit: 3,
    swarmsUnlocked: 2,
    moneySaved: 54,
    connectionsMade: 5,
    topVibe: 'Deep House & Rooftops 🔥',
    archetype: 'SWARM COMMANDER ⚡',
    inviteCode: 'ALEXVIP',
  };

  const handleShareStory = async () => {
    try {
      triggerHaptic('success');
      await Share.share({
        message: `🔥 My Weekend Night Recap on Icebreaker:\n\n📍 ${data.venuesHit} Venues Hit\n🐝 ${data.swarmsUnlocked} Swarms Unlocked ($${data.moneySaved} Saved!)\n🤝 ${data.connectionsMade} New Friends Met\n⚡ Archetype: ${data.archetype}\n\nJoin my network with code [${data.inviteCode}] for 7 days of Pro: https://sentaient.com/icebreaker?code=${data.inviteCode}`,
      });
    } catch (e: any) {}
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.container}>
        <View style={styles.cardContainer}>
          {/* Cyberpunk Recap Card */}
          <View style={styles.recapCard}>
            {/* Top Close */}
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#94a3b8" />
            </TouchableOpacity>

            {/* Header Badge */}
            <View style={styles.badgeHeader}>
              <Text style={styles.badgeHeaderText}>WEEKEND RECAP • ICEBREAKER</Text>
            </View>

            <Text style={styles.heroTitle}>{data.userName}'s Night Out</Text>
            <View style={styles.archetypeContainer}>
              <Text style={styles.archetypeText}>{data.archetype}</Text>
            </View>

            {/* Metrics Grid */}
            <View style={styles.statsGrid}>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{data.venuesHit}</Text>
                <Text style={styles.statLabel}>VENUES HIT</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statValue, { color: '#00ffcc' }]}>${data.moneySaved}</Text>
                <Text style={styles.statLabel}>CASH SAVED</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statValue, { color: '#ff9100' }]}>{data.swarmsUnlocked}</Text>
                <Text style={styles.statLabel}>SWARMS WON</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statValue, { color: '#a855f7' }]}>{data.connectionsMade}</Text>
                <Text style={styles.statLabel}>PEOPLE MET</Text>
              </View>
            </View>

            {/* Top Vibe Card */}
            <View style={styles.vibeCard}>
              <Text style={styles.vibeLabel}>FAVORITE VIBE</Text>
              <Text style={styles.vibeValue}>{data.topVibe}</Text>
            </View>

            {/* Share to Instagram Story CTA */}
            <TouchableOpacity style={styles.shareBtn} onPress={handleShareStory}>
              <Ionicons name="logo-instagram" size={20} color="#000" style={{ marginRight: 8 }} />
              <Text style={styles.shareBtnText}>Share to Instagram Stories</Text>
            </TouchableOpacity>

            <Text style={styles.referralHint}>
              Friends who scan your recap unlock 7 days of Pro Status
            </Text>
          </View>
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
    backgroundColor: 'rgba(0,0,0,0.75)',
  },
  cardContainer: {
    width: '100%',
    maxWidth: 380,
  },
  recapCard: {
    backgroundColor: '#0a0a14',
    borderRadius: 26,
    padding: 26,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 255, 204, 0.4)',
    alignItems: 'center',
    shadowColor: '#00ffcc',
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 20,
    elevation: 12,
  },
  closeBtn: {
    position: 'absolute',
    top: 18,
    right: 18,
    padding: 6,
    zIndex: 10,
  },
  badgeHeader: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 12,
  },
  badgeHeaderText: {
    color: '#00ffcc',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -0.5,
  },
  archetypeContainer: {
    backgroundColor: 'rgba(255, 145, 0, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 145, 0, 0.5)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 8,
    marginBottom: 20,
  },
  archetypeText: {
    color: '#ff9100',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    width: '100%',
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 26,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 4,
  },
  statLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  vibeCard: {
    width: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  vibeLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 2,
  },
  vibeValue: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '700',
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    width: '100%',
    paddingVertical: 16,
    borderRadius: 16,
    shadowColor: '#00ffcc',
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  shareBtnText: {
    color: '#000',
    fontSize: 15,
    fontWeight: '900',
  },
  referralHint: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 10,
    textAlign: 'center',
  },
});
