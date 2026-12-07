import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { gql, useMutation, useQuery } from '@apollo/client';
import { playSoundEffect } from '../utils/soundEffects';

export type SocialHubTab = 'taste_dna' | 'common_ground' | 'hot_takes' | 'bingo_trivia' | 'open_tables';

interface SocialConnectionHubModalProps {
  visible: boolean;
  onClose: () => void;
  venueId?: string;
  venueName?: string;
  onOpenArcade?: () => void;
  onOpenPersonalityQuiz?: () => void;
}

const GET_SOCIAL_HUB_DATA = gql`
  query GetSocialHubData($venueId: String!) {
    getVenuePerkConfig(venueId: $venueId) {
      bingoRowPerkText
      gameWinRewardPts
      gameWinPerkText
    }
    getMyTasteProfile {
      musicGenres
      tvMovies
      hobbies
      foodDrink
      tonightsMode
      twoTruthsLie
    }
    getSharedTasteMatches(venueId: $venueId) {
      userId
      name
      sharedTags
      sharedScore
      tonightsMode
      activeColor
    }
    getVenueMicroTables(venueId: $venueId) {
      id
      hostName
      topic
      category
      locationHint
      maxSeats
      membersCount
    }
    getVenuePolls(venueId: $venueId) {
      id
      question
      optionA
      optionB
      votesA
      votesB
    }
    getActiveCheers(venueId: $venueId) {
      id
      senderName
      sharedHook
      accepted
    }
  }
`;

const UPSERT_TASTE_PROFILE = gql`
  mutation UpsertTasteProfile(
    $musicGenres: [String!]!
    $tvMovies: [String!]!
    $hobbies: [String!]!
    $foodDrink: [String!]!
    $tonightsMode: String!
    $twoTruthsLie: String
  ) {
    upsertTasteProfile(
      musicGenres: $musicGenres
      tvMovies: $tvMovies
      hobbies: $hobbies
      foodDrink: $foodDrink
      tonightsMode: $tonightsMode
      twoTruthsLie: $twoTruthsLie
    ) {
      userId
      tonightsMode
    }
  }
`;

const SEND_CHEERS = gql`
  mutation SendSocialCheers($venueId: String!, $receiverId: String!, $sharedHook: String!) {
    sendCheers(venueId: $venueId, receiverId: $receiverId, sharedHook: $sharedHook) {
      id
      accepted
    }
  }
`;

const ACCEPT_CHEERS = gql`
  mutation AcceptSocialCheers($cheersId: String!) {
    acceptCheers(cheersId: $cheersId) {
      id
      accepted
    }
  }
`;

const CREATE_MICRO_TABLE = gql`
  mutation CreateVenueMicroTable($venueId: String!, $topic: String!, $category: String!, $locationHint: String!, $maxSeats: Int!) {
    createVenueMicroTable(venueId: $venueId, topic: $topic, category: $category, locationHint: $locationHint, maxSeats: $maxSeats) {
      id
      topic
    }
  }
`;

const JOIN_MICRO_TABLE = gql`
  mutation JoinVenueMicroTable($tableId: String!) {
    joinVenueMicroTable(tableId: $tableId) {
      id
      membersCount
    }
  }
`;

const VOTE_VENUE_POLL = gql`
  mutation VoteVenuePoll($pollId: String!, $choice: String!) {
    voteVenuePoll(pollId: $pollId, choice: $choice) {
      id
      votesA
      votesB
    }
  }
`;

const MUSIC_CHOICES = ['House', 'Hip-Hop', 'Indie Rock', 'R&B', 'Khruangbin', 'Afrobeat', '90s Throwbacks'];
const TV_MOVIE_CHOICES = ['A24', 'Sci-Fi', 'The Bear', 'Studio Ghibli', '90s Thrillers', 'Comedy Specials'];
const HOBBY_CHOICES = ['Trivia', 'Pickleball', 'Bouldering', 'Chess', 'Photography', 'Cooking', 'Board Games'];
const FOOD_CHOICES = ['Espresso Martini', 'Natural Wine', 'Tacos', 'Mocktails', 'Craft IPA', 'Spicy Marg'];

const TONIGHTS_MODES = [
  { id: 'VIBING_ONLY', label: 'Just vibing / music only' },
  { id: 'OPEN_TO_GAMES', label: 'Open to trivia or games' },
  { id: 'NEW_IN_TOWN', label: 'New in town — say hi' },
  { id: 'CREW_SEEKER', label: 'Looking for a fun crew' },
  { id: 'BAR_CHAT', label: 'Deep conversation at the bar' },
];

const HOT_TAKES = [
  { id: 'ht1', prompt: 'The Office US > The Office UK', agreeLabel: 'Agree 100%', fightLabel: 'Fight Me' },
  { id: 'ht2', prompt: 'Vinyl listening > Spotify algorithm', agreeLabel: 'Vinyl Forever', fightLabel: 'Streaming Wins' },
  { id: 'ht3', prompt: 'Espresso Martini beats Spicy Margarita', agreeLabel: 'Team Espresso', fightLabel: 'Team Marg' },
];

const BINGO_PROMPTS = [
  'Plays an instrument',
  'Visited Japan',
  'Rewatching The Bear',
  'First time here',
  'Loves Studio Ghibli',
  'Plays Chess / Checkers',
  'Ran a 10K this year',
  'Knows 3+ languages',
  'Makes killer tacos',
];

const TRIVIA_QUESTIONS = [
  { q: 'Which A24 film swept 7 Oscars in 2023?', choices: ['Everything Everywhere All at Once', 'Past Lives', 'Uncut Gems'], answerIdx: 0 },
  { q: 'Which Houston trio is famous for "Texas Sun" with Leon Bridges?', choices: ['Tame Impala', 'Khruangbin', 'Parcels'], answerIdx: 1 },
  { q: 'In European Roulette, what payout does hitting a single Straight number give?', choices: ['12:1', '36x', '18:1'], answerIdx: 1 },
];

export function SocialConnectionHubModal({
  visible,
  onClose,
  venueId = 'venue-1',
  venueName = 'Venue Hub',
  onOpenArcade,
  onOpenPersonalityQuiz,
}: SocialConnectionHubModalProps) {
  const [tab, setTab] = useState<SocialHubTab>('taste_dna');
  const [music, setMusic] = useState<string[]>(['House', 'Indie Rock']);
  const [tvMovies, setTvMovies] = useState<string[]>(['A24', 'Sci-Fi']);
  const [hobbies, setHobbies] = useState<string[]>(['Trivia', 'Chess']);
  const [foodDrink, setFoodDrink] = useState<string[]>(['Espresso Martini', 'Tacos']);
  const [tonightsMode, setTonightsMode] = useState('OPEN_TO_GAMES');
  const [twoTruths, setTwoTruths] = useState('');
  const [walkInBuddyOptIn, setWalkInBuddyOptIn] = useState(false);

  const [hotTakeVotes, setHotTakeVotes] = useState<Record<string, 'A' | 'B'>>({});
  const [bingoChecked, setBingoChecked] = useState<boolean[]>(Array(9).fill(false));
  const [triviaStep, setTriviaStep] = useState(0);
  const [triviaScore, setTriviaScore] = useState(0);

  const [newTopic, setNewTopic] = useState('');
  const [newLocationHint, setNewLocationHint] = useState('Patio Table');

  const { data, refetch } = useQuery(GET_SOCIAL_HUB_DATA, {
    variables: { venueId },
    skip: !visible,
  });
  const [saveTaste] = useMutation(UPSERT_TASTE_PROFILE);
  const [sendCheers] = useMutation(SEND_CHEERS);
  const [acceptCheers] = useMutation(ACCEPT_CHEERS);
  const [createTable] = useMutation(CREATE_MICRO_TABLE);
  const [joinTable] = useMutation(JOIN_MICRO_TABLE);
  const [votePoll] = useMutation(VOTE_VENUE_POLL);

  useEffect(() => {
    if (data?.getMyTasteProfile) {
      const p = data.getMyTasteProfile;
      if (p.musicGenres?.length) setMusic(p.musicGenres);
      if (p.tvMovies?.length) setTvMovies(p.tvMovies);
      if (p.hobbies?.length) setHobbies(p.hobbies);
      if (p.foodDrink?.length) setFoodDrink(p.foodDrink);
      if (p.tonightsMode) setTonightsMode(p.tonightsMode);
      if (p.twoTruthsLie) setTwoTruths(p.twoTruthsLie);
    }
  }, [data]);

  const toggleTag = (list: string[], setter: (v: string[]) => void, item: string) => {
    playSoundEffect('card_deal');
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const handleSaveTaste = async () => {
    playSoundEffect('wheel_win');
    try {
      await saveTaste({
        variables: {
          musicGenres: music,
          tvMovies,
          hobbies,
          foodDrink,
          tonightsMode,
          twoTruthsLie: twoTruths || null,
        },
      });
      await refetch();
    } catch {
      // Offline fallback
    }
    Alert.alert('Taste DNA Saved', 'Nearby guests will now see your shared music, movie, & hobby overlaps!');
  };

  const checkBingoRow = (grid: boolean[]) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6],
    ];
    return lines.some((l) => l.every((i) => grid[i]));
  };

  const hasBingoRow = checkBingoRow(bingoChecked);
  const bingoPerkText = data?.getVenuePerkConfig?.bingoRowPerkText || 'Free Shot or Mocktail When You Complete a Venue Bingo Row';

  const sampleMatches = data?.getSharedTasteMatches?.length
    ? data.getSharedTasteMatches
    : [
        { userId: 'peer-1', name: 'Elena V.', sharedTags: ['Khruangbin', 'A24', 'Chess'], sharedScore: 94, tonightsMode: 'OPEN_TO_GAMES', activeColor: 'YELLOW' },
        { userId: 'peer-2', name: 'Devon R.', sharedTags: ['House', 'Espresso Martini', 'Trivia'], sharedScore: 86, tonightsMode: 'CREW_SEEKER', activeColor: 'ELECTRIC_BLUE' },
      ];

  const sampleTables = data?.getVenueMicroTables?.length
    ? data.getVenueMicroTables
    : [
        { id: 'demo-t1', hostName: 'Sam', topic: 'Talking A24 movies & 90s sci-fi', category: 'MOVIES', locationHint: 'Patio Table #2', maxSeats: 5, membersCount: 2 },
        { id: 'demo-t2', hostName: 'Jordan', topic: 'Casual Chess & Trivia Warmup', category: 'GAMES', locationHint: 'Back Lounge Booth', maxSeats: 4, membersCount: 3 },
      ];

  const samplePolls = data?.getVenuePolls?.length
    ? data.getVenuePolls
    : [
        { id: 'demo-p1', question: 'Next DJ Set Genre at 11:30 PM?', optionA: 'Melodic House', optionB: '2000s Throwbacks', votesA: 34, votesB: 29 },
      ];

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.backdrop}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>{venueName.toUpperCase()} • ZERO-PRESSURE SOCIAL</Text>
              <Text style={styles.title}>Shared Taste, Bingo &amp; Tables</Text>
            </View>
            {onOpenPersonalityQuiz && (
              <TouchableOpacity
                style={[styles.arcadeShortcut, { backgroundColor: '#38bdf8' }]}
                onPress={() => {
                  onClose();
                  onOpenPersonalityQuiz();
                }}
              >
                <Ionicons name="analytics" size={14} color="#000" />
                <Text style={styles.arcadeShortcutText}>Quizzes</Text>
              </TouchableOpacity>
            )}
            {onOpenArcade && (
              <TouchableOpacity
                style={styles.arcadeShortcut}
                onPress={() => {
                  onClose();
                  onOpenArcade();
                }}
              >
                <Ionicons name="game-controller" size={14} color="#000" />
                <Text style={styles.arcadeShortcutText}>Arcade</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} accessibilityLabel="Close Social Hub">
              <Ionicons name="close" size={20} color="#fff" />
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 40, marginBottom: 10 }} contentContainerStyle={{ gap: 8 }}>
            {([
              { id: 'taste_dna', label: 'Taste DNA & Mode' },
              { id: 'common_ground', label: 'Common Ground' },
              { id: 'hot_takes', label: 'Hot-Takes & Polls' },
              { id: 'bingo_trivia', label: 'Bingo & Trivia' },
              { id: 'open_tables', label: 'Open-Seat Tables' },
            ] as { id: SocialHubTab; label: string }[]).map((t) => (
              <TouchableOpacity
                key={t.id}
                style={[styles.tabBtn, tab === t.id && styles.tabBtnActive]}
                onPress={() => {
                  playSoundEffect('card_deal');
                  setTab(t.id);
                }}
              >
                <Text style={[styles.tabBtnText, tab === t.id && { color: '#000' }]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
            {/* TAB 1: TASTE DNA & TONIGHT'S MODE */}
            {tab === 'taste_dna' && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionHeading}>60-Second Taste DNA Picker</Text>
                <Text style={styles.groupLabel}>MUSIC &amp; ARTISTS</Text>
                <View style={styles.chipWrap}>
                  {MUSIC_CHOICES.map((m) => (
                    <TouchableOpacity key={m} style={[styles.tagChip, music.includes(m) && styles.tagChipActive]} onPress={() => toggleTag(music, setMusic, m)}>
                      <Text style={[styles.tagText, music.includes(m) && { color: '#000' }]}>{m}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.groupLabel}>MOVIES &amp; TV</Text>
                <View style={styles.chipWrap}>
                  {TV_MOVIE_CHOICES.map((m) => (
                    <TouchableOpacity key={m} style={[styles.tagChip, tvMovies.includes(m) && styles.tagChipActive]} onPress={() => toggleTag(tvMovies, setTvMovies, m)}>
                      <Text style={[styles.tagText, tvMovies.includes(m) && { color: '#000' }]}>{m}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.groupLabel}>HOBBIES &amp; SPORTS</Text>
                <View style={styles.chipWrap}>
                  {HOBBY_CHOICES.map((m) => (
                    <TouchableOpacity key={m} style={[styles.tagChip, hobbies.includes(m) && styles.tagChipActive]} onPress={() => toggleTag(hobbies, setHobbies, m)}>
                      <Text style={[styles.tagText, hobbies.includes(m) && { color: '#000' }]}>{m}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.groupLabel}>FOOD &amp; DRINK</Text>
                <View style={styles.chipWrap}>
                  {FOOD_CHOICES.map((m) => (
                    <TouchableOpacity key={m} style={[styles.tagChip, foodDrink.includes(m) && styles.tagChipActive]} onPress={() => toggleTag(foodDrink, setFoodDrink, m)}>
                      <Text style={[styles.tagText, foodDrink.includes(m) && { color: '#000' }]}>{m}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.groupLabel}>TONIGHT&apos;S MODE (1-TAP BOUNDARY)</Text>
                {TONIGHTS_MODES.map((mode) => (
                  <TouchableOpacity
                    key={mode.id}
                    style={[styles.modeRow, tonightsMode === mode.id && styles.modeRowActive]}
                    onPress={() => setTonightsMode(mode.id)}
                  >
                    <Ionicons name={tonightsMode === mode.id ? 'radio-button-on' : 'radio-button-off'} size={16} color="#00ffcc" />
                    <Text style={styles.modeText}>{mode.label}</Text>
                  </TouchableOpacity>
                ))}

                <Text style={styles.groupLabel}>TWO TRUTHS &amp; A VIBE (OPTIONAL)</Text>
                <TextInput
                  style={styles.input}
                  value={twoTruths}
                  onChangeText={setTwoTruths}
                  placeholder="e.g. Ran a half-marathon | Saw Daft Punk | Hate cilantro"
                  placeholderTextColor="#64748b"
                />

                <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveTaste}>
                  <Text style={styles.primaryBtnText}>Save Taste DNA &amp; Sync Overlaps</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* TAB 2: COMMON GROUND & DOUBLE OPT-IN CHEERS */}
            {tab === 'common_ground' && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionHeading}>What You Have in Common Nearby</Text>
                {sampleMatches.map((peer: any) => (
                  <View key={peer.userId} style={styles.peerCard}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                      <Text style={styles.peerName}>{peer.name}</Text>
                      <Text style={styles.peerScore}>{peer.sharedScore}% Overlap</Text>
                    </View>
                    <Text style={styles.peerSub}>Shared: {(peer.sharedTags || []).join(' • ')}</Text>
                    <TouchableOpacity
                      style={styles.cheersBtn}
                      onPress={async () => {
                        playSoundEffect('taunt_pop');
                        try {
                          await sendCheers({
                            variables: { venueId, receiverId: peer.userId, sharedHook: `Also into ${peer.sharedTags?.[0] || 'tonight vibe'}` },
                          });
                        } catch {
                          // fallback
                        }
                        Alert.alert('Cheers Sent!', `Ephemeral 2-hr chat unlocks if ${peer.name} taps Cheers back.`);
                      }}
                    >
                      <Text style={styles.cheersBtnText}>🥂 Cheers ({peer.sharedTags?.[0] || 'Say Hi'})</Text>
                    </TouchableOpacity>
                  </View>
                ))}

                {data?.getActiveCheers?.length > 0 && (
                  <View style={{ marginTop: 12 }}>
                    <Text style={styles.groupLabel}>INCOMING CHEERS</Text>
                    {data.getActiveCheers.map((c: any) => (
                      <View key={c.id} style={styles.peerCard}>
                        <Text style={styles.peerName}>{c.senderName} toasted: &quot;{c.sharedHook}&quot;</Text>
                        <TouchableOpacity
                          style={styles.cheersBtn}
                          onPress={() => acceptCheers({ variables: { cheersId: c.id } })}
                        >
                          <Text style={styles.cheersBtnText}>{c.accepted ? 'Chat Unlocked (2hr)' : 'Tap Back to Unlock Chat'}</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* TAB 3: HOT-TAKES & LIVE POLLS */}
            {tab === 'hot_takes' && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionHeading}>Hot-Take Roulette (&quot;Agree / Fight Me&quot;)</Text>
                {HOT_TAKES.map((ht) => {
                  const picked = hotTakeVotes[ht.id];
                  return (
                    <View key={ht.id} style={styles.peerCard}>
                      <Text style={styles.peerName}>{ht.prompt}</Text>
                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                        <TouchableOpacity
                          style={[styles.voteBtn, picked === 'A' && styles.voteBtnActive]}
                          onPress={() => {
                            playSoundEffect('taunt_pop');
                            setHotTakeVotes((prev) => ({ ...prev, [ht.id]: 'A' }));
                          }}
                        >
                          <Text style={[styles.voteBtnText, picked === 'A' && { color: '#000' }]}>{ht.agreeLabel}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.voteBtn, picked === 'B' && styles.voteBtnActive]}
                          onPress={() => {
                            playSoundEffect('taunt_pop');
                            setHotTakeVotes((prev) => ({ ...prev, [ht.id]: 'B' }));
                          }}
                        >
                          <Text style={[styles.voteBtnText, picked === 'B' && { color: '#000' }]}>{ht.fightLabel}</Text>
                        </TouchableOpacity>
                      </View>
                      {picked && (
                        <Text style={styles.peerSub}>Room Split: 58% {ht.agreeLabel} • 42% {ht.fightLabel} — 4 rivals nearby!</Text>
                      )}
                    </View>
                  );
                })}

                <Text style={styles.groupLabel}>LIVE VENUE POLLS</Text>
                {samplePolls.map((p: any) => (
                  <View key={p.id} style={styles.peerCard}>
                    <Text style={styles.peerName}>{p.question}</Text>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                      <TouchableOpacity style={styles.voteBtn} onPress={() => votePoll({ variables: { pollId: p.id, choice: 'A' } }).catch(() => null)}>
                        <Text style={styles.voteBtnText}>{p.optionA} ({p.votesA})</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.voteBtn} onPress={() => votePoll({ variables: { pollId: p.id, choice: 'B' } }).catch(() => null)}>
                        <Text style={styles.voteBtnText}>{p.optionB} ({p.votesB})</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* TAB 4: BINGO & LIVE ROOM TRIVIA */}
            {tab === 'bingo_trivia' && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionHeading}>Co-Op Venue Social Bingo (3x3)</Text>
                <Text style={styles.peerSub}>Tap when you meet someone matching a prompt. Complete any row to unlock: {bingoPerkText}</Text>
                <View style={styles.bingoGrid}>
                  {BINGO_PROMPTS.map((label, idx) => (
                    <TouchableOpacity
                      key={label}
                      style={[styles.bingoCell, bingoChecked[idx] && styles.bingoCellChecked]}
                      onPress={() => {
                        playSoundEffect('wheel_tick');
                        const next = [...bingoChecked];
                        next[idx] = !next[idx];
                        setBingoChecked(next);
                        if (checkBingoRow(next)) playSoundEffect('victory_fanfare');
                      }}
                    >
                      <Text style={[styles.bingoText, bingoChecked[idx] && { color: '#000', fontWeight: '900' }]}>{label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {hasBingoRow && (
                  <View style={styles.perkUnlockBox}>
                    <Text style={styles.perkUnlockText}>🏆 BINGO ROW UNLOCKED: {bingoPerkText}</Text>
                  </View>
                )}

                <Text style={[styles.groupLabel, { marginTop: 14 }]}>LIVE ROOM MICRO-TRIVIA (SCORE: {triviaScore}/3)</Text>
                <View style={styles.peerCard}>
                  <Text style={styles.peerName}>{TRIVIA_QUESTIONS[triviaStep].q}</Text>
                  {TRIVIA_QUESTIONS[triviaStep].choices.map((ch, cIdx) => (
                    <TouchableOpacity
                      key={ch}
                      style={[styles.modeRow, { marginTop: 6 }]}
                      onPress={() => {
                        const correct = cIdx === TRIVIA_QUESTIONS[triviaStep].answerIdx;
                        if (correct) {
                          setTriviaScore((s) => s + 1);
                          playSoundEffect('wheel_win');
                        } else {
                          playSoundEffect('defeat_horn');
                        }
                        if (triviaStep < TRIVIA_QUESTIONS.length - 1) {
                          setTriviaStep((s) => s + 1);
                        } else {
                          Alert.alert('Trivia Complete!', `You scored ${triviaScore + (correct ? 1 : 0)}/3 with your table!`);
                          setTriviaStep(0);
                          setTriviaScore(0);
                        }
                      }}
                    >
                      <Text style={styles.modeText}>{ch}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* TAB 5: OPEN-SEAT TABLES & WALK-IN BUDDY */}
            {tab === 'open_tables' && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionHeading}>45-Minute Open-Seat Micro-Tables</Text>
                {sampleTables.map((t: any) => (
                  <View key={t.id} style={styles.peerCard}>
                    <Text style={styles.peerName}>{t.topic}</Text>
                    <Text style={styles.peerSub}>
                      Host: {t.hostName} • {t.locationHint} • {t.membersCount}/{t.maxSeats} seats filled
                    </Text>
                    <TouchableOpacity
                      style={styles.cheersBtn}
                      onPress={async () => {
                        playSoundEffect('wheel_win');
                        try {
                          await joinTable({ variables: { tableId: t.id } });
                        } catch {
                          // fallback
                        }
                        Alert.alert('Seat Claimed!', `See ${t.hostName} at ${t.locationHint}.`);
                      }}
                    >
                      <Text style={styles.cheersBtnText}>Take an Open Seat</Text>
                    </TouchableOpacity>
                  </View>
                ))}

                <Text style={styles.groupLabel}>HOST AN OPEN-SEAT TABLE</Text>
                <TextInput
                  style={styles.input}
                  value={newTopic}
                  onChangeText={setNewTopic}
                  placeholder="Topic (e.g. Board games or F1 race recap)"
                  placeholderTextColor="#64748b"
                />
                <TextInput
                  style={styles.input}
                  value={newLocationHint}
                  onChangeText={setNewLocationHint}
                  placeholder="Spot inside venue (e.g. Bar corner)"
                  placeholderTextColor="#64748b"
                />
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={async () => {
                    if (!newTopic.trim()) return;
                    playSoundEffect('wheel_win');
                    try {
                      await createTable({
                        variables: { venueId, topic: newTopic.trim(), category: 'HOBBY', locationHint: newLocationHint, maxSeats: 5 },
                      });
                      await refetch();
                    } catch {
                      // fallback
                    }
                    setNewTopic('');
                    Alert.alert('Micro-Table Live!', 'Up to 5 nearby guests with matching hobbies can join.');
                  }}
                >
                  <Text style={styles.primaryBtnText}>Drop Open-Seat Pin (45 mins)</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modeRow, { marginTop: 14 }, walkInBuddyOptIn && styles.modeRowActive]}
                  onPress={() => {
                    playSoundEffect('taunt_pop');
                    setWalkInBuddyOptIn((v) => !v);
                  }}
                >
                  <Ionicons name={walkInBuddyOptIn ? 'checkmark-circle' : 'walk'} size={18} color="#00ffcc" />
                  <Text style={styles.modeText}>
                    Solo Walk-In Buddy: {walkInBuddyOptIn ? 'Active — pairing at venue entrance' : 'Opt in to walk in together'}
                  </Text>
                </TouchableOpacity>

                <View style={[styles.perkUnlockBox, { marginTop: 12 }]}>
                  <Text style={styles.perkUnlockText}>
                    ☀️ Daylight Follow-Up: 5 guests from tonight share Trail Running &amp; Specialty Coffee interests for Sunday morning!
                  </Text>
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  container: {
    height: '90%',
    backgroundColor: '#0b0c12',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 255, 204, 0.25)',
  },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  eyebrow: { color: '#00ffcc', fontSize: 10, fontWeight: '900', letterSpacing: 1.3 },
  title: { color: '#fff', fontSize: 19, fontWeight: '900' },
  arcadeShortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#fbbf24',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    marginRight: 8,
  },
  arcadeShortcutText: { color: '#000', fontWeight: '900', fontSize: 11 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.07)' },
  tabBtnActive: { backgroundColor: '#00ffcc' },
  tabBtnText: { color: '#cbd5e1', fontSize: 12, fontWeight: '800' },
  sectionCard: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  sectionHeading: { color: '#fff', fontSize: 16, fontWeight: '900', marginBottom: 10 },
  groupLabel: { color: '#94a3b8', fontSize: 10, fontWeight: '900', letterSpacing: 1, marginTop: 10, marginBottom: 6 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  tagChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.08)' },
  tagChipActive: { backgroundColor: '#00ffcc' },
  tagText: { color: '#e2e8f0', fontSize: 12, fontWeight: '700' },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 6,
  },
  modeRowActive: { borderWidth: 1, borderColor: '#00ffcc', backgroundColor: 'rgba(0,255,204,0.1)' },
  modeText: { color: '#fff', fontSize: 12, fontWeight: '700', flex: 1 },
  input: {
    backgroundColor: '#05050a',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 13,
    marginBottom: 10,
  },
  primaryBtn: { backgroundColor: '#00ffcc', borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 6 },
  primaryBtnText: { color: '#000', fontSize: 13, fontWeight: '900' },
  peerCard: {
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  peerName: { color: '#fff', fontSize: 14, fontWeight: '800' },
  peerScore: { color: '#00ffcc', fontSize: 13, fontWeight: '900' },
  peerSub: { color: '#94a3b8', fontSize: 12, marginTop: 4 },
  cheersBtn: {
    marginTop: 8,
    backgroundColor: 'rgba(251, 191, 36, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.4)',
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  cheersBtnText: { color: '#fde68a', fontSize: 12, fontWeight: '800' },
  voteBtn: { flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 10, paddingVertical: 9, alignItems: 'center' },
  voteBtnActive: { backgroundColor: '#00ffcc' },
  voteBtnText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  bingoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  bingoCell: {
    width: '31.5%',
    minHeight: 68,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 10,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bingoCellChecked: { backgroundColor: '#00ffcc' },
  bingoText: { color: '#e2e8f0', fontSize: 11, fontWeight: '700', textAlign: 'center' },
  perkUnlockBox: {
    marginTop: 10,
    backgroundColor: 'rgba(0, 255, 204, 0.14)',
    borderWidth: 1,
    borderColor: '#00ffcc',
    borderRadius: 10,
    padding: 10,
  },
  perkUnlockText: { color: '#a7f3d0', fontSize: 12, fontWeight: '800' },
});
