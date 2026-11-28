import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  Alert,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { triggerHaptic } from '../utils/haptics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface CrewMember {
  id: string;
  name: string;
  avatar: string;
  isPaid: boolean;
  distanceFt: number;
  bearing: string;
}

interface CrewTabModalProps {
  visible: boolean;
  onClose: () => void;
  currentVenueName?: string;
}

export function CrewTabModal({ visible, onClose, currentVenueName = 'The Electric Rooftop' }: CrewTabModalProps) {
  const [activeTab, setActiveTab] = useState<'tab' | 'radar'>('tab');

  // Crew Tab State
  const [crewMembers, setCrewMembers] = useState<CrewMember[]>([
    { id: '1', name: 'Alex (You)', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100', isPaid: false, distanceFt: 0, bearing: 'HERE' },
    { id: '2', name: 'Sarah M.', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100', isPaid: true, distanceFt: 25, bearing: 'NE ↗' },
    { id: '3', name: 'Marcus K.', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100', isPaid: false, distanceFt: 45, bearing: 'NW ↖' },
    { id: '4', name: 'Chloe D.', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100', isPaid: true, distanceFt: 18, bearing: 'S ↓' },
  ]);

  const [orders, setOrders] = useState([
    { id: 'o1', item: 'Signature Craft Cocktails x2', price: 32 },
    { id: 'o2', item: 'Espresso Martini x2', price: 34 },
    { id: 'o3', item: 'Truffle Fries & Sliders', price: 26 },
  ]);

  // Rendezvous State
  const [rendezvousSpot, setRendezvousSpot] = useState('Main Patio Bar • 11:30 PM');

  const subtotal = orders.reduce((sum, o) => sum + o.price, 0);
  const taxAndTip = Math.round(subtotal * 0.28 * 100) / 100;
  const grandTotal = Math.round((subtotal + taxAndTip) * 100) / 100;
  const splitPerPerson = (grandTotal / crewMembers.length).toFixed(2);

  const handlePayShare = () => {
    triggerHaptic('success');
    setCrewMembers((prev) =>
      prev.map((m) => (m.id === '1' ? { ...m, isPaid: true } : m))
    );
    Alert.alert('🎉 Share Paid!', `Your share of $${splitPerPerson} has been processed via Stripe. Receipt sent to your email.`);
  };

  const handlePingCrew = async () => {
    try {
      triggerHaptic('heavy');
      await Share.share({
        message: `📍 Crew Rendezvous at ${currentVenueName}: Meet at [${rendezvousSpot}]. Open Icebreaker Crew Radar to find us!`,
      });
    } catch (e: any) {}
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.container}>
        <View style={styles.cardContainer}>
          <View style={styles.crewCard}>
            {/* Header */}
            <View style={styles.headerRow}>
              <View style={styles.brandTitleRow}>
                <Ionicons name="people" size={20} color="#00ffcc" />
                <Text style={styles.titleText}>CREW HUB & RADAR</Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {/* Tabs */}
            <View style={styles.tabsRow}>
              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'tab' && styles.tabButtonActive]}
                onPress={() => {
                  triggerHaptic('light');
                  setActiveTab('tab');
                }}
              >
                <Text style={[styles.tabButtonText, activeTab === 'tab' && styles.tabButtonTextActive]}>
                  💳 The Crew Tab
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'radar' && styles.tabButtonActive]}
                onPress={() => {
                  triggerHaptic('light');
                  setActiveTab('radar');
                }}
              >
                <Text style={[styles.tabButtonText, activeTab === 'radar' && styles.tabButtonTextActive]}>
                  📍 Crew Radar & Pins
                </Text>
              </TouchableOpacity>
            </View>

            {/* TAB 1: The Crew Tab (Bill Splitter) */}
            {activeTab === 'tab' && (
              <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
                <View style={styles.venueBadgeRow}>
                  <Text style={styles.venueBadgeText}>TAB AT {currentVenueName.toUpperCase()}</Text>
                  <Text style={styles.membersCountText}>{crewMembers.length} Members Linked</Text>
                </View>

                {/* Orders List */}
                <View style={styles.ordersBox}>
                  {orders.map((order) => (
                    <View key={order.id} style={styles.orderRow}>
                      <Text style={styles.orderItemText}>{order.item}</Text>
                      <Text style={styles.orderPriceText}>${order.price.toFixed(2)}</Text>
                    </View>
                  ))}
                  <View style={styles.divider} />
                  <View style={styles.orderRow}>
                    <Text style={styles.taxLabel}>Tax & Gratuity (28%)</Text>
                    <Text style={styles.taxValue}>${taxAndTip.toFixed(2)}</Text>
                  </View>
                  <View style={styles.orderRow}>
                    <Text style={styles.totalLabel}>TOTAL GROUP TAB</Text>
                    <Text style={styles.totalValue}>${grandTotal.toFixed(2)}</Text>
                  </View>
                </View>

                {/* Split Calculation Card */}
                <View style={styles.splitBox}>
                  <Text style={styles.splitSubLabel}>YOUR EQUAL SHARE (1/{crewMembers.length})</Text>
                  <Text style={styles.splitAmountText}>${splitPerPerson}</Text>

                  {crewMembers[0].isPaid ? (
                    <View style={styles.paidBadge}>
                      <Ionicons name="checkmark-circle" size={16} color="#00E676" />
                      <Text style={styles.paidBadgeText}>YOU PAID YOUR SHARE</Text>
                    </View>
                  ) : (
                    <TouchableOpacity style={styles.payShareBtn} onPress={handlePayShare}>
                      <Ionicons name="card" size={18} color="#000" style={{ marginRight: 6 }} />
                      <Text style={styles.payShareBtnText}>Pay My Share (${splitPerPerson})</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Members Status List */}
                <Text style={styles.sectionHeader}>CREW PAYMENT STATUS:</Text>
                <View style={styles.membersList}>
                  {crewMembers.map((member) => (
                    <View key={member.id} style={styles.memberStatusRow}>
                      <Text style={styles.memberNameText}>{member.name}</Text>
                      <View style={member.isPaid ? styles.statusPaidPill : styles.statusPendingPill}>
                        <Text style={member.isPaid ? styles.statusPaidText : styles.statusPendingText}>
                          {member.isPaid ? 'PAID' : 'PENDING'}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </ScrollView>
            )}

            {/* TAB 2: Crew Radar & Rendezvous Pins */}
            {activeTab === 'radar' && (
              <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
                <Text style={styles.sectionSubtitle}>
                  Encrypted group locator. See exact distances and bearings to your crew members inside {currentVenueName}.
                </Text>

                {/* Active Rendezvous Card */}
                <View style={styles.rendezvousCard}>
                  <View style={styles.rendezvousHeader}>
                    <Ionicons name="pin" size={16} color="#ff9100" />
                    <Text style={styles.rendezvousTitle}>ACTIVE RENDEZVOUS PIN</Text>
                  </View>
                  <Text style={styles.rendezvousSpotText}>{rendezvousSpot}</Text>
                  <TouchableOpacity style={styles.pingCrewBtn} onPress={handlePingCrew}>
                    <Ionicons name="radio" size={16} color="#000" style={{ marginRight: 6 }} />
                    <Text style={styles.pingCrewBtnText}>Broadcast Ping to Crew</Text>
                  </TouchableOpacity>
                </View>

                {/* Lost Friend Compass List */}
                <Text style={styles.sectionHeader}>PROXIMITY COMPASS:</Text>
                <View style={styles.compassList}>
                  {crewMembers
                    .filter((m) => m.id !== '1')
                    .map((member) => (
                      <View key={member.id} style={styles.compassRow}>
                        <View style={styles.compassMemberInfo}>
                          <Text style={styles.memberNameText}>{member.name}</Text>
                          <Text style={styles.compassDistanceText}>{member.distanceFt} ft away</Text>
                        </View>
                        <View style={styles.bearingPill}>
                          <Text style={styles.bearingText}>{member.bearing}</Text>
                        </View>
                      </View>
                    ))}
                </View>

                <TouchableOpacity
                  style={styles.changeRendezvousBtn}
                  onPress={() => {
                    triggerHaptic('light');
                    setRendezvousSpot('Main Rooftop DJ Stage • 12:00 AM');
                    Alert.alert('Pin Updated', 'Rendezvous pin shifted to Main Rooftop DJ Stage!');
                  }}
                >
                  <Text style={styles.changeRendezvousText}>Update Rendezvous Pin</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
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
    maxWidth: 390,
    maxHeight: '85%',
  },
  crewCard: {
    backgroundColor: '#0c0c16',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 255, 204, 0.35)',
    maxHeight: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleText: {
    color: '#00ffcc',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
  },
  closeBtn: {
    padding: 4,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabButtonActive: {
    backgroundColor: 'rgba(0, 255, 204, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.4)',
  },
  tabButtonText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '700',
  },
  tabButtonTextActive: {
    color: '#00ffcc',
    fontWeight: '800',
  },
  tabContent: {
    flexGrow: 0,
  },
  venueBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  venueBadgeText: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  membersCountText: {
    color: '#00ffcc',
    fontSize: 11,
    fontWeight: '700',
  },
  ordersBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  orderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 4,
  },
  orderItemText: {
    color: '#cbd5e1',
    fontSize: 13,
    fontWeight: '600',
  },
  orderPriceText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 8,
  },
  taxLabel: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '600',
  },
  taxValue: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '700',
  },
  totalLabel: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  totalValue: {
    color: '#00ffcc',
    fontSize: 16,
    fontWeight: '900',
  },
  splitBox: {
    backgroundColor: 'rgba(0, 255, 204, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.3)',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  splitSubLabel: {
    color: '#00ffcc',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  splitAmountText: {
    fontSize: 32,
    fontWeight: '900',
    color: '#fff',
    marginVertical: 4,
  },
  payShareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    width: '100%',
    marginTop: 6,
  },
  payShareBtnText: {
    color: '#000',
    fontSize: 13,
    fontWeight: '800',
  },
  paidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  paidBadgeText: {
    color: '#00E676',
    fontSize: 12,
    fontWeight: '800',
  },
  sectionHeader: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
    marginTop: 4,
  },
  membersList: {
    gap: 8,
    marginBottom: 10,
  },
  memberStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    padding: 10,
    borderRadius: 10,
  },
  memberNameText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  statusPaidPill: {
    backgroundColor: 'rgba(0, 230, 118, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(0, 230, 118, 0.4)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusPaidText: {
    color: '#00E676',
    fontSize: 10,
    fontWeight: '800',
  },
  statusPendingPill: {
    backgroundColor: 'rgba(255, 145, 0, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 145, 0, 0.4)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusPendingText: {
    color: '#ff9100',
    fontSize: 10,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 14,
  },
  rendezvousCard: {
    backgroundColor: 'rgba(255, 145, 0, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 145, 0, 0.35)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  rendezvousHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  rendezvousTitle: {
    color: '#ff9100',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  rendezvousSpotText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 12,
  },
  pingCrewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ff9100',
    paddingVertical: 10,
    borderRadius: 10,
  },
  pingCrewBtnText: {
    color: '#000',
    fontSize: 12,
    fontWeight: '800',
  },
  compassList: {
    gap: 8,
    marginBottom: 14,
  },
  compassRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    padding: 12,
    borderRadius: 12,
  },
  compassMemberInfo: {
    gap: 2,
  },
  compassDistanceText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
  bearingPill: {
    backgroundColor: 'rgba(0, 255, 204, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.4)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  bearingText: {
    color: '#00ffcc',
    fontSize: 12,
    fontWeight: '900',
  },
  changeRendezvousBtn: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  changeRendezvousText: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
