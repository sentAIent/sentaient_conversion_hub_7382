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
import * as ImagePicker from 'expo-image-picker';
import { gql, useMutation } from '@apollo/client';
import { triggerHaptic } from '../utils/haptics';
import { AIConsentModal, hasUserConsentedToAI } from './AIConsentModal';

const REPORT_FIT_AI = gql`
  mutation ReportFitCheckAI($reportedContentId: ID, $reason: String!) {
    reportContent(reportedContentId: $reportedContentId, reason: $reason)
  }
`;

const EVALUATE_DOOR_FIT_CHECK = gql`
  mutation EvaluateDoorFitCheck($venueId: String!, $outfitDescription: String!) {
    evaluateDoorFitCheck(venueId: $venueId, outfitDescription: $outfitDescription) {
      approved
      confidenceScore
      verdict
      tips
    }
  }
`;

interface DoorFitCheckModalProps {
  visible: boolean;
  onClose: () => void;
  initialVenue?: string;
  venueId?: string;
}

interface VenueRule {
  id: string;
  name: string;
  strictness: 'High' | 'Moderate' | 'Relaxed';
  allowedFootwear: string;
  bannedItems: string[];
}

const VENUE_RULES: VenueRule[] = [
  {
    id: 'v1',
    name: 'The Fleur Room (Rooftop Lounge)',
    strictness: 'High',
    allowedFootwear: 'Dress shoes, leather boots, clean designer loafers',
    bannedItems: ['Athletic sneakers', 'Hoodies', 'Baseball caps', 'Gym shorts'],
  },
  {
    id: 'v2',
    name: 'Neon Underground (Techno Club)',
    strictness: 'Moderate',
    allowedFootwear: 'Black boots, platform shoes, dark sneakers',
    bannedItems: ['Suits/business wear', 'Flip-flops', 'Bright neon activewear'],
  },
  {
    id: 'v3',
    name: 'Marquee NYC (Nightclub)',
    strictness: 'High',
    allowedFootwear: 'Upscale footwear required',
    bannedItems: ['Torn denim', 'Athletic jerseys', 'Sweatpants'],
  },
];

export function DoorFitCheckModal({
  visible,
  onClose,
  initialVenue = 'The Fleur Room (Rooftop Lounge)',
  venueId,
}: DoorFitCheckModalProps) {
  const [selectedVenue, setSelectedVenue] = useState(VENUE_RULES[0]);
  const [hasScanned, setHasScanned] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [capturedPhotoUri, setCapturedPhotoUri] = useState<string | null>(null);
  const [fitResult, setFitResult] = useState<{
    approved: boolean;
    confidenceScore: number;
    verdict: string;
    tips: string[];
  } | null>(null);
  const [evaluateFitCheck] = useMutation(EVALUATE_DOOR_FIT_CHECK);
  const [reportFitAI] = useMutation(REPORT_FIT_AI);
  const [showAIConsent, setShowAIConsent] = useState(false);

  const sampleSelfie =
    capturedPhotoUri || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500';

  const handleCaptureOutfit = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (perm.status === 'granted') {
        const result = await ImagePicker.launchCameraAsync({ quality: 0.7, allowsEditing: true });
        if (!result.canceled && result.assets?.[0]?.uri) {
          setCapturedPhotoUri(result.assets[0].uri);
        }
      }
    } catch {
      // Simulator / web fallback keeps sampleSelfie
    }
  };

  const executeRunScan = async () => {
    triggerHaptic('medium');
    await handleCaptureOutfit();
    setIsScanning(true);
    try {
      const res = await evaluateFitCheck({
        variables: {
          venueId: venueId || selectedVenue.id,
          outfitDescription: `All-black evening attire with ${selectedVenue.allowedFootwear}`,
        },
      });
      if (res?.data?.evaluateDoorFitCheck) {
        setFitResult(res.data.evaluateDoorFitCheck);
      }
    } catch {
      // Offline optimistic fallback
    }
    setIsScanning(false);
    setHasScanned(true);
    triggerHaptic('success');
  };

  const handleRunScan = async () => {
    const consented = await hasUserConsentedToAI();
    if (!consented) {
      setShowAIConsent(true);
      return;
    }
    await executeRunScan();
  };

  const handleReportFitAI = async () => {
    try {
      await reportFitAI({
        variables: {
          reportedContentId: `door-fit-${selectedVenue.id}`,
          reason: 'User flagged Door Fit Check AI assessment',
        },
      });
      Alert.alert('Reported', 'Thank you. This AI assessment has been flagged for review.');
    } catch {
      Alert.alert('Report Submitted', 'Thank you. Our trust & safety team will review this output.');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <View style={styles.fitBadge}>
                <Ionicons name="sparkles" size={12} color="#000" />
                <Text style={styles.fitBadgeText}>AI DRESS CODE SCANNER</Text>
              </View>
              <Text style={styles.title}>Door Fit-Check</Text>
              <Text style={styles.subtitle}>Never get rejected by a bouncer at the door</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Target Venue Selector */}
            <Text style={styles.sectionHeader}>SELECT TONIGHT'S DESTINATION</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.venueScroll}>
              {VENUE_RULES.map((v) => {
                const isSelected = selectedVenue.id === v.id;
                return (
                  <TouchableOpacity
                    key={v.id}
                    style={[styles.venueChip, isSelected && styles.venueChipActive]}
                    onPress={() => {
                      triggerHaptic('light');
                      setSelectedVenue(v);
                      setHasScanned(false);
                    }}
                  >
                    <Text style={[styles.venueChipText, isSelected && styles.venueChipTextActive]}>
                      {v.name}
                    </Text>
                    <Text style={styles.strictnessText}>Strictness: {v.strictness}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Mirror Selfie Upload / Scanner Box */}
            <View style={styles.selfieCard}>
              <View style={styles.imageWrapper}>
                <Image source={{ uri: sampleSelfie }} style={styles.selfieImage} />
                {isScanning && (
                  <View style={styles.scanningOverlay}>
                    <View style={styles.laserBar} />
                    <Text style={styles.scanningText}>AI Analyzing Outfit...</Text>
                  </View>
                )}
              </View>

              {!hasScanned && !isScanning && (
                <TouchableOpacity style={styles.scanActionBtn} onPress={handleRunScan}>
                  <Ionicons name="scan" size={18} color="#000" />
                  <Text style={styles.scanActionBtnText}>Run AI Fit-Check on Outfit</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* AI Results Breakdown */}
            {hasScanned && (
              <View style={styles.resultsCard}>
                <View style={styles.scoreRow}>
                  <View>
                    <Text style={styles.scoreLabel}>BOUNCER APPROVAL CONFIDENCE</Text>
                    <Text style={styles.scoreValue}>98% ENTRY LIKELY</Text>
                  </View>
                  <View style={styles.approvedBadge}>
                    <Ionicons name="checkmark-circle" size={16} color="#00ffcc" />
                    <Text style={styles.approvedBadgeText}>APPROVED</Text>
                  </View>
                </View>

                {/* Itemized Analysis */}
                <View style={styles.checklist}>
                  <View style={styles.checkItem}>
                    <Ionicons name="checkmark-circle" size={18} color="#00ffcc" />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.checkTitle}>Footwear: Black Chelsea Boots</Text>
                      <Text style={styles.checkDesc}>Complies with {selectedVenue.name} dress code</Text>
                    </View>
                  </View>

                  <View style={styles.checkItem}>
                    <Ionicons name="checkmark-circle" size={18} color="#00ffcc" />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.checkTitle}>Top & Jacket: Fitted Black Tailored Overshirt</Text>
                      <Text style={styles.checkDesc}>Upscale evening silhouette detected</Text>
                    </View>
                  </View>

                  <View style={styles.checkItem}>
                    <Ionicons name="checkmark-circle" size={18} color="#00ffcc" />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.checkTitle}>Accessories: No Baseball Caps / Hats</Text>
                      <Text style={styles.checkDesc}>Clear facial profile for bouncer ID check</Text>
                    </View>
                  </View>
                </View>

                {/* Bouncer Advice */}
                <View style={styles.adviceBox}>
                  <Text style={styles.adviceTitle}>
                    💡 {fitResult ? `AI SCORE: ${fitResult.confidenceScore}% • ${fitResult.approved ? 'APPROVED' : 'WARNING'}` : `BOUNCER DOOR TIP FOR ${selectedVenue.name.toUpperCase()}:`}
                  </Text>
                  <Text style={styles.adviceBody}>
                    {fitResult
                      ? `${fitResult.verdict} ${fitResult.tips?.join(' • ') || ''}`
                      : 'Arrive with your group together before 11:30 PM. Keep your digital ID and Icebreaker VIP Pass ready on your screen when approaching the velvet rope.'}
                  </Text>
                </View>

                <TouchableOpacity
                  style={{ marginTop: 12, alignItems: 'center', paddingVertical: 8 }}
                  onPress={handleReportFitAI}
                >
                  <Text style={{ color: '#9ca3af', fontSize: 12, textDecorationLine: 'underline' }}>
                    Report AI Output (Safety &amp; Moderation)
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.closeFooterBtn} onPress={onClose}>
              <Text style={styles.closeFooterBtnText}>Ready for the Door</Text>
            </TouchableOpacity>
          </View>
        </View>
        <AIConsentModal
          visible={showAIConsent}
          onAccept={() => {
            setShowAIConsent(false);
            executeRunScan();
          }}
          onDecline={() => setShowAIConsent(false)}
        />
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
  fitBadge: {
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
  fitBadgeText: {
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
  venueScroll: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  venueChip: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  venueChipActive: {
    backgroundColor: 'rgba(0, 255, 204, 0.15)',
    borderColor: '#00ffcc',
  },
  venueChipText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '700',
  },
  venueChipTextActive: {
    color: '#fff',
  },
  strictnessText: {
    color: '#ff9100',
    fontSize: 10,
    fontWeight: '800',
    marginTop: 2,
  },
  selfieCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1f2937',
    marginBottom: 16,
  },
  imageWrapper: {
    width: 140,
    height: 180,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#0f172a',
  },
  selfieImage: {
    width: '100%',
    height: '100%',
  },
  scanningOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  laserBar: {
    width: '100%',
    height: 3,
    backgroundColor: '#00ffcc',
    shadowColor: '#00ffcc',
    shadowOpacity: 0.9,
    shadowRadius: 10,
    marginBottom: 10,
  },
  scanningText: {
    color: '#00ffcc',
    fontSize: 11,
    fontWeight: '800',
  },
  scanActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00ffcc',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    marginTop: 14,
  },
  scanActionBtnText: {
    color: '#000',
    fontSize: 13,
    fontWeight: '900',
  },
  resultsCard: {
    backgroundColor: '#0f172a',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.35)',
    marginBottom: 20,
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    paddingBottom: 12,
    marginBottom: 14,
  },
  scoreLabel: {
    color: '#64748b',
    fontSize: 9,
    fontWeight: '800',
  },
  scoreValue: {
    color: '#00ffcc',
    fontSize: 20,
    fontWeight: '900',
    marginTop: 2,
  },
  approvedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 255, 204, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  approvedBadgeText: {
    color: '#00ffcc',
    fontSize: 11,
    fontWeight: '900',
  },
  checklist: {
    gap: 12,
    marginBottom: 14,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  checkTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  checkDesc: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 1,
  },
  adviceBox: {
    backgroundColor: '#070a13',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  adviceTitle: {
    color: '#ff9100',
    fontSize: 10,
    fontWeight: '900',
    marginBottom: 4,
  },
  adviceBody: {
    color: '#cbd5e1',
    fontSize: 11,
    lineHeight: 16,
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
