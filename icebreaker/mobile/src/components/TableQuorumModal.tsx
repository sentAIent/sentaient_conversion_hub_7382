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

const PAY_TABLE_QUORUM_SHARE = gql`
  mutation PayTableQuorumShare($quorumId: String!, $memberName: String!, $shareAmount: Float!) {
    payTableQuorumShare(quorumId: $quorumId, memberName: $memberName, shareAmount: $shareAmount) {
      id
      sharesPaid
      status
    }
  }
`;

interface TableQuorumModalProps {
  visible: boolean;
  onClose: () => void;
  venueName?: string;
}

interface QuorumMember {
  id: string;
  name: string;
  avatar: string;
  status: 'paid' | 'pending';
  amount: number;
}

const INITIAL_QUORUM: QuorumMember[] = [
  { id: 'm1', name: 'Liam (Organizer)', avatar: '👨‍🎤', status: 'paid', amount: 300 },
  { id: 'm2', name: 'Sophia R.', avatar: '👩‍🎤', status: 'paid', amount: 300 },
  { id: 'm3', name: 'Marcus K.', avatar: '🎧', status: 'paid', amount: 300 },
  { id: 'm4', name: 'Jordan L.', avatar: '🧢', status: 'paid', amount: 300 },
  { id: 'm5', name: 'Chloe K.', avatar: '✨', status: 'pending', amount: 300 },
  { id: 'm6', name: 'Maya S.', avatar: '🌙', status: 'pending', amount: 300 },
];

export function TableQuorumModal({
  visible,
  onClose,
  venueName = 'Neon Underground',
}: TableQuorumModalProps) {
  const [members, setMembers] = useState<QuorumMember[]>(INITIAL_QUORUM);
  const [userPaid, setUserPaid] = useState(false);
  const [payQuorumShare] = useMutation(PAY_TABLE_QUORUM_SHARE);

  const paidCount = members.filter((m) => m.status === 'paid').length;
  const totalMembers = members.length;
  const totalCost = 1800;
  const sharePerPerson = totalCost / totalMembers;

  const handlePayShare = async () => {
    triggerHaptic('success');
    setUserPaid(true);
    setMembers((prev) =>
      prev.map((m) => (m.id === 'm5' ? { ...m, status: 'paid' } : m))
    );
    try {
      await payQuorumShare({
        variables: { quorumId: 'tab-01', memberName: 'Chloe K.', shareAmount: sharePerPerson },
      });
    } catch {
      // Offline optimistic fallback
    }
    Alert.alert(
      '🍾 Share Paid & Locked!',
      `You paid your $${sharePerPerson.toFixed(2)} share via Apple Pay.\n\nQuorum is now 5/6! Once Maya pays, VIP table wristbands will immediately unlock in everyone's app.`,
      [{ text: 'Awesome' }]
    );
  };

  const handleShareLink = () => {
    triggerHaptic('light');
    Alert.alert(
      '🔗 Quorum Split Link Copied!',
      `Copied: https://icebreaker.party/table-split/neon-booth-3\n\nShare this in your crew group chat. Friends have 1h 42m to tap and pay their $300 share.`,
      [{ text: 'Got It' }]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <View style={styles.quorumBadge}>
                <Ionicons name="people" size={12} color="#000" />
                <Text style={styles.quorumBadgeText}>ZERO-RISK BOTTLE SERVICE</Text>
              </View>
              <Text style={styles.title}>VIP Quorum Splitter</Text>
              <Text style={styles.subtitle}>{venueName} • Center Stage Booth #3</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Table Details Card */}
            <View style={styles.tableCard}>
              <View style={styles.tableHeader}>
                <View>
                  <Text style={styles.tableTitle}>Prime VIP Booth #3</Text>
                  <Text style={styles.tableSub}>Includes 2x Bottles (Tequila/Vodka) + 6 VIP Entries</Text>
                </View>
                <View style={styles.holdTimer}>
                  <Text style={styles.holdTimerText}>⏱️ 1h 42m left</Text>
                </View>
              </View>

              <View style={styles.priceRow}>
                <View>
                  <Text style={styles.priceLabel}>TOTAL TABLE COST</Text>
                  <Text style={styles.totalPrice}>${totalCost}.00</Text>
                </View>
                <View style={styles.divider} />
                <View>
                  <Text style={styles.priceLabel}>EQUAL SHARE (6 WAYS)</Text>
                  <Text style={styles.sharePrice}>${sharePerPerson.toFixed(2)} <Text style={{ fontSize: 12 }}>/ ea</Text></Text>
                </View>
              </View>
            </View>

            {/* Quorum Progress Bar */}
            <View style={styles.quorumStatusCard}>
              <View style={styles.statusRow}>
                <Text style={styles.statusLabel}>QUORUM LOCK-IN PROGRESS</Text>
                <Text style={styles.statusFraction}>
                  {paidCount} of {totalMembers} Paid ({Math.round((paidCount / totalMembers) * 100)}%)
                </Text>
              </View>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${(paidCount / totalMembers) * 100}%` },
                  ]}
                />
              </View>
              <Text style={styles.quorumHint}>
                🛡️ Zero-Risk Guarantee: If all 6 don't pay before 9:00 PM, the table releases automatically and all cards are 100% refunded.
              </Text>
            </View>

            {/* Member Payment Ledger */}
            <Text style={styles.sectionHeader}>CREW MEMBERS & PAYMENT STATUS</Text>
            <View style={styles.membersList}>
              {members.map((m) => (
                <View key={m.id} style={styles.memberRow}>
                  <Text style={styles.memberAvatar}>{m.avatar}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.memberName}>{m.name}</Text>
                    <Text style={styles.memberShare}>Share: ${m.amount.toFixed(2)}</Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      m.status === 'paid' ? styles.statusPaid : styles.statusPending,
                    ]}
                  >
                    <Ionicons
                      name={m.status === 'paid' ? 'checkmark-circle' : 'time-outline'}
                      size={14}
                      color={m.status === 'paid' ? '#00ffcc' : '#ff9100'}
                    />
                    <Text
                      style={[
                        styles.statusBadgeText,
                        { color: m.status === 'paid' ? '#00ffcc' : '#ff9100' },
                      ]}
                    >
                      {m.status.toUpperCase()}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.shareLinkBtn} onPress={handleShareLink}>
              <Ionicons name="link" size={18} color="#fff" />
              <Text style={styles.shareLinkText}>Copy Split Link for Group Chat</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.payShareBtn, userPaid && styles.paidBtn]}
              onPress={handlePayShare}
              disabled={userPaid}
            >
              <Ionicons name="logo-apple" size={18} color="#000" />
              <Text style={styles.payShareText}>
                {userPaid ? 'Your Share Locked ($300.00)' : `Pay My Share with Apple Pay ($${sharePerPerson.toFixed(2)})`}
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
  quorumBadge: {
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
  quorumBadgeText: {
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
  tableCard: {
    backgroundColor: '#161129',
    borderRadius: 18,
    padding: 16,
    marginTop: 16,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 145, 0, 0.4)',
  },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  tableTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '900',
  },
  tableSub: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
  holdTimer: {
    backgroundColor: 'rgba(255, 145, 0, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 145, 0, 0.3)',
  },
  holdTimerText: {
    color: '#ff9100',
    fontSize: 11,
    fontWeight: '800',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0a0a14',
    padding: 12,
    borderRadius: 12,
  },
  priceLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
  },
  totalPrice: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '900',
    marginTop: 2,
  },
  sharePrice: {
    color: '#00ffcc',
    fontSize: 20,
    fontWeight: '900',
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: 30,
    backgroundColor: '#334155',
  },
  quorumStatusCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 16,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statusLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
  },
  statusFraction: {
    color: '#00ffcc',
    fontSize: 12,
    fontWeight: '800',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#1e293b',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#00ffcc',
  },
  quorumHint: {
    color: '#94a3b8',
    fontSize: 11,
    lineHeight: 15,
  },
  sectionHeader: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  membersList: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 20,
    gap: 8,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    gap: 12,
  },
  memberAvatar: {
    fontSize: 24,
  },
  memberName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  memberShare: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  statusPaid: {
    backgroundColor: 'rgba(0, 255, 204, 0.1)',
  },
  statusPending: {
    backgroundColor: 'rgba(255, 145, 0, 0.1)',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '900',
  },
  footer: {
    paddingHorizontal: 20,
    gap: 10,
  },
  shareLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e293b',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 8,
  },
  shareLinkText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
  },
  payShareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
  },
  paidBtn: {
    backgroundColor: '#22c55e',
  },
  payShareText: {
    color: '#000',
    fontSize: 15,
    fontWeight: '900',
  },
});
