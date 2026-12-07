import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { gql, useQuery } from '@apollo/client';
import { CompetitiveArcadeModal } from '../../components/CompetitiveArcadeModal';
import { SocialConnectionHubModal } from '../../components/SocialConnectionHubModal';
import { PersonalityQuizModal } from '../../components/PersonalityQuizModal';

const GET_WEB_SWARMS = gql`
  query GetWebSwarms($lat: Float!, $lng: Float!, $radius: Float!) {
    activeSwarmCampaigns(latitude: $lat, longitude: $lng, radiusKm: $radius) {
      id
      title
      description
      targetCheckIns
      maxDiscount
    }
  }
`;

const PRIVACY_TIERS = ['exact', 'neighborhood', 'city', 'ghost'] as const;

const SHOWCASE_VENUES = [
  {
    id: 'venue-1',
    title: 'Neon Underground',
    description: 'DJ Set & VIP Line-Skip + 20% Off Bar Tab when 10+ friends check in.',
    targetCheckIns: 30,
    maxDiscount: 'VIP Free Entry',
  },
  {
    id: 'venue-2',
    title: 'The Rooftop Social Swarm',
    description: 'Flash Happy Hour: 50% off craft cocktails & Express Drink Ordering.',
    targetCheckIns: 50,
    maxDiscount: '50% OFF',
  },
];

export default function HomeScreenWeb() {
  const router = useRouter();
  const [selectedTier, setSelectedTier] = useState<(typeof PRIVACY_TIERS)[number]>('exact');
  const [showArcade, setShowArcade] = useState(false);
  const [showSocialHub, setShowSocialHub] = useState(false);
  const [showPersonalityQuiz, setShowPersonalityQuiz] = useState(false);
  const [activeVenue, setActiveVenue] = useState(SHOWCASE_VENUES[0]);

  const { data } = useQuery(GET_WEB_SWARMS, {
    variables: { lat: 37.7749, lng: -122.4194, radius: 25 },
  });

  const venues = data?.activeSwarmCampaigns?.length ? data.activeSwarmCampaigns : SHOWCASE_VENUES;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.eyebrow}>ICEBREAKER DISCOVERY HUB</Text>
            <Text style={styles.title}>Live Venues, Swarms &amp; Arcade</Text>
          </View>
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: '#fbbf24' }]}
              onPress={() => setShowArcade(true)}
            >
              <Ionicons name="game-controller" size={16} color="#000" />
              <Text style={styles.actionBtnText}>Arcade &amp; Roulette</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: '#00ffcc' }]}
              onPress={() => setShowSocialHub(true)}
            >
              <Ionicons name="sparkles" size={16} color="#000" />
              <Text style={styles.actionBtnText}>Taste &amp; Bingo</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: '#38bdf8' }]}
              onPress={() => setShowPersonalityQuiz(true)}
            >
              <Ionicons name="analytics" size={16} color="#000" />
              <Text style={styles.actionBtnText}>🧠 Personality Quiz</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>PRIVACY TIER BROADCAST</Text>
          <View style={styles.tierRow}>
            {PRIVACY_TIERS.map((tier) => (
              <TouchableOpacity
                key={tier}
                style={[styles.tierPill, selectedTier === tier && styles.tierPillActive]}
                onPress={() => setSelectedTier(tier)}
              >
                <Text style={[styles.tierText, selectedTier === tier && { color: '#000', fontWeight: '900' }]}>
                  {tier.charAt(0).toUpperCase() + tier.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Text style={styles.sectionLabel}>ACTIVE PARTNER VENUES &amp; GEO-SWARMS</Text>
        <View style={styles.grid}>
          {venues.map((venue: any) => (
            <View key={venue.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>{venue.title}</Text>
                <Text style={styles.discountBadge}>{venue.maxDiscount || 'VIP PERK'}</Text>
              </View>
              <Text style={styles.cardDesc}>{venue.description}</Text>
              <View style={styles.cardFooter}>
                <TouchableOpacity
                  style={styles.cardPrimaryBtn}
                  onPress={() => router.push(`/venue/${venue.id}`)}
                >
                  <Text style={styles.cardPrimaryBtnText}>Open Storefront</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cardSecondaryBtn}
                  onPress={() => {
                    setActiveVenue(venue);
                    setShowArcade(true);
                  }}
                >
                  <Text style={styles.cardSecondaryBtnText}>Play Room</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      <CompetitiveArcadeModal
        visible={showArcade}
        onClose={() => setShowArcade(false)}
        venueId={activeVenue.id}
        venueName={activeVenue.title}
      />

      <SocialConnectionHubModal
        visible={showSocialHub}
        onClose={() => setShowSocialHub(false)}
        venueId={activeVenue.id}
        venueName={activeVenue.title}
        onOpenArcade={() => setShowArcade(true)}
        onOpenPersonalityQuiz={() => setShowPersonalityQuiz(true)}
      />

      <PersonalityQuizModal
        visible={showPersonalityQuiz}
        onClose={() => setShowPersonalityQuiz(false)}
        venueId={activeVenue.id}
        venueName={activeVenue.title}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#07070c' },
  content: { padding: 24, maxWidth: 960, width: '100%', alignSelf: 'center' },
  headerRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 24 },
  eyebrow: { color: '#00ffcc', fontSize: 11, fontWeight: '900', letterSpacing: 1.5 },
  title: { color: '#fff', fontSize: 26, fontWeight: '900', marginTop: 4 },
  actionsRow: { flexDirection: 'row', gap: 10 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12 },
  actionBtnText: { color: '#000', fontSize: 13, fontWeight: '900' },
  section: { marginBottom: 24 },
  sectionLabel: { color: '#94a3b8', fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginBottom: 10 },
  tierRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tierPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  tierPillActive: { backgroundColor: '#00ffcc', borderColor: '#00ffcc' },
  tierText: { color: '#cbd5e1', fontSize: 13, fontWeight: '700' },
  grid: { gap: 14 },
  card: { backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', borderRadius: 16, padding: 18 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  discountBadge: { color: '#fbbf24', fontSize: 12, fontWeight: '900', backgroundColor: 'rgba(251,191,36,0.15)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  cardDesc: { color: '#94a3b8', fontSize: 14, lineHeight: 20, marginBottom: 14 },
  cardFooter: { flexDirection: 'row', gap: 10 },
  cardPrimaryBtn: { backgroundColor: '#00ffcc', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  cardPrimaryBtnText: { color: '#000', fontSize: 13, fontWeight: '900' },
  cardSecondaryBtn: { backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  cardSecondaryBtnText: { color: '#fff', fontSize: 13, fontWeight: '800' },
});
