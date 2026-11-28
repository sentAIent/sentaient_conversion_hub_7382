import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { gql, useMutation } from '@apollo/client';
import { triggerHaptic } from '../utils/haptics';

const MATCH_SQUADS = gql`
  mutation MatchSquads($mySquadId: String!, $targetSquadId: String!) {
    matchSquads(mySquadId: $mySquadId, targetSquadId: $targetSquadId) {
      id
      rendezvousPin
      voucherCode
      status
    }
  }
`;

interface SquadMergeModalProps {
  visible: boolean;
  onClose: () => void;
  venueName?: string;
}

interface SquadProfile {
  id: string;
  name: string;
  size: number;
  members: string;
  vibeTags: string[];
  bio: string;
  matchScore: number;
  imageUrl: string;
}

const SQUADS: SquadProfile[] = [
  {
    id: 'sq-1',
    name: 'The West Coast Crew (3 guys)',
    size: 3,
    members: 'Liam, Marcus & Dave',
    vibeTags: ['#TechFounders', '#HouseHeads', '#TequilaShots'],
    bio: 'Visiting from SF for the weekend. Looking to merge with a fun squad to split a VIP booth and dance!',
    matchScore: 94,
    imageUrl: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=500',
  },
  {
    id: 'sq-2',
    name: 'SoHo Design Trio (3 girls)',
    size: 3,
    members: 'Sophia, Chloe & Maya',
    vibeTags: ['#FashionDesigners', '#MezcalLovers', '#DeepTechno'],
    bio: 'Celebrating a runway launch. Up for drinks on the patio and exploring after-hours sets together.',
    matchScore: 91,
    imageUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=500',
  },
];

export function SquadMergeModal({
  visible,
  onClose,
  venueName = 'Neon Underground',
}: SquadMergeModalProps) {
  const [openToMerge, setOpenToMerge] = useState(true);
  const [mergedSquadId, setMergedSquadId] = useState<string | null>(null);
  const [matchSquads] = useMutation(MATCH_SQUADS);

  const handleMerge = async (squad: SquadProfile) => {
    triggerHaptic('success');
    setMergedSquadId(squad.id);
    try {
      await matchSquads({ variables: { mySquadId: 'sq-1', targetSquadId: squad.id } });
    } catch {
      // Offline optimistic fallback
    }
    Alert.alert(
      '🎉 SQUADS MERGED!',
      `You merged with ${squad.name}!\n\nRendezvous Pin: Left Patio Firepit.\nPerk Unlocked: 2-for-1 Reposado Tequila Shots at Patio Bar. Head over to say cheers!`,
      [{ text: 'Open Rendezvous Pin' }]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <View style={styles.squadBadge}>
                <Ionicons name="people" size={12} color="#000" />
                <Text style={styles.squadBadgeText}>CREW-TO-CREW MATCHMAKING</Text>
              </View>
              <Text style={styles.title}>Squad Merge</Text>
              <Text style={styles.subtitle}>{venueName} • Organic Group Socializing</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Toggle Status Card */}
            <View style={styles.statusCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.statusTitle}>Open to Merge Squads Tonight</Text>
                <Text style={styles.statusDesc}>Allows compatible squads in {venueName} to invite your crew.</Text>
              </View>
              <Switch
                value={openToMerge}
                onValueChange={(val) => {
                  triggerHaptic('light');
                  setOpenToMerge(val);
                }}
                trackColor={{ false: '#334155', true: '#00ffcc' }}
                thumbColor="#fff"
              />
            </View>

            {/* Compatible Squads List */}
            <Text style={styles.sectionHeader}>COMPATIBLE SQUADS IN VENUE ({SQUADS.length})</Text>
            <View style={styles.squadList}>
              {SQUADS.map((squad) => {
                const isMerged = mergedSquadId === squad.id;
                return (
                  <View key={squad.id} style={styles.squadCard}>
                    <View style={styles.squadImageWrapper}>
                      <Image source={{ uri: squad.imageUrl }} style={styles.squadImage} />
                      <View style={styles.matchScoreBadge}>
                        <Text style={styles.matchScoreText}>{squad.matchScore}% MATCH</Text>
                      </View>
                    </View>

                    <View style={styles.squadDetails}>
                      <Text style={styles.squadName}>{squad.name}</Text>
                      <Text style={styles.squadMembers}>Members: {squad.members}</Text>
                      <Text style={styles.squadBio}>{squad.bio}</Text>

                      <View style={styles.tagsRow}>
                        {squad.vibeTags.map((tag) => (
                          <View key={tag} style={styles.tag}>
                            <Text style={styles.tagText}>{tag}</Text>
                          </View>
                        ))}
                      </View>

                      <TouchableOpacity
                        style={[styles.mergeBtn, isMerged && styles.mergedBtn]}
                        onPress={() => handleMerge(squad)}
                        disabled={isMerged}
                      >
                        <Ionicons
                          name={isMerged ? 'checkmark-circle' : 'flame'}
                          size={16}
                          color={isMerged ? '#000' : '#000'}
                        />
                        <Text style={styles.mergeBtnText}>
                          {isMerged ? 'Merged! Rendezvous at Patio Firepit' : 'Request to Merge Squads'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.closeFooterBtn} onPress={onClose}>
              <Text style={styles.closeFooterBtnText}>Close Squad Merge</Text>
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
  squadBadge: {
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
  squadBadgeText: {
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
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 255, 204, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.25)',
    borderRadius: 14,
    padding: 14,
    marginTop: 16,
    marginBottom: 16,
  },
  statusTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
  },
  statusDesc: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  sectionHeader: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  squadList: {
    gap: 16,
    marginBottom: 20,
  },
  squadCard: {
    backgroundColor: '#0f172a',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  squadImageWrapper: {
    width: '100%',
    height: 140,
    position: 'relative',
  },
  squadImage: {
    width: '100%',
    height: '100%',
  },
  matchScoreBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#00ffcc',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  matchScoreText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '900',
  },
  squadDetails: {
    padding: 14,
  },
  squadName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 2,
  },
  squadMembers: {
    color: '#64748b',
    fontSize: 11,
    marginBottom: 6,
  },
  squadBio: {
    color: '#cbd5e1',
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 10,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  tag: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  tagText: {
    color: '#00ffcc',
    fontSize: 10,
    fontWeight: '700',
  },
  mergeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  mergedBtn: {
    backgroundColor: '#22c55e',
  },
  mergeBtnText: {
    color: '#000',
    fontSize: 13,
    fontWeight: '900',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  closeFooterBtn: {
    backgroundColor: '#1e293b',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  closeFooterBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
});
