export type TraitKey =
  | 'extraversion'
  | 'spontaneity'
  | 'openness'
  | 'abstractThinking'
  | 'agreeableness'
  | 'emotionalStability'
  | 'conscientiousness'
  | 'riskTolerance'
  | 'directness'
  | 'playfulness'
  | 'attachmentSecurity'
  | 'sharedValuesWeight';

export type PersonalityCategoryId =
  | 'social_energy'
  | 'curiosity_openness'
  | 'empathy_warmth'
  | 'drive_execution'
  | 'communication_style'
  | 'values_rhythm';

export interface PersonalityQuestion {
  id: string;
  categoryId: PersonalityCategoryId;
  prompt: string;
  trait: TraitKey;
  reverse?: boolean;
}

export interface PersonalityCategoryMeta {
  id: PersonalityCategoryId;
  title: string;
  subtitle: string;
  estimatedSeconds: number;
  accentHex: string;
  icon: string;
  questions: PersonalityQuestion[];
}

export interface CategoryProgressItem {
  categoryId: PersonalityCategoryId;
  title: string;
  answered: number;
  total: number;
  pct: number;
  completed: boolean;
}

export type TraitScores = Record<TraitKey, number>;

export interface PersonalityEvaluation {
  traitScores: TraitScores;
  answeredCount: number;
  totalQuestions: number;
  completionPct: number;
  completedCategories: PersonalityCategoryId[];
  categoryProgress: CategoryProgressItem[];
  confidenceTier: 'Starter' | 'Calibrated' | 'High Precision' | 'Master Blueprint';
  archetype: string;
  archetypeTagline: string;
}

export interface MultiRelationshipCompatibility {
  datingScore: number;
  friendshipScore: number;
  businessScore: number;
  relationshipScore: number;
  overallScore: number;
  bestFitCategory: 'BUSINESS' | 'FRIENDSHIP' | 'DATING' | 'RELATIONSHIP';
  synergyHighlights: string[];
}

export const TRAIT_KEYS: TraitKey[] = [
  'extraversion',
  'spontaneity',
  'openness',
  'abstractThinking',
  'agreeableness',
  'emotionalStability',
  'conscientiousness',
  'riskTolerance',
  'directness',
  'playfulness',
  'attachmentSecurity',
  'sharedValuesWeight',
];

export const TRAIT_LABELS: Record<TraitKey, { label: string; group: 'Big Five' | 'Synergy & Style' }> = {
  extraversion: { label: 'Social Energy', group: 'Big Five' },
  openness: { label: 'Curiosity & Openness', group: 'Big Five' },
  agreeableness: { label: 'Empathy & Warmth', group: 'Big Five' },
  conscientiousness: { label: 'Follow-Through & Grit', group: 'Big Five' },
  emotionalStability: { label: 'Calm Under Pressure', group: 'Big Five' },
  spontaneity: { label: 'Spontaneity', group: 'Synergy & Style' },
  abstractThinking: { label: 'Big-Picture Thinking', group: 'Synergy & Style' },
  riskTolerance: { label: 'Boldness & Risk Appetite', group: 'Synergy & Style' },
  directness: { label: 'Direct Communication', group: 'Synergy & Style' },
  playfulness: { label: 'Humor & Playfulness', group: 'Synergy & Style' },
  attachmentSecurity: { label: 'Trust & Security', group: 'Synergy & Style' },
  sharedValuesWeight: { label: 'Long-Term Values Anchor', group: 'Synergy & Style' },
};

export const PERSONALITY_CATEGORIES: PersonalityCategoryMeta[] = [
  {
    id: 'social_energy',
    title: 'Social Energy & Vibe',
    subtitle: 'How you recharge, initiate, and move through a room',
    estimatedSeconds: 45,
    accentHex: '#00ffcc',
    icon: 'flash',
    questions: [
      { id: 'se_1', categoryId: 'social_energy', prompt: 'I gain energy from hopping between lively conversations with new people.', trait: 'extraversion' },
      { id: 'se_2', categoryId: 'social_energy', prompt: 'After an hour in a crowded venue, I usually crave a quiet corner or exit.', trait: 'extraversion', reverse: true },
      { id: 'se_3', categoryId: 'social_energy', prompt: 'My favorite nights start with zero itinerary and a last-minute invite.', trait: 'spontaneity' },
      { id: 'se_4', categoryId: 'social_energy', prompt: 'I strongly prefer sticking to a locked-in schedule over improvising on the fly.', trait: 'spontaneity', reverse: true },
      { id: 'se_5', categoryId: 'social_energy', prompt: 'I naturally break the ice when a group hits an awkward pause.', trait: 'extraversion' },
    ],
  },
  {
    id: 'curiosity_openness',
    title: 'Curiosity & Culture',
    subtitle: 'Taste exploration, ideas, and depth of conversation',
    estimatedSeconds: 45,
    accentHex: '#38bdf8',
    icon: 'planet',
    questions: [
      { id: 'co_1', categoryId: 'curiosity_openness', prompt: 'I actively seek out unfamiliar music, cinema, or subcultures outside my comfort zone.', trait: 'openness' },
      { id: 'co_2', categoryId: 'curiosity_openness', prompt: 'I enjoy rabbit-hole debates about the future, philosophy, or wild "what-if" scenarios.', trait: 'abstractThinking' },
      { id: 'co_3', categoryId: 'curiosity_openness', prompt: 'Familiar routines and classic staples usually appeal to me more than experimental trends.', trait: 'openness', reverse: true },
      { id: 'co_4', categoryId: 'curiosity_openness', prompt: 'I get bored quickly in discussions focused purely on surface-level small talk.', trait: 'abstractThinking' },
      { id: 'co_5', categoryId: 'curiosity_openness', prompt: 'Meeting someone with a completely different worldview energizes my curiosity.', trait: 'openness' },
    ],
  },
  {
    id: 'empathy_warmth',
    title: 'Empathy & Emotional Core',
    subtitle: 'Listening style, steadiness, and emotional bandwidth',
    estimatedSeconds: 45,
    accentHex: '#f472b6',
    icon: 'heart',
    questions: [
      { id: 'ew_1', categoryId: 'empathy_warmth', prompt: 'Friends come to me first when they want to feel truly heard without judgment.', trait: 'agreeableness' },
      { id: 'ew_2', categoryId: 'empathy_warmth', prompt: 'When plans blow up or tension spikes, I stay noticeably calm and grounded.', trait: 'emotionalStability' },
      { id: 'ew_3', categoryId: 'empathy_warmth', prompt: 'Small slights or sudden mood shifts in a room tend to rattle me for a while.', trait: 'emotionalStability', reverse: true },
      { id: 'ew_4', categoryId: 'empathy_warmth', prompt: 'I go out of my way to make quiet or solo newcomers feel included.', trait: 'agreeableness' },
      { id: 'ew_5', categoryId: 'empathy_warmth', prompt: 'Winning an argument matters more to me than keeping everyone feeling respected.', trait: 'agreeableness', reverse: true },
    ],
  },
  {
    id: 'drive_execution',
    title: 'Drive & Execution',
    subtitle: 'Ambition, reliability, and co-founder / career operating style',
    estimatedSeconds: 45,
    accentHex: '#fbbf24',
    icon: 'rocket',
    questions: [
      { id: 'de_1', categoryId: 'drive_execution', prompt: 'When I commit to a goal or project, people can bet their calendar on my follow-through.', trait: 'conscientiousness' },
      { id: 'de_2', categoryId: 'drive_execution', prompt: 'I would rather back a high-upside moonshot than play it safe for a modest return.', trait: 'riskTolerance' },
      { id: 'de_3', categoryId: 'drive_execution', prompt: 'I often start exciting ideas that lose steam once detailed logistics kick in.', trait: 'conscientiousness', reverse: true },
      { id: 'de_4', categoryId: 'drive_execution', prompt: 'Uncertain paths excite me more than predictable corporate ladders.', trait: 'riskTolerance' },
      { id: 'de_5', categoryId: 'drive_execution', prompt: 'I keep clear systems for my commitments so nothing slips through the cracks.', trait: 'conscientiousness' },
    ],
  },
  {
    id: 'communication_style',
    title: 'Communication & Humor',
    subtitle: 'Candor, banter, playful rivalry, and feedback style',
    estimatedSeconds: 45,
    accentHex: '#a855f7',
    icon: 'chatbubbles',
    questions: [
      { id: 'cs_1', categoryId: 'communication_style', prompt: 'I appreciate blunt, honest feedback far more than sugar-coated politeness.', trait: 'directness' },
      { id: 'cs_2', categoryId: 'communication_style', prompt: 'Playful teasing, sarcasm, and competitive games are my love language with peers.', trait: 'playfulness' },
      { id: 'cs_3', categoryId: 'communication_style', prompt: 'I usually hint around an issue rather than bring it up directly.', trait: 'directness', reverse: true },
      { id: 'cs_4', categoryId: 'communication_style', prompt: 'Even in serious work or networking settings, I bring humor into the room.', trait: 'playfulness' },
      { id: 'cs_5', categoryId: 'communication_style', prompt: 'When someone challenges my hot take, I enjoy debating it head-on.', trait: 'directness' },
    ],
  },
  {
    id: 'values_rhythm',
    title: 'Values & Partnership Rhythm',
    subtitle: 'Trust, autonomy, loyalty, and shared life pace',
    estimatedSeconds: 45,
    accentHex: '#10b981',
    icon: 'compass',
    questions: [
      { id: 'vr_1', categoryId: 'values_rhythm', prompt: 'In close bonds, giving each other independent space feels healthy and natural to me.', trait: 'attachmentSecurity' },
      { id: 'vr_2', categoryId: 'values_rhythm', prompt: 'Aligned core ethics and lifestyle direction matter more to me than instant chemistry.', trait: 'sharedValuesWeight' },
      { id: 'vr_3', categoryId: 'values_rhythm', prompt: 'Slow replies or shifting plans make me worry the other person is pulling away.', trait: 'attachmentSecurity', reverse: true },
      { id: 'vr_4', categoryId: 'values_rhythm', prompt: 'Trust is my default setting until someone clearly proves otherwise.', trait: 'attachmentSecurity' },
      { id: 'vr_5', categoryId: 'values_rhythm', prompt: 'I build long-term circles around people who share my ambitions and integrity.', trait: 'sharedValuesWeight' },
    ],
  },
];

export const ALL_PERSONALITY_QUESTIONS: PersonalityQuestion[] = PERSONALITY_CATEGORIES.flatMap((c) => c.questions);

function clampScore(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function resolveArchetype(scores: TraitScores, answeredCount: number): { archetype: string; tagline: string } {
  if (answeredCount < 3) {
    return {
      archetype: 'Uncharted Explorer',
      tagline: 'Complete a 45-second burst to unlock your personalized match blueprint.',
    };
  }
  if (scores.conscientiousness >= 68 && scores.riskTolerance >= 65) {
    return {
      archetype: 'The Venture Architect',
      tagline: 'High-conviction builder combining strategic systems with bold execution.',
    };
  }
  if (scores.extraversion >= 68 && scores.playfulness >= 65) {
    return {
      archetype: 'The Kinetic Connector',
      tagline: 'Room catalyst who turns cold intros into instant banter and momentum.',
    };
  }
  if (scores.openness >= 68 && scores.abstractThinking >= 65) {
    return {
      archetype: 'The Visionary Polymath',
      tagline: 'Deeply curious explorer drawn to original thinkers, art, and frontier ideas.',
    };
  }
  if (scores.agreeableness >= 68 && scores.emotionalStability >= 65) {
    return {
      archetype: 'The Velvet Anchor',
      tagline: 'Steady, high-trust listener people gravitate toward in any crowd.',
    };
  }
  if (scores.directness >= 68 && scores.spontaneity >= 62) {
    return {
      archetype: 'The Magnetic Challenger',
      tagline: 'Candid, quick-witted competitor who thrives on lively debates and games.',
    };
  }
  return {
    archetype: 'The Balanced Strategist',
    tagline: 'Adaptable across crews—equally fluent in deep 1:1 talks and high-energy nights.',
  };
}

export function evaluatePersonalityAnswers(rawAnswers: Record<string, number>): PersonalityEvaluation {
  const buckets: Record<TraitKey, number[]> = {
    extraversion: [],
    spontaneity: [],
    openness: [],
    abstractThinking: [],
    agreeableness: [],
    emotionalStability: [],
    conscientiousness: [],
    riskTolerance: [],
    directness: [],
    playfulness: [],
    attachmentSecurity: [],
    sharedValuesWeight: [],
  };

  let answeredCount = 0;

  for (const q of ALL_PERSONALITY_QUESTIONS) {
    const val = rawAnswers[q.id];
    if (typeof val === 'number' && val >= 1 && val <= 5) {
      answeredCount += 1;
      const scored = q.reverse ? 6 - val : val;
      const normalized = ((scored - 1) / 4) * 100;
      buckets[q.trait].push(normalized);
    }
  }

  const traitScores = {} as TraitScores;
  for (const key of TRAIT_KEYS) {
    const arr = buckets[key];
    if (arr.length === 0) {
      traitScores[key] = 50;
    } else {
      const avg = arr.reduce((sum, v) => sum + v, 0) / arr.length;
      traitScores[key] = clampScore(avg);
    }
  }

  const completedCategories: PersonalityCategoryId[] = [];
  const categoryProgress: CategoryProgressItem[] = PERSONALITY_CATEGORIES.map((cat) => {
    const answeredInCat = cat.questions.filter((q) => {
      const v = rawAnswers[q.id];
      return typeof v === 'number' && v >= 1 && v <= 5;
    }).length;
    const total = cat.questions.length;
    const completed = answeredInCat === total;
    if (completed) completedCategories.push(cat.id);
    return {
      categoryId: cat.id,
      title: cat.title,
      answered: answeredInCat,
      total,
      pct: Math.round((answeredInCat / total) * 100),
      completed,
    };
  });

  const totalQuestions = ALL_PERSONALITY_QUESTIONS.length;
  const completionPct = Math.round((answeredCount / totalQuestions) * 100);
  const confidenceTier: PersonalityEvaluation['confidenceTier'] =
    answeredCount >= totalQuestions
      ? 'Master Blueprint'
      : answeredCount >= 20
        ? 'High Precision'
        : answeredCount >= 10
          ? 'Calibrated'
          : 'Starter';

  const { archetype, tagline } = resolveArchetype(traitScores, answeredCount);

  return {
    traitScores,
    answeredCount,
    totalQuestions,
    completionPct,
    completedCategories,
    categoryProgress,
    confidenceTier,
    archetype,
    archetypeTagline: tagline,
  };
}

function similarity(a: number, b: number): number {
  return 100 - Math.abs(a - b);
}

function complementarity(a: number, b: number, idealSpread = 25): number {
  const diff = Math.abs(a - b);
  return clampScore(100 - Math.abs(diff - idealSpread));
}

export function computeMultiRelationshipCompatibility(
  profileA: TraitScores,
  profileB: TraitScores,
  sharedTasteCount = 0
): MultiRelationshipCompatibility {
  const tasteBonus = Math.min(12, sharedTasteCount * 4);

  // Business / Co-founder: shared grit & candor + complementary risk/energy balance
  const businessScore = clampScore(
    similarity(profileA.conscientiousness, profileB.conscientiousness) * 0.28 +
      similarity(profileA.directness, profileB.directness) * 0.22 +
      similarity(profileA.openness, profileB.openness) * 0.18 +
      complementarity(profileA.riskTolerance, profileB.riskTolerance, 24) * 0.16 +
      complementarity(profileA.extraversion, profileB.extraversion, 20) * 0.16
  );

  // Friendship: playfulness, curiosity, energy, warmth + shared taste
  const friendshipScore = clampScore(
    similarity(profileA.playfulness, profileB.playfulness) * 0.26 +
      similarity(profileA.openness, profileB.openness) * 0.24 +
      similarity(profileA.extraversion, profileB.extraversion) * 0.22 +
      ((profileA.agreeableness + profileB.agreeableness) / 2) * 0.18 +
      tasteBonus
  );

  // Dating: security, playfulness, spontaneity, emotional calm + chemistry balance
  const datingScore = clampScore(
    ((profileA.attachmentSecurity + profileB.attachmentSecurity) / 2) * 0.24 +
      similarity(profileA.playfulness, profileB.playfulness) * 0.22 +
      ((profileA.emotionalStability + profileB.emotionalStability) / 2) * 0.2 +
      similarity(profileA.spontaneity, profileB.spontaneity) * 0.18 +
      complementarity(profileA.extraversion, profileB.extraversion, 15) * 0.16 +
      Math.round(tasteBonus * 0.5)
  );

  // Long-Term Relationship: security, values weight, stability, empathy, candor
  const relationshipScore = clampScore(
    ((profileA.attachmentSecurity + profileB.attachmentSecurity) / 2) * 0.28 +
      similarity(profileA.sharedValuesWeight, profileB.sharedValuesWeight) * 0.24 +
      ((profileA.emotionalStability + profileB.emotionalStability) / 2) * 0.2 +
      ((profileA.agreeableness + profileB.agreeableness) / 2) * 0.16 +
      similarity(profileA.directness, profileB.directness) * 0.12
  );

  const overallScore = clampScore((businessScore + friendshipScore + datingScore + relationshipScore) / 4);

  const pairs: { key: MultiRelationshipCompatibility['bestFitCategory']; score: number }[] = [
    { key: 'BUSINESS', score: businessScore },
    { key: 'FRIENDSHIP', score: friendshipScore },
    { key: 'DATING', score: datingScore },
    { key: 'RELATIONSHIP', score: relationshipScore },
  ];
  pairs.sort((x, y) => y.score - x.score);
  const bestFitCategory = pairs[0]?.key ?? 'FRIENDSHIP';

  const highlights: string[] = [];
  if (similarity(profileA.conscientiousness, profileB.conscientiousness) >= 78) {
    highlights.push('Matched execution grit & reliability');
  }
  if (complementarity(profileA.riskTolerance, profileB.riskTolerance, 24) >= 80 && Math.abs(profileA.riskTolerance - profileB.riskTolerance) >= 12) {
    highlights.push('Visionary + Operator co-founder balance');
  }
  if (similarity(profileA.playfulness, profileB.playfulness) >= 80) {
    highlights.push('Same wavelength on banter & competitive humor');
  }
  if ((profileA.attachmentSecurity + profileB.attachmentSecurity) / 2 >= 70) {
    highlights.push('High emotional security & direct trust baseline');
  }
  if (similarity(profileA.openness, profileB.openness) >= 80) {
    highlights.push('Deep curiosity overlap across culture & ideas');
  }
  if (sharedTasteCount > 0) {
    highlights.push(`${sharedTasteCount} shared Taste DNA hook${sharedTasteCount > 1 ? 's' : ''}`);
  }
  if (highlights.length === 0) {
    highlights.push('Balanced contrast across social energy & communication');
  }

  return {
    datingScore,
    friendshipScore,
    businessScore,
    relationshipScore,
    overallScore,
    bestFitCategory,
    synergyHighlights: highlights.slice(0, 3),
  };
}
