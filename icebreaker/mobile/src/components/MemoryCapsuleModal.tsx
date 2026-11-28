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
import { Image } from 'expo-image';
import { triggerHaptic } from '../utils/haptics';

interface MemoryCapsuleModalProps {
  visible: boolean;
  onClose: () => void;
  crewName?: string;
}

interface CapsuleItem {
  id: string;
  imageUrl: string;
  author: string;
  time: string;
  caption: string;
  venue: string;
}

const SAMPLE_CAPSULE_ITEMS: CapsuleItem[] = [
  {
    id: 'cap-1',
    imageUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=500',
    author: 'Liam (You)',
    time: '11:42 PM',
    caption: 'DJ dropping the bassline at Neon Underground 🔥',
    venue: 'Neon Underground',
  },
  {
    id: 'cap-2',
    imageUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500',
    author: 'Sophia R.',
    time: '12:15 AM',
    caption: 'Toast to the weekend 🥂',
    venue: 'The Electric Rooftop',
  },
  {
    id: 'cap-3',
    imageUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500',
    author: 'Marcus K.',
    time: '1:30 AM',
    caption: 'Swarm unlocked! 50% drinks',
    venue: 'Koyo Lounge',
  },
  {
    id: 'cap-4',
    imageUrl: 'https://images.unsplash.com/photo-1541532713592-79a0317b6b77?w=500',
    author: 'Maya S.',
    time: '2:10 AM',
    caption: 'Finding the secret door in the alley',
    venue: '142 Mercer Alley',
  },
];

export function MemoryCapsuleModal({
  visible,
  onClose,
  crewName = "Tonight's Crew (4 members)",
}: MemoryCapsuleModalProps) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [items, setItems] = useState<CapsuleItem[]>(SAMPLE_CAPSULE_ITEMS);

  const handleSnapPhoto = () => {
    triggerHaptic('medium');
    const newItem: CapsuleItem = {
      id: `cap-${Date.now()}`,
      imageUrl: 'https://images.unsplash.com/photo-1506157786151-b8491531f063?w=500',
      author: 'You',
      time: 'Just now',
      caption: 'Late night crew selfie 📸',
      venue: 'Current Venue',
    };
    setItems([newItem, ...items]);
    Alert.alert(
      '📸 Locked into Capsule!',
      'Photo safely encrypted and added to the Crew Memory Capsule. It will reveal to the group on Sunday morning at 10:00 AM!',
      [{ text: 'Awesome' }]
    );
  };

  const handleExportReel = () => {
    triggerHaptic('success');
    Alert.alert(
      '🎬 AI 15s Montage Reel Rendered!',
      'Your crew memories were auto-synced to the beat of tonight\'s headline DJ set.\n\nReady to export to Instagram Stories or TikTok!',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Share to Instagram', onPress: () => {} },
      ]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <View style={styles.capsuleBadge}>
                <Ionicons name="time" size={12} color="#000" />
                <Text style={styles.capsuleBadgeText}>SUNDAY 10:00 AM REVEAL</Text>
              </View>
              <Text style={styles.title}>Crew Memory Capsule</Text>
              <Text style={styles.subtitle}>{crewName}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Countdown / Unlock Status Card */}
            <View style={styles.statusCard}>
              <View style={styles.statusHeader}>
                <Ionicons
                  name={isUnlocked ? 'lock-open' : 'lock-closed'}
                  size={24}
                  color={isUnlocked ? '#00ffcc' : '#ff9100'}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.statusTitle}>
                    {isUnlocked ? 'Memory Capsule Unlocked! 🎉' : 'Vault Sealed Until 10:00 AM Sunday'}
                  </Text>
                  <Text style={styles.statusSubtitle}>
                    {isUnlocked
                      ? 'All unfiltered group moments are now visible to your crew.'
                      : 'Unfiltered, raw memories snapped by friends between 9 PM and 4 AM.'}
                  </Text>
                </View>
              </View>

              {/* Developer / Demo Instant Unlock Button */}
              <TouchableOpacity
                style={styles.unlockToggleBtn}
                onPress={() => {
                  triggerHaptic('light');
                  setIsUnlocked(!isUnlocked);
                }}
              >
                <Text style={styles.unlockToggleText}>
                  {isUnlocked ? '🔒 Reseal for Demo' : '⚡ Simulate Sunday 10:00 AM Unlock'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Quick Snap Action */}
            <View style={styles.snapCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.snapTitle}>Snap a Secret Memory</Text>
                <Text style={styles.snapDesc}>Directly adds to the crew vault without posting to feed.</Text>
              </View>
              <TouchableOpacity style={styles.snapBtn} onPress={handleSnapPhoto}>
                <Ionicons name="camera" size={20} color="#000" />
                <Text style={styles.snapBtnText}>Snap</Text>
              </TouchableOpacity>
            </View>

            {/* Photo Mosaic Grid */}
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionHeader}>CAPSULE MOMENTS ({items.length})</Text>
              {isUnlocked && (
                <TouchableOpacity onPress={handleExportReel}>
                  <Text style={styles.exportReelLink}>🎬 Export AI Reel</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.mosaicGrid}>
              {items.map((item) => (
                <View key={item.id} style={styles.mosaicCard}>
                  <Image source={{ uri: item.imageUrl }} style={styles.mosaicImg} />
                  {!isUnlocked && (
                    <BlurView intensity={80} tint="dark" style={styles.blurCover}>
                      <Ionicons name="eye-off" size={22} color="#00ffcc" />
                      <Text style={styles.blurText}>Hidden until Sunday</Text>
                    </BlurView>
                  )}
                  <View style={styles.mosaicOverlay}>
                    <Text style={styles.authorText}>{item.author}</Text>
                    <Text style={styles.timeText}>{item.time} • {item.venue}</Text>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.exportBtn} onPress={handleExportReel}>
              <Ionicons name="sparkles" size={18} color="#000" />
              <Text style={styles.exportBtnText}>Generate Sunday Morning Recap Montage</Text>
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
    borderColor: 'rgba(168, 85, 247, 0.4)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  capsuleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#a855f7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  capsuleBadgeText: {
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
  statusCard: {
    backgroundColor: '#161129',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.35)',
    padding: 16,
    marginTop: 16,
    marginBottom: 16,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  statusTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  statusSubtitle: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
  unlockToggleBtn: {
    backgroundColor: 'rgba(168, 85, 247, 0.15)',
    borderWidth: 1,
    borderColor: '#a855f7',
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  unlockToggleText: {
    color: '#d8b4fe',
    fontSize: 11,
    fontWeight: '800',
  },
  snapCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 18,
  },
  snapTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
  },
  snapDesc: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  snapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00ffcc',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 6,
  },
  snapBtnText: {
    color: '#000',
    fontSize: 12,
    fontWeight: '800',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionHeader: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  exportReelLink: {
    color: '#00ffcc',
    fontSize: 12,
    fontWeight: '800',
  },
  mosaicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  mosaicCard: {
    width: '48%',
    height: 180,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#1e293b',
    position: 'relative',
  },
  mosaicImg: {
    width: '100%',
    height: '100%',
  },
  blurCover: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    gap: 8,
  },
  blurText: {
    color: '#e2e8f0',
    fontSize: 11,
    fontWeight: '800',
  },
  mosaicOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
  },
  authorText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
  },
  timeText: {
    color: '#94a3b8',
    fontSize: 9,
    marginTop: 1,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#a855f7',
    paddingVertical: 15,
    borderRadius: 14,
    gap: 8,
  },
  exportBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '900',
  },
});
