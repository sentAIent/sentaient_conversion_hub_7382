import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, TextInput, Alert } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { gql, useQuery, useMutation } from '@apollo/client';
import { triggerHaptic } from '../utils/haptics';

const GET_LOYALTY_SPONSORS_AND_REQUESTS = gql`
  query GetLoyaltySponsorsAndRequests($venueId: String!) {
    getLoyaltyStatus(venueId: $venueId) {
      currentPoints
      currentTier
      nextTier
      pointsToNextTier
      unlockedPerks
      config {
        silverThresholdPts
        silverPerkText
        goldThresholdPts
        goldPerkText
        obsidianThresholdPts
        obsidianPerkText
      }
    }
    getBrandActivations(venueId: $venueId) {
      id
      brandName
      offerTitle
      discountText
      maxRedemptions
      redemptionsCount
      minTierRequired
    }
    getPatronRequests(venueId: $venueId) {
      id
      authorName
      category
      title
      upvotes
      status
    }
  }
`;

const REDEEM_BRAND_ACTIVATION = gql`
  mutation RedeemBrandActivation($activationId: String!) {
    redeemBrandActivation(activationId: $activationId) {
      id
      redemptionsCount
    }
  }
`;

const SUBMIT_PATRON_REQUEST = gql`
  mutation SubmitPatronRequest($venueId: String!, $category: String!, $title: String!, $details: String!) {
    submitPatronRequest(venueId: $venueId, category: $category, title: $title, details: $details) {
      id
      title
      upvotes
    }
  }
`;

const UPVOTE_PATRON_REQUEST = gql`
  mutation UpvotePatronRequest($requestId: String!) {
    upvotePatronRequest(requestId: $requestId) {
      id
      upvotes
    }
  }
`;

interface ObsidianAndRequestsModalProps {
  visible: boolean;
  onClose: () => void;
  venueId?: string;
  venueName?: string;
}

export function ObsidianAndRequestsModal({ visible, onClose, venueId = 'venue-1', venueName = 'Neon Underground' }: ObsidianAndRequestsModalProps) {
  const { data } = useQuery(GET_LOYALTY_SPONSORS_AND_REQUESTS, { variables: { venueId }, skip: !visible });
  const [redeemSponsor] = useMutation(REDEEM_BRAND_ACTIVATION);
  const [submitReq] = useMutation(SUBMIT_PATRON_REQUEST);
  const [upvoteReq] = useMutation(UPVOTE_PATRON_REQUEST);

  const [reqTitle, setReqTitle] = useState('');
  const [reqCategory, setReqCategory] = useState('PERKS');
  const [localRequests, setLocalRequests] = useState<any[]>([
    { id: 'pr-1', authorName: 'Sophia R.', category: 'PERKS', title: 'Free Coat Check for Gold Members', upvotes: 48, status: 'OPEN' },
  ]);

  const loyalty = data?.getLoyaltyStatus || {
    currentPoints: 1650,
    currentTier: 'GOLD',
    nextTier: 'OBSIDIAN',
    pointsToNextTier: 1350,
    unlockedPerks: ['10% Off Express Bar + Priority Coat Check', 'Free Line-Skip Before Midnight + 15% Off Bar'],
    config: {
      silverThresholdPts: 500,
      silverPerkText: '10% Off Express Bar + Priority Coat Check',
      goldThresholdPts: 1500,
      goldPerkText: 'Free Line-Skip Before Midnight + 15% Off Bar',
      obsidianThresholdPts: 3000,
      obsidianPerkText: 'Permanent Zero-Cover Entry + Free Coat Check + Priority Table Holds',
    },
  };

  const activations = data?.getBrandActivations?.length
    ? data.getBrandActivations
    : [{ id: 'ba-1', brandName: 'Casamigos', offerTitle: 'Espresso Martini Drop', discountText: '$5 Espresso Martini (First 100)', maxRedemptions: 100, redemptionsCount: 62, minTierRequired: 'ALL' }];

  const requests = data?.getPatronRequests?.length ? data.getPatronRequests : localRequests;

  const handleSubmitRequest = async () => {
    if (!reqTitle.trim()) return;
    triggerHaptic('success');
    const optimistic = { id: `pr-${Date.now()}`, authorName: 'You', category: reqCategory, title: reqTitle.trim(), upvotes: 1, status: 'OPEN' };
    setLocalRequests((p) => [optimistic, ...p]);
    try {
      await submitReq({ variables: { venueId, category: reqCategory, title: reqTitle.trim(), details: reqTitle.trim() } });
    } catch {
      // Offline optimistic fallback
    }
    setReqTitle('');
    Alert.alert('📣 Request Sent to Venue!', 'Other guests can now upvote your request so the club sees what matters most.');
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.backdrop}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View>
              <Text style={styles.badge}>🖤 OBSIDIAN STATUS • SPONSORS • VOICE</Text>
              <Text style={styles.title}>Black Card & Patron Voice</Text>
              <Text style={styles.subtitle}>{venueName} • Exact tier thresholds & brand drops</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {/* Loyalty Threshold Card */}
            <View style={styles.blackCard}>
              <Text style={styles.tierTitle}>🖤 {loyalty.currentTier} TIER • {loyalty.currentPoints} PTS</Text>
              <Text style={styles.tierProgress}>
                {loyalty.nextTier
                  ? `${loyalty.pointsToNextTier} pts away from ${loyalty.nextTier} (${loyalty.config.obsidianThresholdPts} pts)`
                  : 'MAX OBSIDIAN STATUS UNLOCKED'}
              </Text>
              <Text style={styles.tierPerks}>
                Silver ({loyalty.config.silverThresholdPts} pts): {loyalty.config.silverPerkText}{'\n'}
                Gold ({loyalty.config.goldThresholdPts} pts): {loyalty.config.goldPerkText}{'\n'}
                Obsidian ({loyalty.config.obsidianThresholdPts} pts): {loyalty.config.obsidianPerkText}
              </Text>
            </View>

            {/* Brand Sponsor Drops */}
            <Text style={styles.section}>🥃 BRAND SPONSOR DROPS</Text>
            {activations.map((a: any) => (
              <View key={a.id} style={styles.card}>
                <Text style={styles.cardTitle}>{a.brandName} • {a.offerTitle}</Text>
                <Text style={styles.cardSub}>{a.discountText} • {a.maxRedemptions - a.redemptionsCount} left • Tier: {a.minTierRequired}</Text>
                <TouchableOpacity
                  style={styles.redeemBtn}
                  onPress={async () => {
                    triggerHaptic('success');
                    try { await redeemSponsor({ variables: { activationId: a.id } }); } catch {}
                    Alert.alert('🥃 Brand Drop Claimed!', `Show your screen at the bar for: ${a.discountText}`);
                  }}
                >
                  <Text style={styles.redeemText}>Claim Sponsor Offer</Text>
                </TouchableOpacity>
              </View>
            ))}

            {/* Patron Feature / Perk Requests */}
            <Text style={styles.section}>📣 REQUEST A PERK OR FEATURE</Text>
            <View style={styles.reqRow}>
              <TextInput
                value={reqTitle}
                onChangeText={setReqTitle}
                placeholder="Tell venue what matters most..."
                placeholderTextColor="#666"
                style={styles.input}
              />
              <TouchableOpacity style={styles.sendBtn} onPress={handleSubmitRequest}>
                <Text style={styles.sendText}>Post</Text>
              </TouchableOpacity>
            </View>
            {requests.map((r: any) => (
              <View key={r.id} style={styles.reqCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.reqTitle}>{r.title}</Text>
                  <Text style={styles.reqMeta}>{r.category} • {r.status}</Text>
                </View>
                <TouchableOpacity
                  style={styles.upvoteBtn}
                  onPress={async () => {
                    triggerHaptic('light');
                    setLocalRequests((p) => p.map((x) => (x.id === r.id ? { ...x, upvotes: x.upvotes + 1 } : x)));
                    try { await upvoteReq({ variables: { requestId: r.id } }); } catch {}
                  }}
                >
                  <Text style={styles.upvoteText}>▲ {r.upvotes}</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.75)' },
  container: { backgroundColor: '#0e0c18', borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '85%', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 22, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  badge: { fontSize: 10, fontWeight: '800', color: '#00ffcc', letterSpacing: 1, marginBottom: 4 },
  title: { fontSize: 22, fontWeight: '900', color: '#fff' },
  subtitle: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  closeBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20 },
  content: { padding: 20 },
  blackCard: { backgroundColor: '#111827', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: '#00ffcc', marginBottom: 16 },
  tierTitle: { color: '#fff', fontSize: 16, fontWeight: '900' },
  tierProgress: { color: '#00ffcc', fontSize: 12, fontWeight: '700', marginTop: 4 },
  tierPerks: { color: '#d1d5db', fontSize: 11, marginTop: 8, lineHeight: 17 },
  section: { color: '#9ca3af', fontSize: 11, fontWeight: '800', marginTop: 8, marginBottom: 8 },
  card: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 16, padding: 14, marginBottom: 12 },
  cardTitle: { color: '#fff', fontWeight: '800', fontSize: 14 },
  cardSub: { color: '#9ca3af', fontSize: 12, marginTop: 3 },
  redeemBtn: { marginTop: 10, backgroundColor: '#2563eb', borderRadius: 10, paddingVertical: 9, alignItems: 'center' },
  redeemText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  reqRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  input: { flex: 1, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: '#fff', fontSize: 13 },
  sendBtn: { backgroundColor: '#00ffcc', borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center' },
  sendText: { color: '#000', fontWeight: '900', fontSize: 13 },
  reqCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.04)', padding: 12, borderRadius: 12, marginBottom: 8 },
  reqTitle: { color: '#fff', fontSize: 13, fontWeight: '700' },
  reqMeta: { color: '#9ca3af', fontSize: 11, marginTop: 2 },
  upvoteBtn: { backgroundColor: 'rgba(0,255,204,0.14)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  upvoteText: { color: '#00ffcc', fontWeight: '900', fontSize: 12 },
});
