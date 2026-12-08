import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Share,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { gql, useMutation, useQuery } from '@apollo/client';
import { triggerHaptic } from '../utils/haptics';

interface ViralGrowthHubModalProps {
  visible: boolean;
  onClose: () => void;
  venueId?: string;
  venueName?: string;
}

const GET_VIRAL_GROWTH_STATUS = gql`
  query GetMyViralGrowthStatus {
    getMyViralGrowthStatus {
      referralCode
      isFoundingMember
      foundingRank
      successfulInvites
      guestPassesRemaining
      nextMilestoneLabel
      nextMilestoneTarget
      unlockedRewards
      activeLinks {
        id
        code
        linkType
        title
        usesCount
        maxUses
        shareUrl
      }
    }
  }
`;

export const CREATE_VIRAL_INVITE_LINK = gql`
  mutation CreateViralInviteLink(
    $linkType: String!
    $title: String!
    $venueId: String
    $venueName: String
    $maxUses: Int
    $metadataJson: String
  ) {
    createViralInviteLink(
      linkType: $linkType
      title: $title
      venueId: $venueId
      venueName: $venueName
      maxUses: $maxUses
      metadataJson: $metadataJson
    ) {
      id
      code
      linkType
      title
      shareUrl
    }
  }
`;

const MILESTONES = [
  { target: 1, title: '1 Friend Joins', reward: 'Instant +150 Venue Loyalty Points' },
  { target: 3, title: '3 Friends Join', reward: 'Silver Tier + Free Line-Skip Pass' },
  { target: 5, title: '5 Friends Join', reward: 'Founding Crown Badge + Gold/Obsidian Fast-Track' },
];

export function ViralGrowthHubModal({
  visible,
  onClose,
  venueId = 'venue-1',
  venueName = 'Neon Underground',
}: ViralGrowthHubModalProps) {
  const { data, refetch } = useQuery(GET_VIRAL_GROWTH_STATUS, { skip: !visible });
  const [createInviteLink, { loading }] = useMutation(CREATE_VIRAL_INVITE_LINK);

  const status = data?.getMyViralGrowthStatus || {
    referralCode: 'ICEFOUNDER',
    isFoundingMember: true,
    foundingRank: 42,
    successfulInvites: 0,
    guestPassesRemaining: 3,
    nextMilestoneLabel: 'Instant +150 Venue Pts',
    nextMilestoneTarget: 1,
    unlockedRewards: ['Founding 1,000 Early Access Badge'],
    activeLinks: [],
  };

  const handleShareType = async (
    linkType: 'VIP_GUEST_PASS' | 'COMPATIBILITY_CHECK' | 'ARCADE_DUEL' | 'NIGHT_ROUTE_RSVP' | 'FILM_DROP_UNLOCK',
    title: string,
    maxUses = 5
  ) => {
    triggerHaptic('medium');
    let shareUrl = `https://sentaient.com/join?code=${status.referralCode}&type=${linkType}&venue=${encodeURIComponent(venueName)}`;
    try {
      const res = await createInviteLink({
        variables: { linkType, title, venueId, venueName, maxUses },
      });
      if (res?.data?.createViralInviteLink?.shareUrl) {
        shareUrl = res.data.createViralInviteLink.shareUrl;
        refetch();
      }
    } catch {
      // Fallback share URL works offline
    }
    try {
      await Share.share({
        title: `Icebreaker: ${title}`,
        message: `${title}\nUnlock perks at ${venueName} with my Icebreaker invite: ${shareUrl}`,
      });
    } catch {
      Alert.alert('Invite Link Ready', shareUrl);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.backdrop}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>LAUNCH-WEEK GROWTH &amp; VIP PASSES</Text>
              <Text style={styles.title}>Founding 1,000 Hub</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} accessibilityLabel="Close Growth Hub">
              <Ionicons name="close" size={20} color="#fff" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Founding Member Banner */}
            <View style={styles.founderCard}>
              <View style={styles.founderTopRow}>
                <Text style={styles.founderBadge}>
                  👑 {status.isFoundingMember ? `FOUNDING MEMBER #${status.foundingRank}` : 'ICEBREAKER INSIDER'}
                </Text>
                <Text style={styles.codePill}>Code: {status.referralCode}</Text>
              </View>
              <Text style={styles.founderStat}>
                {status.successfulInvites} Successful Invites • Next: {status.nextMilestoneLabel}
              </Text>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.min(100, Math.round((status.successfulInvites / 5) * 100))}%` },
                  ]}
                />
              </View>

              <View style={styles.milestonesList}>
                {MILESTONES.map((m) => {
                  const done = status.successfulInvites >= m.target;
                  return (
                    <View key={m.target} style={styles.milestoneRow}>
                      <Ionicons
                        name={done ? 'checkmark-circle' : 'ellipse-outline'}
                        size={16}
                        color={done ? '#00ffcc' : '#64748b'}
                      />
                      <Text style={[styles.milestoneTitle, done && { color: '#00ffcc' }]}>{m.title}:</Text>
                      <Text style={styles.milestoneReward}>{m.reward}</Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Plus-One VIP Guest Passes */}
            <View style={styles.vipPassCard}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.cardHeading}>🎟️ Transferable Plus-One VIP Passes</Text>
                <Text style={styles.passCount}>{status.guestPassesRemaining} Left</Text>
              </View>
              <Text style={styles.cardSub}>
                Text a friend a Plus-One Guest Pass. Both of you unlock Priority Line-Skip &amp; Silver status when claimed!
              </Text>
              <TouchableOpacity
                style={styles.primaryBtn}
                disabled={loading}
                onPress={() =>
                  handleShareType(
                    'VIP_GUEST_PASS',
                    `Plus-One VIP Line-Skip Pass at ${venueName}`,
                    status.guestPassesRemaining || 1
                  )
                }
              >
                <Text style={styles.primaryBtnText}>Text Plus-One VIP Guest Pass</Text>
              </TouchableOpacity>
            </View>

            {/* 1-Tap Viral Loops */}
            <Text style={styles.sectionLabel}>1-TAP VIRAL INVITE LOOPS</Text>
            <View style={styles.loopsGrid}>
              <TouchableOpacity
                style={styles.loopBtn}
                onPress={() =>
                  handleShareType(
                    'COMPATIBILITY_CHECK',
                    'Take a 45-sec quiz to see our Business, Friendship & Dating compatibility!'
                  )
                }
              >
                <Text style={styles.loopEmoji}>🧠</Text>
                <Text style={styles.loopTitle}>Compatibility Link</Text>
                <Text style={styles.loopSub}>45-sec Synergy Card</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.loopBtn}
                onPress={() =>
                  handleShareType(
                    'ARCADE_DUEL',
                    `Beat my Best-of-3 RPS challenge at ${venueName} for $3 Off!`
                  )
                }
              >
                <Text style={styles.loopEmoji}>⚔️</Text>
                <Text style={styles.loopTitle}>Arcade Duel Link</Text>
                <Text style={styles.loopSub}>Browser RPS Bet</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.loopBtn}
                onPress={() =>
                  handleShareType(
                    'NIGHT_ROUTE_RSVP',
                    `Starting tonight at ${venueName} — tap to RSVP & join our squad route!`
                  )
                }
              >
                <Text style={styles.loopEmoji}>🗺️</Text>
                <Text style={styles.loopTitle}>Tonight&apos;s Route RSVP</Text>
                <Text style={styles.loopSub}>Group Check-In Pull</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.loopBtn}
                onPress={() =>
                  handleShareType(
                    'FILM_DROP_UNLOCK',
                    'Last night’s blurred Disposable Film Roll is ready — tap to develop & save!'
                  )
                }
              >
                <Text style={styles.loopEmoji}>📸</Text>
                <Text style={styles.loopTitle}>Film Roll Drop</Text>
                <Text style={styles.loopSub}>Blurred Morning Unlock</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  container: {
    height: '88%',
    backgroundColor: '#090910',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 22,
    borderTopWidth: 1,
    borderTopColor: 'rgba(251, 191, 36, 0.4)',
  },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  eyebrow: { color: '#fbbf24', fontSize: 10, fontWeight: '900', letterSpacing: 1.4 },
  title: { color: '#fff', fontSize: 21, fontWeight: '900' },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  founderCard: {
    backgroundColor: 'rgba(251, 191, 36, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.35)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  founderTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  founderBadge: { color: '#fbbf24', fontSize: 12, fontWeight: '900' },
  codePill: { color: '#000', backgroundColor: '#fbbf24', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, fontSize: 11, fontWeight: '900' },
  founderStat: { color: '#fff', fontSize: 13, fontWeight: '700', marginBottom: 8 },
  progressTrack: { height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden', marginBottom: 10 },
  progressFill: { height: '100%', backgroundColor: '#fbbf24' },
  milestonesList: { gap: 6 },
  milestoneRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  milestoneTitle: { color: '#e2e8f0', fontSize: 12, fontWeight: '800' },
  milestoneReward: { color: '#94a3b8', fontSize: 11, flex: 1 },
  vipPassCard: {
    backgroundColor: 'rgba(0, 255, 204, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.35)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  cardHeading: { color: '#fff', fontSize: 15, fontWeight: '900' },
  passCount: { color: '#00ffcc', fontSize: 13, fontWeight: '900' },
  cardSub: { color: '#cbd5e1', fontSize: 12, marginTop: 6, marginBottom: 12, lineHeight: 17 },
  primaryBtn: { backgroundColor: '#00ffcc', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { color: '#000', fontSize: 13, fontWeight: '900' },
  sectionLabel: { color: '#94a3b8', fontSize: 10, fontWeight: '900', letterSpacing: 1.2, marginBottom: 10 },
  loopsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingBottom: 16 },
  loopBtn: {
    width: '48%',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 14,
    padding: 14,
  },
  loopEmoji: { fontSize: 22, marginBottom: 6 },
  loopTitle: { color: '#fff', fontSize: 13, fontWeight: '900' },
  loopSub: { color: '#94a3b8', fontSize: 11, marginTop: 2 },
});
