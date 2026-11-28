import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { triggerHaptic } from '../utils/haptics';

interface WingmanAICardProps {
  targetUserName: string;
  matchScore?: number;
  sharedTags?: string[];
  onSelectIcebreaker?: (starter: string) => void;
}

export function WingmanAICard({
  targetUserName,
  matchScore = 92,
  sharedTags = ['House Music', 'Rooftop Lounges', 'Nightlife', 'Startups'],
  onSelectIcebreaker,
}: WingmanAICardProps) {
  const starters = [
    `"Hey ${targetUserName}! Wingman AI told me we both love ${sharedTags[0] || 'good music'} — are you catching the set tonight?"`,
    `"I saw you're into ${sharedTags[1] || 'good spots'}. Any hidden gem recommendations around here?"`,
    `"Quick vibe check: on a scale of 1-10, how packed is the patio right now?"`,
  ];

  const handleCopyStarter = (starter: string) => {
    triggerHaptic('success');
    if (onSelectIcebreaker) {
      onSelectIcebreaker(starter);
    } else {
      Alert.alert('⚡ Wingman Icebreaker Ready!', 'Starter copied. Send it in your direct chat to break the ice!');
    }
  };

  return (
    <BlurView intensity={70} tint="dark" style={styles.cardContainer}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.brandTitleRow}>
          <View style={styles.aiSparkleIcon}>
            <Ionicons name="sparkles" size={14} color="#00ffcc" />
          </View>
          <Text style={styles.titleText}>WINGMAN AI</Text>
        </View>
        <View style={styles.matchScoreBadge}>
          <Text style={styles.matchScoreText}>{matchScore}% Compatibility</Text>
        </View>
      </View>

      <Text style={styles.subtitleText}>
        Mutual vibes detected with <Text style={{ color: '#fff', fontWeight: '700' }}>{targetUserName}</Text>:
      </Text>

      {/* Shared Tags */}
      <View style={styles.tagsRow}>
        {sharedTags.map((tag, i) => (
          <View key={i} style={styles.tagPill}>
            <Text style={styles.tagText}>#{tag}</Text>
          </View>
        ))}
      </View>

      {/* Suggested Starters */}
      <Text style={styles.startersHeader}>TAP A CONVERSATION STARTER TO SEND:</Text>
      <View style={styles.startersList}>
        {starters.map((starter, i) => (
          <TouchableOpacity
            key={i}
            style={styles.starterButton}
            onPress={() => handleCopyStarter(starter)}
            activeOpacity={0.7}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={16} color="#00ffcc" style={{ marginTop: 2 }} />
            <Text style={styles.starterText}>{starter}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </BlurView>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.25)',
    marginVertical: 12,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aiSparkleIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 255, 204, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#00ffcc',
    letterSpacing: 1.5,
  },
  matchScoreBadge: {
    backgroundColor: 'rgba(255, 145, 0, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 145, 0, 0.4)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  matchScoreText: {
    color: '#ff9100',
    fontSize: 11,
    fontWeight: '800',
  },
  subtitleText: {
    color: '#94a3b8',
    fontSize: 13,
    marginBottom: 10,
    lineHeight: 18,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
  },
  tagPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  tagText: {
    color: '#e2e8f0',
    fontSize: 11,
    fontWeight: '600',
  },
  startersHeader: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
  },
  startersList: {
    gap: 8,
  },
  starterButton: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  starterText: {
    flex: 1,
    color: '#f8fafc',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
});
