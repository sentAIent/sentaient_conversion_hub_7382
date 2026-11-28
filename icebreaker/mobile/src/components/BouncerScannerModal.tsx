import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { triggerHaptic } from '../utils/haptics';

interface BouncerScannerModalProps {
  visible: boolean;
  onClose: () => void;
  venueName?: string;
}

export function BouncerScannerModal({
  visible,
  onClose,
  venueName = 'Neon Underground',
}: BouncerScannerModalProps) {
  const [headcount, setHeadcount] = useState(284);
  const [maxCapacity] = useState(320);
  const [lastScanned, setLastScanned] = useState<{
    status: 'success' | 'invalid' | null;
    title: string;
    details: string;
  }>({ status: null, title: '', details: '' });

  const simulateScan = (type: 'vip' | 'drink' | 'auction') => {
    triggerHaptic('success');
    if (type === 'vip') {
      setHeadcount((prev) => Math.min(prev + 1, maxCapacity));
      setLastScanned({
        status: 'success',
        title: '✅ VIP LINE-SKIP VALID',
        details: 'Pass ID: VIP-8841-X • Holder: Alex Reviewer • Priority Admitted',
      });
    } else if (type === 'drink') {
      setLastScanned({
        status: 'success',
        title: '🍹 DRINK VOUCHER REDEEMED',
        details: 'Item: Espresso Martini • Sender: @Liam_NYC • Bartender Poured',
      });
    } else {
      setHeadcount((prev) => Math.min(prev + 6, maxCapacity));
      setLastScanned({
        status: 'success',
        title: '🍾 TABLE AUCTION CONFIRMED',
        details: 'Booth #4 (Center Stage) • 6 Guests Admitted • Bottle Service Ready',
      });
    }
  };

  const handleAdjustCount = (delta: number) => {
    triggerHaptic('light');
    setHeadcount((prev) => Math.max(0, Math.min(maxCapacity, prev + delta)));
  };

  const capacityPercent = Math.round((headcount / maxCapacity) * 100);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <View style={styles.staffBadge}>
                <Ionicons name="shield-checkmark" size={12} color="#000" />
                <Text style={styles.staffBadgeText}>BOUNCER / STAFF FAST-TERMINAL</Text>
              </View>
              <Text style={styles.title}>{venueName}</Text>
              <Text style={styles.subtitle}>Sub-second door validation & live capacity</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          {/* Live Headcount Clicker */}
          <View style={styles.capacityCard}>
            <View style={styles.capacityHeader}>
              <View>
                <Text style={styles.capacityLabel}>LIVE VENUE OCCUPANCY</Text>
                <Text style={styles.capacityNumber}>
                  {headcount} <Text style={{ fontSize: 16, color: '#64748b' }}>/ {maxCapacity} ({capacityPercent}%)</Text>
                </Text>
              </View>
              <View style={styles.statusIndicator}>
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: capacityPercent > 90 ? '#ef4444' : '#22c55e' },
                  ]}
                />
                <Text style={styles.statusText}>
                  {capacityPercent > 90 ? 'NEAR CAPACITY' : 'SMOOTH ENTRY'}
                </Text>
              </View>
            </View>

            <View style={styles.clickerRow}>
              <TouchableOpacity
                style={[styles.clickerBtn, { backgroundColor: '#ef4444' }]}
                onPress={() => handleAdjustCount(-1)}
              >
                <Ionicons name="remove" size={24} color="#fff" />
                <Text style={styles.clickerText}>-1 Exit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.clickerBtn, { backgroundColor: '#22c55e' }]}
                onPress={() => handleAdjustCount(1)}
              >
                <Ionicons name="add" size={24} color="#000" />
                <Text style={[styles.clickerText, { color: '#000' }]}>+1 Entry</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Viewfinder Camera Simulation */}
          <View style={styles.viewfinderContainer}>
            <View style={styles.viewfinder}>
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />

              <View style={styles.laserLine} />

              <Ionicons name="qr-code-outline" size={80} color="rgba(0, 255, 204, 0.4)" />
              <Text style={styles.viewfinderHint}>Align Icebreaker QR Pass</Text>
            </View>
          </View>

          {/* Scan Results Display */}
          {lastScanned.status && (
            <View style={styles.resultCard}>
              <Text style={styles.resultTitle}>{lastScanned.title}</Text>
              <Text style={styles.resultDetails}>{lastScanned.details}</Text>
            </View>
          )}

          {/* Quick Scanner Simulation Buttons */}
          <Text style={styles.testLabel}>ONE-TAP STAFF QUICK SCAN TESTER:</Text>
          <View style={styles.simButtonsRow}>
            <TouchableOpacity
              style={styles.simBtn}
              onPress={() => simulateScan('vip')}
            >
              <Text style={styles.simBtnText}>Scan VIP Pass</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.simBtn, { borderColor: '#a855f7' }]}
              onPress={() => simulateScan('drink')}
            >
              <Text style={[styles.simBtnText, { color: '#d8b4fe' }]}>Scan Drink QR</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.simBtn, { borderColor: '#ff9100' }]}
              onPress={() => simulateScan('auction')}
            >
              <Text style={[styles.simBtnText, { color: '#fed7aa' }]}>Scan Table Winner</Text>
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
    maxHeight: '92%',
    paddingBottom: 36,
    borderTopWidth: 1.5,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.4)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  staffBadge: {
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
  staffBadgeText: {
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
  capacityCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 20,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  capacityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  capacityLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
  },
  capacityNumber: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '900',
    marginTop: 2,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    color: '#e2e8f0',
    fontSize: 10,
    fontWeight: '800',
  },
  clickerRow: {
    flexDirection: 'row',
    gap: 12,
  },
  clickerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  clickerText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '900',
  },
  viewfinderContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
    paddingHorizontal: 20,
  },
  viewfinder: {
    width: 240,
    height: 200,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  corner: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderColor: '#00ffcc',
  },
  cornerTL: { top: 10, left: 10, borderTopWidth: 3, borderLeftWidth: 3 },
  cornerTR: { top: 10, right: 10, borderTopWidth: 3, borderRightWidth: 3 },
  cornerBL: { bottom: 10, left: 10, borderBottomWidth: 3, borderLeftWidth: 3 },
  cornerBR: { bottom: 10, right: 10, borderBottomWidth: 3, borderRightWidth: 3 },
  laserLine: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 2,
    backgroundColor: '#00ffcc',
    shadowColor: '#00ffcc',
    shadowOpacity: 0.9,
    shadowRadius: 8,
  },
  viewfinderHint: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },
  resultCard: {
    backgroundColor: 'rgba(34, 197, 94, 0.12)',
    borderWidth: 1.5,
    borderColor: '#22c55e',
    borderRadius: 14,
    padding: 14,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  resultTitle: {
    color: '#22c55e',
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 4,
  },
  resultDetails: {
    color: '#e2e8f0',
    fontSize: 12,
    lineHeight: 16,
  },
  testLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginHorizontal: 20,
    marginBottom: 8,
  },
  simButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
  },
  simBtn: {
    flex: 1,
    backgroundColor: '#1e293b',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#00ffcc',
  },
  simBtnText: {
    color: '#00ffcc',
    fontSize: 11,
    fontWeight: '800',
  },
});
