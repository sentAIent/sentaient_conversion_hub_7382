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

const REQUEST_COAT_RETRIEVAL = gql`
  mutation RequestCoatRetrieval($ticketId: String!) {
    requestCoatRetrieval(ticketId: $ticketId) {
      id
      status
    }
  }
`;

interface DigitalCoatCheckModalProps {
  visible: boolean;
  onClose: () => void;
  venueName?: string;
}

export function DigitalCoatCheckModal({
  visible,
  onClose,
  venueName = 'Neon Underground',
}: DigitalCoatCheckModalProps) {
  const [hasCalledAdvance, setHasCalledAdvance] = useState(false);
  const [requestRetrieval] = useMutation(REQUEST_COAT_RETRIEVAL);
  const hangerNumber = 142;

  const handleCallAdvance = async () => {
    triggerHaptic('success');
    setHasCalledAdvance(true);
    try {
      await requestRetrieval({ variables: { ticketId: 'cc-1' } });
    } catch {
      // Offline optimistic fallback
    }
    Alert.alert(
      '🧥 Coat Pulled in Advance!',
      `Coat check staff have pulled Hanger #${hangerNumber} from the racks.\n\nYour jacket is waiting at Exit Station #1. Walk up and flash this digital ticket!`,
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
              <View style={styles.coatBadge}>
                <Ionicons name="pricetag" size={12} color="#000" />
                <Text style={styles.coatBadgeText}>PAPERLESS COAT CHECK</Text>
              </View>
              <Text style={styles.title}>Digital Coat Check</Text>
              <Text style={styles.subtitle}>{venueName} • Zero Lost Tickets</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Holographic Digital Coat Ticket */}
            <View style={styles.ticketCard}>
              <View style={styles.ticketHeader}>
                <Text style={styles.ticketLabel}>VERIFIED CLAIM TICKET</Text>
                <Text style={styles.timeTag}>11:14 PM</Text>
              </View>

              <Text style={styles.hangerNumber}>#{hangerNumber}</Text>
              <Text style={styles.hangerLabel}>COAT HANGER RACK B</Text>

              <View style={styles.itemBox}>
                <Text style={{ fontSize: 24 }}>🧥</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>AllSaints Black Leather Biker Jacket</Text>
                  <Text style={styles.itemOwner}>Owner: Alex Reviewer • Photo Verified</Text>
                </View>
              </View>

              {/* Retrieval QR Code */}
              <View style={styles.qrContainer}>
                <Ionicons name="qr-code" size={120} color="#00ffcc" />
                <Text style={styles.qrText}>PASS #CC-142-X</Text>
              </View>
            </View>

            {/* Advance Retrieval Call Feature */}
            <View style={styles.advanceCard}>
              <View style={styles.advanceInfo}>
                <Ionicons name="flash" size={20} color="#ff9100" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.advanceTitle}>Call Coat 5m in Advance</Text>
                  <Text style={styles.advanceDesc}>
                    Leaving soon? Buzz the coat check tablet now so staff have your jacket waiting when you step up to the exit.
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.callBtn, hasCalledAdvance && styles.calledBtn]}
                onPress={handleCallAdvance}
                disabled={hasCalledAdvance}
              >
                <Ionicons
                  name={hasCalledAdvance ? 'checkmark-circle' : 'notifications'}
                  size={16}
                  color={hasCalledAdvance ? '#000' : '#000'}
                />
                <Text style={styles.callBtnText}>
                  {hasCalledAdvance ? 'Coat Waiting at Front Exit Counter' : 'Pre-Pull My Coat (Leaving in 5m)'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.closeFooterBtn} onPress={onClose}>
              <Text style={styles.closeFooterBtnText}>Close Ticket View</Text>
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
  coatBadge: {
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
  coatBadgeText: {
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
  ticketCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 255, 204, 0.4)',
    padding: 20,
    marginTop: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 10,
  },
  ticketLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
  },
  timeTag: {
    color: '#00ffcc',
    fontSize: 11,
    fontWeight: '700',
  },
  hangerNumber: {
    color: '#fff',
    fontSize: 54,
    fontWeight: '900',
    letterSpacing: -1,
  },
  hangerLabel: {
    color: '#ff9100',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 16,
  },
  itemBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 12,
    gap: 12,
    width: '100%',
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 16,
  },
  itemName: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  itemOwner: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  qrContainer: {
    alignItems: 'center',
    marginVertical: 4,
  },
  qrText: {
    color: '#00ffcc',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 6,
  },
  advanceCard: {
    backgroundColor: '#171420',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 145, 0, 0.35)',
    marginBottom: 20,
    gap: 12,
  },
  advanceInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  advanceTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  advanceDesc: {
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ff9100',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  calledBtn: {
    backgroundColor: '#22c55e',
  },
  callBtnText: {
    color: '#000',
    fontSize: 13,
    fontWeight: '900',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  closeFooterBtn: {
    backgroundColor: '#1e293b',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  closeFooterBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
});
