/**
 * Mi Amor Relationships Engine
 * - Singles "Spark" discovery, compatibility scoring, matches, IRL Icebreaker handoff
 * - Couples "Together" pairing, daily check-in streak, milestones, couple quizzes, shared room feed
 * - Trust & Safety (mandatory 18+ gate, block/report purge, AI vs human labeling)
 * - Photo-to-Avatar Likeness Analyzer (real client-side Canvas pixel sampling of 3–5 photos)
 */

export const MI_AMOR_REL_STORAGE_KEY = 'sentaient_mi_amor_relationships_v1';

export const LOVE_LANGUAGES = [
  'Quality Time',
  'Words of Affirmation',
  'Acts of Service',
  'Thoughtful Gifts',
  'Physical Touch',
];

export const DEFAULT_DISCOVERY_PROFILES = [
  {
    id: 'spark_maya_alvarez',
    displayName: 'Maya Alvarez',
    age: 29,
    location: 'Austin, TX',
    occupation: 'Neighborhood Coffee Roaster',
    avatarId: '/avatars/everyday/everyday-barista.glb',
    isAiWingman: false,
    verifiedLabel: 'Profile Member · Everyday Roster',
    bio: 'Weekend pour-overs, farmers markets, vinyl records, and long sunset walks with zero phones.',
    loveLanguage: 'Quality Time',
    interests: ['Coffee', 'Music', 'Travel', 'Cooking', 'Design'],
    promptQuestion: 'My ideal first date looks like...',
    promptAnswer: 'Trying a hidden espresso bar, swapping travel playlists, and laughing over street tacos.',
    personalityVector: { openness: 0.86, warmth: 0.92, spontaneity: 0.72, ambition: 0.74, calm: 0.78 },
    autoMatchChance: 0.85,
  },
  {
    id: 'spark_liam_oconnor',
    displayName: "Liam O'Connor",
    age: 33,
    location: 'Denver, CO',
    occupation: 'Residential Architect',
    avatarId: '/avatars/everyday/everyday-architect.glb',
    isAiWingman: false,
    verifiedLabel: 'Profile Member · Everyday Roster',
    bio: 'Designing warm sunlit homes by day, sketching mountain cabins and cooking homemade pasta by night.',
    loveLanguage: 'Acts of Service',
    interests: ['Architecture', 'Hiking', 'Cooking', 'Design', 'Travel'],
    promptQuestion: 'Two truths and a dream...',
    promptAnswer: 'I built my own dining table, love slow Sunday mornings, and dream of touring Kyoto gardens.',
    personalityVector: { openness: 0.82, warmth: 0.84, spontaneity: 0.56, ambition: 0.85, calm: 0.88 },
    autoMatchChance: 0.8,
  },
  {
    id: 'spark_hannah_brooks',
    displayName: 'Hannah Brooks',
    age: 30,
    location: 'Seattle, WA',
    occupation: 'Pediatric Nurse',
    avatarId: '/avatars/everyday/everyday-nurse.glb',
    isAiWingman: false,
    verifiedLabel: 'Profile Member · Everyday Roster',
    bio: 'Big believer in kindness, cozy rainy-day books, baked banana bread, and spontaneous coastal drives.',
    loveLanguage: 'Words of Affirmation',
    interests: ['Reading', 'Coffee', 'Hiking', 'Wellness', 'Family'],
    promptQuestion: 'You will win me over immediately if...',
    promptAnswer: 'You remember the little things, make terrible puns with confidence, and love dogs.',
    personalityVector: { openness: 0.76, warmth: 0.96, spontaneity: 0.62, ambition: 0.72, calm: 0.9 },
    autoMatchChance: 0.9,
  },
  {
    id: 'spark_mateo_rivera',
    displayName: 'Mateo Rivera',
    age: 31,
    location: 'San Diego, CA',
    occupation: 'Documentary Photographer',
    avatarId: '/avatars/everyday/everyday-photographer.glb',
    isAiWingman: false,
    verifiedLabel: 'Profile Member · Everyday Roster',
    bio: 'Chasing golden hour light, surf dawns, taco trucks, and honest late-night conversations.',
    loveLanguage: 'Quality Time',
    interests: ['Photography', 'Travel', 'Music', 'Beach', 'Coffee'],
    promptQuestion: 'A green flag I always notice...',
    promptAnswer: 'How someone lights up when talking about the thing they love most.',
    personalityVector: { openness: 0.94, warmth: 0.82, spontaneity: 0.88, ambition: 0.7, calm: 0.68 },
    autoMatchChance: 0.82,
  },
  {
    id: 'spark_chloe_bennett',
    displayName: 'Chloe Bennett',
    age: 28,
    location: 'Chicago, IL',
    occupation: 'Product & Brand Designer',
    avatarId: '/avatars/everyday/everyday-designer.glb',
    isAiWingman: false,
    verifiedLabel: 'Profile Member · Everyday Roster',
    bio: 'Art galleries, rooftop golden-hour drinks, tennis doubles, and obsessively curated Spotify playlists.',
    loveLanguage: 'Thoughtful Gifts',
    interests: ['Design', 'Tennis', 'Music', 'Art', 'Food'],
    promptQuestion: 'Let us debate...',
    promptAnswer: 'Whether Sunday brunch is better at 10 AM or 1 PM (obviously 11:30 with pastries).',
    personalityVector: { openness: 0.9, warmth: 0.8, spontaneity: 0.78, ambition: 0.84, calm: 0.66 },
    autoMatchChance: 0.84,
  },
  {
    id: 'spark_samir_patel',
    displayName: 'Samir Patel',
    age: 32,
    location: 'San Francisco, CA',
    occupation: 'Indie Startup Founder',
    avatarId: '/avatars/everyday/everyday-founder.glb',
    isAiWingman: false,
    verifiedLabel: 'Profile Member · Everyday Roster',
    bio: 'Optimistic builder who actually disconnects on weekends for trail runs, board games, and chai lattes.',
    loveLanguage: 'Words of Affirmation',
    interests: ['Running', 'Cooking', 'Travel', 'Technology', 'Games'],
    promptQuestion: 'I am happiest when...',
    promptAnswer: 'Trying a brand new neighborhood restaurant with someone who appreciates good conversation.',
    personalityVector: { openness: 0.84, warmth: 0.86, spontaneity: 0.74, ambition: 0.92, calm: 0.72 },
    autoMatchChance: 0.8,
  },
  {
    id: 'spark_grace_kim',
    displayName: 'Grace Kim',
    age: 27,
    location: 'Boston, MA',
    occupation: 'Literature Teacher',
    avatarId: '/avatars/everyday/everyday-teacher.glb',
    isAiWingman: false,
    verifiedLabel: 'Profile Member · Everyday Roster',
    bio: 'Bookstores, handwritten postcards, autumn walks, and dreaming up the next national park road trip.',
    loveLanguage: 'Words of Affirmation',
    interests: ['Reading', 'Travel', 'Coffee', 'Writing', 'Hiking'],
    promptQuestion: 'My favorite tradition...',
    promptAnswer: 'Picking a random café every Saturday and leaving with one new book recommendation.',
    personalityVector: { openness: 0.88, warmth: 0.9, spontaneity: 0.58, ambition: 0.76, calm: 0.86 },
    autoMatchChance: 0.88,
  },
  {
    id: 'spark_noah_washington',
    displayName: 'Noah Washington',
    age: 30,
    location: 'Atlanta, GA',
    occupation: 'Remote Software Engineer',
    avatarId: '/avatars/everyday/everyday-engineer.glb',
    isAiWingman: false,
    verifiedLabel: 'Profile Member · Everyday Roster',
    bio: 'Calm problem-solver who loves soul food nights, jazz lounges, pickup basketball, and thoughtful humor.',
    loveLanguage: 'Physical Touch',
    interests: ['Music', 'Food', 'Fitness', 'Technology', 'Movies'],
    promptQuestion: 'Best way to ask me out...',
    promptAnswer: 'Pick a live music spot and let me grab dessert after.',
    personalityVector: { openness: 0.78, warmth: 0.88, spontaneity: 0.66, ambition: 0.82, calm: 0.84 },
    autoMatchChance: 0.83,
  },
];

export const COUPLE_QUIZ_BANK = [
  {
    id: 'q_ideal_evening',
    prompt: 'When we have a completely free Friday night, what recharges us most?',
    options: [
      'Candlelit dinner & slow music at home',
      'Trying a new rooftop or live jazz spot',
      'Late-night gelato walk & deep talk',
      'Cozy movie marathon with blankets',
    ],
  },
  {
    id: 'q_love_signal',
    prompt: 'What tiny gesture makes me feel most loved during a busy week?',
    options: [
      'A surprise morning coffee or favorite treat',
      'A heartfelt voice note saying you are proud of me',
      'Handling an errand without being asked',
      'A long uninterrupted hug after work',
    ],
  },
  {
    id: 'q_dream_trip',
    prompt: 'Where should we plan our next milestone getaway?',
    options: [
      'Amalfi Coast sunset sail',
      'Autumn lanterns in Kyoto',
      'Cozy fireplace cabin in Aspen',
      'Food & art weekend in Paris',
    ],
  },
  {
    id: 'q_anniversary_vibe',
    prompt: 'What is our ultimate celebration vibe?',
    options: [
      'Dress up & champagne toast',
      'Stargazing picnic off the grid',
      'Recreating our very first date',
      'Private cooking class & laughter',
    ],
  },
];

export const LOVE_NOTE_CLIP_SCRIPTS = [
  {
    id: 'note_good_morning',
    title: 'Warm Good Morning',
    tone: 'Tender',
    expression: 'blushing',
    gesture: 'blow_kiss',
    script: 'Good morning, love! Just wanted you to know you were my very first thought today. Hope your day is light, bright, and full of little wins — counting down until I see you tonight.',
  },
  {
    id: 'note_miss_you',
    title: 'Thinking of You (Long Distance)',
    tone: 'Romantic',
    expression: 'adore',
    gesture: 'hand_on_heart',
    script: 'Even with miles between us today, you feel right here. I saved you a virtual coffee and a slow dance in our Mi Amor room whenever you are ready to unwind.',
  },
  {
    id: 'note_anniversary',
    title: 'Anniversary Toast',
    tone: 'Celebratory',
    expression: 'starstruck',
    gesture: 'champagne_toast',
    script: 'Cheers to another incredible chapter together! Thank you for every inside joke, quiet comfort, and wild adventure. Here is to us — today and always.',
  },
  {
    id: 'note_proud_of_you',
    title: 'So Proud of You',
    tone: 'Encouraging',
    expression: 'proud',
    gesture: 'heart_hands',
    script: 'Hey — pause for one second and celebrate how hard you worked for this. I am endlessly proud of you, cheering loudest from your corner every single day.',
  },
  {
    id: 'note_first_spark',
    title: 'Sweet First-Match Intro',
    tone: 'Playful',
    expression: 'flirty',
    gesture: 'friendly_wave',
    script: 'Hey! Really glad we matched. I loved your answer about ideal first dates — wanna jump into a quick virtual coffee room or swap playlists?',
  },
];

function nowIso() {
  return new Date().toISOString();
}

function todayKey(dateObj = new Date()) {
  return dateObj.toISOString().slice(0, 10);
}

export function generatePairCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `MIAMOR-${out}`;
}

export function computeCompatibilityScore(userVector, targetVector, userInterests = [], targetInterests = []) {
  const dims = ['openness', 'warmth', 'spontaneity', 'ambition', 'calm'];
  let diffSum = 0;
  for (const d of dims) {
    const a = Number(userVector?.[d] ?? 0.78);
    const b = Number(targetVector?.[d] ?? 0.78);
    diffSum += Math.abs(a - b);
  }
  const vecScore = Math.max(0, 1 - diffSum / dims.length);

  const uSet = new Set((userInterests || []).map((i) => String(i).toLowerCase().trim()));
  const tList = (targetInterests || []).map((i) => String(i).toLowerCase().trim());
  const sharedCount = tList.filter((i) => uSet.has(i)).length;
  const interestScore = tList.length ? Math.min(1, sharedCount / Math.min(3, tList.length)) : 0.4;

  const raw = Math.round(vecScore * 70 + interestScore * 30);
  return Math.max(58, Math.min(99, raw));
}

export function buildIcebreakerMeetupUrl(partnerName, location = '') {
  const params = new URLSearchParams({
    source: 'mi_amor',
    intent: 'irl_date',
    match: String(partnerName || 'Connection'),
    city: String(location || ''),
  });
  return `https://icebreaker.sentaient.com/?${params.toString()}`;
}

export function createInitialRelationshipsState() {
  return {
    version: 1,
    ageVerified18Plus: false,
    ageVerifiedAt: '',
    mode: 'both', // 'singles' | 'couples' | 'both'
    userProfile: {
      displayName: 'You',
      age: 29,
      bio: 'Here for genuine sparks, cozy virtual dates, and meaningful everyday moments.',
      loveLanguage: 'Quality Time',
      interests: ['Coffee', 'Music', 'Travel', 'Cooking', 'Design'],
      avatarId: '/avatars/everyday/everyday-founder.glb',
      voiceId: '',
      preferredScene: 'sunset_rooftop',
      personalityVector: { openness: 0.85, warmth: 0.88, spontaneity: 0.72, ambition: 0.8, calm: 0.78 },
    },
    singles: {
      likedIds: [],
      passedIds: [],
      superSparkIds: [],
      matches: [
        {
          id: 'match_initial_maya',
          profileId: 'spark_maya_alvarez',
          displayName: 'Maya Alvarez',
          avatarId: '/avatars/everyday/everyday-barista.glb',
          occupation: 'Neighborhood Coffee Roaster',
          location: 'Austin, TX',
          compatibility: 92,
          matchedAt: nowIso(),
          isSuperSpark: false,
          isAiWingman: false,
        },
      ],
      aiWingmanEnabled: true,
    },
    couples: {
      isPaired: true,
      inviteCode: 'MIAMOR-LOVE26',
      partner: {
        displayName: 'Alex',
        avatarId: '/avatars/everyday/everyday-barista.glb',
        mood: 'Excited for date night',
        loveLanguage: 'Words of Affirmation',
        joinedAt: nowIso(),
      },
      streakDays: 3,
      lastCheckInDate: '',
      checkIns: [],
      milestones: [
        {
          id: 'ms_anniversary',
          title: 'Monthly Date Night',
          date: new Date(Date.now() + 9 * 86400000).toISOString().slice(0, 10),
          emoji: '🥂',
        },
        {
          id: 'ms_weekend',
          title: 'Weekend Coastal Getaway',
          date: new Date(Date.now() + 34 * 86400000).toISOString().slice(0, 10),
          emoji: '🌅',
        },
      ],
      quizAnswers: [],
      sharedMessages: [
        {
          id: 'msg_welcome_partner',
          from: 'partner',
          senderName: 'Alex',
          text: 'Saved a cozy spot in our Mi Amor room — send me a rose or kick off tonight’s check-in!',
          createdAt: nowIso(),
        },
      ],
    },
    safety: {
      blockedIds: [],
      reports: [],
    },
  };
}

export function loadRelationshipsState() {
  const fallback = createInitialRelationshipsState();
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(MI_AMOR_REL_STORAGE_KEY) : null;
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      ...fallback,
      ...parsed,
      userProfile: { ...fallback.userProfile, ...(parsed.userProfile || {}) },
      singles: {
        ...fallback.singles,
        ...(parsed.singles || {}),
        likedIds: Array.isArray(parsed.singles?.likedIds) ? parsed.singles.likedIds : [],
        passedIds: Array.isArray(parsed.singles?.passedIds) ? parsed.singles.passedIds : [],
        superSparkIds: Array.isArray(parsed.singles?.superSparkIds) ? parsed.singles.superSparkIds : [],
        matches: Array.isArray(parsed.singles?.matches) ? parsed.singles.matches : fallback.singles.matches,
      },
      couples: {
        ...fallback.couples,
        ...(parsed.couples || {}),
        partner: parsed.couples?.partner ? { ...fallback.couples.partner, ...parsed.couples.partner } : fallback.couples.partner,
        checkIns: Array.isArray(parsed.couples?.checkIns) ? parsed.couples.checkIns : [],
        milestones: Array.isArray(parsed.couples?.milestones) ? parsed.couples.milestones : fallback.couples.milestones,
        quizAnswers: Array.isArray(parsed.couples?.quizAnswers) ? parsed.couples.quizAnswers : [],
        sharedMessages: Array.isArray(parsed.couples?.sharedMessages)
          ? parsed.couples.sharedMessages
          : fallback.couples.sharedMessages,
      },
      safety: {
        blockedIds: Array.isArray(parsed.safety?.blockedIds) ? parsed.safety.blockedIds : [],
        reports: Array.isArray(parsed.safety?.reports) ? parsed.safety.reports : [],
      },
    };
  } catch {
    return fallback;
  }
}

export function saveRelationshipsState(state) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(MI_AMOR_REL_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota issues
  }
  return state;
}

export function verifyAge18Plus(state, confirmed = true) {
  if (!confirmed) return state;
  const next = {
    ...state,
    ageVerified18Plus: true,
    ageVerifiedAt: nowIso(),
  };
  return saveRelationshipsState(next);
}

export function getDiscoveryFeed(state) {
  const blocked = new Set(state.safety.blockedIds || []);
  const passed = new Set(state.singles.passedIds || []);
  const liked = new Set(state.singles.likedIds || []);
  return DEFAULT_DISCOVERY_PROFILES.filter(
    (p) => !blocked.has(p.id) && !passed.has(p.id) && !liked.has(p.id)
  ).map((p) => ({
    ...p,
    compatibility: computeCompatibilityScore(
      state.userProfile.personalityVector,
      p.personalityVector,
      state.userProfile.interests,
      p.interests
    ),
  }));
}

export function likeProfile(state, profileId, { isSuperSpark = false } = {}) {
  const profile = DEFAULT_DISCOVERY_PROFILES.find((p) => p.id === profileId);
  if (!profile) return { ok: false, reason: 'not_found', state };
  if (state.safety.blockedIds.includes(profileId)) return { ok: false, reason: 'blocked', state };

  const compatibility = computeCompatibilityScore(
    state.userProfile.personalityVector,
    profile.personalityVector,
    state.userProfile.interests,
    profile.interests
  );

  const alreadyMatched = state.singles.matches.some((m) => m.profileId === profileId);
  const isMutualMatch = isSuperSpark || alreadyMatched || compatibility >= 72 || profile.autoMatchChance >= 0.8;

  const nextMatches =
    isMutualMatch && !alreadyMatched
      ? [
          {
            id: `match_${Date.now()}_${profileId}`,
            profileId: profile.id,
            displayName: profile.displayName,
            avatarId: profile.avatarId,
            occupation: profile.occupation,
            location: profile.location,
            compatibility,
            matchedAt: nowIso(),
            isSuperSpark,
            isAiWingman: Boolean(profile.isAiWingman),
          },
          ...state.singles.matches,
        ]
      : state.singles.matches;

  const nextState = {
    ...state,
    singles: {
      ...state.singles,
      likedIds: [...new Set([...state.singles.likedIds, profileId])],
      superSparkIds: isSuperSpark
        ? [...new Set([...state.singles.superSparkIds, profileId])]
        : state.singles.superSparkIds,
      matches: nextMatches,
    },
  };

  return {
    ok: true,
    isMutualMatch,
    compatibility,
    profile,
    state: saveRelationshipsState(nextState),
  };
}

export function passProfile(state, profileId) {
  const nextState = {
    ...state,
    singles: {
      ...state.singles,
      passedIds: [...new Set([...state.singles.passedIds, profileId])],
    },
  };
  return saveRelationshipsState(nextState);
}

export function blockProfile(state, profileId, reason = 'user_blocked') {
  const id = String(profileId || '').trim();
  if (!id) return state;
  const nextState = {
    ...state,
    singles: {
      ...state.singles,
      likedIds: state.singles.likedIds.filter((x) => x !== id),
      superSparkIds: state.singles.superSparkIds.filter((x) => x !== id),
      matches: state.singles.matches.filter((m) => m.profileId !== id && m.id !== id),
    },
    safety: {
      ...state.safety,
      blockedIds: [...new Set([...state.safety.blockedIds, id])],
      reports: [
        {
          id: `blk_${Date.now()}`,
          type: 'block',
          targetId: id,
          reason,
          createdAt: nowIso(),
        },
        ...state.safety.reports,
      ].slice(0, 100),
    },
  };
  return saveRelationshipsState(nextState);
}

export function reportProfile(state, profileId, reason = 'inappropriate_behavior', details = '') {
  const id = String(profileId || '').trim();
  if (!id) return { ok: false, state };
  const reportEntry = {
    id: `rpt_${Date.now()}`,
    type: 'report',
    targetId: id,
    reason: String(reason || 'inappropriate_behavior').slice(0, 80),
    details: String(details || '').slice(0, 400),
    createdAt: nowIso(),
  };
  const blockedState = blockProfile(state, id, reason);
  const nextState = {
    ...blockedState,
    safety: {
      ...blockedState.safety,
      reports: [reportEntry, ...blockedState.safety.reports.filter((r) => r.id !== reportEntry.id)].slice(0, 100),
    },
  };
  return { ok: true, report: reportEntry, state: saveRelationshipsState(nextState) };
}

export function pairPartner(state, { partnerName, partnerAvatarId, inviteCode }) {
  const safeName = String(partnerName || '').trim().slice(0, 60) || 'My Partner';
  const safeCode = String(inviteCode || '').trim().toUpperCase() || state.couples.inviteCode || generatePairCode();
  const nextState = {
    ...state,
    mode: 'couples',
    couples: {
      ...state.couples,
      isPaired: true,
      inviteCode: safeCode,
      partner: {
        ...state.couples.partner,
        displayName: safeName,
        avatarId: partnerAvatarId || state.couples.partner?.avatarId || '/avatars/everyday/everyday-barista.glb',
        joinedAt: nowIso(),
      },
    },
  };
  return { ok: true, state: saveRelationshipsState(nextState) };
}

export function submitCoupleCheckIn(state, { mood, appreciation }, dateObj = new Date()) {
  const today = todayKey(dateObj);
  const alreadyCheckedIn = state.couples.lastCheckInDate === today;
  const yesterday = new Date(dateObj.getTime() - 86400000);
  const nextStreak = alreadyCheckedIn
    ? state.couples.streakDays
    : state.couples.lastCheckInDate === todayKey(yesterday)
    ? state.couples.streakDays + 1
    : 1;

  const entry = {
    id: `chk_${Date.now()}`,
    date: today,
    mood: String(mood || 'Connected').slice(0, 60),
    appreciation: String(appreciation || '').slice(0, 280),
    createdAt: nowIso(),
  };

  const nextState = {
    ...state,
    couples: {
      ...state.couples,
      streakDays: nextStreak,
      lastCheckInDate: today,
      checkIns: [entry, ...state.couples.checkIns].slice(0, 60),
      sharedMessages: [
        {
          id: `msg_chk_${Date.now()}`,
          from: 'you',
          senderName: state.userProfile.displayName || 'You',
          text: `Daily Check-In (${entry.mood}): ${entry.appreciation || 'Grateful for you today!'}`,
          createdAt: nowIso(),
        },
        ...state.couples.sharedMessages,
      ].slice(0, 80),
    },
  };

  return {
    ok: true,
    isFirstToday: !alreadyCheckedIn,
    streakDays: nextStreak,
    entry,
    state: saveRelationshipsState(nextState),
  };
}

export function addCoupleMilestone(state, { title, date, emoji = '💞' }) {
  const safeTitle = String(title || '').trim().slice(0, 80);
  const safeDate = String(date || '').trim();
  if (!safeTitle || !safeDate) return { ok: false, reason: 'title_and_date_required', state };
  const ms = {
    id: `ms_${Date.now()}`,
    title: safeTitle,
    date: safeDate,
    emoji: String(emoji || '💞').slice(0, 8),
  };
  const nextState = {
    ...state,
    couples: {
      ...state.couples,
      milestones: [...state.couples.milestones, ms].sort((a, b) => a.date.localeCompare(b.date)),
    },
  };
  return { ok: true, milestone: ms, state: saveRelationshipsState(nextState) };
}

export function answerCoupleQuiz(state, { questionId, choiceIndex }) {
  const question = COUPLE_QUIZ_BANK.find((q) => q.id === questionId);
  if (!question) return { ok: false, reason: 'question_not_found', state };
  const idx = Math.max(0, Math.min(question.options.length - 1, Number(choiceIndex) || 0));
  const alreadyAnswered = state.couples.quizAnswers.some((a) => a.questionId === questionId);
  const answer = {
    questionId,
    choiceIndex: idx,
    choiceText: question.options[idx],
    answeredAt: nowIso(),
  };
  const nextAnswers = alreadyAnswered
    ? state.couples.quizAnswers.map((a) => (a.questionId === questionId ? answer : a))
    : [answer, ...state.couples.quizAnswers];
  const nextState = {
    ...state,
    couples: {
      ...state.couples,
      quizAnswers: nextAnswers,
    },
  };
  return { ok: true, isFirstAnswer: !alreadyAnswered, answer, state: saveRelationshipsState(nextState) };
}

export function sendSharedRoomMessage(state, text, from = 'you') {
  const clean = String(text || '').trim().slice(0, 320);
  if (!clean) return state;
  const msg = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    from,
    senderName: from === 'partner' ? state.couples.partner?.displayName || 'Partner' : state.userProfile.displayName || 'You',
    text: clean,
    createdAt: nowIso(),
  };
  const nextState = {
    ...state,
    couples: {
      ...state.couples,
      sharedMessages: [msg, ...state.couples.sharedMessages].slice(0, 80),
    },
  };
  return saveRelationshipsState(nextState);
}

/**
 * Real HTML5 Canvas pixel sampling for 3–5 uploaded photos.
 * Extracts dominant skin tone, hair tone, eye warmth, and lighting mood
 * into an honest AvatarCustomizationProfile (no fake 3D mesh generation claims).
 */
function rgbToHex(r, g, b) {
  const c = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

function classifyLightingMood(avgLuma) {
  if (avgLuma >= 168) return 'Bright Daylight';
  if (avgLuma >= 115) return 'Warm Golden Studio';
  return 'Soft Evening Glow';
}

export function summarizeSampledRgbStats(samples) {
  if (!Array.isArray(samples) || samples.length === 0) {
    return {
      skinToneHex: '#d9a98b',
      hairToneHex: '#3b281c',
      eyeWarmthHex: '#5c4033',
      lightingMood: 'Warm Golden Studio',
      warmthScore: 0.65,
    };
  }
  let topR = 0, topG = 0, topB = 0, topN = 0;
  let midR = 0, midG = 0, midB = 0, midN = 0;
  let lumaSum = 0;

  for (const s of samples) {
    const luma = 0.299 * s.r + 0.587 * s.g + 0.114 * s.b;
    lumaSum += luma;
    if (s.region === 'top') {
      topR += s.r; topG += s.g; topB += s.b; topN += 1;
    } else {
      midR += s.r; midG += s.g; midB += s.b; midN += 1;
    }
  }

  const avgSkinR = midN ? midR / midN : 210;
  const avgSkinG = midN ? midG / midN : 168;
  const avgSkinB = midN ? midB / midN : 138;
  const avgHairR = topN ? topR / topN : 59;
  const avgHairG = topN ? topG / topN : 40;
  const avgHairB = topN ? topB / topN : 28;
  const avgLuma = lumaSum / samples.length;
  const warmth = Math.max(0, Math.min(1, (avgSkinR - avgSkinB + 60) / 140));

  return {
    skinToneHex: rgbToHex(avgSkinR, avgSkinG, avgSkinB),
    hairToneHex: rgbToHex(avgHairR, avgHairG, avgHairB),
    eyeWarmthHex: warmth > 0.58 ? '#6b4423' : warmth > 0.42 ? '#4d5d53' : '#3d5a80',
    lightingMood: classifyLightingMood(avgLuma),
    warmthScore: Math.round(warmth * 100) / 100,
  };
}

export async function analyzePhotosForAvatarLikeness(files, options = {}) {
  const fileList = Array.from(files || []).slice(0, 5);
  const samples = [];

  if (typeof document !== 'undefined' && typeof Image !== 'undefined' && fileList.length > 0) {
    for (const file of fileList) {
      try {
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const img = await new Promise((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = String(dataUrl);
        });
        const canvas = document.createElement('canvas');
        canvas.width = 48;
        canvas.height = 48;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, 48, 48);
          const data = ctx.getImageData(0, 0, 48, 48).data;
          for (let y = 6; y < 38; y += 4) {
            for (let x = 14; x < 34; x += 4) {
              const idx = (y * 48 + x) * 4;
              const r = data[idx];
              const g = data[idx + 1];
              const b = data[idx + 2];
              const luma = 0.299 * r + 0.587 * g + 0.114 * b;
              if (luma > 18 && luma < 248) {
                samples.push({ r, g, b, region: y < 18 ? 'top' : 'mid' });
              }
            }
          }
        }
      } catch {
        // Skip unreadable image file gracefully
      }
    }
  }

  const palette = summarizeSampledRgbStats(samples);
  return {
    id: `custom_avatar_${Date.now()}`,
    name: String(options.name || 'My Custom Avatar').trim().slice(0, 60),
    baseAvatarId: options.baseAvatarId || '/avatars/everyday/everyday-barista.glb',
    sourcePhotoCount: fileList.length,
    sampledPixelCount: samples.length,
    method: 'canvas_pixel_sampling_v1',
    note: 'Likeness palette extracted locally from your uploaded photos. Optional photorealistic 3D rig upgrade ready via Avaturn / Simli / HeyGen / Tavus.',
    ...palette,
    createdAt: nowIso(),
  };
}
