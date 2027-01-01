export const ICEBREAKER_PERSONALITY_STORAGE_KEY = 'sentaient_icebreaker_personality_v1';

export const ICEBREAKER_ROULETTE_CATEGORIES = [
  {
    id: 'DATING',
    label: 'Date',
    fullLabel: 'Date Roulette',
    colorHex: '#00D2FF',
    prompts: [
      'Shared comfort movie debate',
      'Signature cocktail swap',
      'Best live concert story',
      'First-date hot take showdown',
    ],
    stakes: 'Winner picks the first round or sparkling water.',
    perk: '2-for-1 First Round When Matched on Date Roulette',
  },
  {
    id: 'FRIENDSHIP',
    label: 'Friends',
    fullLabel: 'Friendship Roulette',
    colorHex: '#FFD600',
    prompts: [
      'Playlist swap challenge',
      'Co-op Venue Social Bingo stamp',
      'Late-night taco run pact',
      'Form an instant Trivia duo',
    ],
    stakes: 'Pair up to unlock the 10-Friend Swarm Bar Tab discount.',
    perk: 'Free Shot or Mocktail When You Complete a Bingo Row',
  },
  {
    id: 'RELATIONSHIP',
    label: 'Relation.',
    fullLabel: 'Relationship Roulette',
    colorHex: '#FF4D8D',
    prompts: [
      'Ideal Sunday morning ritual',
      'Two Truths & a Vibe guess',
      'Core value alignment check',
      'Dream dinner guest swap',
    ],
    stakes: 'Unlocks a quiet corner micro-table for real conversation.',
    perk: '2-for-1 Craft Cocktails at Partner Lounges',
  },
  {
    id: 'NETWORKING',
    label: 'Network',
    fullLabel: 'Networking Roulette',
    colorHex: '#00E676',
    prompts: [
      '30-second pitch battle',
      'Wildest industry hot take',
      'Warm intro exchange pact',
      'Top book or podcast pick',
    ],
    stakes: 'Loser owes a genuine warm intro to someone great.',
    perk: 'Priority Lounge Seating + 10% Off Express Bar',
  },
  {
    id: 'COFOUNDER',
    label: 'Co-Founder',
    fullLabel: 'Co-Founder Roulette',
    colorHex: '#FF9100',
    prompts: [
      '10-move Blitz Chess duel',
      'Build vs. Buy contrarian debate',
      '48-hour hackathon concept sprint',
      'Superpower complementarity check',
    ],
    stakes: 'Winner claims Lead Strategist for a weekend sprint.',
    perk: 'Reserved Whiteboarding Table + Espresso Rounds',
  },
  {
    id: 'HIRING',
    label: 'Hiring',
    fullLabel: 'Hiring Roulette',
    colorHex: '#D500F9',
    prompts: [
      'Fastest shipping win story',
      'Wildest career plot twist',
      'Dream team ritual pitch',
      'Skip-the-inbox coffee pact',
    ],
    stakes: 'Fast-track intro directly to the hiring lead.',
    perk: 'Complimentary Welcome Pour at Mixer Nights',
  },
  {
    id: 'JOB_SEEKER',
    label: 'Career',
    fullLabel: 'Career Seeker Roulette',
    colorHex: '#F50057',
    prompts: [
      'Unfair advantage 20s hook',
      'Side-project demo swap',
      'Shoot Street Dice for warm intro',
      'Dream startup radar check',
    ],
    stakes: 'Score an instant referral or mentor coffee walk.',
    perk: '15% Off Express Bar for Career Mixer Guests',
  },
  {
    id: 'SELLING',
    label: 'Deals',
    fullLabel: 'Deal / Selling Roulette',
    colorHex: '#2962FF',
    prompts: [
      '60-second ROI hook duel',
      'Checkers double-or-nothing',
      'Best objection-buster swap',
      'Partner bundle brainstorm',
    ],
    stakes: 'Winner gets priority demo slot & VIP lounge intro.',
    perk: 'VIP Booth Priority Hold + Covered First Drink',
  },
];

export function spinEmbedCategory(categoryId, randomFn = Math.random) {
  const cat =
    ICEBREAKER_ROULETTE_CATEGORIES.find((c) => c.id === categoryId) ||
    ICEBREAKER_ROULETTE_CATEGORIES[0];
  const promptIdx = Math.floor(randomFn() * cat.prompts.length);
  return {
    categoryId: cat.id,
    fullLabel: cat.fullLabel,
    colorHex: cat.colorHex,
    prompt: cat.prompts[promptIdx] || cat.prompts[0],
    stakes: cat.stakes,
    perk: cat.perk,
  };
}

export const ICEBREAKER_PERSONALITY_BURSTS = [
  {
    id: 'social_energy',
    title: 'Social Energy',
    accentHex: '#00ffcc',
    questions: [
      { id: 'se_1', prompt: 'I gain energy hopping between lively conversations with new people.', trait: 'extraversion' },
      { id: 'se_2', prompt: 'After an hour in a crowded venue, I crave a quiet corner or exit.', trait: 'extraversion', reverse: true },
      { id: 'se_3', prompt: 'My favorite nights start with zero itinerary and a last-minute invite.', trait: 'spontaneity' },
      { id: 'se_4', prompt: 'I strongly prefer a locked-in schedule over improvising on the fly.', trait: 'spontaneity', reverse: true },
      { id: 'se_5', prompt: 'I naturally break the ice when a group hits an awkward pause.', trait: 'extraversion' },
    ],
  },
  {
    id: 'curiosity_openness',
    title: 'Curiosity & Culture',
    accentHex: '#38bdf8',
    questions: [
      { id: 'co_1', prompt: 'I seek out unfamiliar music, cinema, or subcultures outside my comfort zone.', trait: 'openness' },
      { id: 'co_2', prompt: 'I love rabbit-hole debates about the future or wild "what-if" scenarios.', trait: 'abstractThinking' },
      { id: 'co_3', prompt: 'Familiar staples appeal to me far more than experimental trends.', trait: 'openness', reverse: true },
      { id: 'co_4', prompt: 'I get bored quickly in surface-level small talk.', trait: 'abstractThinking' },
      { id: 'co_5', prompt: 'Meeting someone with a very different worldview energizes me.', trait: 'openness' },
    ],
  },
  {
    id: 'empathy_warmth',
    title: 'Empathy & Core',
    accentHex: '#f472b6',
    questions: [
      { id: 'ew_1', prompt: 'Friends come to me first when they want to feel heard without judgment.', trait: 'agreeableness' },
      { id: 'ew_2', prompt: 'When plans blow up or tension spikes, I stay calm and grounded.', trait: 'emotionalStability' },
      { id: 'ew_3', prompt: 'Small slights or mood shifts tend to rattle me for a while.', trait: 'emotionalStability', reverse: true },
      { id: 'ew_4', prompt: 'I go out of my way to make solo newcomers feel included.', trait: 'agreeableness' },
      { id: 'ew_5', prompt: 'Winning an argument matters more than keeping everyone respected.', trait: 'agreeableness', reverse: true },
    ],
  },
  {
    id: 'drive_execution',
    title: 'Drive & Execution',
    accentHex: '#fbbf24',
    questions: [
      { id: 'de_1', prompt: 'When I commit to a goal, people can bet their calendar on my follow-through.', trait: 'conscientiousness' },
      { id: 'de_2', prompt: 'I prefer backing a high-upside moonshot over playing it safe.', trait: 'riskTolerance' },
      { id: 'de_3', prompt: 'I often start ideas that lose steam once detailed logistics kick in.', trait: 'conscientiousness', reverse: true },
      { id: 'de_4', prompt: 'Uncertain paths excite me more than predictable ladders.', trait: 'riskTolerance' },
      { id: 'de_5', prompt: 'I keep clear systems so nothing slips through the cracks.', trait: 'conscientiousness' },
    ],
  },
  {
    id: 'communication_style',
    title: 'Humor & Candor',
    accentHex: '#a855f7',
    questions: [
      { id: 'cs_1', prompt: 'I prefer blunt, honest feedback over sugar-coated politeness.', trait: 'directness' },
      { id: 'cs_2', prompt: 'Playful teasing and competitive games are how I bond fastest.', trait: 'playfulness' },
      { id: 'cs_3', prompt: 'I usually hint around an issue rather than bring it up directly.', trait: 'directness', reverse: true },
      { id: 'cs_4', prompt: 'Even in serious networking rooms, I bring humor into the mix.', trait: 'playfulness' },
      { id: 'cs_5', prompt: 'When someone challenges my hot take, I love debating it head-on.', trait: 'directness' },
    ],
  },
  {
    id: 'values_rhythm',
    title: 'Values & Rhythm',
    accentHex: '#10b981',
    questions: [
      { id: 'vr_1', prompt: 'In close bonds, giving independent space feels healthy and natural.', trait: 'attachmentSecurity' },
      { id: 'vr_2', prompt: 'Aligned core ethics matter more to me than instant spark.', trait: 'sharedValuesWeight' },
      { id: 'vr_3', prompt: 'Slow replies make me worry the other person is pulling away.', trait: 'attachmentSecurity', reverse: true },
      { id: 'vr_4', prompt: 'Trust is my default setting until someone proves otherwise.', trait: 'attachmentSecurity' },
      { id: 'vr_5', prompt: 'I build long-term circles around shared ambition and integrity.', trait: 'sharedValuesWeight' },
    ],
  },
];

const ALL_QUESTIONS = ICEBREAKER_PERSONALITY_BURSTS.flatMap((c) => c.questions);
const TRAIT_KEYS = [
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

export function evaluateEmbedPersonality(rawAnswers = {}) {
  const buckets = {};
  TRAIT_KEYS.forEach((k) => {
    buckets[k] = [];
  });

  let answeredCount = 0;
  for (const q of ALL_QUESTIONS) {
    const val = rawAnswers[q.id];
    if (typeof val === 'number' && val >= 1 && val <= 5) {
      answeredCount += 1;
      const scored = q.reverse ? 6 - val : val;
      buckets[q.trait].push(((scored - 1) / 4) * 100);
    }
  }

  const traitScores = {};
  for (const k of TRAIT_KEYS) {
    const arr = buckets[k];
    traitScores[k] =
      arr.length === 0 ? 50 : Math.round(arr.reduce((s, n) => s + n, 0) / arr.length);
  }

  const completedCategories = [];
  const categoryProgress = ICEBREAKER_PERSONALITY_BURSTS.map((cat) => {
    const answered = cat.questions.filter((q) => {
      const v = rawAnswers[q.id];
      return typeof v === 'number' && v >= 1 && v <= 5;
    }).length;
    const total = cat.questions.length;
    const completed = answered === total;
    if (completed) completedCategories.push(cat.id);
    return { categoryId: cat.id, title: cat.title, answered, total, pct: Math.round((answered / total) * 100), completed };
  });

  const totalQuestions = ALL_QUESTIONS.length;
  const completionPct = Math.round((answeredCount / totalQuestions) * 100);
  const confidenceTier =
    answeredCount >= totalQuestions
      ? 'Master Blueprint'
      : answeredCount >= 20
        ? 'High Precision'
        : answeredCount >= 10
          ? 'Calibrated'
          : 'Starter';

  let archetype = 'Uncharted Explorer';
  let archetypeTagline = 'Take a 45-second burst to unlock your match blueprint.';
  if (answeredCount >= 3) {
    if (traitScores.conscientiousness >= 68 && traitScores.riskTolerance >= 65) {
      archetype = 'The Venture Architect';
      archetypeTagline = 'High-conviction builder pairing strategic systems with bold execution.';
    } else if (traitScores.extraversion >= 68 && traitScores.playfulness >= 65) {
      archetype = 'The Kinetic Connector';
      archetypeTagline = 'Room catalyst who turns cold intros into instant banter.';
    } else if (traitScores.openness >= 68 && traitScores.abstractThinking >= 65) {
      archetype = 'The Visionary Polymath';
      archetypeTagline = 'Deeply curious explorer drawn to frontier ideas & culture.';
    } else if (traitScores.agreeableness >= 68 && traitScores.emotionalStability >= 65) {
      archetype = 'The Velvet Anchor';
      archetypeTagline = 'Steady, high-trust listener people gravitate toward in any crowd.';
    } else {
      archetype = 'The Balanced Strategist';
      archetypeTagline = 'Fluent across deep 1:1 conversations and competitive group nights.';
    }
  }

  return {
    traitScores,
    answeredCount,
    totalQuestions,
    completionPct,
    completedCategories,
    categoryProgress,
    confidenceTier,
    archetype,
    archetypeTagline,
  };
}

export function loadStoredPersonalityAnswers() {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(ICEBREAKER_PERSONALITY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveStoredPersonalityAnswers(answers) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(ICEBREAKER_PERSONALITY_STORAGE_KEY, JSON.stringify(answers || {}));
  } catch {
    // Ignore storage quota errors
  }
}

export const ICEBREAKER_TAUNTS = [
  { emoji: '🔥', caption: 'On Fire!' },
  { emoji: '💀', caption: 'KO!' },
  { emoji: '🎯', caption: 'Bullseye' },
  { emoji: '👑', caption: 'King of Room' },
  { emoji: '🎲', caption: 'High Roller' },
  { emoji: '😈', caption: 'Run It Back' },
  { emoji: '🥂', caption: 'Cheers!' },
  { emoji: '💥', caption: 'Boom!' },
  { emoji: '🃏', caption: 'Bluff Called' },
  { emoji: '👏', caption: 'GG!' },
];

export function playWebRPS(playerChoice, forcedRival, randomFn = Math.random) {
  const choices = ['ROCK', 'PAPER', 'SCISSORS'];
  const rivalChoice = forcedRival || choices[Math.floor(randomFn() * 3)];
  if (playerChoice === rivalChoice) {
    return { playerChoice, rivalChoice, outcome: 'DRAW' };
  }
  const win =
    (playerChoice === 'ROCK' && rivalChoice === 'SCISSORS') ||
    (playerChoice === 'PAPER' && rivalChoice === 'ROCK') ||
    (playerChoice === 'SCISSORS' && rivalChoice === 'PAPER');
  return { playerChoice, rivalChoice, outcome: win ? 'WIN' : 'LOSS' };
}

export function rollStreetDice(currentPoint = null, forcedRoll = null, randomFn = Math.random) {
  const d1 = forcedRoll ? forcedRoll[0] : 1 + Math.floor(randomFn() * 6);
  const d2 = forcedRoll ? forcedRoll[1] : 1 + Math.floor(randomFn() * 6);
  const sum = d1 + d2;
  if (currentPoint === null) {
    if (sum === 7 || sum === 11) {
      return { d1, d2, sum, outcome: 'WIN', nextPoint: null, banner: `NATURAL ${sum}! Instant Winner!` };
    }
    if (sum === 2 || sum === 3 || sum === 12) {
      return { d1, d2, sum, outcome: 'LOSS', nextPoint: null, banner: `CRAPS (${sum})! House Takes Pot.` };
    }
    return { d1, d2, sum, outcome: 'ROLL_AGAIN', nextPoint: sum, banner: `POINT SET AT ${sum}! Roll ${sum} before 7.` };
  }
  if (sum === currentPoint) {
    return { d1, d2, sum, outcome: 'WIN', nextPoint: null, banner: `HIT POINT ${sum}! Winner!` };
  }
  if (sum === 7) {
    return { d1, d2, sum, outcome: 'LOSS', nextPoint: null, banner: 'SEVEN OUT! Rival Takes Pot.' };
  }
  return { d1, d2, sum, outcome: 'ROLL_AGAIN', nextPoint: currentPoint, banner: `Rolled ${sum} — Point remains ${currentPoint}.` };
}

const SFX_PATTERNS = {
  wheel_tick: [{ f: 880, d: 0.035, delay: 0, t: 'triangle', g: 0.12 }],
  roulette_match: [
    { f: 523.25, d: 0.09, delay: 0, t: 'sine', g: 0.18 },
    { f: 783.99, d: 0.11, delay: 0.09, t: 'sine', g: 0.18 },
    { f: 1046.5, d: 0.2, delay: 0.18, t: 'triangle', g: 0.22 },
  ],
  dice_roll: [
    { f: 320, d: 0.04, delay: 0, t: 'square', g: 0.08 },
    { f: 410, d: 0.04, delay: 0.05, t: 'square', g: 0.08 },
    { f: 280, d: 0.05, delay: 0.1, t: 'square', g: 0.1 },
  ],
  victory_fanfare: [
    { f: 440, d: 0.08, delay: 0, t: 'triangle', g: 0.16 },
    { f: 659.25, d: 0.1, delay: 0.08, t: 'triangle', g: 0.18 },
    { f: 880, d: 0.24, delay: 0.17, t: 'sine', g: 0.22 },
  ],
  defeat_horn: [
    { f: 246.94, d: 0.14, delay: 0, t: 'sawtooth', g: 0.1 },
    { f: 196.0, d: 0.24, delay: 0.13, t: 'sawtooth', g: 0.12 },
  ],
  taunt_pop: [
    { f: 587.33, d: 0.05, delay: 0, t: 'sine', g: 0.14 },
    { f: 880, d: 0.08, delay: 0.05, t: 'sine', g: 0.16 },
  ],
  card_deal: [{ f: 640, d: 0.04, delay: 0, t: 'sine', g: 0.1 }],
};

export function playIcebreakerSFX(effect, muted = false) {
  if (muted || typeof window === 'undefined') return;
  const tones = SFX_PATTERNS[effect];
  if (!tones) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime || 0;
    tones.forEach((step) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = step.t;
      osc.frequency.setValueAtTime(step.f, now + step.delay);
      gain.gain.setValueAtTime(step.g, now + step.delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + step.delay + step.d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + step.delay);
      osc.stop(now + step.delay + step.d);
    });
  } catch {
    // Non-blocking when browser autoplay blocks audio
  }
}

export const LIVE_VENUE_SWARMS = [
  {
    id: 'neon-underground',
    name: 'Neon Underground',
    neighborhood: 'Arts District',
    checkIns: 42,
    target: 50,
    waitMins: 12,
    cover: '$10',
    perk: '50% Off First Cocktail + VIP Line-Skip',
    openTable: 'Talking A24 Movies & Trivia (2/5 seats)',
  },
  {
    id: 'electric-rooftop',
    name: 'Electric Rooftop Lounge',
    neighborhood: 'Downtown',
    checkIns: 24,
    target: 30,
    waitMins: 8,
    cover: 'Free w/ Pass',
    perk: '2-for-1 Category Roulette Match Drinks',
    openTable: 'Casual Chess & Founders Mixer (3/4 seats)',
  },
];

export function generateIcebreakerEmbedSnippet({
  venueId = 'neon-underground',
  defaultTab = 'roulette',
  accentColor = '#00ffcc',
} = {}) {
  const safeVenue = encodeURIComponent(String(venueId).trim() || 'neon-underground');
  const safeTab = encodeURIComponent(String(defaultTab).trim() || 'roulette');
  const safeColor = encodeURIComponent(String(accentColor).trim() || '#00ffcc');
  return `<iframe src="https://sentaient.com/embed/icebreaker?venue=${safeVenue}&tab=${safeTab}&color=${safeColor}" width="400" height="620" style="border:0;border-radius:18px;overflow:hidden;" allow="clipboard-write" title="Icebreaker Venue Hub"></iframe>`;
}
