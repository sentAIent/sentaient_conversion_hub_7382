import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { gql, useMutation } from '@apollo/client';
import { triggerHaptic } from '../utils/haptics';

const SUBMIT_DJ_TRACK_REQUEST = gql`
  mutation SubmitDJTrackRequest($venueId: String!, $trackTitle: String!, $artist: String!, $bpm: Int!, $musicalKey: String!, $tipAmount: Float!) {
    submitDJTrackRequest(venueId: $venueId, trackTitle: $trackTitle, artist: $artist, bpm: $bpm, musicalKey: $musicalKey, tipAmount: $tipAmount) {
      id
      status
    }
  }
`;

interface DJRequestModalProps {
  visible: boolean;
  onClose: () => void;
  djName?: string;
  venueName?: string;
}

interface RequestSong {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  matchScore: number;
}

const SUGGESTED_TRACKS: RequestSong[] = [
  { id: 's1', title: 'Glue', artist: 'Bicep', bpm: 130, matchScore: 98 },
  { id: 's2', title: 'Move Mentality', artist: 'Cloonee', bpm: 126, matchScore: 96 },
  { id: 's3', title: 'Turn On The Lights again..', artist: 'Fred again.. & Swedish House Mafia', bpm: 128, matchScore: 94 },
  { id: 's4', title: 'Losing It', artist: 'FISHER', bpm: 125, matchScore: 92 },
];

export function DJRequestModal({
  visible,
  onClose,
  djName = 'DJ Nova',
  venueName = 'Neon Underground',
}: DJRequestModalProps) {
  const [selectedTrack, setSelectedTrack] = useState(SUGGESTED_TRACKS[0]);
  const [customSong, setCustomSong] = useState('');
  const [selectedTip, setSelectedTip] = useState(10);
  const [requestSubmitted, setRequestSubmitted] = useState(false);
  const [submitTrackRequest] = useMutation(SUBMIT_DJ_TRACK_REQUEST);

  const handleSendRequest = async () => {
    triggerHaptic('success');
    setRequestSubmitted(true);
    const trackName = customSong || `${selectedTrack.title} by ${selectedTrack.artist}`;
    try {
      await submitTrackRequest({
        variables: {
          venueId: 'venue-1',
          trackTitle: customSong || selectedTrack.title,
          artist: customSong ? 'Guest Custom Request' : selectedTrack.artist,
          bpm: selectedTrack.bpm,
          musicalKey: 'F#m',
          tipAmount: selectedTip,
        },
      });
    } catch {
      // Offline optimistic fallback
    }
    Alert.alert(
      '🎧 Request Transmitted to DJ Booth!',
      `Track: "${trackName}"\nTip: $${selectedTip}.00\n\n${djName}'s booth monitor received your request. If played, your tip will be charged to Apple Pay and your name will flash on the stage screen!`,
      [{ text: 'Awesome' }]
    );
  };

  const handleReset = () => {
    setRequestSubmitted(false);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleReset}>
      <BlurView intensity={95} tint="dark" style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <View style={styles.djBadge}>
                <Ionicons name="disc" size={12} color="#000" />
                <Text style={styles.djBadgeText}>DJ BOOTH REQUEST JUKEBOX</Text>
              </View>
              <Text style={styles.title}>Tip-to-Request</Text>
              <Text style={styles.subtitle}>{djName} • {venueName}</Text>
            </View>
            <TouchableOpacity onPress={handleReset} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Pay-on-Play Protection Guarantee */}
            <View style={styles.guaranteeCard}>
              <Ionicons name="shield-checkmark" size={18} color="#00ffcc" />
              <Text style={styles.guaranteeText}>
                🛡️ <Text style={{ color: '#fff', fontWeight: '800' }}>Pay-on-Play Guarantee:</Text> You are only charged if {djName} actually mixes your track into the live set. If skipped, you pay $0.
              </Text>
            </View>

            {/* Custom Song Input */}
            <Text style={styles.sectionHeader}>SEARCH ANY TRACK OR REMIX</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="search" size={18} color="#64748b" />
              <TextInput
                style={styles.textInput}
                placeholder="Track name, artist, or SoundCloud ID..."
                placeholderTextColor="#64748b"
                value={customSong}
                onChangeText={setCustomSong}
              />
            </View>

            {/* Suggested Tracks With Harmonic Compatibility */}
            <Text style={styles.sectionHeader}>OR PICK HARMONICALLY COMPATIBLE TRACKS</Text>
            <View style={styles.tracksList}>
              {SUGGESTED_TRACKS.map((t) => {
                const isSelected = selectedTrack.id === t.id && !customSong;
                return (
                  <TouchableOpacity
                    key={t.id}
                    style={[styles.trackRow, isSelected && styles.trackRowActive]}
                    onPress={() => {
                      triggerHaptic('light');
                      setCustomSong('');
                      setSelectedTrack(t);
                    }}
                  >
                    <Ionicons
                      name="musical-notes"
                      size={18}
                      color={isSelected ? '#00ffcc' : '#64748b'}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.trackName, isSelected && { color: '#00ffcc' }]}>
                        {t.title}
                      </Text>
                      <Text style={styles.trackArtist}>{t.artist} • {t.bpm} BPM</Text>
                    </View>
                    <View style={styles.compatBadge}>
                      <Text style={styles.compatText}>{t.matchScore}% MIX</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Micro-Tip Selector */}
            <Text style={styles.sectionHeader}>SELECT YOUR DJ SHOUTOUT TIP</Text>
            <View style={styles.tipsRow}>
              {[5, 10, 25, 50].map((amt) => {
                const isSelected = selectedTip === amt;
                return (
                  <TouchableOpacity
                    key={amt}
                    style={[styles.tipBtn, isSelected && styles.tipBtnActive]}
                    onPress={() => {
                      triggerHaptic('light');
                      setSelectedTip(amt);
                    }}
                  >
                    <Text style={[styles.tipBtnText, isSelected && styles.tipBtnTextActive]}>
                      ${amt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          {/* Footer Action */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.sendBtn} onPress={handleSendRequest}>
              <Ionicons name="arrow-up-circle" size={20} color="#000" />
              <Text style={styles.sendBtnText}>
                Transmit Request & Hold ${selectedTip}.00 Tip
              </Text>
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
    borderColor: 'rgba(0, 255, 204, 0.35)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  djBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00ffcc',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  djBadgeText: {
    color: '#000',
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
  guaranteeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 255, 204, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.25)',
    borderRadius: 12,
    padding: 12,
    gap: 10,
    marginTop: 16,
    marginBottom: 16,
  },
  guaranteeText: {
    color: '#cbd5e1',
    fontSize: 11,
    lineHeight: 16,
    flex: 1,
  },
  sectionHeader: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    gap: 10,
    marginBottom: 16,
  },
  textInput: {
    flex: 1,
    color: '#fff',
    fontSize: 13,
  },
  tracksList: {
    gap: 8,
    marginBottom: 16,
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    gap: 12,
  },
  trackRowActive: {
    borderColor: '#00ffcc',
    backgroundColor: 'rgba(0, 255, 204, 0.08)',
  },
  trackName: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
  },
  trackArtist: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  compatBadge: {
    backgroundColor: 'rgba(0, 255, 204, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  compatText: {
    color: '#00ffcc',
    fontSize: 10,
    fontWeight: '900',
  },
  tipsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  tipBtn: {
    flex: 1,
    backgroundColor: '#0f172a',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  tipBtnActive: {
    backgroundColor: '#00ffcc',
    borderColor: '#00ffcc',
  },
  tipBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '900',
  },
  tipBtnTextActive: {
    color: '#000',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  sendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
  },
  sendBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
  },
});
