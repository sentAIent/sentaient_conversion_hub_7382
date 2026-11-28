import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { triggerHaptic } from '../utils/haptics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface TableAuctionModalProps {
  visible: boolean;
  onClose: () => void;
  venueName?: string;
}

export function TableAuctionModal({ visible, onClose, venueName = 'Neon Underground Club' }: TableAuctionModalProps) {
  const [secondsRemaining, setSecondsRemaining] = useState(14 * 60 + 45); // 14m 45s
  const [currentBid, setCurrentBid] = useState(450);
  const [highestBidder, setHighestBidder] = useState('User_9182');
  const [isWinning, setIsWinning] = useState(false);

  useEffect(() => {
    let interval: any = null;
    if (visible && secondsRemaining > 0) {
      interval = setInterval(() => {
        setSecondsRemaining((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [visible, secondsRemaining]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handlePlaceBid = (increment: number) => {
    triggerHaptic('success');
    const newBid = currentBid + increment;
    setCurrentBid(newBid);
    setHighestBidder('You (Leading Bid)');
    setIsWinning(true);
    Alert.alert('🍾 Bid Placed!', `You are now the highest bidder at $${newBid}. If no one outbids you in ${formatTimer(secondsRemaining)}, the table is yours!`);
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.container}>
        <View style={styles.cardContainer}>
          <View style={styles.auctionCard}>
            {/* Header */}
            <View style={styles.headerRow}>
              <View style={styles.brandTitleRow}>
                <Ionicons name="flash" size={20} color="#ff1744" />
                <Text style={styles.titleText}>FLASH VIP TABLE AUCTION</Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {/* Live Countdown Clock */}
            <View style={styles.timerBanner}>
              <View style={styles.liveDot} />
              <Text style={styles.timerText}>AUCTION CLOSES IN: {formatTimer(secondsRemaining)}</Text>
            </View>

            {/* Table Details */}
            <View style={styles.tableInfoBox}>
              <Text style={styles.tableTitle}>Prime Stage VIP Booth (8 Guests)</Text>
              <Text style={styles.venueSubText}>at {venueName}</Text>
              <View style={styles.perksList}>
                <Text style={styles.perkItem}>• Premium center-stage booth seating</Text>
                <Text style={styles.perkItem}>• Includes 2x Premium Bottles + Mixers</Text>
                <Text style={styles.perkItem}>• 8x VIP Line-Skip entry bands included</Text>
                <Text style={styles.originalPriceText}>Standard Min Spend: $1,500.00</Text>
              </View>
            </View>

            {/* Current Bid Display */}
            <View style={styles.bidCard}>
              <View style={styles.bidMetaRow}>
                <Text style={styles.bidMetaLabel}>CURRENT HIGH BID</Text>
                <Text style={[styles.bidderStatus, isWinning && { color: '#00E676' }]}>
                  {highestBidder}
                </Text>
              </View>
              <Text style={styles.currentBidValue}>${currentBid}.00</Text>
              <Text style={styles.reserveMetText}>✓ Reserve price met • Immediate confirmation</Text>
            </View>

            {/* Quick Bid Action Buttons */}
            <Text style={styles.biddingLabel}>QUICK BID INCREMENTS:</Text>
            <View style={styles.bidButtonsRow}>
              <TouchableOpacity style={styles.bidBtn} onPress={() => handlePlaceBid(50)}>
                <Text style={styles.bidBtnText}>Bid ${currentBid + 50}</Text>
                <Text style={styles.incrementSub}>(+$50)</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.bidBtn, styles.bidBtnHighlight]} onPress={() => handlePlaceBid(100)}>
                <Text style={[styles.bidBtnText, { color: '#000' }]}>Bid ${currentBid + 100}</Text>
                <Text style={[styles.incrementSub, { color: '#000' }]}>(+$100)</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.escrowNote}>
              Bids pre-authorize on Stripe. Unsuccessful bids release immediately with zero fees.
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
    maxWidth: 390,
  },
  auctionCard: {
    backgroundColor: '#0c0c16',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 23, 68, 0.4)',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleText: {
    color: '#ff1744',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  closeBtn: {
    padding: 4,
  },
  timerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 23, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 23, 68, 0.4)',
    borderRadius: 10,
    paddingVertical: 8,
    marginBottom: 16,
    gap: 8,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ff1744',
  },
  timerText: {
    color: '#ff5252',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  tableInfoBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  tableTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  venueSubText: {
    color: '#94a3b8',
    fontSize: 12,
    marginBottom: 8,
  },
  perksList: {
    gap: 3,
  },
  perkItem: {
    color: '#cbd5e1',
    fontSize: 11,
  },
  originalPriceText: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: '700',
    textDecorationLine: 'line-through',
    marginTop: 4,
  },
  bidCard: {
    backgroundColor: 'rgba(0, 255, 204, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.3)',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  bidMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 4,
  },
  bidMetaLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  bidderStatus: {
    color: '#00ffcc',
    fontSize: 11,
    fontWeight: '700',
  },
  currentBidValue: {
    fontSize: 38,
    fontWeight: '900',
    color: '#fff',
    marginVertical: 4,
  },
  reserveMetText: {
    color: '#00E676',
    fontSize: 11,
    fontWeight: '700',
  },
  biddingLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
  },
  bidButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  bidBtn: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  bidBtnHighlight: {
    backgroundColor: '#00ffcc',
    borderColor: '#00ffcc',
  },
  bidBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '900',
  },
  incrementSub: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  escrowNote: {
    color: '#64748b',
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 14,
  },
});
