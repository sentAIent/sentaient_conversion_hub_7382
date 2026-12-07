import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, SafeAreaView, TouchableOpacity, Image, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeBack } from '../../hooks/useSafeBack';
import { SkeletonLoader } from '../../components/SkeletonLoader';
import { triggerHaptic } from '../../utils/haptics';
import { VIPPassModal } from '../../components/VIPPassModal';
import { VibeCheckModal } from '../../components/VibeCheckModal';
import { SendDrinkModal } from '../../components/SendDrinkModal';
import { TableAuctionModal } from '../../components/TableAuctionModal';
import { DJSoundSyncBadge } from '../../components/DJSoundSyncBadge';
import { CrowdPulseCard } from '../../components/CrowdPulseCard';
import { DrinkPreOrderModal } from '../../components/DrinkPreOrderModal';
import { TableQuorumModal } from '../../components/TableQuorumModal';
import { LostAndFoundModal } from '../../components/LostAndFoundModal';
import { DigitalCoatCheckModal } from '../../components/DigitalCoatCheckModal';
import { DoorFitCheckModal } from '../../components/DoorFitCheckModal';
import { RestroomRadarModal } from '../../components/RestroomRadarModal';
import { SharedBarTabModal } from '../../components/SharedBarTabModal';
import { VIPTableUpsellModal } from '../../components/VIPTableUpsellModal';
import { LinePulseModal } from '../../components/LinePulseModal';
import { ObsidianAndRequestsModal } from '../../components/ObsidianAndRequestsModal';
import { CompetitiveArcadeModal } from '../../components/CompetitiveArcadeModal';
import { SocialConnectionHubModal } from '../../components/SocialConnectionHubModal';

import { gql, useQuery } from '@apollo/client';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../../context/CartContext';

const GET_STOREFRONT = gql`
  query GetVenueStorefront($venueId: ID!) {
    venueStorefront(venueId: $venueId) {
      id
      name
      description
      products {
        id
        name
        description
        price
        imageUrl
      }
    }
  }
`;

export default function StorefrontScreen() {
  const safeBack = useSafeBack();

  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { data, loading, error } = useQuery(GET_STOREFRONT, { variables: { venueId: id } });
  const { addToCart, cartCount } = useCart();

  const [showVIPPass, setShowVIPPass] = useState(false);
  const [showVibeCheck, setShowVibeCheck] = useState(false);
  const [showSendDrink, setShowSendDrink] = useState(false);
  const [showAuction, setShowAuction] = useState(false);
  const [showDrinkPreOrder, setShowDrinkPreOrder] = useState(false);
  const [showTableQuorum, setShowTableQuorum] = useState(false);
  const [showLostAndFound, setShowLostAndFound] = useState(false);
  const [showCoatCheck, setShowCoatCheck] = useState(false);
  const [showFitCheck, setShowFitCheck] = useState(false);
  const [showRestroomRadar, setShowRestroomRadar] = useState(false);
  const [showSharedBarTab, setShowSharedBarTab] = useState(false);
  const [showVIPUpsell, setShowVIPUpsell] = useState(false);
  const [showLinePulse, setShowLinePulse] = useState(false);
  const [showObsidianRequests, setShowObsidianRequests] = useState(false);
  const [showArcade, setShowArcade] = useState(false);
  const [showSocialHub, setShowSocialHub] = useState(false);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <SkeletonLoader width={24} height={24} borderRadius={12} />
          <SkeletonLoader width={120} height={20} />
          <SkeletonLoader width={24} height={24} borderRadius={12} />
        </View>
        <View style={styles.content}>
          <SkeletonLoader width={200} height={16} style={{ alignSelf: 'center', marginBottom: 20 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View style={styles.productCard}>
              <SkeletonLoader width="100%" height={150} borderRadius={8} style={{ marginBottom: 10 }} />
              <SkeletonLoader width={100} height={16} style={{ marginBottom: 4 }} />
              <SkeletonLoader width={60} height={14} style={{ marginBottom: 12 }} />
              <SkeletonLoader width="100%" height={36} borderRadius={6} />
            </View>
            <View style={styles.productCard}>
              <SkeletonLoader width="100%" height={150} borderRadius={8} style={{ marginBottom: 10 }} />
              <SkeletonLoader width={100} height={16} style={{ marginBottom: 4 }} />
              <SkeletonLoader width={60} height={14} style={{ marginBottom: 12 }} />
              <SkeletonLoader width="100%" height={36} borderRadius={6} />
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const storefront = data?.venueStorefront;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => (router.canGoBack() ? safeBack() : router.replace('/(tabs)/feed'))} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{storefront?.name || 'Storefront'}</Text>
        <TouchableOpacity onPress={() => router.push('/cart')} style={styles.cartButton}>
          <Ionicons name="cart" size={24} color="#fff" />
          {cartCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {!storefront ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>No storefront available for this venue.</Text>
        </View>
      ) : (
        <View style={styles.content}>
          {/* Live DJ Sound Sync & Live Genre */}
          <View style={{ marginBottom: 14 }}>
            <DJSoundSyncBadge djName="DJ Z-Max" genre="Melodic Techno & House" isLive={true} />
          </View>

          {/* Live Crowd Demographics & Pulse */}
          <CrowdPulseCard venueName={storefront?.name || 'This Venue'} />

          {/* Venue Mayorship & Send A Drink Action */}
          <View style={styles.mayorAndDrinkRow}>
            <View style={styles.mayorBadgeContainer}>
              <Text style={styles.mayorIcon}>👑</Text>
              <View>
                <Text style={styles.mayorLabel}>VENUE MAYOR</Text>
                <Text style={styles.mayorName}>@Liam_NYC (24 visits)</Text>
              </View>
            </View>
            <TouchableOpacity 
              style={styles.sendDrinkActionBtn}
              onPress={() => {
                triggerHaptic('medium');
                setShowSendDrink(true);
              }}
            >
              <Ionicons name="wine" size={15} color="#00ffcc" />
              <Text style={styles.sendDrinkActionText}>Send Drink</Text>
            </TouchableOpacity>
          </View>

          {/* Flash VIP Table Auction */}
          <TouchableOpacity 
            style={styles.auctionCard}
            activeOpacity={0.88}
            onPress={() => {
              triggerHaptic('medium');
              setShowAuction(true);
            }}
          >
            <View style={styles.auctionHeader}>
              <View style={styles.auctionTag}>
                <Text style={styles.auctionTagText}>🍾 FLASH TABLE AUCTION</Text>
              </View>
              <Text style={styles.auctionTimer}>⏱️ 14m left</Text>
            </View>
            <Text style={styles.auctionTitle}>Center Stage VIP Booth #4</Text>
            <Text style={styles.auctionSub}>Includes 1x Premium Vodka & 6 entries. Tap to bid live!</Text>
            <View style={styles.auctionBottomRow}>
              <Text style={styles.auctionBidLabel}>Leading Bid: <Text style={styles.auctionBidValue}>$450</Text></Text>
              <View style={styles.bidNowBtn}>
                <Text style={styles.bidNowBtnText}>Join Bidding ➔</Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* Express Drink Pre-Order Card */}
          <TouchableOpacity 
            style={[styles.auctionCard, { borderColor: 'rgba(0, 255, 204, 0.45)', backgroundColor: '#09151c' }]}
            activeOpacity={0.88}
            onPress={() => {
              triggerHaptic('medium');
              setShowDrinkPreOrder(true);
            }}
          >
            <View style={styles.auctionHeader}>
              <View style={[styles.auctionTag, { backgroundColor: '#00ffcc' }]}>
                <Text style={styles.auctionTagText}>🍹 15s EXPRESS BAR PASS</Text>
              </View>
              <Text style={[styles.auctionTimer, { color: '#00ffcc' }]}>⚡ Queue-Free</Text>
            </View>
            <Text style={styles.auctionTitle}>Skip the Bar Queue (Dance Floor Pre-Order)</Text>
            <Text style={styles.auctionSub}>Order cocktails & shots from your phone. Grab at express pickup station.</Text>
            <View style={styles.auctionBottomRow}>
              <Text style={styles.auctionBidLabel}>Average pickup: <Text style={styles.auctionBidValue}>12 seconds</Text></Text>
              <View style={[styles.bidNowBtn, { backgroundColor: '#00ffcc' }]}>
                <Text style={styles.bidNowBtnText}>Pre-Order Drinks ➔</Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* VIP Quorum & Lost & Found Row */}
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
            <TouchableOpacity 
              style={[styles.sendDrinkActionBtn, { flex: 1, justifyContent: 'center', borderColor: 'rgba(255, 145, 0, 0.5)', backgroundColor: 'rgba(255, 145, 0, 0.1)' }]}
              onPress={() => {
                triggerHaptic('medium');
                setShowTableQuorum(true);
              }}
            >
              <Ionicons name="people" size={15} color="#ff9100" />
              <Text style={[styles.sendDrinkActionText, { color: '#ff9100' }]}>VIP Table Quorum</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.sendDrinkActionBtn, { flex: 1, justifyContent: 'center', borderColor: 'rgba(168, 85, 247, 0.5)', backgroundColor: 'rgba(168, 85, 247, 0.1)' }]}
              onPress={() => {
                triggerHaptic('light');
                setShowLostAndFound(true);
              }}
            >
              <Ionicons name="search" size={15} color="#a855f7" />
              <Text style={[styles.sendDrinkActionText, { color: '#d8b4fe' }]}>Lost & Found</Text>
            </TouchableOpacity>
          </View>

          {/* Coat Check, Fit Check, Restroom Radar Action Row */}
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
            <TouchableOpacity 
              style={[styles.sendDrinkActionBtn, { flex: 1, justifyContent: 'center', borderColor: 'rgba(0, 255, 204, 0.4)', backgroundColor: 'rgba(0, 255, 204, 0.08)' }]}
              onPress={() => {
                triggerHaptic('light');
                setShowCoatCheck(true);
              }}
            >
              <Ionicons name="pricetag" size={14} color="#00ffcc" />
              <Text style={[styles.sendDrinkActionText, { fontSize: 11 }]}>Coat Check</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.sendDrinkActionBtn, { flex: 1, justifyContent: 'center', borderColor: 'rgba(255, 145, 0, 0.4)', backgroundColor: 'rgba(255, 145, 0, 0.08)' }]}
              onPress={() => {
                triggerHaptic('light');
                setShowFitCheck(true);
              }}
            >
              <Ionicons name="sparkles" size={14} color="#ff9100" />
              <Text style={[styles.sendDrinkActionText, { color: '#ff9100', fontSize: 11 }]}>Fit-Check</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.sendDrinkActionBtn, { flex: 1, justifyContent: 'center', borderColor: 'rgba(0, 255, 204, 0.4)', backgroundColor: 'rgba(0, 255, 204, 0.08)' }]}
              onPress={() => {
                triggerHaptic('light');
                setShowRestroomRadar(true);
              }}
            >
              <Ionicons name="water" size={14} color="#00ffcc" />
              <Text style={[styles.sendDrinkActionText, { fontSize: 11 }]}>Restrooms</Text>
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
            <TouchableOpacity 
              style={[styles.sendDrinkActionBtn, { flex: 1, justifyContent: 'center', borderColor: 'rgba(56, 189, 248, 0.45)', backgroundColor: 'rgba(56, 189, 248, 0.08)' }]}
              onPress={() => { triggerHaptic('light'); setShowSharedBarTab(true); }}
            >
              <Ionicons name="receipt" size={15} color="#38bdf8" />
              <Text style={[styles.sendDrinkActionText, { color: '#38bdf8' }]}>Shared Bar Tab</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.sendDrinkActionBtn, { flex: 1, justifyContent: 'center', borderColor: 'rgba(168, 85, 247, 0.45)', backgroundColor: 'rgba(168, 85, 247, 0.08)' }]}
              onPress={() => { triggerHaptic('light'); setShowVIPUpsell(true); }}
            >
              <Ionicons name="wine" size={15} color="#c084fc" />
              <Text style={[styles.sendDrinkActionText, { color: '#c084fc' }]}>VIP Table Runner</Text>
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
            <TouchableOpacity 
              style={[styles.sendDrinkActionBtn, { flex: 1, justifyContent: 'center', borderColor: 'rgba(56, 189, 248, 0.45)', backgroundColor: 'rgba(56, 189, 248, 0.08)' }]}
              onPress={() => { triggerHaptic('light'); setShowLinePulse(true); }}
            >
              <Ionicons name="pulse" size={15} color="#38bdf8" />
              <Text style={[styles.sendDrinkActionText, { color: '#38bdf8' }]}>Line Pulse</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.sendDrinkActionBtn, { flex: 1, justifyContent: 'center', borderColor: 'rgba(0, 255, 204, 0.45)', backgroundColor: 'rgba(0, 255, 204, 0.08)' }]}
              onPress={() => { triggerHaptic('light'); setShowObsidianRequests(true); }}
            >
              <Ionicons name="diamond" size={15} color="#00ffcc" />
              <Text style={[styles.sendDrinkActionText, { color: '#00ffcc' }]}>Perks &amp; Requests</Text>
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
            <TouchableOpacity 
              style={[styles.sendDrinkActionBtn, { flex: 1, justifyContent: 'center', borderColor: 'rgba(251, 191, 36, 0.55)', backgroundColor: 'rgba(251, 191, 36, 0.1)' }]}
              onPress={() => { triggerHaptic('light'); setShowArcade(true); }}
            >
              <Ionicons name="game-controller" size={15} color="#fbbf24" />
              <Text style={[styles.sendDrinkActionText, { color: '#fbbf24' }]}>Arcade &amp; Roulette</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.sendDrinkActionBtn, { flex: 1, justifyContent: 'center', borderColor: 'rgba(0, 255, 204, 0.55)', backgroundColor: 'rgba(0, 255, 204, 0.1)' }]}
              onPress={() => { triggerHaptic('light'); setShowSocialHub(true); }}
            >
              <Ionicons name="color-palette" size={15} color="#00ffcc" />
              <Text style={[styles.sendDrinkActionText, { color: '#00ffcc' }]}>Taste, Trivia &amp; Bingo</Text>
            </TouchableOpacity>
          </View>

          {/* Top VIP Line-Skip & Vibe Check Action Card */}
          <View style={styles.vipActionCard}>
            <View style={styles.vipCardHeader}>
              <View style={styles.vipBadge}>
                <Ionicons name="flash" size={14} color="#000" />
                <Text style={styles.vipBadgeText}>VIP LINE-SKIP ACTIVE</Text>
              </View>
              <TouchableOpacity 
                style={styles.vibeCheckMiniBtn}
                onPress={() => {
                  triggerHaptic('light');
                  setShowVibeCheck(true);
                }}
              >
                <View style={styles.liveVibeDot} />
                <Text style={styles.vibeCheckMiniText}>Live Vibe (8m ago)</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.vipTitle}>Priority Door Access</Text>
            <Text style={styles.vipDesc}>
              Skip the line outside {storefront.name || 'this venue'} tonight. Single-use digital pass with scannable QR code.
            </Text>

            <View style={styles.vipPriceRow}>
              <Text style={styles.vipPrice}>$25.00 <Text style={styles.vipPriceSub}>/ pass</Text></Text>
              <TouchableOpacity 
                style={styles.vipBuyBtn}
                onPress={() => {
                  triggerHaptic('success');
                  setShowVIPPass(true);
                }}
              >
                <Text style={styles.vipBuyBtnText}>Get VIP Pass</Text>
              </TouchableOpacity>
            </View>
          </View>

          {storefront.description && <Text style={styles.storeDescription}>{storefront.description}</Text>}
          
          <FlatList
            data={storefront.products}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={{ justifyContent: 'space-between' }}
            renderItem={({ item }) => (
              <View style={styles.productCard}>
                <View style={styles.imagePlaceholder}>
                  {item.imageUrl ? (
                    <Image source={{ uri: item.imageUrl }} style={styles.productImage} />
                  ) : (
                    <Ionicons name="cart" size={40} color="#555" />
                  )}
                </View>
                <Text style={styles.productName}>{item.name}</Text>
                <Text style={styles.productPrice}>${(item.price / 100).toFixed(2)}</Text>
                <TouchableOpacity 
                  style={styles.buyButton}
                  onPress={() => {
                    addToCart({ id: item.id, product: item });
                    router.push('/cart');
                  }}
                >
                  <Text style={styles.buyButtonText}>Buy Now</Text>
                </TouchableOpacity>
              </View>
            )}
            ListEmptyComponent={<Text style={styles.emptyText}>No products found.</Text>}
          />
        </View>
      )}

      <VIPPassModal 
        visible={showVIPPass} 
        onClose={() => setShowVIPPass(false)} 
        passDetails={{
          venueName: storefront?.name || 'Partner Venue',
          holderName: 'Alex Reviewer',
          passType: 'VIP LINE-SKIP ACCESS',
          passId: `VIP-${Math.floor(1000 + Math.random() * 9000)}-X`,
          validDate: 'TONIGHT • PRIORITY ENTRY',
        }}
      />

      <VibeCheckModal 
        visible={showVibeCheck} 
        onClose={() => setShowVibeCheck(false)} 
        vibeChecks={[{
          id: 'venue-vibe-1',
          venueName: storefront?.name || 'Partner Venue',
          mediaUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=1000',
          vibeTag: '🔥 Packed & High Energy',
          lineStatus: '5-10 min line',
          postedAt: '8m ago',
          userName: 'Staff Verified',
        }]} 
      />

      <SendDrinkModal 
        visible={showSendDrink} 
        onClose={() => setShowSendDrink(false)} 
        venueName={storefront?.name || 'Partner Venue'} 
      />

      <TableAuctionModal 
        visible={showAuction} 
        onClose={() => setShowAuction(false)} 
        venueName={storefront?.name || 'Partner Venue'} 
      />

      <DrinkPreOrderModal
        visible={showDrinkPreOrder}
        onClose={() => setShowDrinkPreOrder(false)}
        venueName={storefront?.name || 'Partner Venue'}
      />

      <TableQuorumModal
        visible={showTableQuorum}
        onClose={() => setShowTableQuorum(false)}
        venueName={storefront?.name || 'Partner Venue'}
      />

      <LostAndFoundModal
        visible={showLostAndFound}
        onClose={() => setShowLostAndFound(false)}
        venueName={storefront?.name || 'Partner Venue'}
      />

      <DigitalCoatCheckModal
        visible={showCoatCheck}
        onClose={() => setShowCoatCheck(false)}
        venueName={storefront?.name || 'Partner Venue'}
      />

      <DoorFitCheckModal
        visible={showFitCheck}
        onClose={() => setShowFitCheck(false)}
        initialVenue={storefront?.name || 'The Fleur Room (Rooftop Lounge)'}
        venueId={String(id || 'venue-1')}
      />

      <RestroomRadarModal
        visible={showRestroomRadar}
        onClose={() => setShowRestroomRadar(false)}
        venueName={storefront?.name || 'Partner Venue'}
      />

      <SharedBarTabModal
        visible={showSharedBarTab}
        onClose={() => setShowSharedBarTab(false)}
        venueName={storefront?.name || 'Partner Venue'}
        venueId={String(id || 'venue-1')}
      />

      <VIPTableUpsellModal
        visible={showVIPUpsell}
        onClose={() => setShowVIPUpsell(false)}
      />

      <LinePulseModal
        visible={showLinePulse}
        onClose={() => setShowLinePulse(false)}
        venueId={String(id || 'venue-1')}
        venueName={storefront?.name || 'Partner Venue'}
      />

      <ObsidianAndRequestsModal
        visible={showObsidianRequests}
        onClose={() => setShowObsidianRequests(false)}
        venueId={String(id || 'venue-1')}
        venueName={storefront?.name || 'Partner Venue'}
      />

      <CompetitiveArcadeModal
        visible={showArcade}
        onClose={() => setShowArcade(false)}
        venueId={String(id || 'venue-1')}
        venueName={storefront?.name || 'Partner Venue'}
      />

      <SocialConnectionHubModal
        visible={showSocialHub}
        onClose={() => setShowSocialHub(false)}
        venueId={String(id || 'venue-1')}
        venueName={storefront?.name || 'Partner Venue'}
        onOpenArcade={() => setShowArcade(true)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: '#222' },
  backButton: { padding: 4 },
  cartButton: { padding: 4, position: 'relative' },
  badge: { position: 'absolute', top: -4, right: -4, backgroundColor: '#FF1744', borderRadius: 10, minWidth: 20, height: 20, justifyContent: 'center', alignItems: 'center' },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  content: { flex: 1, padding: 16 },
  storeDescription: { color: '#aaa', fontSize: 15, marginBottom: 20, textAlign: 'center' },
  errorText: { color: '#FF1744', fontSize: 16 },
  emptyText: { color: '#888', fontSize: 16, textAlign: 'center', marginTop: 40 },
  productCard: {
    width: '48%',
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  imagePlaceholder: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#222',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    overflow: 'hidden'
  },
  productImage: { width: '100%', height: '100%' },
  productName: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  productPrice: { color: '#00E676', fontSize: 14, fontWeight: 'bold', marginBottom: 12 },
  buyButton: { backgroundColor: '#2962FF', paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  buyButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  vipActionCard: {
    backgroundColor: '#0c0c16',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 255, 204, 0.4)',
    borderRadius: 18,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#00ffcc',
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  vipCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  vipBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00ffcc',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  vipBadgeText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  vibeCheckMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 6,
  },
  liveVibeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ff1744',
  },
  vibeCheckMiniText: {
    color: '#e2e8f0',
    fontSize: 11,
    fontWeight: '700',
  },
  vipTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 4,
  },
  vipDesc: {
    color: '#94a3b8',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 14,
  },
  vipPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vipPrice: {
    color: '#00ffcc',
    fontSize: 20,
    fontWeight: '900',
  },
  vipPriceSub: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '600',
  },
  vipBuyBtn: {
    backgroundColor: '#00ffcc',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  vipBuyBtnText: {
    color: '#000',
    fontSize: 13,
    fontWeight: '800',
  },
  mayorAndDrinkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  mayorBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mayorIcon: {
    fontSize: 22,
  },
  mayorLabel: {
    color: '#fbbf24',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  mayorName: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  sendDrinkActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 255, 204, 0.15)',
    borderWidth: 1,
    borderColor: '#00ffcc',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    gap: 6,
  },
  sendDrinkActionText: {
    color: '#00ffcc',
    fontSize: 12,
    fontWeight: '800',
  },
  auctionCard: {
    backgroundColor: '#150a21',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 145, 0, 0.6)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  auctionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  auctionTag: {
    backgroundColor: '#ff9100',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  auctionTagText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '900',
  },
  auctionTimer: {
    color: '#ff9100',
    fontSize: 12,
    fontWeight: '800',
  },
  auctionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 2,
  },
  auctionSub: {
    color: '#94a3b8',
    fontSize: 12,
    marginBottom: 10,
  },
  auctionBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  auctionBidLabel: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '600',
  },
  auctionBidValue: {
    color: '#00ffcc',
    fontSize: 15,
    fontWeight: '900',
  },
  bidNowBtn: {
    backgroundColor: '#ff9100',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  bidNowBtnText: {
    color: '#000',
    fontSize: 12,
    fontWeight: '800',
  },
});
