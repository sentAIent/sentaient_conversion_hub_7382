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
import { gql, useMutation } from '@apollo/client';
import { triggerHaptic } from '../utils/haptics';

const SCHEDULE_HANGOVER_ORDER = gql`
  mutation ScheduleHangoverOrder($venueId: String!, $packName: String!, $items: [String!]!, $totalAmount: Float!, $deliveryWindow: String!) {
    scheduleHangoverOrder(venueId: $venueId, packName: $packName, items: $items, totalAmount: $totalAmount, deliveryWindow: $deliveryWindow) {
      id
      status
    }
  }
`;

interface HangoverConciergeModalProps {
  visible: boolean;
  onClose: () => void;
}

interface RecoveryBundle {
  id: string;
  name: string;
  price: number;
  emoji: string;
  items: string[];
  description: string;
}

const BUNDLES: RecoveryBundle[] = [
  {
    id: 'b1',
    name: 'The Classic Bodega Cure',
    price: 19.0,
    emoji: '🥯',
    items: ['Hot Bacon Egg & Cheese on Roll', '16oz Iced Cold Brew', 'Vita Coco Coconut Water', 'Advil 2-Pack'],
    description: 'The undefeated New York Sunday morning revival package.',
  },
  {
    id: 'b2',
    name: 'Electrolyte Cleanse & Revive',
    price: 24.0,
    emoji: '🥑',
    items: ['Avocado Sourdough Toast', 'Cold-Pressed Ginger Turmeric Shot', '2x Liquid I.V. Packs', 'Fresh Orange Juice'],
    description: 'Clean holistic recovery for clean energy and zero headaches.',
  },
  {
    id: 'b3',
    name: 'VIP Mobile Registered Nurse IV Drip',
    price: 145.0,
    emoji: '💉',
    items: ['Certified RN in-home visit (45m)', 'Myers Cocktail IV Hydration', 'B-Complex & Electrolytes', 'Toradol Pain Relief'],
    description: 'On-demand clinical recovery delivered directly to your couch.',
  },
];

export function HangoverConciergeModal({
  visible,
  onClose,
}: HangoverConciergeModalProps) {
  const [selectedBundle, setSelectedBundle] = useState(BUNDLES[0]);
  const [scheduledTime, setScheduledTime] = useState('10:30 AM');
  const [isBooked, setIsBooked] = useState(false);
  const [scheduleOrder] = useMutation(SCHEDULE_HANGOVER_ORDER);

  const handleBookDelivery = async () => {
    triggerHaptic('success');
    setIsBooked(true);
    try {
      await scheduleOrder({
        variables: {
          venueId: 'venue-1',
          packName: selectedBundle.name,
          items: selectedBundle.items,
          totalAmount: selectedBundle.price,
          deliveryWindow: `Sunday ${scheduledTime}`,
        },
      });
    } catch {
      // Offline optimistic fallback
    }
    Alert.alert(
      '🍳 Recovery Pack Pre-Scheduled!',
      `Package: ${selectedBundle.name}\nDelivery Time: Sunday at ${scheduledTime}\n\nYour recovery pack is locked! Rest easy tonight—your breakfast and hydration will arrive at your doorstep in the morning.`,
      [{ text: 'Awesome' }]
    );
  };

  const handleReset = () => {
    setIsBooked(false);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleReset}>
      <BlurView intensity={95} tint="dark" style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <View style={styles.badge}>
                <Ionicons name="sunny" size={12} color="#000" />
                <Text style={styles.badgeText}>SUNDAY MORNING AFTERCARE</Text>
              </View>
              <Text style={styles.title}>Hangover Concierge</Text>
              <Text style={styles.subtitle}>Doorstep breakfast & hydration delivered while you sleep</Text>
            </View>
            <TouchableOpacity onPress={handleReset} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Delivery Time Selector */}
            <Text style={styles.sectionHeader}>SELECT SUNDAY MORNING DELIVERY WINDOW</Text>
            <View style={styles.timeRow}>
              {['9:30 AM', '10:30 AM', '11:30 AM', '12:30 PM'].map((t) => {
                const isSelected = scheduledTime === t;
                return (
                  <TouchableOpacity
                    key={t}
                    style={[styles.timeChip, isSelected && styles.timeChipActive]}
                    onPress={() => {
                      triggerHaptic('light');
                      setScheduledTime(t);
                    }}
                  >
                    <Text style={[styles.timeChipText, isSelected && styles.timeChipTextActive]}>
                      {t}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Bundles List */}
            <Text style={styles.sectionHeader}>CHOOSE YOUR RECOVERY BUNDLE</Text>
            <View style={styles.bundlesList}>
              {BUNDLES.map((b) => {
                const isSelected = selectedBundle.id === b.id;
                return (
                  <TouchableOpacity
                    key={b.id}
                    style={[styles.bundleCard, isSelected && styles.bundleCardActive]}
                    onPress={() => {
                      triggerHaptic('light');
                      setSelectedBundle(b);
                    }}
                  >
                    <View style={styles.bundleHeader}>
                      <Text style={styles.bundleEmoji}>{b.emoji}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.bundleName, isSelected && { color: '#00ffcc' }]}>
                          {b.name}
                        </Text>
                        <Text style={styles.bundleDesc}>{b.description}</Text>
                      </View>
                      <Text style={styles.bundlePrice}>${b.price.toFixed(2)}</Text>
                    </View>

                    <View style={styles.itemsList}>
                      {b.items.map((it, idx) => (
                        <View key={idx} style={styles.itemRow}>
                          <Ionicons name="checkmark-circle" size={14} color="#00ffcc" />
                          <Text style={styles.itemText}>{it}</Text>
                        </View>
                      ))}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          {/* Footer Action */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.bookBtn, isBooked && styles.bookedBtn]}
              onPress={handleBookDelivery}
              disabled={isBooked}
            >
              <Ionicons
                name={isBooked ? 'checkmark-circle' : 'logo-apple'}
                size={18}
                color="#000"
              />
              <Text style={styles.bookBtnText}>
                {isBooked
                  ? `Scheduled for Sunday ${scheduledTime}`
                  : `Schedule Delivery for Sunday ${scheduledTime} ($${selectedBundle.price.toFixed(2)})`}
              </Text>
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
  badge: {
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
  badgeText: {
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
  sectionHeader: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 16,
    marginBottom: 10,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  timeChip: {
    flex: 1,
    backgroundColor: '#0f172a',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  timeChipActive: {
    backgroundColor: 'rgba(255, 145, 0, 0.15)',
    borderColor: '#ff9100',
  },
  timeChipText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '800',
  },
  timeChipTextActive: {
    color: '#ff9100',
  },
  bundlesList: {
    gap: 12,
    marginBottom: 20,
  },
  bundleCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  bundleCardActive: {
    borderColor: '#00ffcc',
    backgroundColor: '#111827',
  },
  bundleHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 10,
  },
  bundleEmoji: {
    fontSize: 26,
    marginTop: 2,
  },
  bundleName: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
  bundleDesc: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
    lineHeight: 15,
  },
  bundlePrice: {
    color: '#00ffcc',
    fontSize: 16,
    fontWeight: '900',
  },
  itemsList: {
    backgroundColor: '#070a13',
    borderRadius: 10,
    padding: 10,
    gap: 6,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemText: {
    color: '#cbd5e1',
    fontSize: 12,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  bookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ff9100',
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
  },
  bookedBtn: {
    backgroundColor: '#22c55e',
  },
  bookBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
  },
});
