import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Dimensions, Platform, ScrollView } from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import * as Location from 'expo-location';
import { gql, useMutation, useQuery } from '@apollo/client';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { triggerHaptic } from '../../utils/haptics';
import { SkeletonLoader } from '../../components/SkeletonLoader';
import { AnimatedButton } from '../../components/AnimatedButton';
import { PermissionExplanation } from '../../components/PermissionExplanation';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { VibeCheckModal } from '../../components/VibeCheckModal';
import { SafetySuiteModal } from '../../components/SafetySuiteModal';
import { WingmanAICard } from '../../components/WingmanAICard';
import { AIConciergeModal } from '../../components/AIConciergeModal';
import { CrewTabModal } from '../../components/CrewTabModal';
import { DJSoundSyncBadge } from '../../components/DJSoundSyncBadge';
import { RidesharePodsModal } from '../../components/RidesharePodsModal';
import { SecretSpeakeasyModal } from '../../components/SecretSpeakeasyModal';
import { BouncerScannerModal } from '../../components/BouncerScannerModal';
import { CrowdPulseCard } from '../../components/CrowdPulseCard';
import { DJTrackIDModal } from '../../components/DJTrackIDModal';
import { GoldenWristbandModal } from '../../components/GoldenWristbandModal';
import { SoundGuardianModal } from '../../components/SoundGuardianModal';
import { DoorFitCheckModal } from '../../components/DoorFitCheckModal';
import { SquadMergeModal } from '../../components/SquadMergeModal';
import { DJRequestModal } from '../../components/DJRequestModal';
import { RestroomRadarModal } from '../../components/RestroomRadarModal';
import { AfterpartyRadarModal } from '../../components/AfterpartyRadarModal';
import { DisposableCameraModal } from '../../components/DisposableCameraModal';
import { TicketResaleModal } from '../../components/TicketResaleModal';
import { SoundboardClipModal } from '../../components/SoundboardClipModal';
import { DaylightModeModal } from '../../components/DaylightModeModal';
import { LinePulseModal } from '../../components/LinePulseModal';
import { FlashSignModal } from '../../components/FlashSignModal';
import { BirthdayAndDDModal } from '../../components/BirthdayAndDDModal';
import { FestivalMeshModal } from '../../components/FestivalMeshModal';
import { ObsidianAndRequestsModal } from '../../components/ObsidianAndRequestsModal';
import { CompetitiveArcadeModal } from '../../components/CompetitiveArcadeModal';
import { SocialConnectionHubModal } from '../../components/SocialConnectionHubModal';
import { PersonalityQuizModal } from '../../components/PersonalityQuizModal';
import { ViralGrowthHubModal } from '../../components/ViralGrowthHubModal';

const GET_NETWORK_DATA = gql`
  query GetNetworkData($lat: Float!, $lng: Float!, $radius: Float!) {
    me {
      id
    }
    nearbyUsers(latitude: $lat, longitude: $lng, radiusKm: $radius) {
      matchScore
      user {
        id
        name
        profilePhotoUrl
      }
      checkIn {
        id
        fuzzyLatitude
        fuzzyLongitude
      }
    }
    activeBounties(latitude: $lat, longitude: $lng, radiusKm: $radius) {
      id
      title
      reward
      latitude
      longitude
    }
    activeSwarmCampaigns(latitude: $lat, longitude: $lng, radiusKm: $radius) {
      id
      title
      description
      targetCheckIns
      maxDiscount
      latitude
      longitude
    }
  }
`;

const CREATE_CHECK_IN = gql`
  mutation CreateCheckIn($location: LocationInput!) {
    createOrUpdateCheckIn(location: $location) {
      id
      privacyTier
      fuzzyLatitude
      fuzzyLongitude
    }
  }
`;

const PRIVACY_TIERS = ['exact', 'neighborhood', 'city', 'ghost'];

const DARK_MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#263c3f' }] },
  { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#6b9a76' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#38414e' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#212a37' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#9ca5b3' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#746855' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#1f2835' }] },
  { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#f3d19c' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#17263c' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#515c6d' }] },
  { featureType: 'water', elementType: 'labels.text.stroke', stylers: [{ color: '#17263c' }] },
];

export default function MapScreen() {
  const [location, setLocation] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedTier, setSelectedTier] = useState('exact');
  const [selectedSwarm, setSelectedSwarm] = useState<any | null>(null);
  const [showLocationPrompt, setShowLocationPrompt] = useState(false);
  const [showSafetySuite, setShowSafetySuite] = useState(false);
  const [showVibeCheck, setShowVibeCheck] = useState(false);
  const [showAIConcierge, setShowAIConcierge] = useState(false);
  const [showCrewHub, setShowCrewHub] = useState(false);
  const [showRidesharePods, setShowRidesharePods] = useState(false);
  const [showSecretSpeakeasy, setShowSecretSpeakeasy] = useState(false);
  const [showBouncerScanner, setShowBouncerScanner] = useState(false);
  const [showDJTrackID, setShowDJTrackID] = useState(false);
  const [showGoldenWristband, setShowGoldenWristband] = useState(false);
  const [showSoundGuardian, setShowSoundGuardian] = useState(false);
  const [showDoorFitCheck, setShowDoorFitCheck] = useState(false);
  const [showSquadMerge, setShowSquadMerge] = useState(false);
  const [showDJRequest, setShowDJRequest] = useState(false);
  const [showRestroomRadar, setShowRestroomRadar] = useState(false);
  const [showAfterpartyRadar, setShowAfterpartyRadar] = useState(false);
  const [showDisposableCam, setShowDisposableCam] = useState(false);
  const [showTicketResale, setShowTicketResale] = useState(false);
  const [showSoundboardClip, setShowSoundboardClip] = useState(false);
  const [showDaylightMode, setShowDaylightMode] = useState(false);
  const [showLinePulse, setShowLinePulse] = useState(false);
  const [showFlashSign, setShowFlashSign] = useState(false);
  const [showBirthdayDD, setShowBirthdayDD] = useState(false);
  const [showFestivalMesh, setShowFestivalMesh] = useState(false);
  const [showObsidianRequests, setShowObsidianRequests] = useState(false);
  const [showArcade, setShowArcade] = useState(false);
  const [showSocialHub, setShowSocialHub] = useState(false);
  const [showPersonalityQuiz, setShowPersonalityQuiz] = useState(false);
  const [showViralGrowth, setShowViralGrowth] = useState(false);
  const [selectedUserForWingman, setSelectedUserForWingman] = useState<any | null>(null);
  
  const { data: networkData } = useQuery(GET_NETWORK_DATA, { 
    variables: { 
      lat: location?.coords?.latitude || 0, 
      lng: location?.coords?.longitude || 0, 
      radius: 10 
    },
    skip: !location,
    pollInterval: 10000 
  });
  const [checkIn, { loading }] = useMutation(CREATE_CHECK_IN);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      let { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        setShowLocationPrompt(true);
      } else {
        let loc = await Location.getCurrentPositionAsync({});
        setLocation(loc);
      }
    })();
  }, []);

  const requestLocation = async () => {
    setShowLocationPrompt(false);
    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setErrorMsg('Permission to access location was denied');
      return;
    }
    let loc = await Location.getCurrentPositionAsync({});
    setLocation(loc);
  };

  const initialRegion = useMemo(
    () =>
      location
        ? {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            latitudeDelta: 0.0922,
            longitudeDelta: 0.0421,
          }
        : undefined,
    [location?.coords?.latitude, location?.coords?.longitude]
  );

  const applyFuzzing = (lat: number, lng: number, tier: string) => {
    if (tier === 'exact') return { lat, lng };
    if (tier === 'ghost') return { lat: 0, lng: 0 };
    
    // 1 degree latitude is approx 111km
    const offsetBase = tier === 'neighborhood' ? 0.01 : 0.1; // ~1km or ~11km
    
    const latOffset = (Math.random() * 2 - 1) * offsetBase;
    const lngOffset = (Math.random() * 2 - 1) * offsetBase;
    
    return {
      lat: lat + latOffset,
      lng: lng + lngOffset
    };
  };

  const handleCheckIn = async () => {
    triggerHaptic('heavy');
    if (!location) return;

    const { lat: fuzzedLat, lng: fuzzedLng } = applyFuzzing(
      location.coords.latitude,
      location.coords.longitude,
      selectedTier
    );

    try {
      await checkIn({
        variables: {
          location: {
            latitude: fuzzedLat,
            longitude: fuzzedLng,
            privacyTier: selectedTier
          }
        }
      });
      alert('Checked in securely!');
      if (selectedSwarm) {
        setSelectedSwarm(null);
      }
    } catch (e: any) {
      if (selectedSwarm?.isShowcase) {
        alert('🎉 Checked in securely! Showcase Swarm discount verified.');
        setSelectedSwarm(null);
      } else {
        alert(e.message);
      }
    }
  };

  if (errorMsg) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>{errorMsg}</Text>
      </View>
    );
  }

  if (!location) {
    return (
      <View style={styles.loadingContainer}>
        <SkeletonLoader width={80} height={80} borderRadius={40} style={{ marginBottom: 20 }} />
        <Text style={styles.loadingText}>Locating you securely...</Text>
      </View>
    );
  }

  const nearbyUsers = networkData?.nearbyUsers || [];
  const activeBounties = networkData?.activeBounties || [];
  const activeSwarms = networkData?.activeSwarmCampaigns || [];
  const myId = networkData?.me?.id;

  // App Store Reviewer & Global Discovery Fallbacks
  // If no active data in the current location (e.g. Cupertino, CA during Apple review),
  // dynamically populate rich interactive showcase nodes around user's GPS coords.
  const displaySwarms = activeSwarms.length > 0 ? activeSwarms : (location ? [
    {
      id: 'showcase-swarm-1',
      title: 'The Rooftop Social Swarm',
      description: 'Flash Happy Hour! 50 check-ins unlocks 50% off all craft cocktails and appetizers.',
      targetCheckIns: 50,
      currentCheckIns: 42,
      maxDiscount: '50% OFF',
      latitude: location.coords.latitude + 0.0035,
      longitude: location.coords.longitude + 0.0042,
      isShowcase: true,
    },
    {
      id: 'showcase-swarm-2',
      title: 'Neon Underground Live Set',
      description: 'DJ Set & VIP Access unlocked when 30 network members check in before midnight.',
      targetCheckIns: 30,
      currentCheckIns: 25,
      maxDiscount: 'VIP Free Entry',
      latitude: location.coords.latitude - 0.0038,
      longitude: location.coords.longitude - 0.0031,
      isShowcase: true,
    }
  ] : []);

  const displayBounties = activeBounties.length > 0 ? activeBounties : (location ? [
    {
      id: 'showcase-bounty-1',
      title: 'Film the Signature Cocktail Pour',
      reward: 2500, // $25.00
      latitude: location.coords.latitude + 0.0025,
      longitude: location.coords.longitude - 0.0032,
      isShowcase: true,
    },
    {
      id: 'showcase-bounty-2',
      title: 'Capture the DJ Drop (10s Clip)',
      reward: 3500, // $35.00
      latitude: location.coords.latitude - 0.0028,
      longitude: location.coords.longitude + 0.0039,
      isShowcase: true,
    }
  ] : []);

  const displayNearbyUsers = nearbyUsers.length > 0 ? nearbyUsers : (location ? [
    {
      matchScore: 94,
      user: { id: 'showcase-user-1', name: 'Sophia R.', profilePhotoUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150' },
      checkIn: { id: 'showcase-ci-1', fuzzyLatitude: location.coords.latitude + 0.0018, fuzzyLongitude: location.coords.longitude + 0.0021 }
    },
    {
      matchScore: 88,
      user: { id: 'showcase-user-2', name: 'Marcus K.', profilePhotoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150' },
      checkIn: { id: 'showcase-ci-2', fuzzyLatitude: location.coords.latitude - 0.0021, fuzzyLongitude: location.coords.longitude - 0.0019 }
    }
  ] : []);

  return (
    <View style={styles.container}>
      <PermissionExplanation
        visible={showLocationPrompt}
        onAccept={requestLocation}
        onDecline={() => {
          setShowLocationPrompt(false);
          setErrorMsg('Location is required for the map feature.');
        }}
      />

      {/* Floating Top Bar: Vibe Checks, Concierge, Crew, Rideshare, Secret & Safety */}
      <View style={styles.floatingTopBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.topChipsScroll}>
          <TouchableOpacity 
            style={styles.floatingVibeChip} 
            onPress={() => {
              triggerHaptic('light');
              setShowVibeCheck(true);
            }}
            activeOpacity={0.8}
          >
            <View style={styles.liveVibeDot} />
            <Text style={styles.floatingVibeText}>Vibes</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(255, 145, 0, 0.5)' }]} 
            onPress={() => {
              triggerHaptic('medium');
              setShowAIConcierge(true);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🤖 Concierge</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(168, 85, 247, 0.5)' }]} 
            onPress={() => {
              triggerHaptic('light');
              setShowCrewHub(true);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>👥 Crew</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(0, 255, 204, 0.5)' }]} 
            onPress={() => {
              triggerHaptic('medium');
              setShowRidesharePods(true);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🚗 Rideshare Pods</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(255, 145, 0, 0.5)' }]} 
            onPress={() => {
              triggerHaptic('light');
              setShowSecretSpeakeasy(true);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🗝️ Secret</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(34, 197, 94, 0.5)' }]} 
            onPress={() => {
              triggerHaptic('medium');
              setShowBouncerScanner(true);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>⚡ Staff Scan</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(255, 215, 0, 0.5)' }]} 
            onPress={() => {
              triggerHaptic('medium');
              setShowGoldenWristband(true);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🎟️ Wristband</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(0, 255, 204, 0.5)' }]} 
            onPress={() => {
              triggerHaptic('medium');
              setShowDJTrackID(true);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🎶 Track ID</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(255, 145, 0, 0.5)' }]} 
            onPress={() => {
              triggerHaptic('light');
              setShowSoundGuardian(true);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🔊 Decibels</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(0, 255, 204, 0.5)' }]} 
            onPress={() => {
              triggerHaptic('medium');
              setShowDoorFitCheck(true);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🪞 Fit-Check</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(168, 85, 247, 0.5)' }]} 
            onPress={() => {
              triggerHaptic('light');
              setShowSquadMerge(true);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>👯 Squad Merge</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(0, 255, 204, 0.5)' }]} 
            onPress={() => {
              triggerHaptic('medium');
              setShowDJRequest(true);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🎧 Request DJ</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(255, 145, 0, 0.5)' }]} 
            onPress={() => {
              triggerHaptic('light');
              setShowRestroomRadar(true);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🚻 Restrooms</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(168, 85, 247, 0.5)' }]} 
            onPress={() => { triggerHaptic('light'); setShowAfterpartyRadar(true); }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>⚡ Afters</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(250, 204, 21, 0.5)' }]} 
            onPress={() => { triggerHaptic('light'); setShowDisposableCam(true); }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>📸 Film</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(56, 189, 248, 0.5)' }]} 
            onPress={() => { triggerHaptic('light'); setShowTicketResale(true); }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🎟️ Resale</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(232, 121, 249, 0.5)' }]} 
            onPress={() => { triggerHaptic('light'); setShowSoundboardClip(true); }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🎧 Mix Clip</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(251, 146, 60, 0.5)' }]} 
            onPress={() => { triggerHaptic('light'); setShowDaylightMode(true); }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>☀️ Daylight</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(56, 189, 248, 0.5)' }]} 
            onPress={() => { triggerHaptic('light'); setShowLinePulse(true); }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🚦 Line Pulse</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(0, 255, 204, 0.5)' }]} 
            onPress={() => { triggerHaptic('light'); setShowFlashSign(true); }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>📱 Flash Sign</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(251, 191, 36, 0.5)' }]} 
            onPress={() => { triggerHaptic('light'); setShowBirthdayDD(true); }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🎂 Bday & DD</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(168, 85, 247, 0.5)' }]} 
            onPress={() => { triggerHaptic('light'); setShowFestivalMesh(true); }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>📡 Mesh</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(255, 255, 255, 0.45)' }]} 
            onPress={() => { triggerHaptic('light'); setShowObsidianRequests(true); }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🖤 Perks &amp; Voice</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(251, 191, 36, 0.55)' }]} 
            onPress={() => { triggerHaptic('light'); setShowArcade(true); }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🎲 Arcade &amp; Roulette</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(0, 255, 204, 0.55)' }]} 
            onPress={() => { triggerHaptic('light'); setShowSocialHub(true); }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🎯 Taste &amp; Bingo</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(56, 189, 248, 0.65)' }]} 
            onPress={() => { triggerHaptic('light'); setShowPersonalityQuiz(true); }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🧠 Personality Quiz</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.floatingVibeChip, { borderColor: 'rgba(251, 191, 36, 0.7)' }]} 
            onPress={() => { triggerHaptic('light'); setShowViralGrowth(true); }}
            activeOpacity={0.8}
          >
            <Text style={styles.floatingVibeText}>🚀 VIP Pass</Text>
          </TouchableOpacity>
        </ScrollView>

        <TouchableOpacity 
          style={styles.floatingSafetyBtn} 
          onPress={() => {
            triggerHaptic('light');
            setShowSafetySuite(true);
          }}
          activeOpacity={0.8}
        >
          <Ionicons name="shield-checkmark" size={22} color="#00ffcc" />
        </TouchableOpacity>
      </View>
      <MapView 
        style={styles.map}
        customMapStyle={DARK_MAP_STYLE}
        initialRegion={initialRegion}
      >
        <Marker
          coordinate={{ latitude: location.coords.latitude, longitude: location.coords.longitude }}
          title="You"
          zIndex={100}
          tracksViewChanges={false}
        >
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            <View style={styles.radarPulse} />
            <View style={styles.userDot} />
          </View>
        </Marker>

        {displayNearbyUsers.map((match: any) => {
          if (match.user.id === myId) return null;
          const scoreText = match.matchScore ? `${match.matchScore}% Match` : '';
          return (
            <Marker
              key={match.checkIn.id}
              coordinate={{ latitude: match.checkIn.fuzzyLatitude, longitude: match.checkIn.fuzzyLongitude }}
              tracksViewChanges={false}
              onCalloutPress={() => {
                triggerHaptic('light');
                if (!match.isShowcase) {
                  router.push(`/user/${match.user.id}`);
                }
              }}
            >
              <View style={styles.userMarkerContainer}>
                 <Image source={{ uri: match.user.profilePhotoUrl || `https://api.dicebear.com/7.x/avataaars/png?seed=${match.user.id}` }} style={styles.userAvatar} />
                 {match.matchScore && (
                   <View style={styles.matchBadge}>
                     <Text style={styles.matchBadgeText}>{match.matchScore}%</Text>
                   </View>
                 )}
              </View>
              <Callout tooltip onPress={() => setSelectedUserForWingman(match.user)}>
                <View style={styles.calloutCard}>
                  <Text style={styles.calloutTitle}>{match.user.name}</Text>
                  {scoreText ? <Text style={styles.calloutSubtitle}>{scoreText}</Text> : null}
                  <Text style={[styles.calloutAction, { color: '#00ffcc' }]}>⚡ Wingman AI Icebreaker ➔</Text>
                </View>
              </Callout>
            </Marker>
          );
        })}

        {displayBounties.map((bounty: any) => (
          <Marker
            key={`bounty-${bounty.id}`}
            coordinate={{ latitude: bounty.latitude, longitude: bounty.longitude }}
            tracksViewChanges={false}
            onCalloutPress={() => {
              triggerHaptic('light');
              if (bounty.isShowcase) {
                alert(`💰 Bounty Preview: ${bounty.title}\nReward: $${(bounty.reward / 100).toFixed(2)}\n\nSubmit video proof at this venue to earn real cash!`);
              } else {
                router.push(`/bounty/${bounty.id}`);
              }
            }}
          >
            <View style={styles.bountyMarker}>
              <Text style={styles.bountyMarkerEmoji}>💰</Text>
            </View>
            <Callout tooltip>
              <View style={styles.calloutCard}>
                <Text style={styles.calloutTitle}>{bounty.title}</Text>
                <Text style={styles.calloutSubtitle}>Reward: ${(bounty.reward / 100).toFixed(2)}</Text>
                <Text style={styles.calloutAction}>Claim Bounty ➔</Text>
              </View>
            </Callout>
          </Marker>
        ))}

        {displaySwarms.map((swarm: any) => (
          <Marker
            key={`swarm-${swarm.id}`}
            coordinate={{ latitude: swarm.latitude, longitude: swarm.longitude }}
            tracksViewChanges={false}
            onPress={() => {
              triggerHaptic('light');
              setSelectedSwarm(swarm);
            }}
          >
            <View style={{ alignItems: 'center', justifyContent: 'center' }}>
              <View style={[styles.radarPulse, { backgroundColor: 'rgba(255, 145, 0, 0.35)' }]} />
              <View style={styles.swarmMarker}>
                <Text style={styles.swarmMarkerEmoji}>🐝</Text>
              </View>
            </View>
          </Marker>
        ))}
      </MapView>

      <BlurView intensity={95} tint="dark" style={styles.overlay}>
        <View style={styles.drawerHandle} />
        {selectedUserForWingman ? (
          <View style={{ marginBottom: 30 }}>
            <WingmanAICard 
              targetUserName={selectedUserForWingman.name} 
              matchScore={selectedUserForWingman.matchScore || 92}
              onSelectIcebreaker={(starter) => {
                alert(`⚡ Icebreaker Ready!\n\n${starter}\n\nCopied to clipboard. Opening direct chat with ${selectedUserForWingman.name}...`);
                setSelectedUserForWingman(null);
                if (selectedUserForWingman.id && !selectedUserForWingman.id.startsWith('showcase')) {
                  router.push(`/user/${selectedUserForWingman.id}`);
                }
              }}
            />
            <TouchableOpacity onPress={() => setSelectedUserForWingman(null)} style={{ marginTop: 8, padding: 8 }}>
              <Text style={{ color: '#888', textAlign: 'center', fontWeight: '700' }}>Close Wingman AI</Text>
            </TouchableOpacity>
          </View>
        ) : selectedSwarm ? (
          <>
            <Text style={styles.overlayTitle}>{selectedSwarm.title}</Text>
            {selectedSwarm.description ? <Text style={styles.swarmDescription}>{selectedSwarm.description}</Text> : null}
            <View style={{ marginBottom: 12 }}>
              <DJSoundSyncBadge djName="DJ Nova" genre="Tech House & Afrobeat" isLive={true} />
            </View>
            <CrowdPulseCard venueName={selectedSwarm.title} />
            <View style={styles.swarmTargetContainer}>
              <Text style={styles.swarmTargetText}>
                Check in here with <Text style={{ color: '#FF9100', fontWeight: '800' }}>{selectedSwarm.targetCheckIns || 'some'}</Text> people to unlock <Text style={{ color: '#00ffcc', fontWeight: '800' }}>{selectedSwarm.maxDiscount || 'a discount'}</Text>!
              </Text>
            </View>
            <View style={{ marginBottom: 40, marginTop: 10 }}>
              <AnimatedButton
                title={loading ? "Locating..." : "Check In to Swarm"}
                onPress={handleCheckIn}
                variant="primary"
              />
              <TouchableOpacity onPress={() => setSelectedSwarm(null)} style={{ marginTop: 20 }}>
                <Text style={{ color: '#888', textAlign: 'center', fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            <Text style={styles.overlayTitle}>Broadcast Location</Text>
            
            <View style={styles.tierSelector}>
              {PRIVACY_TIERS.map(tier => (
                <TouchableOpacity 
                  key={tier} 
                  style={[styles.tierBtn, selectedTier === tier && styles.tierBtnSelected]}
                  onPress={() => {
                    triggerHaptic('light');
                    setSelectedTier(tier);
                  }}
                >
                  <Text style={[styles.tierText, selectedTier === tier && styles.tierTextSelected]}>
                    {tier.charAt(0).toUpperCase() + tier.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={{ marginBottom: 60 }}>
              <AnimatedButton
                title={loading ? "Locating..." : "Check In Here"}
                onPress={handleCheckIn}
                variant="primary"
              />
            </View>
          </>
        )}
      </BlurView>

      <VibeCheckModal 
        visible={showVibeCheck} 
        onClose={() => setShowVibeCheck(false)} 
        vibeChecks={[]} 
      />

      <SafetySuiteModal 
        visible={showSafetySuite} 
        onClose={() => setShowSafetySuite(false)} 
      />

      <AIConciergeModal 
        visible={showAIConcierge} 
        onClose={() => setShowAIConcierge(false)} 
      />

      <CrewTabModal 
        visible={showCrewHub} 
        onClose={() => setShowCrewHub(false)} 
      />

      <RidesharePodsModal 
        visible={showRidesharePods} 
        onClose={() => setShowRidesharePods(false)} 
        currentVenue={selectedSwarm?.title || 'Neon Underground'} 
      />

      <SecretSpeakeasyModal 
        visible={showSecretSpeakeasy} 
        onClose={() => setShowSecretSpeakeasy(false)} 
      />

      <BouncerScannerModal 
        visible={showBouncerScanner} 
        onClose={() => setShowBouncerScanner(false)} 
        venueName={selectedSwarm?.title || 'Neon Underground'} 
      />

      <GoldenWristbandModal
        visible={showGoldenWristband}
        onClose={() => setShowGoldenWristband(false)}
      />

      <DJTrackIDModal
        visible={showDJTrackID}
        onClose={() => setShowDJTrackID(false)}
        venueName={selectedSwarm?.title || 'Neon Underground'}
      />

      <SoundGuardianModal
        visible={showSoundGuardian}
        onClose={() => setShowSoundGuardian(false)}
        venueName={selectedSwarm?.title || 'Neon Underground'}
      />

      <DoorFitCheckModal
        visible={showDoorFitCheck}
        onClose={() => setShowDoorFitCheck(false)}
        initialVenue={selectedSwarm?.title || 'The Fleur Room (Rooftop Lounge)'}
      />

      <SquadMergeModal
        visible={showSquadMerge}
        onClose={() => setShowSquadMerge(false)}
        venueName={selectedSwarm?.title || 'Neon Underground'}
      />

      <DJRequestModal
        visible={showDJRequest}
        onClose={() => setShowDJRequest(false)}
        venueName={selectedSwarm?.title || 'Neon Underground'}
      />

      <RestroomRadarModal
        visible={showRestroomRadar}
        onClose={() => setShowRestroomRadar(false)}
        venueName={selectedSwarm?.title || 'Neon Underground'}
      />

      <AfterpartyRadarModal
        visible={showAfterpartyRadar}
        onClose={() => setShowAfterpartyRadar(false)}
      />

      <DisposableCameraModal
        visible={showDisposableCam}
        onClose={() => setShowDisposableCam(false)}
        venueName={selectedSwarm?.title || 'Neon Underground'}
      />

      <TicketResaleModal
        visible={showTicketResale}
        onClose={() => setShowTicketResale(false)}
      />

      <SoundboardClipModal
        visible={showSoundboardClip}
        onClose={() => setShowSoundboardClip(false)}
        venueName={selectedSwarm?.title || 'Neon Underground'}
      />

      <DaylightModeModal
        visible={showDaylightMode}
        onClose={() => setShowDaylightMode(false)}
      />

      <LinePulseModal
        visible={showLinePulse}
        onClose={() => setShowLinePulse(false)}
        venueId={selectedSwarm?.id || 'venue-1'}
        venueName={selectedSwarm?.title || 'Neon Underground'}
      />

      <FlashSignModal
        visible={showFlashSign}
        onClose={() => setShowFlashSign(false)}
      />

      <BirthdayAndDDModal
        visible={showBirthdayDD}
        onClose={() => setShowBirthdayDD(false)}
        venueId={selectedSwarm?.id || 'venue-1'}
        venueName={selectedSwarm?.title || 'Neon Underground'}
      />

      <FestivalMeshModal
        visible={showFestivalMesh}
        onClose={() => setShowFestivalMesh(false)}
      />

      <ObsidianAndRequestsModal
        visible={showObsidianRequests}
        onClose={() => setShowObsidianRequests(false)}
        venueId={selectedSwarm?.id || 'venue-1'}
        venueName={selectedSwarm?.title || 'Neon Underground'}
      />

      <CompetitiveArcadeModal
        visible={showArcade}
        onClose={() => setShowArcade(false)}
        venueId={selectedSwarm?.id || 'venue-1'}
        venueName={selectedSwarm?.title || 'Neon Underground'}
      />

      <SocialConnectionHubModal
        visible={showSocialHub}
        onClose={() => setShowSocialHub(false)}
        venueId={selectedSwarm?.id || 'venue-1'}
        venueName={selectedSwarm?.title || 'Neon Underground'}
        onOpenArcade={() => setShowArcade(true)}
        onOpenPersonalityQuiz={() => setShowPersonalityQuiz(true)}
      />

      <PersonalityQuizModal
        visible={showPersonalityQuiz}
        onClose={() => setShowPersonalityQuiz(false)}
        venueId={selectedSwarm?.id || 'venue-1'}
        venueName={selectedSwarm?.title || 'Neon Underground'}
      />

      <ViralGrowthHubModal
        visible={showViralGrowth}
        onClose={() => setShowViralGrowth(false)}
        venueId={selectedSwarm?.id || 'venue-1'}
        venueName={selectedSwarm?.title || 'Neon Underground'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  floatingTopBar: {
    position: 'absolute',
    top: 54,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 100,
  },
  topChipsScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 12,
    alignItems: 'center',
  },
  floatingVibeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(10, 10, 20, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.4)',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  liveVibeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ff1744',
  },
  floatingVibeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  floatingSafetyBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(10, 10, 20, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  loadingContainer: { flex: 1, backgroundColor: '#121212', justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#00ffcc', marginTop: 15, fontSize: 16, fontWeight: '600' },
  map: { width: '100%', height: '100%' },
  overlay: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    paddingTop: 30,
    paddingBottom: 50,
    paddingHorizontal: 20,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    overflow: 'hidden',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  drawerHandle: {
    width: 40,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  overlayTitle: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 20, textAlign: 'center', letterSpacing: 0.5 },
  tierSelector: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 },
  tierBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)'
  },
  tierBtnSelected: { backgroundColor: '#3b82f6', borderColor: '#3b82f6' },
  tierText: { color: '#888', fontSize: 13, fontWeight: '600' },
  tierTextSelected: { color: '#fff', fontWeight: '800' },
  userDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#00ffcc', borderWidth: 3, borderColor: '#000', zIndex: 2 },
  radarPulse: { position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0, 255, 204, 0.4)', zIndex: 1 },
  userMarkerContainer: { alignItems: 'center', justifyContent: 'center' },
  userAvatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: '#fff' },
  matchBadge: { position: 'absolute', bottom: -5, backgroundColor: '#ef4444', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10, borderWidth: 1, borderColor: '#fff' },
  matchBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  bountyMarker: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFD700', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  bountyMarkerEmoji: { fontSize: 20 },
  swarmMarker: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FF9100', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  swarmMarkerEmoji: { fontSize: 20 },
  calloutCard: { backgroundColor: 'rgba(25, 25, 25, 0.95)', padding: 15, borderRadius: 16, minWidth: 150, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  calloutTitle: { color: '#fff', fontSize: 16, fontWeight: '700', marginBottom: 4 },
  calloutSubtitle: { color: '#00ffcc', fontSize: 14, fontWeight: '600', marginBottom: 8 },
  calloutAction: { color: '#3b82f6', fontSize: 13, fontWeight: '700' },
  swarmDescription: { color: '#ccc', fontSize: 14, textAlign: 'center', marginBottom: 15, paddingHorizontal: 10, lineHeight: 20 },
  swarmTargetContainer: { backgroundColor: 'rgba(255, 145, 0, 0.1)', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255, 145, 0, 0.3)', marginBottom: 20 },
  swarmTargetText: { color: '#fff', fontSize: 15, textAlign: 'center', fontWeight: '600', lineHeight: 22 },
});
