import React, { useRef, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Animated } from 'react-native';
import { playSoundEffect } from '../utils/soundEffects';

export const COMPETITIVE_TAUNTS = [
  { emoji: '🔥', caption: 'On Fire!' },
  { emoji: '💀', caption: 'KO!' },
  { emoji: '🎯', caption: 'Bullseye' },
  { emoji: '👑', caption: 'King of the Room' },
  { emoji: '🎲', caption: 'High Roller' },
  { emoji: '😈', caption: 'Run It Back!' },
  { emoji: '🥂', caption: 'Cheers!' },
  { emoji: '💥', caption: 'Boom!' },
  { emoji: '🃏', caption: 'Bluff Called' },
  { emoji: '👏', caption: 'GG!' },
] as const;

interface EmojiTauntBarProps {
  onTaunt?: (emoji: string, caption: string) => void;
}

export function EmojiTauntBar({ onTaunt }: EmojiTauntBarProps) {
  const [burstEmoji, setBurstEmoji] = useState<string | null>(null);
  const floatY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const triggerTaunt = (emoji: string, caption: string) => {
    playSoundEffect('taunt_pop');
    setBurstEmoji(`${emoji} ${caption}`);
    floatY.setValue(0);
    opacity.setValue(1);
    Animated.parallel([
      Animated.timing(floatY, { toValue: -36, duration: 750, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0, duration: 750, useNativeDriver: true }),
    ]).start(() => setBurstEmoji(null));
    onTaunt?.(emoji, caption);
  };

  return (
    <View style={styles.container}>
      {burstEmoji && (
        <Animated.View
          pointerEvents="none"
          style={[styles.burstPill, { transform: [{ translateY: floatY }], opacity }]}
        >
          <Text style={styles.burstText}>{burstEmoji}</Text>
        </Animated.View>
      )}
      <Text style={styles.label}>DRAMATIC TAUNTS &amp; RIVALRY REACTIONS</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollRow}>
        {COMPETITIVE_TAUNTS.map((item) => (
          <TouchableOpacity
            key={item.emoji}
            style={styles.tauntBtn}
            onPress={() => triggerTaunt(item.emoji, item.caption)}
            accessibilityLabel={`${item.caption} taunt`}
          >
            <Text style={styles.emoji}>{item.emoji}</Text>
            <Text style={styles.caption}>{item.caption}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    paddingTop: 10,
    paddingBottom: 6,
    position: 'relative',
  },
  burstPill: {
    position: 'absolute',
    top: -18,
    alignSelf: 'center',
    zIndex: 20,
    backgroundColor: 'rgba(255, 145, 0, 0.92)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
  },
  burstText: {
    color: '#000',
    fontWeight: '900',
    fontSize: 13,
  },
  label: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 8,
  },
  scrollRow: {
    gap: 8,
    paddingRight: 12,
  },
  tauntBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 18,
  },
  emoji: {
    fontSize: 16,
  },
  caption: {
    color: '#e2e8f0',
    fontSize: 11,
    fontWeight: '700',
  },
});
