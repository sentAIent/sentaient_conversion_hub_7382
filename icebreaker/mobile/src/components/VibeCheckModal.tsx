import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Dimensions,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as ImagePicker from 'expo-image-picker';
import { triggerHaptic } from '../utils/haptics';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface VibeCheckItem {
  id: string;
  venueName: string;
  mediaUrl: string;
  vibeTag: string; // e.g. "🔥 Packed & High Energy", "🌙 Chill Patio Vibes", "⚡ Peak Rush"
  lineStatus: string; // e.g. "No Line", "10-15 min wait", "Line around block"
  postedAt: string; // e.g. "6m ago"
  userAvatar?: string;
  userName?: string;
}

interface VibeCheckModalProps {
  visible: boolean;
  onClose: () => void;
  vibeChecks: VibeCheckItem[];
  initialIndex?: number;
  onPostNewVibe?: (newVibe: Partial<VibeCheckItem>) => void;
}

export function VibeCheckModal({
  visible,
  onClose,
  vibeChecks,
  initialIndex = 0,
  onPostNewVibe,
}: VibeCheckModalProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isPosting, setIsPosting] = useState(false);

  const activeVibes = vibeChecks.length > 0 ? vibeChecks : [
    {
      id: 'demo-vibe-1',
      venueName: 'The Electric Rooftop',
      mediaUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=1000',
      vibeTag: '🔥 Packed & High Energy',
      lineStatus: '5-10 min wait',
      postedAt: '8m ago',
      userName: 'Maya S.',
      userAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120',
    },
    {
      id: 'demo-vibe-2',
      venueName: 'The Electric Rooftop',
      mediaUrl: 'https://images.unsplash.com/photo-1574391884720-bbc3740c59d1?w=1000',
      vibeTag: '⚡ DJ Drop & Packed Patio',
      lineStatus: 'Moving fast',
      postedAt: '18m ago',
      userName: 'Jake T.',
      userAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120',
    },
  ];

  const currentItem = activeVibes[currentIndex] || activeVibes[0];

  useEffect(() => {
    setCurrentIndex(initialIndex);
    setProgress(0);
  }, [initialIndex, visible]);

  useEffect(() => {
    if (!visible || isPaused) return;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 1) {
          handleNext();
          return 0;
        }
        return prev + 0.02; // ~5 seconds per story
      });
    }, 100);

    return () => clearInterval(interval);
  }, [visible, isPaused, currentIndex, activeVibes.length]);

  const handleNext = () => {
    triggerHaptic('light');
    if (currentIndex < activeVibes.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    triggerHaptic('light');
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setProgress(0);
    } else {
      setProgress(0);
    }
  };

  const handleCameraCapture = async () => {
    try {
      setIsPaused(true);
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Needed', 'Camera access is required to capture a live vibe check.');
        setIsPaused(false);
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [9, 16],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        triggerHaptic('success');
        setIsPosting(true);

        setTimeout(() => {
          setIsPosting(false);
          setIsPaused(false);
          Alert.alert('🎉 Vibe Check Posted!', 'Your real-time vibe check is live on the map for the next 90 minutes. 25 Trust Points added!');
          if (onPostNewVibe) {
            onPostNewVibe({
              venueName: currentItem.venueName,
              mediaUrl: result.assets[0].uri,
              vibeTag: '🔥 Fresh Vibe Update',
              lineStatus: 'Checked in by user',
              postedAt: 'Just now',
            });
          }
        }, 1200);
      } else {
        setIsPaused(false);
      }
    } catch (e: any) {
      setIsPaused(false);
      Alert.alert('Error', e.message);
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Background media */}
        <Image source={{ uri: currentItem.mediaUrl }} style={styles.media} resizeMode="cover" />
        <View style={styles.overlayGradient} />

        {/* Progress bars header */}
        <View style={styles.progressRow}>
          {activeVibes.map((_, i) => (
            <View key={i} style={styles.progressBarBackground}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width:
                      i < currentIndex
                        ? '100%'
                        : i === currentIndex
                        ? `${progress * 100}%`
                        : '0%',
                  },
                ]}
              />
            </View>
          ))}
        </View>

        {/* Top bar venue info */}
        <View style={styles.topBar}>
          <View style={styles.venueInfo}>
            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE VIBE</Text>
            </View>
            <Text style={styles.venueNameText}>{currentItem.venueName}</Text>
            <Text style={styles.timeAgoText}>• {currentItem.postedAt}</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={26} color="#ffffff" />
          </TouchableOpacity>
        </View>

        {/* Tap areas for next / prev story */}
        <View style={styles.touchAreaContainer}>
          <TouchableOpacity
            style={styles.touchHalf}
            onPress={handlePrev}
            onPressIn={() => setIsPaused(true)}
            onPressOut={() => setIsPaused(false)}
            activeOpacity={1}
          />
          <TouchableOpacity
            style={styles.touchHalf}
            onPress={handleNext}
            onPressIn={() => setIsPaused(true)}
            onPressOut={() => setIsPaused(false)}
            activeOpacity={1}
          />
        </View>

        {/* Bottom card with status badges and quick action */}
        <BlurView intensity={80} tint="dark" style={styles.bottomCard}>
          <View style={styles.badgesRow}>
            <View style={styles.vibeBadge}>
              <Text style={styles.vibeBadgeText}>{currentItem.vibeTag}</Text>
            </View>
            <View style={styles.lineBadge}>
              <Ionicons name="people" size={14} color="#00ffcc" style={{ marginRight: 4 }} />
              <Text style={styles.lineBadgeText}>{currentItem.lineStatus}</Text>
            </View>
          </View>

          {currentItem.userName && (
            <View style={styles.userRow}>
              {currentItem.userAvatar ? (
                <Image source={{ uri: currentItem.userAvatar }} style={styles.userAvatar} />
              ) : null}
              <Text style={styles.userNameText}>Verified by {currentItem.userName}</Text>
            </View>
          )}

          {/* Action to post new vibe check */}
          <TouchableOpacity
            style={styles.postVibeButton}
            onPress={handleCameraCapture}
            disabled={isPosting}
          >
            {isPosting ? (
              <ActivityIndicator color="#000" />
            ) : (
              <>
                <Ionicons name="camera" size={18} color="#000" style={{ marginRight: 6 }} />
                <Text style={styles.postVibeButtonText}>Post a 5s Vibe Check</Text>
              </>
            )}
          </TouchableOpacity>
        </BlurView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'space-between',
  },
  media: {
    ...StyleSheet.absoluteFill,
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  overlayGradient: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  progressRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingTop: 54,
    gap: 4,
    zIndex: 20,
  },
  progressBarBackground: {
    flex: 1,
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#00ffcc',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    zIndex: 20,
  },
  venueInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ff1744',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fff',
  },
  liveText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  venueNameText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  timeAgoText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 13,
  },
  closeButton: {
    padding: 6,
  },
  touchAreaContainer: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    zIndex: 10,
    top: 100,
    bottom: 180,
  },
  touchHalf: {
    flex: 1,
  },
  bottomCard: {
    margin: 16,
    marginBottom: 36,
    padding: 18,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    zIndex: 20,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  vibeBadge: {
    backgroundColor: 'rgba(255, 145, 0, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(255, 145, 0, 0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  vibeBadgeText: {
    color: '#ff9100',
    fontSize: 13,
    fontWeight: '700',
  },
  lineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 255, 204, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.4)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  lineBadgeText: {
    color: '#00ffcc',
    fontSize: 13,
    fontWeight: '700',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 8,
  },
  userAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  userNameText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '600',
  },
  postVibeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    paddingVertical: 14,
    borderRadius: 14,
  },
  postVibeButtonText: {
    color: '#000',
    fontSize: 15,
    fontWeight: '800',
  },
});
