import React, { useState } from 'react';
import { View, Text, StyleSheet, Switch, ScrollView, TouchableOpacity, ActivityIndicator, SafeAreaView, Share, Image, Modal, TextInput, Platform, Alert } from 'react-native';
import { SkeletonLoader } from '../../components/SkeletonLoader';
import { gql, useMutation, useQuery, useLazyQuery } from '@apollo/client';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { AnimatedButton } from '../../components/AnimatedButton';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { NightRecapModal } from '../../components/NightRecapModal';
import { SafetySuiteModal } from '../../components/SafetySuiteModal';
import { NightlifeWalletModal } from '../../components/NightlifeWalletModal';
import { MemoryCapsuleModal } from '../../components/MemoryCapsuleModal';
import { GoldenWristbandModal } from '../../components/GoldenWristbandModal';
import { LostAndFoundModal } from '../../components/LostAndFoundModal';
import { HangoverConciergeModal } from '../../components/HangoverConciergeModal';
import { DigitalCoatCheckModal } from '../../components/DigitalCoatCheckModal';
import { PromoterHubModal } from '../../components/PromoterHubModal';
import { NightOutLedgerModal } from '../../components/NightOutLedgerModal';
import { SocialConnectionHubModal } from '../../components/SocialConnectionHubModal';
import { PersonalityQuizModal } from '../../components/PersonalityQuizModal';
import { ViralGrowthHubModal } from '../../components/ViralGrowthHubModal';
import { auth, storage } from '../../utils/firebase';
import { signOut } from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import * as ImagePicker from 'expo-image-picker';
import { IAP_PRODUCTS, purchaseDigitalSubscription } from '../../services/iap';

const uploadPhotoToStorage = async (uri: string, userId: string): Promise<string> => {
  const response = await fetch(uri);
  const blob = await response.blob();
  const fileRef = ref(storage, `profiles/${userId}/${Date.now()}`);
  await uploadBytes(fileRef, blob);
  return getDownloadURL(fileRef);
};

const GET_ME = gql`
  query GetMeProfile {
    me {
      id
      name
      username
      bio
      profilePhotoUrl
      trustScore
      streakCount
      referralCode
      proStatus
      proExpiresAt
      privacy
      currentStreak
      isFirePremium
    }
  }
`;

const UPDATE_USER_DETAILS = gql`
  mutation UpdateUserDetails($name: String, $username: String, $bio: String, $profilePhotoUrl: String) {
    updateUserDetails(name: $name, username: $username, bio: $bio, profilePhotoUrl: $profilePhotoUrl) {
      id
      name
      username
      bio
      profilePhotoUrl
    }
  }
`;

const UPDATE_PROFILE = gql`
  mutation UpdateProfile($activeColors: [String!]!, $showOnColorMap: Boolean!) {
    updateOpennessProfile(activeColors: $activeColors, showOnColorMap: $showOnColorMap) {
      activeColors
      showOnColorMap
    }
  }
`;

const UPDATE_PRIVACY = gql`
  mutation UpdatePrivacy($isPrivate: Boolean!) {
    updatePrivacy(isPrivate: $isPrivate) {
      id
      privacy
    }
  }
`;

const DELETE_ACCOUNT = gql`
  mutation DeleteAccount {
    deleteAccount
  }
`;

const EXPORT_MY_DATA = gql`
  query ExportMyData {
    exportMyData
  }
`;

const VERIFY_IAP_RECEIPT = gql`
  mutation VerifyIAPReceipt($platform: String!, $productId: String!, $receiptToken: String!) {
    verifyIAPReceipt(platform: $platform, productId: $productId, receiptToken: $receiptToken)
  }
`;

const COLORS = [
  { id: 'GREEN', label: 'Networking', hex: '#00E676', icon: 'briefcase' },
  { id: 'RED', label: 'Do Not Disturb', hex: '#FF1744', icon: 'remove-circle' },
  { id: 'ELECTRIC_BLUE', label: 'Dating', hex: '#00D2FF', icon: 'heart' },
  { id: 'ORANGE', label: 'Looking for Co-founder', hex: '#FF9100', icon: 'people' },
  { id: 'YELLOW', label: 'Socializing', hex: '#FFD600', icon: 'cafe' },
  { id: 'PURPLE', label: 'Hiring', hex: '#D500F9', icon: 'megaphone' },
  { id: 'PINK', label: 'Looking for Job', hex: '#F50057', icon: 'search' },
  { id: 'DARK_BLUE', label: 'Selling', hex: '#2962FF', icon: 'pricetag' },
];

export default function ProfileScreen() {
  const router = useRouter();
  const [activeColors, setActiveColors] = useState<string[]>([]);
  const [showOnMap, setShowOnMap] = useState(true);
  
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [showNightRecap, setShowNightRecap] = useState(false);
  const [showSafetySuite, setShowSafetySuite] = useState(false);
  const [showNightlifeWallet, setShowNightlifeWallet] = useState(false);
  const [showMemoryCapsule, setShowMemoryCapsule] = useState(false);
  const [showGoldenWristband, setShowGoldenWristband] = useState(false);
  const [showLostAndFound, setShowLostAndFound] = useState(false);
  const [showHangoverConcierge, setShowHangoverConcierge] = useState(false);
  const [showDigitalCoatCheck, setShowDigitalCoatCheck] = useState(false);
  const [showPromoterHub, setShowPromoterHub] = useState(false);
  const [showNightOutLedger, setShowNightOutLedger] = useState(false);
  const [showSocialHub, setShowSocialHub] = useState(false);
  const [showPersonalityQuiz, setShowPersonalityQuiz] = useState(false);
  const [showViralGrowth, setShowViralGrowth] = useState(false);
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editPhotoUrl, setEditPhotoUrl] = useState('');

  const { data: meData, refetch, loading: meLoading } = useQuery(GET_ME, {
    onCompleted: (data) => {
      if (data?.me) {
        setEditName(data.me.name || '');
        setEditUsername(data.me.username || '');
        setEditBio(data.me.bio || '');
        setEditPhotoUrl(data.me.profilePhotoUrl || '');
        setActiveColors(data.me.opennessProfile?.activeColors || []);
        setShowOnMap(data.me.opennessProfile?.showOnColorMap ?? true);
      }
    }
  });
  
  const [updateUserDetails, { loading: savingDetails }] = useMutation(UPDATE_USER_DETAILS);
  const [updateProfile, { loading: savingColors }] = useMutation(UPDATE_PROFILE);
  const [updatePrivacy] = useMutation(UPDATE_PRIVACY);
  const [deleteAccountMutation] = useMutation(DELETE_ACCOUNT);
  const [verifyIAPReceiptMutation] = useMutation(VERIFY_IAP_RECEIPT);
  const [fetchExportMyData] = useLazyQuery(EXPORT_MY_DATA, { fetchPolicy: 'network-only' });

  const handleExportMyData = async () => {
    try {
      const res = await fetchExportMyData();
      const jsonExport = res.data?.exportMyData;
      if (jsonExport) {
        await Share.share({
          title: 'Icebreaker GDPR Data Export',
          message: jsonExport,
        });
      }
    } catch {
      Alert.alert('Export Failed', 'Unable to export your data right now.');
    }
  };

  const handleUpgradePro = async () => {
    try {
      const receipt = await purchaseDigitalSubscription(IAP_PRODUCTS.PRO_MONTHLY);
      if (receipt.success && receipt.receiptToken) {
        await verifyIAPReceiptMutation({
          variables: {
            platform: receipt.platform,
            productId: receipt.productId,
            receiptToken: receipt.receiptToken,
          },
        });
        await refetch();
        Alert.alert('Icebreaker Pro Active', 'Your StoreKit / Play Billing subscription is now active.');
      } else {
        Alert.alert('Subscription Store', 'Complete purchase via native App Store / Play Store.');
      }
    } catch {
      Alert.alert('Purchase Error', 'Could not verify in-app purchase at this time.');
    }
  };

  const handlePickImage = async () => {
    if (!auth.currentUser) return;
    const result = await ImagePicker.launchImageLibraryAsync({ 
      mediaTypes: ImagePicker.MediaTypeOptions.Images, 
      allowsEditing: true, 
      aspect: [1, 1], 
      quality: 0.8 
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      try {
        const uri = result.assets[0].uri;
        const downloadUrl = await uploadPhotoToStorage(uri, auth.currentUser.uid);
        setEditPhotoUrl(downloadUrl);
      } catch (err) {
        console.error('Failed to upload image:', err);
      }
    }
  };

  const toggleColor = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveColors(prev => 
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    );
  };

  const handleSaveColors = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateProfile({
      variables: {
        activeColors,
        showOnColorMap: showOnMap
      }
    });
  };

  const handleSaveDetails = async () => {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await updateUserDetails({
        variables: {
          name: editName,
          username: editUsername,
          bio: editBio,
          profilePhotoUrl: editPhotoUrl
        }
      });
      setIsEditModalVisible(false);
      refetch();
    } catch (e) {
      console.error(e);
    }
  };

  const handleShare = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const code = meData?.me?.referralCode || 'ICE';
      await Share.share({
        message: `🔥 Join my network on Icebreaker! Use my invite code [${code}] to get 7 days of Pro Status & unlock local venue discounts:\n\nhttps://sentaient.com/icebreaker?code=${code}`,
      });
    } catch (error: any) {
      console.error(error.message);
    }
  };

  const getTier = (score: number) => {
    if (score < 3.0) return { name: 'Warning', color: '#FF1744' };
    if (score < 4.0) return { name: 'Bronze', color: '#CD7F32' };
    if (score < 4.5) return { name: 'Silver', color: '#C0C0C0' };
    if (score < 4.8) return { name: 'Gold', color: '#FFD700' };
    return { name: 'Platinum', color: '#E5E4E2' };
  };

  const me = meData?.me;
  const tier = me ? getTier(me.trustScore) : null;
  const isPrivate = me?.privacy === 'private';

  const handlePrivacyToggle = async (val: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await updatePrivacy({ variables: { isPrivate: val } });
    refetch();
  };

  const handleSignOut = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await signOut(auth);
      router.replace('/(auth)/login');
    } catch (e) {
      console.error('Failed to sign out', e);
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete Account",
      "Are you sure you want to permanently delete your account? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            try {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              await deleteAccountMutation();
              await signOut(auth);
              router.replace('/(auth)/login');
            } catch (e) {
              Alert.alert("Error", "Failed to delete account.");
            }
          }
        }
      ]
    );
  };

  if (meLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.topHeader}>
          <SkeletonLoader width={100} height={20} />
          <SkeletonLoader width={28} height={28} />
        </View>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.profileInfoRow}>
            <View style={styles.avatarContainer}>
              <SkeletonLoader width={90} height={90} borderRadius={45} />
            </View>
            <View style={styles.statsContainer}>
              {[1,2,3].map(i => (
                <View key={i} style={styles.statBox}>
                  <SkeletonLoader width={30} height={20} style={{ marginBottom: 4 }} />
                  <SkeletonLoader width={50} height={12} />
                </View>
              ))}
            </View>
          </View>
          <View style={{ paddingHorizontal: 20, marginTop: 10 }}>
            <SkeletonLoader width={150} height={16} style={{ marginBottom: 8 }} />
            <SkeletonLoader width={200} height={12} style={{ marginBottom: 4 }} />
            <SkeletonLoader width={180} height={12} />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header */}
      <View style={styles.topHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={styles.headerUsername}>{me?.username || 'Profile'}</Text>
          {me?.isFirePremium && <Text style={{ marginLeft: 8, fontSize: 14, color: '#ff4500', fontWeight: 'bold' }}>🔥 FIRE</Text>}
          {me?.currentStreak > 0 && <Text style={{ marginLeft: 8, fontSize: 14, color: '#ff4500', fontWeight: 'bold' }}>🔥 {me.currentStreak}</Text>}
        </View>
        <TouchableOpacity style={styles.headerIcon}>
          <Ionicons name="menu-outline" size={28} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        {/* Profile Info Row (Insta-style) */}
        <View style={styles.profileInfoRow}>
          <View style={[styles.avatarContainer, me?.isFirePremium && {
            shadowColor: '#00ffcc',
            shadowOpacity: 1,
            shadowRadius: 10,
            elevation: 10,
            borderRadius: 45
          }]}>
            {me?.profilePhotoUrl ? (
              <Image source={{ uri: me.profilePhotoUrl }} style={[styles.avatar, me?.isFirePremium && { borderColor: '#00ffcc' }]} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder, me?.isFirePremium && { borderColor: '#00ffcc' }]}>
                <Ionicons name="person" size={40} color="#555" />
              </View>
            )}
          </View>
          
          <View style={styles.statsContainer}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{me?.streakCount || 0}</Text>
              <Text style={styles.statLabel}>Streak</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{me?.trustScore.toFixed(1) || '0.0'}</Text>
              <Text style={styles.statLabel}>Trust</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{me?.referralCount || 0}</Text>
              <Text style={styles.statLabel}>Invites</Text>
            </View>
          </View>
        </View>

        {/* Bio Section */}
        <View style={styles.bioSection}>
          <Text style={styles.bioName}>{me?.name || 'Your Name'}</Text>
          {me?.bio ? <Text style={styles.bioText}>{me.bio}</Text> : null}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsRow}>
          <AnimatedButton style={styles.actionButton} onPress={() => setIsEditModalVisible(true)} hapticType="light">
            <Text style={styles.actionButtonText}>Edit profile</Text>
          </AnimatedButton>
          <AnimatedButton style={styles.actionButton} onPress={handleShare} hapticType="light">
            <Text style={styles.actionButtonText}>Share profile</Text>
          </AnimatedButton>
        </View>

        {/* Elite Nightlife Hub Actions */}
        <View style={styles.eliteActionsRow}>
          <TouchableOpacity 
            style={styles.recapActionBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowNightRecap(true);
            }}
          >
            <Ionicons name="stats-chart" size={16} color="#00ffcc" />
            <Text style={styles.recapActionText}>Weekend Recap</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.safetyActionBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowSafetySuite(true);
            }}
          >
            <Ionicons name="shield-checkmark" size={16} color="#ff9100" />
            <Text style={styles.safetyActionText}>Safety Suite</Text>
          </TouchableOpacity>
        </View>

        {/* Nightlife Wallet & Sunday Memory Capsule */}
        <View style={[styles.eliteActionsRow, { marginTop: -10 }]}>
          <TouchableOpacity 
            style={[styles.recapActionBtn, { borderColor: 'rgba(255, 215, 0, 0.4)', backgroundColor: 'rgba(255, 215, 0, 0.08)' }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowNightlifeWallet(true);
            }}
          >
            <Ionicons name="wallet" size={16} color="#FFD700" />
            <Text style={[styles.recapActionText, { color: '#FFD700' }]}>Wallet ($42.50)</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.safetyActionBtn, { borderColor: 'rgba(168, 85, 247, 0.4)', backgroundColor: 'rgba(168, 85, 247, 0.08)' }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowMemoryCapsule(true);
            }}
          >
            <Ionicons name="camera" size={16} color="#a855f7" />
            <Text style={[styles.safetyActionText, { color: '#d8b4fe' }]}>Memory Capsule</Text>
          </TouchableOpacity>
        </View>

        {/* District Passes & Lost Item Claims */}
        <View style={[styles.eliteActionsRow, { marginTop: -10 }]}>
          <TouchableOpacity 
            style={[styles.recapActionBtn, { borderColor: 'rgba(255, 215, 0, 0.4)', backgroundColor: 'rgba(255, 215, 0, 0.08)' }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowGoldenWristband(true);
            }}
          >
            <Ionicons name="sparkles" size={16} color="#FFD700" />
            <Text style={[styles.recapActionText, { color: '#FFD700' }]}>Golden Wristband</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.safetyActionBtn, { borderColor: 'rgba(0, 255, 204, 0.4)', backgroundColor: 'rgba(0, 255, 204, 0.08)' }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowLostAndFound(true);
            }}
          >
            <Ionicons name="search" size={16} color="#00ffcc" />
            <Text style={[styles.safetyActionText, { color: '#00ffcc' }]}>Lost & Found</Text>
          </TouchableOpacity>
        </View>

        {/* Hangover Concierge & Coat Check */}
        <View style={[styles.eliteActionsRow, { marginTop: -10 }]}>
          <TouchableOpacity 
            style={[styles.recapActionBtn, { borderColor: 'rgba(255, 145, 0, 0.4)', backgroundColor: 'rgba(255, 145, 0, 0.08)' }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowHangoverConcierge(true);
            }}
          >
            <Ionicons name="sunny" size={16} color="#ff9100" />
            <Text style={[styles.recapActionText, { color: '#ff9100' }]}>Hangover Cure</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.safetyActionBtn, { borderColor: 'rgba(0, 255, 204, 0.4)', backgroundColor: 'rgba(0, 255, 204, 0.08)' }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowDigitalCoatCheck(true);
            }}
          >
            <Ionicons name="pricetag" size={16} color="#00ffcc" />
            <Text style={[styles.safetyActionText, { color: '#00ffcc' }]}>My Coat Ticket</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.eliteActionsRow, { marginTop: -10 }]}>
          <TouchableOpacity 
            style={[styles.recapActionBtn, { borderColor: 'rgba(251, 191, 36, 0.5)', backgroundColor: 'rgba(251, 191, 36, 0.08)' }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowPromoterHub(true);
            }}
          >
            <Ionicons name="trophy" size={16} color="#fbbf24" />
            <Text style={[styles.recapActionText, { color: '#fbbf24' }]}>Promoter Rev-Share (15%)</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.safetyActionBtn, { borderColor: 'rgba(0, 255, 204, 0.5)', backgroundColor: 'rgba(0, 255, 204, 0.08)' }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowNightOutLedger(true);
            }}
          >
            <Ionicons name="receipt" size={16} color="#00ffcc" />
            <Text style={[styles.safetyActionText, { color: '#00ffcc' }]}>Expense Ledger &amp; NFC</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.eliteActionsRow, { marginTop: -10 }]}>
          <TouchableOpacity
            style={[styles.recapActionBtn, { borderColor: 'rgba(0, 210, 255, 0.5)', backgroundColor: 'rgba(0, 210, 255, 0.08)' }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowSocialHub(true);
            }}
          >
            <Ionicons name="musical-notes" size={16} color="#00D2FF" />
            <Text style={[styles.recapActionText, { color: '#00D2FF' }]}>Taste DNA &amp; Vibe Survey</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.safetyActionBtn, { borderColor: 'rgba(56, 189, 248, 0.5)', backgroundColor: 'rgba(56, 189, 248, 0.08)' }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowPersonalityQuiz(true);
            }}
          >
            <Ionicons name="analytics" size={16} color="#38bdf8" />
            <Text style={[styles.safetyActionText, { color: '#38bdf8' }]}>Personality Blueprint</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.eliteActionsRow, { marginTop: -10 }]}>
          <TouchableOpacity
            style={[styles.recapActionBtn, { borderColor: 'rgba(251, 191, 36, 0.6)', backgroundColor: 'rgba(251, 191, 36, 0.1)' }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setShowViralGrowth(true);
            }}
          >
            <Ionicons name="rocket" size={16} color="#fbbf24" />
            <Text style={[styles.recapActionText, { color: '#fbbf24' }]}>Founding VIP Passes &amp; Referrals</Text>
          </TouchableOpacity>
        </View>

        {/* Tier & Gamification */}
        {me && (
          <BlurView intensity={20} tint="dark" style={styles.gamificationSection}>
            <View style={styles.gamificationHeader}>
              <View>
                <Text style={styles.gamificationTitle}>Trust Tier</Text>
                <Text style={[styles.tierName, { color: tier?.color }]}>{tier?.name}</Text>
              </View>
              <View style={styles.streakBadge}>
                <Text style={styles.streakIcon}>🔥</Text>
                <Text style={styles.streakCount}>{me.streakCount}</Text>
              </View>
            </View>

            <View style={styles.referralBox}>
              <Text style={styles.referralTitle}>Invite Friends, Get Pro</Text>
              <Text style={styles.referralDesc}>Share your code and you both get 7 days of Pro Status.</Text>
              <View style={styles.codeRow}>
                <Text style={styles.referralCode}>{me.referralCode}</Text>
                <TouchableOpacity style={styles.shareSmallButton} onPress={handleShare}>
                  <Text style={styles.shareSmallText}>Share</Text>
                </TouchableOpacity>
              </View>
              {me.proStatus && (
                <Text style={styles.proStatusText}>
                  ✨ PRO ACTIVE (Expires: {new Date(me.proExpiresAt).toLocaleDateString()})
                </Text>
              )}
            </View>
          </BlurView>
        )}

        {/* Creator & Business Tools */}
        {me && (
          <BlurView intensity={20} tint="dark" style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="briefcase" size={24} color="#FFD700" />
              <Text style={[styles.sectionTitle, { color: '#FFD700' }]}>Creator & Business Tools</Text>
            </View>
            
            <View style={styles.row}>
              <Text style={styles.label}>My Wallet</Text>
              <TouchableOpacity style={styles.shareSmallButton} onPress={() => router.push('/wallet')}>
                <Text style={styles.shareSmallText}>View</Text>
              </TouchableOpacity>
            </View>
            <View style={{ height: 20 }} />
            <View style={styles.row}>
              <Text style={styles.label}>Simulate Post (Auto-Tag)</Text>
              <TouchableOpacity style={styles.shareSmallButton} onPress={() => router.push('/create-post')}>
                <Text style={styles.shareSmallText}>Test AI</Text>
              </TouchableOpacity>
            </View>
            <View style={{ height: 20 }} />
            <View style={styles.row}>
              <Text style={styles.label}>Create a Bounty</Text>
              <TouchableOpacity style={styles.shareSmallButton} onPress={() => router.push('/business/create-bounty')}>
                <Text style={styles.shareSmallText}>Create</Text>
              </TouchableOpacity>
            </View>
            <View style={{ height: 20 }} />
            <View style={styles.row}>
              <Text style={styles.label}>Create Swarm Campaign</Text>
              <TouchableOpacity style={styles.shareSmallButton} onPress={() => router.push('/business/create-swarm')}>
                <Text style={styles.shareSmallText}>Create</Text>
              </TouchableOpacity>
            </View>
            <View style={{ height: 20 }} />
            <View style={styles.row}>
              <Text style={styles.label}>Manage Storefront</Text>
              <TouchableOpacity style={styles.shareSmallButton} onPress={() => router.push('/business/manage-storefront')}>
                <Text style={styles.shareSmallText}>Manage</Text>
              </TouchableOpacity>
            </View>
          </BlurView>
        )}

        {/* Settings & Privacy */}
        <BlurView intensity={20} tint="dark" style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="eye" size={24} color="#fff" />
            <Text style={styles.sectionTitle}>Visibility</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Private Account</Text>
            <Switch 
              value={isPrivate} 
              onValueChange={handlePrivacyToggle} 
              trackColor={{ false: '#333', true: '#FF1744' }}
              thumbColor={isPrivate ? '#fff' : '#f4f3f4'}
            />
          </View>
          <Text style={[styles.subtitle, {marginTop: 5, marginBottom: 15}]}>If private, users must request to follow you.</Text>
          
          <View style={styles.row}>
            <Text style={styles.label}>Show me on the Color Map</Text>
            <Switch 
              value={showOnMap} 
              onValueChange={(val) => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowOnMap(val);
              }} 
              trackColor={{ false: '#333', true: '#00D2FF' }}
              thumbColor={showOnMap ? '#fff' : '#f4f3f4'}
            />
          </View>
        </BlurView>

        {/* Account Management */}
        <BlurView intensity={20} tint="dark" style={[styles.section, { marginTop: 20 }]}>
          <TouchableOpacity style={styles.row} onPress={handleUpgradePro}>
            <Text style={[styles.label, { color: '#fbbf24', fontWeight: 'bold' }]}>Upgrade Pro (StoreKit / Play Billing)</Text>
            <Ionicons name="sparkles-outline" size={24} color="#fbbf24" />
          </TouchableOpacity>
          <View style={{ height: 20 }} />
          <TouchableOpacity style={styles.row} onPress={handleExportMyData}>
            <Text style={[styles.label, { color: '#00D2FF', fontWeight: 'bold' }]}>Download My Data (GDPR)</Text>
            <Ionicons name="download-outline" size={24} color="#00D2FF" />
          </TouchableOpacity>
          <View style={{ height: 20 }} />
          <TouchableOpacity style={styles.row} onPress={handleSignOut}>
            <Text style={[styles.label, { color: '#ff3b30', fontWeight: 'bold' }]}>Sign Out</Text>
            <Ionicons name="log-out-outline" size={24} color="#ff3b30" />
          </TouchableOpacity>
          <View style={{ height: 20 }} />
          <TouchableOpacity style={styles.row} onPress={handleDeleteAccount}>
            <Text style={[styles.label, { color: '#ff3b30', fontWeight: 'bold' }]}>Delete Account</Text>
            <Ionicons name="trash-outline" size={24} color="#ff3b30" />
          </TouchableOpacity>
        </BlurView>

        {/* Signals */}
        <View style={styles.sectionHeaderFlex}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="color-palette" size={24} color="#fff" />
            <Text style={styles.sectionTitle}>My Active Signals</Text>
          </View>
          <TouchableOpacity onPress={handleSaveColors} disabled={savingColors}>
            {savingColors ? <ActivityIndicator color="#00D2FF" size="small"/> : <Text style={styles.saveActionText}>Save</Text>}
          </TouchableOpacity>
        </View>
        <Text style={styles.subtitle}>Select the colors that represent what you are open to right now.</Text>
        
        <View style={styles.grid}>
          {COLORS.map(color => {
            const isActive = activeColors.includes(color.id);
            return (
              <TouchableOpacity 
                key={color.id} 
                style={[styles.colorButton, isActive && { backgroundColor: `${color.hex}20`, borderColor: color.hex }]}
                onPress={() => toggleColor(color.id)}
              >
                <View style={[styles.iconContainer, { backgroundColor: isActive ? color.hex : '#333' }]}>
                  <Ionicons name={color.icon as any} size={20} color={isActive ? '#fff' : '#888'} />
                </View>
                <Text style={[styles.colorLabel, isActive && { color: color.hex, fontWeight: 'bold' }]}>{color.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={isEditModalVisible} animationType="slide" presentationStyle="formSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setIsEditModalVisible(false)}>
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <TouchableOpacity onPress={handleSaveDetails} disabled={savingDetails}>
              {savingDetails ? <ActivityIndicator color="#00D2FF" size="small"/> : <Text style={styles.modalDoneText}>Done</Text>}
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalForm}>
            <View style={styles.modalAvatarSection}>
              {editPhotoUrl ? (
                <Image source={{ uri: editPhotoUrl }} style={styles.modalAvatar} />
              ) : (
                <View style={[styles.modalAvatar, styles.avatarPlaceholder]}>
                  <Ionicons name="person" size={40} color="#555" />
                </View>
              )}
              <TouchableOpacity onPress={handlePickImage} style={{ marginTop: 8 }}>
                <Text style={styles.modalEditPhotoText}>Change Profile Photo</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Name</Text>
              <TextInput 
                style={styles.input} 
                value={editName} 
                onChangeText={setEditName} 
                placeholder="Name" 
                placeholderTextColor="#666" 
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Username</Text>
              <TextInput 
                style={styles.input} 
                value={editUsername} 
                onChangeText={setEditUsername} 
                placeholder="Username" 
                placeholderTextColor="#666" 
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Bio</Text>
              <TextInput 
                style={[styles.input, { height: 80 }]} 
                value={editBio} 
                onChangeText={setEditBio} 
                placeholder="Bio" 
                placeholderTextColor="#666" 
                multiline
              />
            </View>

          </ScrollView>
        </View>
      </Modal>

      <NightRecapModal 
        visible={showNightRecap} 
        onClose={() => setShowNightRecap(false)}
        recapData={{
          userName: me?.name || 'Alex',
          venuesHit: 3,
          swarmsUnlocked: 2,
          moneySaved: 48,
          connectionsMade: 4,
          topVibe: 'Deep House & Rooftops 🔥',
          archetype: 'SWARM COMMANDER ⚡',
          inviteCode: me?.referralCode || 'ICEVIP',
        }}
      />

      <SafetySuiteModal 
        visible={showSafetySuite} 
        onClose={() => setShowSafetySuite(false)} 
      />

      <NightlifeWalletModal 
        visible={showNightlifeWallet} 
        onClose={() => setShowNightlifeWallet(false)} 
      />

      <MemoryCapsuleModal 
        visible={showMemoryCapsule} 
        onClose={() => setShowMemoryCapsule(false)} 
      />

      <GoldenWristbandModal
        visible={showGoldenWristband}
        onClose={() => setShowGoldenWristband(false)}
      />

      <PromoterHubModal
        visible={showPromoterHub}
        onClose={() => setShowPromoterHub(false)}
      />

      <NightOutLedgerModal
        visible={showNightOutLedger}
        onClose={() => setShowNightOutLedger(false)}
      />

      <LostAndFoundModal
        visible={showLostAndFound}
        onClose={() => setShowLostAndFound(false)}
      />

      <HangoverConciergeModal
        visible={showHangoverConcierge}
        onClose={() => setShowHangoverConcierge(false)}
      />

      <DigitalCoatCheckModal
        visible={showDigitalCoatCheck}
        onClose={() => setShowDigitalCoatCheck(false)}
      />

      <SocialConnectionHubModal
        visible={showSocialHub}
        onClose={() => setShowSocialHub(false)}
        onOpenPersonalityQuiz={() => setShowPersonalityQuiz(true)}
      />

      <PersonalityQuizModal
        visible={showPersonalityQuiz}
        onClose={() => setShowPersonalityQuiz(false)}
      />

      <ViralGrowthHubModal
        visible={showViralGrowth}
        onClose={() => setShowViralGrowth(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f13' },
  eliteActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  recapActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 255, 204, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.35)',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  recapActionText: {
    color: '#00ffcc',
    fontSize: 13,
    fontWeight: '800',
  },
  safetyActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 145, 0, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 145, 0, 0.35)',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  safetyActionText: {
    color: '#ff9100',
    fontSize: 13,
    fontWeight: '800',
  },
  topHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 15 },
  headerUsername: { fontSize: 24, fontWeight: '800', color: '#fff', letterSpacing: -0.5 },
  headerIcon: { padding: 5 },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 100 },
  
  profileInfoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  avatarContainer: { marginRight: 25 },
  avatar: { width: 85, height: 85, borderRadius: 45, borderWidth: 2, borderColor: '#333' },
  avatarPlaceholder: { backgroundColor: '#222', justifyContent: 'center', alignItems: 'center' },
  
  statsContainer: { flex: 1, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  statBox: { alignItems: 'center' },
  statNumber: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  statLabel: { fontSize: 13, color: '#aaa', marginTop: 2 },

  bioSection: { marginBottom: 20 },
  bioName: { fontSize: 16, fontWeight: 'bold', color: '#fff', marginBottom: 2 },
  bioText: { fontSize: 15, color: '#eee', lineHeight: 20 },

  actionsRow: { flexDirection: 'row', gap: 10, marginBottom: 25 },
  actionButton: { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  actionButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },

  gamificationSection: {
    backgroundColor: 'rgba(30, 30, 35, 0.6)', 
    borderRadius: 16, 
    padding: 20, 
    marginBottom: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.2)',
    overflow: 'hidden'
  },
  gamificationHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  gamificationTitle: { fontSize: 14, color: '#aaa', textTransform: 'uppercase', letterSpacing: 1 },
  tierName: { fontSize: 28, fontWeight: '900', marginTop: 4, marginBottom: 2 },
  streakBadge: { backgroundColor: 'rgba(255,69,0,0.2)', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 5 },
  streakIcon: { fontSize: 20 },
  streakCount: { fontSize: 20, fontWeight: 'bold', color: '#ff4500' },
  
  referralBox: { backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 12, padding: 15 },
  referralTitle: { fontSize: 16, fontWeight: 'bold', color: '#fff', marginBottom: 5 },
  referralDesc: { fontSize: 14, color: '#aaa', marginBottom: 15, lineHeight: 20 },
  codeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#000', borderRadius: 8, padding: 10 },
  referralCode: { fontSize: 18, fontWeight: 'bold', color: '#00E676', letterSpacing: 2 },
  shareSmallButton: { backgroundColor: '#2962FF', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 6 },
  shareSmallText: { color: '#fff', fontWeight: 'bold' },
  proStatusText: { color: '#FFD700', fontWeight: 'bold', marginTop: 15, fontSize: 13, textAlign: 'center' },

  section: { 
    backgroundColor: 'rgba(30, 30, 35, 0.6)', 
    borderRadius: 16, 
    padding: 20, 
    marginBottom: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    overflow: 'hidden'
  },
  sectionHeaderFlex: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, paddingHorizontal: 5 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, gap: 10 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },
  subtitle: { fontSize: 14, color: '#aaa', marginBottom: 25, paddingHorizontal: 5 },
  saveActionText: { color: '#00D2FF', fontWeight: 'bold', fontSize: 16 },
  
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 16, color: '#ddd' },
  
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  colorButton: { 
    width: '48%',
    backgroundColor: 'rgba(30, 30, 35, 0.6)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    alignItems: 'flex-start',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12
  },
  colorLabel: { fontSize: 15, color: '#aaa', fontWeight: '600' },

  modalContainer: { flex: 1, backgroundColor: '#111' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#222' },
  modalTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  modalCancelText: { color: '#fff', fontSize: 16 },
  modalDoneText: { color: '#00D2FF', fontSize: 16, fontWeight: 'bold' },
  modalForm: { padding: 20 },
  modalAvatarSection: { alignItems: 'center', marginBottom: 30 },
  modalAvatar: { width: 100, height: 100, borderRadius: 50, marginBottom: 15 },
  modalEditPhotoText: { color: '#00D2FF', fontSize: 15, fontWeight: 'bold' },
  inputGroup: { marginBottom: 20 },
  inputLabel: { color: '#888', marginBottom: 8, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1 },
  input: { backgroundColor: '#222', color: '#fff', padding: 15, borderRadius: 10, fontSize: 16 }
});
