import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { triggerHaptic } from '../utils/haptics';

interface DJSoundSyncBadgeProps {
  djName?: string;
  genreTag?: string;
  genre?: string;
  bpm?: number;
  isLive?: boolean;
}

export function DJSoundSyncBadge({
  djName = 'DJ Marcus',
  genreTag,
  genre,
  bpm = 126,
  isLive = true,
}: DJSoundSyncBadgeProps) {
  const activeGenre = genre || genreTag || 'Tech House & Afrobeats 🔥';
  const [isPlaying, setIsPlaying] = useState(false);

  // Equalizer bar heights
  const bar1 = useSharedValue(6);
  const bar2 = useSharedValue(14);
  const bar3 = useSharedValue(8);
  const bar4 = useSharedValue(12);

  useEffect(() => {
    bar1.value = withRepeat(withTiming(16, { duration: 400, easing: Easing.inOut(Easing.ease) }), -1, true);
    bar2.value = withRepeat(withTiming(6, { duration: 320, easing: Easing.inOut(Easing.ease) }), -1, true);
    bar3.value = withRepeat(withTiming(18, { duration: 450, easing: Easing.inOut(Easing.ease) }), -1, true);
    bar4.value = withRepeat(withTiming(8, { duration: 380, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, []);

  const b1Style = useAnimatedStyle(() => ({ height: bar1.value }));
  const b2Style = useAnimatedStyle(() => ({ height: bar2.value }));
  const b3Style = useAnimatedStyle(() => ({ height: bar3.value }));
  const b4Style = useAnimatedStyle(() => ({ height: bar4.value }));

  const toggleAudioPreview = () => {
    triggerHaptic('light');
    const newState = !isPlaying;
    setIsPlaying(newState);
    if (newState) {
      Alert.alert('🎵 Live Audio Stream Active', `Playing 15s live sound preview from ${djName}'s set (${bpm} BPM).`);
    }
  };

  return (
    <View style={styles.badgeContainer}>
      {/* Animated Equalizer Waveform */}
      <View style={styles.equalizer}>
        <Animated.View style={[styles.bar, b1Style]} />
        <Animated.View style={[styles.bar, b2Style]} />
        <Animated.View style={[styles.bar, b3Style]} />
        <Animated.View style={[styles.bar, b4Style]} />
      </View>

      {/* Info */}
      <View style={styles.infoCol}>
        <Text style={styles.djLabel}>LIVE DJ SOUND SYNC • {bpm} BPM</Text>
        <Text style={styles.djNameText}>{djName}</Text>
        <Text style={styles.genreText}>{activeGenre}</Text>
      </View>

      {/* Play/Pause Button */}
      <TouchableOpacity style={styles.playButton} onPress={toggleAudioPreview}>
        <Ionicons name={isPlaying ? 'pause' : 'volume-high'} size={16} color="#000" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(10, 10, 22, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.3)',
    borderRadius: 14,
    padding: 10,
    gap: 10,
    marginVertical: 8,
  },
  equalizer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 20,
    width: 22,
    gap: 3,
  },
  bar: {
    width: 3,
    backgroundColor: '#00ffcc',
    borderRadius: 2,
  },
  infoCol: {
    flex: 1,
  },
  djLabel: {
    color: '#00ffcc',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  djNameText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
  },
  genreText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
  playButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#00ffcc',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
