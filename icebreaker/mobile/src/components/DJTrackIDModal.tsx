import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { triggerHaptic } from '../utils/haptics';

interface DJTrackIDModalProps {
  visible: boolean;
  onClose: () => void;
  djName?: string;
  venueName?: string;
}

interface TrackHistoryItem {
  id: string;
  title: string;
  artist: string;
  time: string;
  bpm: number;
}

const PAST_TRACKS: TrackHistoryItem[] = [
  {
    id: 't1',
    title: 'Consciousness (Original Mix)',
    artist: 'Anyma & Chris Avantgarde',
    time: '11:42 PM',
    bpm: 126,
  },
  {
    id: 't2',
    title: 'Rhyme Dust (Extended Club Edit)',
    artist: 'MK & Dom Dolla',
    time: '11:31 PM',
    bpm: 128,
  },
  {
    id: 't3',
    title: 'Transmission (Joris Voorn Remix)',
    artist: 'Eelke Kleijn',
    time: '11:18 PM',
    bpm: 124,
  },
  {
    id: 't4',
    title: 'Laserbeam (Chris Lake VIP)',
    artist: 'Ray Volpe & Chris Lake',
    time: '11:05 PM',
    bpm: 127,
  },
];

export function DJTrackIDModal({
  visible,
  onClose,
  djName = 'DJ Nova',
  venueName = 'Neon Underground',
}: DJTrackIDModalProps) {
  const [upvotes, setUpvotes] = useState(148);
  const [hasVoted, setHasVoted] = useState(false);
  const [savedToSpotify, setSavedToSpotify] = useState(false);

  const handleUpvoteDrop = () => {
    if (hasVoted) return;
    triggerHaptic('success');
    setUpvotes((prev) => prev + 1);
    setHasVoted(true);
    Alert.alert(
      '🔥 Drop Upvoted!',
      'Your crowd reaction was transmitted to the DJ booth monitor in real time!'
    );
  };

  const handleSaveToSpotify = () => {
    triggerHaptic('success');
    setSavedToSpotify(true);
    Alert.alert(
      '🎵 Added to Spotify!',
      'Saved "Breathe (Eric Prydz Private Edit)" to your auto-generated playlist: "Tonight at Neon Underground".',
      [{ text: 'Open in Spotify', onPress: () => {} }]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <View style={styles.liveBadge}>
                <View style={styles.redDot} />
                <Text style={styles.liveBadgeText}>LIVE CDJ REKORDBOX SYNC</Text>
              </View>
              <Text style={styles.title}>Live DJ Track ID</Text>
              <Text style={styles.subtitle}>{djName} spinning live at {venueName}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Now Playing Hero Card */}
            <View style={styles.nowPlayingCard}>
              <View style={styles.nowPlayingTag}>
                <Ionicons name="musical-notes" size={12} color="#000" />
                <Text style={styles.nowPlayingTagText}>PLAYING RIGHT NOW</Text>
              </View>

              <Text style={styles.trackTitle}>Breathe (Eric Prydz Private Edit)</Text>
              <Text style={styles.trackArtist}>CamelPhat & Cristoph feat. Jem Cooke</Text>

              <View style={styles.metaRow}>
                <View style={styles.metaChip}>
                  <Text style={styles.metaLabel}>LABEL</Text>
                  <Text style={styles.metaValue}>Pryda Recordings</Text>
                </View>
                <View style={styles.metaChip}>
                  <Text style={styles.metaLabel}>TEMPO</Text>
                  <Text style={styles.metaValue}>126 BPM</Text>
                </View>
                <View style={styles.metaChip}>
                  <Text style={styles.metaLabel}>KEY</Text>
                  <Text style={styles.metaValue}>F# Minor</Text>
                </View>
              </View>

              {/* Crowd Reaction / Drop Upvote */}
              <TouchableOpacity
                style={[styles.dropVoteBtn, hasVoted && styles.dropVotedBtn]}
                onPress={handleUpvoteDrop}
              >
                <Text style={styles.dropVoteEmoji}>🔥</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.dropVoteTitle}>
                    {hasVoted ? 'YOU VOTED: INSANE DROP!' : 'VOTE: THIS DROP IS INSANE!'}
                  </Text>
                  <Text style={styles.dropVoteSub}>{upvotes} crowd votes on this track</Text>
                </View>
                <Ionicons
                  name={hasVoted ? 'checkmark-circle' : 'flame'}
                  size={20}
                  color={hasVoted ? '#22c55e' : '#ff9100'}
                />
              </TouchableOpacity>

              {/* 1-Tap Save to Spotify */}
              <TouchableOpacity
                style={[styles.spotifyBtn, savedToSpotify && styles.spotifySavedBtn]}
                onPress={handleSaveToSpotify}
              >
                <Ionicons
                  name={savedToSpotify ? 'checkmark' : 'logo-apple'}
                  size={18}
                  color={savedToSpotify ? '#000' : '#fff'}
                />
                <Text
                  style={[
                    styles.spotifyBtnText,
                    savedToSpotify && { color: '#000' },
                  ]}
                >
                  {savedToSpotify
                    ? 'Saved to "Tonight at Neon Underground"'
                    : 'Save Track to Spotify / Apple Music'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Set History */}
            <Text style={styles.sectionHeader}>EARLIER IN THE SET (TRACKLIST)</Text>
            <View style={styles.historyList}>
              {PAST_TRACKS.map((t) => (
                <View key={t.id} style={styles.historyRow}>
                  <Ionicons name="disc" size={20} color="#64748b" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.historyTitle}>{t.title}</Text>
                    <Text style={styles.historyArtist}>{t.artist}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.historyTime}>{t.time}</Text>
                    <Text style={styles.historyBpm}>{t.bpm} BPM</Text>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.tipDJBtn}
              onPress={() => {
                triggerHaptic('light');
                Alert.alert(
                  `🍸 Send a Drink to ${djName}`,
                  `Show love to ${djName} on the decks! Send a digital tequila shot straight to the DJ booth.`
                );
              }}
            >
              <Ionicons name="wine" size={16} color="#00ffcc" />
              <Text style={styles.tipDJText}>Send Drink to the DJ Booth</Text>
            </TouchableOpacity>
          </View>
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
  },
  modalContainer: {
    backgroundColor: '#0a0a14',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '90%',
    paddingBottom: 36,
    borderTopWidth: 1.5,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.4)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: '#ef4444',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  redDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ef4444',
  },
  liveBadgeText: {
    color: '#ef4444',
    fontSize: 10,
    fontWeight: '900',
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  content: {
    paddingHorizontal: 20,
  },
  nowPlayingCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 255, 204, 0.4)',
    padding: 18,
    marginTop: 16,
    marginBottom: 16,
  },
  nowPlayingTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00ffcc',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  nowPlayingTagText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '900',
  },
  trackTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 2,
  },
  trackArtist: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 14,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  metaChip: {
    flex: 1,
    backgroundColor: '#0f172a',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  metaLabel: {
    color: '#64748b',
    fontSize: 9,
    fontWeight: '800',
  },
  metaValue: {
    color: '#00ffcc',
    fontSize: 11,
    fontWeight: '800',
    marginTop: 2,
  },
  dropVoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e1b4b',
    borderWidth: 1,
    borderColor: 'rgba(255, 145, 0, 0.4)',
    borderRadius: 12,
    padding: 12,
    gap: 10,
    marginBottom: 10,
  },
  dropVotedBtn: {
    borderColor: '#22c55e',
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
  },
  dropVoteEmoji: {
    fontSize: 22,
  },
  dropVoteTitle: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
  dropVoteSub: {
    color: '#ff9100',
    fontSize: 11,
    marginTop: 1,
  },
  spotifyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  spotifySavedBtn: {
    backgroundColor: '#00ffcc',
    borderColor: '#00ffcc',
  },
  spotifyBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
  sectionHeader: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  historyList: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 20,
    gap: 12,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    paddingBottom: 8,
  },
  historyTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  historyArtist: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 1,
  },
  historyTime: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '700',
  },
  historyBpm: {
    color: '#64748b',
    fontSize: 10,
    marginTop: 2,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  tipDJBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#00ffcc',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  tipDJText: {
    color: '#00ffcc',
    fontSize: 13,
    fontWeight: '800',
  },
});
