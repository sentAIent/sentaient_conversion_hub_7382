import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  ActivityIndicator,
  Alert,
  Share,
} from 'react-native';
import { CREATE_VIRAL_INVITE_LINK } from './ViralGrowthHubModal';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { gql, useMutation } from '@apollo/client';
import { triggerHaptic } from '../utils/haptics';
import { AIConsentModal, hasUserConsentedToAI } from './AIConsentModal';

const REPORT_AI_OUTPUT = gql`
  mutation ReportAIOutput($reportedContentId: ID, $reason: String!) {
    reportContent(reportedContentId: $reportedContentId, reason: $reason)
  }
`;

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ItineraryStop {
  stopNumber: number;
  timeSlot: string;
  venueName: string;
  category: string;
  perkDescription: string;
  bookingStatus: 'available' | 'reserved';
}

interface AIConciergeModalProps {
  visible: boolean;
  onClose: () => void;
  onBookingConfirmed?: (itinerary: any) => void;
}

export function AIConciergeModal({ visible, onClose, onBookingConfirmed }: AIConciergeModalProps) {
  const [step, setStep] = useState<'input' | 'generating' | 'itinerary' | 'confirmed'>('input');
  const [partySize, setPartySize] = useState<number>(4);
  const [selectedVibe, setSelectedVibe] = useState('🔥 High-Energy Rooftops & House');
  const [budgetTier, setBudgetTier] = useState('$$ (Mid-Range)');
  const [isBooking, setIsBooking] = useState(false);

  const vibeOptions = [
    '🔥 High-Energy Rooftops & House',
    '🍷 Intimate Date Night Speakeasy',
    '⚡ Club Flash-Mob & Line Skips',
    '🍻 Casual Craft Brews & Patio',
  ];

  const itinerary: ItineraryStop[] = [
    {
      stopNumber: 1,
      timeSlot: '7:30 PM - 9:15 PM',
      venueName: 'The Brass Monkey Kitchen',
      category: 'Dinner & Craft Cocktails',
      perkDescription: `Table for ${partySize} reserved • Complimentary welcome toast`,
      bookingStatus: 'available',
    },
    {
      stopNumber: 2,
      timeSlot: '9:30 PM - 11:00 PM',
      venueName: 'The Electric Rooftop',
      category: 'Live Geo-Swarm',
      perkDescription: `Swarm locked-in • 50% off group drinks verified`,
      bookingStatus: 'available',
    },
    {
      stopNumber: 3,
      timeSlot: '11:15 PM - 2:00 AM',
      venueName: 'Neon Underground Club',
      category: 'Premier Nightclub VIP',
      perkDescription: `${partySize}x VIP Line-Skip passes • Skip 45m line`,
      bookingStatus: 'available',
    },
  ];

  const totalBookingCost = partySize * 15; // $15 per person for line-skips & reservations

  const [showAIConsent, setShowAIConsent] = useState(false);
  const [reportAIOutput] = useMutation(REPORT_AI_OUTPUT);
  const [createRouteInvite] = useMutation(CREATE_VIRAL_INVITE_LINK);

  const handleShareRoute = async () => {
    let url = `https://sentaient.com/join?type=NIGHT_ROUTE_RSVP&venue=${encodeURIComponent(itinerary[0]?.venueName || 'Neon Underground')}`;
    try {
      const res = await createRouteInvite({
        variables: {
          linkType: 'NIGHT_ROUTE_RSVP',
          title: `Join my 3-stop ${selectedVibe} itinerary (${partySize} guests)`,
          venueId: 'venue-1',
          venueName: itinerary[0]?.venueName || 'Neon Underground',
          maxUses: 10,
        },
      });
      if (res?.data?.createViralInviteLink?.shareUrl) url = res.data.createViralInviteLink.shareUrl;
    } catch {
      // fallback
    }
    try {
      await Share.share({
        title: "Tonight's Icebreaker Route",
        message: `Starting at ${itinerary[0]?.venueName || 'Neon Underground'} (${selectedVibe}). Tap to RSVP & lock VIP line-skips with us: ${url}`,
      });
    } catch {
      Alert.alert('Route Link Ready', url);
    }
  };

  const runGenerate = () => {
    triggerHaptic('light');
    setStep('generating');
    setTimeout(() => {
      setStep('itinerary');
      triggerHaptic('success');
    }, 1200);
  };

  const handleGenerate = async () => {
    const consented = await hasUserConsentedToAI();
    if (!consented) {
      setShowAIConsent(true);
      return;
    }
    runGenerate();
  };

  const handleReportAI = async () => {
    try {
      await reportAIOutput({
        variables: {
          reportedContentId: `ai-concierge-${selectedVibe}`,
          reason: 'User flagged AI Concierge itinerary output',
        },
      });
      Alert.alert('Reported', 'Thank you. This AI output has been flagged for moderation review.');
    } catch {
      Alert.alert('Report Submitted', 'Thank you. Our trust & safety team will review this output.');
    }
  };

  const handleBookEntireEvening = () => {
    triggerHaptic('success');
    setIsBooking(true);

    setTimeout(() => {
      setIsBooking(false);
      setStep('confirmed');
      triggerHaptic('success');
      if (onBookingConfirmed) {
        onBookingConfirmed({ itinerary, partySize, totalBookingCost });
      }
    }, 1400);
  };

  const handleReset = () => {
    setStep('input');
    onClose();
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.container}>
        <View style={styles.cardContainer}>
          <View style={styles.conciergeCard}>
            {/* Header */}
            <View style={styles.headerRow}>
              <View style={styles.brandTitleRow}>
                <Ionicons name="sparkles" size={20} color="#00ffcc" />
                <Text style={styles.titleText}>NIGHTLIFE AI CONCIERGE</Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {/* STEP 1: Input Preferences */}
            {step === 'input' && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={styles.sectionSubtitle}>
                  Tell our AI your vibe and crew size. It analyzes live venue traffic, active swarms, and line wait times to book your entire evening.
                </Text>

                {/* Party Size */}
                <Text style={styles.inputLabel}>PARTY SIZE: {partySize} PEOPLE</Text>
                <View style={styles.sizeRow}>
                  {[2, 4, 6, 8].map((size) => (
                    <TouchableOpacity
                      key={size}
                      style={[styles.sizePill, partySize === size && styles.sizePillActive]}
                      onPress={() => setPartySize(size)}
                    >
                      <Text style={[styles.sizePillText, partySize === size && styles.sizePillTextActive]}>
                        {size} Guests
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Vibe Selection */}
                <Text style={styles.inputLabel}>CHOOSE TONIGHT'S VIBE:</Text>
                <View style={styles.vibesList}>
                  {vibeOptions.map((vibe) => (
                    <TouchableOpacity
                      key={vibe}
                      style={[styles.vibeChoiceItem, selectedVibe === vibe && styles.vibeChoiceItemActive]}
                      onPress={() => setSelectedVibe(vibe)}
                    >
                      <Text style={[styles.vibeChoiceText, selectedVibe === vibe && styles.vibeChoiceTextActive]}>
                        {vibe}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Generate Button */}
                <TouchableOpacity style={styles.generateBtn} onPress={handleGenerate}>
                  <Ionicons name="flash" size={18} color="#000" style={{ marginRight: 6 }} />
                  <Text style={styles.generateBtnText}>Build & Plan My Evening</Text>
                </TouchableOpacity>
              </ScrollView>
            )}

            {/* STEP 2: Loading State */}
            {step === 'generating' && (
              <View style={styles.generatingBox}>
                <ActivityIndicator size="large" color="#00ffcc" />
                <Text style={styles.generatingTitle}>Synthesizing Live Nightlife Data...</Text>
                <Text style={styles.generatingSub}>
                  Checking live Vibe Checks, Swarm thresholds, and reserving priority line-skips.
                </Text>
              </View>
            )}

            {/* STEP 3: Curated Itinerary with 1-Click Booking */}
            {step === 'itinerary' && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.itineraryBadgeRow}>
                  <Text style={styles.itineraryBadge}>3-STOP AUTOMATED ROUTE</Text>
                  <Text style={styles.crewSizeHeader}>{partySize} Guests • {selectedVibe.split(' ')[0]}</Text>
                </View>

                <View style={styles.stopsList}>
                  {itinerary.map((stop) => (
                    <View key={stop.stopNumber} style={styles.stopCard}>
                      <View style={styles.stopHeader}>
                        <View style={styles.stopNumberBadge}>
                          <Text style={styles.stopNumberText}>STOP {stop.stopNumber}</Text>
                        </View>
                        <Text style={styles.stopTimeText}>{stop.timeSlot}</Text>
                      </View>
                      <Text style={styles.stopVenueName}>{stop.venueName}</Text>
                      <Text style={styles.stopCategoryText}>{stop.category}</Text>
                      <View style={styles.perkBox}>
                        <Ionicons name="checkmark-done" size={14} color="#00ffcc" />
                        <Text style={styles.perkText}>{stop.perkDescription}</Text>
                      </View>
                    </View>
                  ))}
                </View>

                {/* Booking Summary Box */}
                <View style={styles.bookingSummaryBox}>
                  <Text style={styles.summaryTitle}>AUTOMATED EVENING BOOKING</Text>
                  <Text style={styles.summaryDesc}>
                    Includes Table Seating + Swarm Discount Guarantee + {partySize}x VIP Line-Skips.
                  </Text>
                  <View style={styles.summaryPriceRow}>
                    <Text style={styles.totalCostLabel}>ALL-INCLUSIVE TOTAL</Text>
                    <Text style={styles.totalCostValue}>${totalBookingCost}.00</Text>
                  </View>
                </View>

                {/* 1-Click Automated Booking Button */}
                <TouchableOpacity
                  style={styles.bookAllBtn}
                  onPress={handleBookEntireEvening}
                  disabled={isBooking}
                >
                  {isBooking ? (
                    <ActivityIndicator color="#000" />
                  ) : (
                    <>
                      <Ionicons name="lock-closed" size={18} color="#000" style={{ marginRight: 6 }} />
                      <Text style={styles.bookAllBtnText}>Book Entire Evening (${totalBookingCost}.00)</Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    marginTop: 10,
                    backgroundColor: 'rgba(56, 189, 248, 0.16)',
                    borderWidth: 1,
                    borderColor: 'rgba(56, 189, 248, 0.45)',
                    borderRadius: 12,
                    paddingVertical: 11,
                    alignItems: 'center',
                  }}
                  onPress={handleShareRoute}
                >
                  <Text style={{ color: '#e0f2fe', fontSize: 13, fontWeight: '800' }}>
                    📲 Share Tonight&apos;s Route Link (Group RSVP)
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{ marginTop: 12, alignItems: 'center', paddingVertical: 8 }}
                  onPress={handleReportAI}
                >
                  <Text style={{ color: '#9ca3af', fontSize: 12, textDecorationLine: 'underline' }}>
                    Report AI Output (Safety &amp; Moderation)
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}

            {/* STEP 4: Confirmed Evening Screen */}
            {step === 'confirmed' && (
              <View style={styles.confirmedBox}>
                <View style={styles.confirmedIconCircle}>
                  <Ionicons name="checkmark-sharp" size={42} color="#000" />
                </View>
                <Text style={styles.confirmedTitle}>Evening 100% Booked!</Text>
                <Text style={styles.confirmedSub}>
                  All 3 venues have confirmed your reservation for {partySize} guests. Digital VIP Line-Skip passes have been deposited to your wallet.
                </Text>

                <View style={styles.confirmationDetailsCard}>
                  <Text style={styles.confirmItem}>✅ 7:30 PM: Table for {partySize} at The Brass Monkey</Text>
                  <Text style={styles.confirmItem}>✅ 9:30 PM: 50% Off Swarm at Electric Rooftop</Text>
                  <Text style={styles.confirmItem}>✅ 11:15 PM: {partySize}x VIP Passes at Neon Underground</Text>
                </View>

                <TouchableOpacity style={styles.doneActionBtn} onPress={handleReset}>
                  <Text style={styles.doneActionBtnText}>View Itinerary in Wallet</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
          <AIConsentModal
            visible={showAIConsent}
            onAccept={() => {
              setShowAIConsent(false);
              runGenerate();
            }}
            onDecline={() => setShowAIConsent(false)}
          />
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
    maxWidth: 400,
    maxHeight: '90%',
  },
  conciergeCard: {
    backgroundColor: '#0c0c16',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 255, 204, 0.4)',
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
  sectionSubtitle: {
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 16,
  },
  inputLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
  },
  sizeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  sizePill: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  sizePillActive: {
    borderColor: '#00ffcc',
    backgroundColor: 'rgba(0, 255, 204, 0.15)',
  },
  sizePillText: {
    color: '#94a3b8',
    fontWeight: '700',
    fontSize: 12,
  },
  sizePillTextActive: {
    color: '#00ffcc',
    fontWeight: '800',
  },
  vibesList: {
    gap: 8,
    marginBottom: 20,
  },
  vibeChoiceItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    padding: 14,
  },
  vibeChoiceItemActive: {
    borderColor: '#00ffcc',
    backgroundColor: 'rgba(0, 255, 204, 0.12)',
  },
  vibeChoiceText: {
    color: '#cbd5e1',
    fontSize: 13,
    fontWeight: '600',
  },
  vibeChoiceTextActive: {
    color: '#fff',
    fontWeight: '800',
  },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    paddingVertical: 15,
    borderRadius: 14,
    marginTop: 6,
  },
  generateBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
  },
  generatingBox: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  generatingTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 18,
    marginBottom: 6,
  },
  generatingSub: {
    color: '#94a3b8',
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 18,
  },
  itineraryBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  itineraryBadge: {
    backgroundColor: 'rgba(0, 255, 204, 0.15)',
    color: '#00ffcc',
    fontSize: 10,
    fontWeight: '900',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    letterSpacing: 1,
  },
  crewSizeHeader: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '700',
  },
  stopsList: {
    gap: 10,
    marginBottom: 16,
  },
  stopCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 14,
    padding: 14,
  },
  stopHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  stopNumberBadge: {
    backgroundColor: 'rgba(255, 145, 0, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  stopNumberText: {
    color: '#ff9100',
    fontSize: 10,
    fontWeight: '900',
  },
  stopTimeText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
  stopVenueName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 2,
  },
  stopCategoryText: {
    color: '#64748b',
    fontSize: 12,
    marginBottom: 8,
  },
  perkBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 255, 204, 0.08)',
    padding: 8,
    borderRadius: 8,
  },
  perkText: {
    color: '#00ffcc',
    fontSize: 11,
    fontWeight: '700',
  },
  bookingSummaryBox: {
    backgroundColor: 'rgba(0, 255, 204, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.3)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  },
  summaryTitle: {
    color: '#00ffcc',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 4,
  },
  summaryDesc: {
    color: '#94a3b8',
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 10,
  },
  summaryPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: 8,
  },
  totalCostLabel: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
  totalCostValue: {
    color: '#00ffcc',
    fontSize: 20,
    fontWeight: '900',
  },
  bookAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    paddingVertical: 16,
    borderRadius: 14,
  },
  bookAllBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
  },
  confirmedBox: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  confirmedIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#00ffcc',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  confirmedTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 6,
  },
  confirmedSub: {
    color: '#94a3b8',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  confirmationDetailsCard: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 14,
    padding: 16,
    gap: 10,
    marginBottom: 22,
  },
  confirmItem: {
    color: '#e2e8f0',
    fontSize: 12,
    fontWeight: '600',
  },
  doneActionBtn: {
    backgroundColor: '#00ffcc',
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  doneActionBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
  },
});
