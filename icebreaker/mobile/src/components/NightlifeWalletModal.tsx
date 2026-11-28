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

interface NightlifeWalletModalProps {
  visible: boolean;
  onClose: () => void;
  initialBalance?: number;
}

interface WalletTransaction {
  id: string;
  venueName: string;
  percentage: string;
  amount: number;
  date: string;
  type: 'cashback' | 'reward';
}

const TRANSACTIONS: WalletTransaction[] = [
  {
    id: 'tx-1',
    venueName: 'Neon Underground',
    percentage: '10% CashBack',
    amount: 14.20,
    date: 'Tonight • 11:42 PM',
    type: 'cashback',
  },
  {
    id: 'tx-2',
    venueName: 'The Electric Rooftop',
    percentage: '10% CashBack',
    amount: 11.50,
    date: 'Yesterday • 10:15 PM',
    type: 'cashback',
  },
  {
    id: 'tx-3',
    venueName: 'Night Owl 3-Week Streak Bonus',
    percentage: 'Challenge Reward',
    amount: 10.00,
    date: 'Last Weekend',
    type: 'reward',
  },
  {
    id: 'tx-4',
    venueName: 'Koyo Izakaya Dinner',
    percentage: '5% CashBack',
    amount: 6.80,
    date: 'Nov 2 • 8:30 PM',
    type: 'cashback',
  },
];

export function NightlifeWalletModal({
  visible,
  onClose,
  initialBalance = 42.50,
}: NightlifeWalletModalProps) {
  const [balance, setBalance] = useState(initialBalance);
  const [streakClaimed, setStreakClaimed] = useState(false);

  const handleCashOut = (platform: string) => {
    triggerHaptic('success');
    Alert.alert(
      `💸 Instant Payout to ${platform}`,
      `Successfully transferred $${balance.toFixed(2)} to your linked ${platform} account! Funds are immediately available.`,
      [{ text: 'Awesome!', onPress: () => setBalance(0) }]
    );
  };

  const handleClaimStreakReward = () => {
    triggerHaptic('success');
    setStreakClaimed(true);
    setBalance((prev) => prev + 15.0);
    Alert.alert(
      '🎉 Streak Reward Claimed!',
      'You completed 3 weekends in a row! $15.00 has been credited to your Nightlife Wallet and a Free Signature Cocktail voucher was added to your passbook.',
      [{ text: 'Let\'s Go!' }]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <View style={styles.walletBadge}>
                <Ionicons name="sparkles" size={12} color="#000" />
                <Text style={styles.walletBadgeText}>ICEBREAKER REWARDS</Text>
              </View>
              <Text style={styles.title}>Nightlife Wallet</Text>
              <Text style={styles.subtitle}>Automatic cashback on all linked venue tabs</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Balance Card */}
            <View style={styles.balanceCard}>
              <Text style={styles.balanceLabel}>AVAILABLE CASHBACK BALANCE</Text>
              <View style={styles.balanceRow}>
                <Text style={styles.balanceCurrency}>$</Text>
                <Text style={styles.balanceAmount}>{balance.toFixed(2)}</Text>
              </View>
              <Text style={styles.balanceSubtitle}>Earns 5%–10% liquid cash on every bar tab</Text>

              {/* Cashout Buttons */}
              <View style={styles.cashoutRow}>
                <TouchableOpacity
                  style={[styles.cashoutBtn, { backgroundColor: '#fff' }]}
                  onPress={() => handleCashOut('Apple Cash')}
                  disabled={balance === 0}
                >
                  <Ionicons name="logo-apple" size={16} color="#000" />
                  <Text style={[styles.cashoutText, { color: '#000' }]}>Apple Cash</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.cashoutBtn, { backgroundColor: '#008CFF' }]}
                  onPress={() => handleCashOut('Venmo')}
                  disabled={balance === 0}
                >
                  <Ionicons name="send" size={14} color="#fff" />
                  <Text style={[styles.cashoutText, { color: '#fff' }]}>Venmo Cashout</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Night Owl Streak Challenge */}
            <View style={styles.streakCard}>
              <View style={styles.streakHeader}>
                <View style={styles.streakIcon}>
                  <Text style={{ fontSize: 22 }}>🦉</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.streakTitle}>Night Owl Streak (3/3 Weekends)</Text>
                  <Text style={styles.streakDesc}>Completed! Free Cocktail Voucher + $15 bonus.</Text>
                </View>
              </View>

              <View style={styles.progressRow}>
                <View style={[styles.progressDot, styles.progressDotActive]} />
                <View style={[styles.progressLine, styles.progressLineActive]} />
                <View style={[styles.progressDot, styles.progressDotActive]} />
                <View style={[styles.progressLine, styles.progressLineActive]} />
                <View style={[styles.progressDot, styles.progressDotActive]} />
              </View>

              <TouchableOpacity
                style={[styles.claimBtn, streakClaimed && styles.claimedBtn]}
                onPress={handleClaimStreakReward}
                disabled={streakClaimed}
              >
                <Ionicons name={streakClaimed ? 'checkmark-circle' : 'gift'} size={18} color="#000" />
                <Text style={styles.claimBtnText}>
                  {streakClaimed ? 'Reward Claimed ($15 + Cocktail)' : 'Claim $15.00 Streak Reward'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Transaction Ledger */}
            <Text style={styles.sectionHeader}>RECENT CASHBACK ACTIVITY</Text>
            <View style={styles.txList}>
              {TRANSACTIONS.map((tx) => (
                <View key={tx.id} style={styles.txRow}>
                  <View style={styles.txIconContainer}>
                    <Ionicons
                      name={tx.type === 'cashback' ? 'wine' : 'trophy'}
                      size={18}
                      color="#00ffcc"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.txVenue}>{tx.venueName}</Text>
                    <Text style={styles.txMeta}>{tx.percentage} • {tx.date}</Text>
                  </View>
                  <Text style={styles.txAmount}>+${tx.amount.toFixed(2)}</Text>
                </View>
              ))}
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.payWithWalletBtn}
              onPress={() => {
                triggerHaptic('medium');
                Alert.alert(
                  '💳 Pay Tab With Cashback',
                  `Use your $${balance.toFixed(2)} balance at any partner bar. Tell your bartender to scan your Icebreaker QR pass.`
                );
              }}
            >
              <Ionicons name="card" size={18} color="#000" />
              <Text style={styles.payWithWalletText}>Use Cashback to Pay Tonight's Tab</Text>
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
    borderColor: 'rgba(0, 255, 204, 0.3)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  walletBadge: {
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
  walletBadgeText: {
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
  balanceCard: {
    backgroundColor: 'rgba(0, 255, 204, 0.08)',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 255, 204, 0.4)',
    borderRadius: 20,
    padding: 20,
    marginTop: 16,
    marginBottom: 16,
    alignItems: 'center',
  },
  balanceLabel: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 8,
  },
  balanceCurrency: {
    color: '#00ffcc',
    fontSize: 28,
    fontWeight: '900',
    marginTop: 4,
  },
  balanceAmount: {
    color: '#fff',
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: -1,
  },
  balanceSubtitle: {
    color: '#94a3b8',
    fontSize: 12,
    marginBottom: 16,
  },
  cashoutRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  cashoutBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  cashoutText: {
    fontSize: 13,
    fontWeight: '800',
  },
  streakCard: {
    backgroundColor: '#171520',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 145, 0, 0.35)',
    padding: 16,
    marginBottom: 18,
  },
  streakHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  streakIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 145, 0, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  streakTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  streakDesc: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
    paddingHorizontal: 20,
  },
  progressDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#334155',
  },
  progressDotActive: {
    backgroundColor: '#ff9100',
  },
  progressLine: {
    flex: 1,
    height: 3,
    backgroundColor: '#334155',
  },
  progressLineActive: {
    backgroundColor: '#ff9100',
  },
  claimBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ff9100',
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
    gap: 6,
  },
  claimedBtn: {
    backgroundColor: '#334155',
  },
  claimBtnText: {
    color: '#000',
    fontSize: 13,
    fontWeight: '800',
  },
  sectionHeader: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  txList: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    gap: 12,
  },
  txIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 255, 204, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  txVenue: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  txMeta: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  txAmount: {
    color: '#00ffcc',
    fontSize: 14,
    fontWeight: '900',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  payWithWalletBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    paddingVertical: 15,
    borderRadius: 14,
    gap: 8,
  },
  payWithWalletText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
  },
});
