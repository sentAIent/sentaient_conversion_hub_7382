import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Share,
} from 'react-native';
import { CREATE_VIRAL_INVITE_LINK } from './ViralGrowthHubModal';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { gql, useMutation, useQuery } from '@apollo/client';
import {
  PERSONALITY_CATEGORIES,
  TRAIT_KEYS,
  TRAIT_LABELS,
  PersonalityCategoryId,
  evaluatePersonalityAnswers,
} from '../utils/personalityEngine';
import { playSoundEffect } from '../utils/soundEffects';

export type PersonalityHubTab = 'bursts' | 'blueprint' | 'matches';
export type MatchRelationshipFilter = 'BUSINESS' | 'FRIENDSHIP' | 'DATING' | 'RELATIONSHIP';

interface PersonalityQuizModalProps {
  visible: boolean;
  onClose: () => void;
  venueId?: string;
  venueName?: string;
  initialTab?: PersonalityHubTab;
}

const GET_MY_PERSONALITY = gql`
  query GetMyPersonalityProfile {
    getMyPersonalityProfile {
      userId
      answersJson
      completedCategories
      answeredCount
      totalQuestions
      completionPct
      confidenceTier
      archetype
      archetypeTagline
      traitScoresJson
    }
  }
`;

const GET_PERSONALITY_MATCHES = gql`
  query GetPersonalityMatches($venueId: String!, $relationshipType: String!) {
    getPersonalityMatches(venueId: $venueId, relationshipType: $relationshipType) {
      userId
      name
      archetype
      completionPct
      datingScore
      friendshipScore
      businessScore
      relationshipScore
      activeCategoryScore
      bestFitCategory
      synergyHighlights
    }
  }
`;

const SUBMIT_PERSONALITY_BURST = gql`
  mutation SubmitPersonalityQuizBurst($categoryId: String!, $answersJson: String!) {
    submitPersonalityQuizBurst(categoryId: $categoryId, answersJson: $answersJson) {
      userId
      answersJson
      completedCategories
      answeredCount
      totalQuestions
      completionPct
      confidenceTier
      archetype
      archetypeTagline
      traitScoresJson
    }
  }
`;

const SEND_CHEERS = gql`
  mutation SendPersonalityMatchCheers($venueId: String!, $receiverId: String!, $sharedHook: String!) {
    sendCheers(venueId: $venueId, receiverId: $receiverId, sharedHook: $sharedHook) {
      id
    }
  }
`;

const LIKERT_OPTIONS = [
  { val: 1, label: 'Strongly Disagree' },
  { val: 2, label: 'Disagree' },
  { val: 3, label: 'Neutral' },
  { val: 4, label: 'Agree' },
  { val: 5, label: 'Strongly Agree' },
];

const FALLBACK_MATCHES: Record<MatchRelationshipFilter, any[]> = {
  BUSINESS: [
    {
      userId: 'demo-p1',
      name: 'Elena V.',
      archetype: 'The Venture Architect',
      completionPct: 100,
      businessScore: 93,
      friendshipScore: 84,
      datingScore: 76,
      relationshipScore: 81,
      activeCategoryScore: 93,
      bestFitCategory: 'BUSINESS',
      synergyHighlights: ['Matched execution grit & reliability', 'Visionary + Operator co-founder balance', 'Same wavelength on candor'],
    },
    {
      userId: 'demo-p2',
      name: 'Marcus D.',
      archetype: 'The Visionary Polymath',
      completionPct: 83,
      businessScore: 86,
      friendshipScore: 89,
      datingScore: 72,
      relationshipScore: 75,
      activeCategoryScore: 86,
      bestFitCategory: 'FRIENDSHIP',
      synergyHighlights: ['Deep curiosity overlap across culture & ideas', 'Balanced contrast across social energy'],
    },
  ],
  FRIENDSHIP: [
    {
      userId: 'demo-p2',
      name: 'Marcus D.',
      archetype: 'The Kinetic Connector',
      completionPct: 83,
      businessScore: 82,
      friendshipScore: 94,
      datingScore: 78,
      relationshipScore: 76,
      activeCategoryScore: 94,
      bestFitCategory: 'FRIENDSHIP',
      synergyHighlights: ['Same wavelength on banter & competitive humor', 'Deep curiosity overlap across culture & ideas'],
    },
  ],
  DATING: [
    {
      userId: 'demo-p3',
      name: 'Sophia R.',
      archetype: 'The Velvet Anchor',
      completionPct: 100,
      businessScore: 79,
      friendshipScore: 88,
      datingScore: 92,
      relationshipScore: 90,
      activeCategoryScore: 92,
      bestFitCategory: 'DATING',
      synergyHighlights: ['High emotional security & direct trust baseline', 'Same wavelength on spontaneity & banter'],
    },
  ],
  RELATIONSHIP: [
    {
      userId: 'demo-p3',
      name: 'Sophia R.',
      archetype: 'The Velvet Anchor',
      completionPct: 100,
      businessScore: 79,
      friendshipScore: 88,
      datingScore: 92,
      relationshipScore: 95,
      activeCategoryScore: 95,
      bestFitCategory: 'RELATIONSHIP',
      synergyHighlights: ['Aligned long-term values anchor', 'High emotional security & direct trust baseline'],
    },
  ],
};

export function PersonalityQuizModal({
  visible,
  onClose,
  venueId = 'venue-1',
  venueName = 'Icebreaker Network',
  initialTab = 'bursts',
}: PersonalityQuizModalProps) {
  const [tab, setTab] = useState<PersonalityHubTab>(initialTab);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [activeCategoryId, setActiveCategoryId] = useState<PersonalityCategoryId | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [relFilter, setRelFilter] = useState<MatchRelationshipFilter>('BUSINESS');
  const [savingBurst, setSavingBurst] = useState(false);

  const { data: myData } = useQuery(GET_MY_PERSONALITY, { skip: !visible });
  const { data: matchData, refetch: refetchMatches } = useQuery(GET_PERSONALITY_MATCHES, {
    variables: { venueId, relationshipType: relFilter },
    skip: !visible,
  });
  const [submitBurst] = useMutation(SUBMIT_PERSONALITY_BURST);
  const [sendCheers] = useMutation(SEND_CHEERS);
  const [createViralLink] = useMutation(CREATE_VIRAL_INVITE_LINK);

  const handleShareCompatibility = async () => {
    let url = `https://sentaient.com/join?type=COMPATIBILITY_CHECK&venue=${encodeURIComponent(venueName)}`;
    try {
      const res = await createViralLink({
        variables: {
          linkType: 'COMPATIBILITY_CHECK',
          title: `Compare your 45s Compatibility with ${evaluation.archetype}`,
          venueId,
          venueName,
          maxUses: 10,
          metadataJson: JSON.stringify({ archetype: evaluation.archetype }),
        },
      });
      if (res?.data?.createViralInviteLink?.shareUrl) url = res.data.createViralInviteLink.shareUrl;
    } catch {
      // offline fallback
    }
    try {
      await Share.share({
        title: 'Icebreaker Compatibility Check',
        message: `My Icebreaker archetype is "${evaluation.archetype}" (${evaluation.completionPct}% calibrated). Take this 45s burst to see our Business, Friendship & Dating fit: ${url}`,
      });
    } catch {
      Alert.alert('Compatibility Link Ready', url);
    }
  };

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, visible]);

  useEffect(() => {
    if (myData?.getMyPersonalityProfile?.answersJson) {
      try {
        const parsed = JSON.parse(myData.getMyPersonalityProfile.answersJson);
        if (parsed && typeof parsed === 'object') {
          setAnswers((prev) => ({ ...parsed, ...prev }));
        }
      } catch {
        // Ignore parse error
      }
    }
  }, [myData]);

  const evaluation = useMemo(() => evaluatePersonalityAnswers(answers), [answers]);
  const activeCategory = PERSONALITY_CATEGORIES.find((c) => c.id === activeCategoryId) || null;
  const currentQuestion = activeCategory ? activeCategory.questions[questionIndex] : null;

  const startCategoryBurst = (catId: PersonalityCategoryId) => {
    const cat = PERSONALITY_CATEGORIES.find((c) => c.id === catId);
    if (!cat) return;
    const firstUnanswered = cat.questions.findIndex((q) => typeof answers[q.id] !== 'number');
    playSoundEffect('card_deal');
    setActiveCategoryId(catId);
    setQuestionIndex(firstUnanswered >= 0 ? firstUnanswered : 0);
  };

  const handleSelectLikert = async (val: number) => {
    if (!activeCategory || !currentQuestion || savingBurst) return;
    playSoundEffect('card_deal');
    const updated = { ...answers, [currentQuestion.id]: val };
    setAnswers(updated);

    if (questionIndex < activeCategory.questions.length - 1) {
      setQuestionIndex((idx) => idx + 1);
      return;
    }

    // Completed 5-question burst -> persist to backend
    setSavingBurst(true);
    const burstSlice: Record<string, number> = {};
    for (const q of activeCategory.questions) {
      const a = updated[q.id];
      if (typeof a === 'number') burstSlice[q.id] = a;
    }
    try {
      await submitBurst({
        variables: {
          categoryId: activeCategory.id,
          answersJson: JSON.stringify(burstSlice),
        },
      });
      await refetchMatches();
    } catch {
      // Offline / showcase graceful persistence in local state
    }
    setSavingBurst(false);
    playSoundEffect('victory_fanfare');
    setActiveCategoryId(null);
    setQuestionIndex(0);
  };

  const matchList = matchData?.getPersonalityMatches?.length
    ? matchData.getPersonalityMatches
    : FALLBACK_MATCHES[relFilter];

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.backdrop}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>{venueName.toUpperCase()} • PSYCHOMETRIC BLUEPRINT</Text>
              <Text style={styles.title}>Personality &amp; Relationship Fit</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} accessibilityLabel="Close Personality Quiz">
              <Ionicons name="close" size={20} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Master Goal Progress Bar */}
          <View style={styles.masterProgressCard}>
            <View style={styles.progressHeaderRow}>
              <Text style={styles.archetypeName}>🧠 {evaluation.archetype}</Text>
              <View style={styles.tierBadge}>
                <Text style={styles.tierBadgeText}>{evaluation.confidenceTier}</Text>
              </View>
            </View>
            <Text style={styles.archetypeTagline}>{evaluation.archetypeTagline}</Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${evaluation.completionPct}%` }]} />
            </View>
            <View style={styles.progressMetaRow}>
              <Text style={styles.progressMetaText}>
                {evaluation.answeredCount} / {evaluation.totalQuestions} Questions ({evaluation.completionPct}%)
              </Text>
              <Text style={styles.progressMetaText}>
                {evaluation.completedCategories.length} / {PERSONALITY_CATEGORIES.length} Categories Complete
              </Text>
            </View>
            <TouchableOpacity
              style={{
                marginTop: 8,
                backgroundColor: 'rgba(0, 255, 204, 0.14)',
                borderWidth: 1,
                borderColor: 'rgba(0, 255, 204, 0.4)',
                borderRadius: 10,
                paddingVertical: 7,
                alignItems: 'center',
              }}
              onPress={handleShareCompatibility}
            >
              <Text style={{ color: '#00ffcc', fontSize: 11, fontWeight: '900' }}>
                📤 Share Compatibility Link (45s Synergy Test)
              </Text>
            </TouchableOpacity>
          </View>

          {/* Sub-navigation Tabs */}
          <View style={styles.tabRow}>
            {([
              { id: 'bursts', label: 'Quiz Bursts' },
              { id: 'blueprint', label: 'My Blueprint' },
              { id: 'matches', label: 'Rel Matches' },
            ] as { id: PersonalityHubTab; label: string }[]).map((t) => (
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
          </View>

          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
            {/* TAB 1: CATEGORY SHORT-BURST QUIZZES */}
            {tab === 'bursts' && activeCategory && currentQuestion ? (
              <View style={styles.runnerCard}>
                <View style={styles.runnerHeader}>
                  <TouchableOpacity
                    onPress={() => {
                      if (questionIndex > 0) setQuestionIndex((i) => i - 1);
                      else setActiveCategoryId(null);
                    }}
                  >
                    <Text style={[styles.backLink, { color: activeCategory.accentHex }]}>
                      {questionIndex > 0 ? '← Back' : '← All Categories'}
                    </Text>
                  </TouchableOpacity>
                  <Text style={styles.stepLabel}>
                    {activeCategory.title} • {questionIndex + 1}/{activeCategory.questions.length}
                  </Text>
                </View>

                <View style={styles.dotsRow}>
                  {activeCategory.questions.map((q, idx) => (
                    <View
                      key={q.id}
                      style={[
                        styles.dot,
                        idx <= questionIndex && { backgroundColor: activeCategory.accentHex },
                      ]}
                    />
                  ))}
                </View>

                <Text style={styles.questionPrompt}>{currentQuestion.prompt}</Text>

                <View style={{ gap: 8 }}>
                  {LIKERT_OPTIONS.map((opt) => {
                    const selected = answers[currentQuestion.id] === opt.val;
                    return (
                      <TouchableOpacity
                        key={opt.val}
                        style={[
                          styles.likertBtn,
                          selected && { borderColor: activeCategory.accentHex, backgroundColor: `${activeCategory.accentHex}22` },
                        ]}
                        onPress={() => handleSelectLikert(opt.val)}
                      >
                        <Text style={[styles.likertNum, { color: activeCategory.accentHex }]}>{opt.val}</Text>
                        <Text style={styles.likertLabel}>{opt.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : tab === 'bursts' ? (
              <View style={{ gap: 10, paddingBottom: 16 }}>
                {PERSONALITY_CATEGORIES.map((cat) => {
                  const prog = evaluation.categoryProgress.find((p) => p.categoryId === cat.id);
                  const answered = prog?.answered || 0;
                  const pct = prog?.pct || 0;
                  const completed = prog?.completed || false;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[styles.categoryCard, { borderColor: completed ? cat.accentHex : 'rgba(255,255,255,0.12)' }]}
                      onPress={() => startCategoryBurst(cat.id)}
                    >
                      <View style={styles.catTopRow}>
                        <View style={[styles.catIconBox, { backgroundColor: `${cat.accentHex}22` }]}>
                          <Ionicons name={cat.icon as any} size={18} color={cat.accentHex} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.catTitle}>{cat.title}</Text>
                          <Text style={styles.catSubtitle}>{cat.subtitle}</Text>
                        </View>
                        <View style={[styles.catStatusPill, completed && { backgroundColor: cat.accentHex }]}>
                          <Text style={[styles.catStatusText, completed && { color: '#000' }]}>
                            {completed ? 'Done ✓' : answered > 0 ? 'Continue' : `~${cat.estimatedSeconds}s`}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.catProgressTrack}>
                        <View style={[styles.catProgressFill, { width: `${pct}%`, backgroundColor: cat.accentHex }]} />
                      </View>
                      <Text style={styles.catProgressLabel}>{answered} / {cat.questions.length} answered</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}

            {/* TAB 2: MY PSYCHOMETRIC BLUEPRINT */}
            {tab === 'blueprint' && (
              <View style={{ gap: 12, paddingBottom: 20 }}>
                {(['Big Five', 'Synergy & Style'] as const).map((groupName) => (
                  <View key={groupName} style={styles.blueprintGroup}>
                    <Text style={styles.groupHeading}>{groupName.toUpperCase()} DIMENSIONS</Text>
                    {TRAIT_KEYS.filter((k) => TRAIT_LABELS[k].group === groupName).map((key) => {
                      const val = evaluation.traitScores[key];
                      return (
                        <View key={key} style={styles.traitRow}>
                          <View style={styles.traitLabelRow}>
                            <Text style={styles.traitName}>{TRAIT_LABELS[key].label}</Text>
                            <Text style={styles.traitVal}>{val}%</Text>
                          </View>
                          <View style={styles.traitTrack}>
                            <View style={[styles.traitFill, { width: `${val}%` }]} />
                          </View>
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>
            )}

            {/* TAB 3: MULTI-RELATIONSHIP COMPATIBILITY MATCHES */}
            {tab === 'matches' && (
              <View style={{ paddingBottom: 20 }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }} contentContainerStyle={{ gap: 8 }}>
                  {(['BUSINESS', 'FRIENDSHIP', 'DATING', 'RELATIONSHIP'] as MatchRelationshipFilter[]).map((rf) => (
                    <TouchableOpacity
                      key={rf}
                      style={[styles.filterPill, relFilter === rf && styles.filterPillActive]}
                      onPress={() => {
                        playSoundEffect('card_deal');
                        setRelFilter(rf);
                      }}
                    >
                      <Text style={[styles.filterText, relFilter === rf && { color: '#000' }]}>{rf}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {matchList.map((m: any) => (
                  <View key={m.userId} style={styles.matchCard}>
                    <View style={styles.matchHeader}>
                      <View>
                        <Text style={styles.matchName}>{m.name}</Text>
                        <Text style={styles.matchArch}>🧠 {m.archetype} • {m.completionPct}% profile</Text>
                      </View>
                      <View style={styles.primaryScoreCircle}>
                        <Text style={styles.primaryScoreText}>{m.activeCategoryScore}%</Text>
                        <Text style={styles.primaryScoreSub}>{relFilter.slice(0, 4)}</Text>
                      </View>
                    </View>

                    <View style={styles.scoresChipRow}>
                      <Text style={styles.miniScoreChip}>💼 Biz {m.businessScore}%</Text>
                      <Text style={styles.miniScoreChip}>🤝 Friends {m.friendshipScore}%</Text>
                      <Text style={styles.miniScoreChip}>💘 Dating {m.datingScore}%</Text>
                      <Text style={styles.miniScoreChip}>💎 Rel {m.relationshipScore}%</Text>
                    </View>

                    <View style={{ marginTop: 8, gap: 3 }}>
                      {(m.synergyHighlights || []).map((h: string, idx: number) => (
                        <Text key={idx} style={styles.highlightText}>✦ {h}</Text>
                      ))}
                    </View>

                    <TouchableOpacity
                      style={styles.cheersBtn}
                      onPress={async () => {
                        playSoundEffect('taunt_pop');
                        try {
                          await sendCheers({
                            variables: {
                              venueId,
                              receiverId: m.userId,
                              sharedHook: `${m.activeCategoryScore}% ${relFilter} match (${m.archetype})`,
                            },
                          });
                        } catch {
                          // fallback
                        }
                        Alert.alert('Cheers Sent!', `Sent ${relFilter} match invite (${m.activeCategoryScore}% fit) to ${m.name}.`);
                      }}
                    >
                      <Text style={styles.cheersBtnText}>🥂 Connect for {relFilter}</Text>
                    </TouchableOpacity>
                  </View>
                ))}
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
    height: '92%',
    backgroundColor: '#080910',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 18,
    borderTopWidth: 1,
    borderTopColor: 'rgba(56, 189, 248, 0.35)',
  },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  eyebrow: { color: '#38bdf8', fontSize: 10, fontWeight: '900', letterSpacing: 1.3 },
  title: { color: '#fff', fontSize: 19, fontWeight: '900' },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  masterProgressCard: {
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  progressHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  archetypeName: { color: '#fff', fontSize: 15, fontWeight: '900' },
  tierBadge: { backgroundColor: '#00ffcc', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  tierBadgeText: { color: '#000', fontSize: 10, fontWeight: '900' },
  archetypeTagline: { color: '#cbd5e1', fontSize: 12, marginBottom: 8 },
  progressTrack: { height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#00ffcc', borderRadius: 4 },
  progressMetaRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 },
  progressMetaText: { color: '#94a3b8', fontSize: 11, fontWeight: '700' },
  tabRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: '#00ffcc' },
  tabBtnText: { color: '#cbd5e1', fontSize: 12, fontWeight: '800' },
  categoryCard: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  catTopRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  catIconBox: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  catTitle: { color: '#fff', fontSize: 14, fontWeight: '800' },
  catSubtitle: { color: '#94a3b8', fontSize: 11, marginTop: 2 },
  catStatusPill: { backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10 },
  catStatusText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  catProgressTrack: { height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  catProgressFill: { height: '100%', borderRadius: 3 },
  catProgressLabel: { color: '#94a3b8', fontSize: 10, fontWeight: '700', marginTop: 4 },
  runnerCard: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16,
    padding: 16,
  },
  runnerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  backLink: { fontSize: 12, fontWeight: '800' },
  stepLabel: { color: '#cbd5e1', fontSize: 11, fontWeight: '800' },
  dotsRow: { flexDirection: 'row', gap: 6, marginBottom: 16 },
  dot: { flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.14)' },
  questionPrompt: { color: '#fff', fontSize: 17, fontWeight: '800', lineHeight: 24, marginBottom: 16 },
  likertBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  likertNum: { fontSize: 15, fontWeight: '900', width: 18, textAlign: 'center' },
  likertLabel: { color: '#e2e8f0', fontSize: 14, fontWeight: '700' },
  blueprintGroup: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 14,
    padding: 14,
  },
  groupHeading: { color: '#38bdf8', fontSize: 11, fontWeight: '900', letterSpacing: 1.1, marginBottom: 10 },
  traitRow: { marginBottom: 10 },
  traitLabelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  traitName: { color: '#e2e8f0', fontSize: 12, fontWeight: '700' },
  traitVal: { color: '#00ffcc', fontSize: 12, fontWeight: '900' },
  traitTrack: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  traitFill: { height: '100%', backgroundColor: '#38bdf8', borderRadius: 3 },
  filterPill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.08)' },
  filterPillActive: { backgroundColor: '#00ffcc' },
  filterText: { color: '#cbd5e1', fontSize: 11, fontWeight: '900' },
  matchCard: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  matchHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  matchName: { color: '#fff', fontSize: 16, fontWeight: '900' },
  matchArch: { color: '#94a3b8', fontSize: 11, marginTop: 2 },
  primaryScoreCircle: {
    backgroundColor: 'rgba(0, 255, 204, 0.14)',
    borderWidth: 1,
    borderColor: '#00ffcc',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: 'center',
  },
  primaryScoreText: { color: '#00ffcc', fontSize: 16, fontWeight: '900' },
  primaryScoreSub: { color: '#a7f3d0', fontSize: 9, fontWeight: '800' },
  scoresChipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  miniScoreChip: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  highlightText: { color: '#38bdf8', fontSize: 12, fontWeight: '700' },
  cheersBtn: {
    marginTop: 10,
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.45)',
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  cheersBtnText: { color: '#e0f2fe', fontSize: 12, fontWeight: '900' },
});
