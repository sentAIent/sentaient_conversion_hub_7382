import React, { useState, useEffect } from 'react';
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

interface GoldenWristbandModalProps {
  visible: boolean;
  onClose: () => void;
  districtName?: string;
}

interface PartnerClub {
  id: string;
  name: string;
  genre: string;
  lineStatus: string;
  perk?: string;
}

const DISTRICT_VENUES: PartnerClub[] = [
  {
    id: 'v1',
    name: 'Neon Underground',
    genre: 'Melodic Techno & House',
    lineStatus: 'Priority Fast-Lane Access',
  },
  {
    id: 'v2',
    name: 'The Electric Rooftop',
    genre: 'Sunset Deep House',
    lineStatus: 'VIP Rooftop Elevator Skip',
    perk: '🍸 Free Welcome Spritz with Wristband',
  },
  {
    id: 'v3',
    name: 'Koyo Izakaya & Lounge',
    genre: 'R&B / Hip-Hop',
    lineStatus: 'No Wait • Express Door',
  },
  {
    id: 'v4',
    name: 'The Boiler Vault',
    genre: 'Warehouse After-Hours (2AM+)',
    lineStatus: 'Guaranteed Entry All Night',
  },
  {
    id: 'v5',
    name: 'The Velvet Library',
    genre: 'Secret Mezcal Speakeasy',
    lineStatus: 'Secret Door Priority Pass',
  },
];

export function GoldenWristbandModal({
  visible,
  onClose,
  districtName = 'Downtown Nightlife District',
}: GoldenWristbandModalProps) {
  const [hasPass, setHasPass] = useState(false);
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    if (!visible) return;
    const timer = setInterval(() => setTime(new Date()), 50);
    return () => clearInterval(timer);
  }, [visible]);

  const handleBuyWristband = () => {
    triggerHaptic('success');
    setHasPass(true);
    Alert.alert(
      '🎟️ Golden Wristband Activated!',
      'Your All-Access District Pass is active until 6:00 AM! Flash your holographic pass at any of the 5 partner club doors for immediate VIP line-skip entry.',
      [{ text: 'View Pass' }]
    );
  };

  const ms = Math.floor(time.getMilliseconds() / 10);
  const timeString = `${time.toTimeString().split(' ')[0]}:${ms < 10 ? '0' : ''}${ms}`;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <View style={styles.districtBadge}>
                <Ionicons name="sparkles" size={12} color="#000" />
                <Text style={styles.districtBadgeText}>MULTI-VENUE ALL-ACCESS</Text>
              </View>
              <Text style={styles.title}>The Golden Wristband</Text>
              <Text style={styles.subtitle}>{districtName} • 5 Venues, 1 Pass</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {hasPass ? (
              /* Active Digital Holographic Wristband */
              <View style={styles.wristbandCard}>
                <View style={styles.wristbandHeader}>
                  <Text style={styles.passType}>GOLDEN WRISTBAND • ALL-ACCESS</Text>
                  <View style={styles.liveClockBadge}>
                    <View style={styles.clockDot} />
                    <Text style={styles.liveClockText}>{timeString}</Text>
                  </View>
                </View>

                <Text style={styles.holderName}>Alex Reviewer</Text>
                <Text style={styles.passId}>PASS #GW-7382-ALL</Text>

                {/* Scannable Pass QR */}
                <View style={styles.qrBox}>
                  <Ionicons name="qr-code" size={130} color="#FFD700" />
                  <Text style={styles.qrHint}>Present to bouncers at any partner venue</Text>
                </View>

                <View style={styles.perksList}>
                  <View style={styles.wristbandPerkRow}>
                    <Ionicons name="flash" size={14} color="#FFD700" />
                    <Text style={styles.wristbandPerkText}>Unlimited VIP Line-Skip across all 5 venues</Text>
                  </View>
                  <View style={styles.wristbandPerkRow}>
                    <Ionicons name="wine" size={14} color="#FFD700" />
                    <Text style={styles.wristbandPerkText}>Free Welcome Spritz at The Electric Rooftop</Text>
                  </View>
                </View>
              </View>
            ) : (
              /* Purchase Offer */
              <>
                <View style={styles.pitchCard}>
                  <Text style={styles.pitchTitle}>Never Pay Cover Twice Tonight</Text>
                  <Text style={styles.pitchDesc}>
                    Hop between 5 top clubs and bars in the district without waiting in line or paying separate $25 door fees.
                  </Text>
                  <View style={styles.pitchPriceRow}>
                    <Text style={styles.pitchPrice}>$45.00 <Text style={styles.pitchPriceSub}>all-night pass</Text></Text>
                    <View style={styles.savingsTag}>
                      <Text style={styles.savingsTagText}>SAVES $80+</Text>
                    </View>
                  </View>
                </View>

                <Text style={styles.sectionHeader}>INCLUDED PARTNER CLUBS TONIGHT</Text>
                <View style={styles.clubsList}>
                  {DISTRICT_VENUES.map((v) => (
                    <View key={v.id} style={styles.clubCard}>
                      <View style={styles.clubHeader}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.clubName}>{v.name}</Text>
                          <Text style={styles.clubGenre}>{v.genre}</Text>
                        </View>
                        <Ionicons name="checkmark-circle" size={20} color="#00ffcc" />
                      </View>
                      <Text style={styles.clubLine}>{v.lineStatus}</Text>
                      {v.perk && (
                        <View style={styles.clubPerkBox}>
                          <Text style={styles.clubPerkText}>{v.perk}</Text>
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              </>
            )}
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            {hasPass ? (
              <TouchableOpacity style={styles.closeFooterBtn} onPress={onClose}>
                <Text style={styles.closeFooterBtnText}>Close Pass View</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.buyBtn} onPress={handleBuyWristband}>
                <Ionicons name="logo-apple" size={18} color="#000" />
                <Text style={styles.buyBtnText}>Get Golden Wristband with Apple Pay ($45.00)</Text>
              </TouchableOpacity>
            )}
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
    borderColor: 'rgba(255, 215, 0, 0.4)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  districtBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFD700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  districtBadgeText: {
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
  pitchCard: {
    backgroundColor: 'rgba(255, 215, 0, 0.08)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 215, 0, 0.35)',
    borderRadius: 18,
    padding: 16,
    marginTop: 16,
    marginBottom: 16,
  },
  pitchTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  pitchDesc: {
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 12,
  },
  pitchPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pitchPrice: {
    color: '#FFD700',
    fontSize: 22,
    fontWeight: '900',
  },
  pitchPriceSub: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '600',
  },
  savingsTag: {
    backgroundColor: 'rgba(0, 255, 204, 0.15)',
    borderWidth: 1,
    borderColor: '#00ffcc',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  savingsTagText: {
    color: '#00ffcc',
    fontSize: 11,
    fontWeight: '900',
  },
  sectionHeader: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  clubsList: {
    gap: 10,
    marginBottom: 20,
  },
  clubCard: {
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  clubHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  clubName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  clubGenre: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 1,
  },
  clubLine: {
    color: '#00ffcc',
    fontSize: 12,
    fontWeight: '700',
  },
  clubPerkBox: {
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    borderRadius: 6,
    padding: 6,
    marginTop: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.25)',
  },
  clubPerkText: {
    color: '#FFD700',
    fontSize: 11,
    fontWeight: '700',
  },
  wristbandCard: {
    backgroundColor: '#17130a',
    borderWidth: 2,
    borderColor: '#FFD700',
    borderRadius: 20,
    padding: 20,
    marginTop: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  wristbandHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 10,
  },
  passType: {
    color: '#FFD700',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  liveClockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#000',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  clockDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22c55e',
  },
  liveClockText: {
    color: '#22c55e',
    fontSize: 10,
    fontWeight: '900',
  },
  holderName: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
    marginTop: 4,
  },
  passId: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 14,
  },
  qrBox: {
    backgroundColor: '#0a0a14',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.4)',
    alignItems: 'center',
    marginBottom: 16,
  },
  qrHint: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 8,
  },
  perksList: {
    width: '100%',
    gap: 6,
  },
  wristbandPerkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wristbandPerkText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  buyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFD700',
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
  },
  buyBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
  },
  closeFooterBtn: {
    backgroundColor: '#1e293b',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  closeFooterBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
});
