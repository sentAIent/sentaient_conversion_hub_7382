export type PersonalityCategoryId =
  | 'openness'
  | 'conscientiousness'
  | 'extraversion'
  | 'agreeableness'
  | 'emotional_resilience'
  | 'decision_style'
  | 'leadership_workstyle'
  | 'motivation_values';

export type LikertValue = 1 | 2 | 3 | 4 | 5;

export interface PersonalityCategory {
  id: PersonalityCategoryId;
  title: string;
  shortTitle: string;
  subtitle: string;
  accentColor: string;
  badgeLabel: string;
  questionCount: number;
  highLabel: string;
  lowLabel: string;
}

export interface PersonalityQuestion {
  id: string;
  categoryId: PersonalityCategoryId;
  prompt: string;
  conversationalPrompt: string;
  facet: string;
  reverseScored: boolean;
}

export interface PersonalityAnswer {
  value: LikertValue;
  source: 'quiz' | 'conversation';
  answeredAt: string;
  note?: string;
}

export interface ConversationCategorySignal {
  sum: number;
  weight: number;
  turnCount: number;
  recentEvidence: string[];
}

export interface PersonalityEvaluationState {
  version: number;
  answers: Record<string, PersonalityAnswer>;
  conversationSignals: Record<PersonalityCategoryId, ConversationCategorySignal>;
  conversationTurnsAnalyzed: number;
  activeConversationalQuestionId: string | null;
  updatedAt: string;
}

export interface CategoryScoreReport {
  categoryId: PersonalityCategoryId;
  title: string;
  shortTitle: string;
  subtitle: string;
  accentColor: string;
  highLabel: string;
  lowLabel: string;
  answeredCount: number;
  totalCount: number;
  percentComplete: number;
  status: 'not_started' | 'in_progress' | 'completed';
  quizScore: number | null;
  conversationScore: number | null;
  combinedScore: number | null;
  band: 'Very High' | 'High' | 'Moderate' | 'Developing / Low' | 'Unassessed';
  confidence: number;
  conversationTurnCount: number;
  recentEvidence: string[];
  descriptor: string;
}

export interface CognitiveAxisSummary {
  code: string;
  leftPole: string;
  rightPole: string;
  chosenPole: string;
  clarityPercent: number;
}

export interface PersonalityReport {
  totalQuestions: number;
  answeredQuestions: number;
  remainingQuestions: number;
  overallPercent: number;
  completedCategories: number;
  inProgressCategories: number;
  notStartedCategories: number;
  overallConfidence: number;
  conversationTurnsAnalyzed: number;
  activeConversationalQuestionId: string | null;
  categories: CategoryScoreReport[];
  nextRecommendedCategory: CategoryScoreReport | null;
  nextUnansweredQuestion: PersonalityQuestion | null;
  cognitiveStyleCode: string;
  cognitiveAxes: CognitiveAxisSummary[];
  archetype: {
    name: string;
    tagline: string;
    summary: string;
  };
  topStrengths: Array<{ categoryId: PersonalityCategoryId; title: string; score: number; insight: string }>;
  growthEdges: Array<{ categoryId: PersonalityCategoryId; title: string; score: number; insight: string }>;
  mayaAdaptationTips: string[];
  updatedAt: string;
}

export const PERSONALITY_STORAGE_KEY = 'sentaient_maya_personality_eval_v1';
export const PERSONALITY_CHANGE_EVENT = 'sentaient-maya-personality-change';

export const PERSONALITY_CATEGORIES: PersonalityCategory[] = [
  {
    id: 'openness',
    title: 'Curiosity & Creative Vision',
    shortTitle: 'Vision & Curiosity',
    subtitle: 'Original thinking, abstract synthesis, and appetite for novel ideas',
    accentColor: '#38bdf8',
    badgeLabel: 'Big Five: Openness',
    questionCount: 6,
    highLabel: 'Visionary & Exploratory',
    lowLabel: 'Grounded & Practical',
  },
  {
    id: 'conscientiousness',
    title: 'Execution & Self-Discipline',
    shortTitle: 'Execution',
    subtitle: 'Structure, follow-through, precision, and operational reliability',
    accentColor: '#34d399',
    badgeLabel: 'Big Five: Conscientiousness',
    questionCount: 6,
    highLabel: 'Methodical & Reliable',
    lowLabel: 'Flexible & Improvisational',
  },
  {
    id: 'extraversion',
    title: 'Social Energy & Presence',
    shortTitle: 'Social Energy',
    subtitle: 'Interpersonal momentum, expressiveness, and outward recharge',
    accentColor: '#f59e0b',
    badgeLabel: 'Big Five: Extraversion',
    questionCount: 6,
    highLabel: 'Socially Energized & Outward',
    lowLabel: 'Reflective & Deep-Focus',
  },
  {
    id: 'agreeableness',
    title: 'Empathy & Collaboration',
    shortTitle: 'Empathy',
    subtitle: 'Perspective-taking, diplomacy, trust, and cooperative harmony',
    accentColor: '#a78bfa',
    badgeLabel: 'Big Five: Agreeableness',
    questionCount: 6,
    highLabel: 'Diplomatic & Supportive',
    lowLabel: 'Challenging & Candid',
  },
  {
    id: 'emotional_resilience',
    title: 'Composure & Stress Resilience',
    shortTitle: 'Resilience',
    subtitle: 'Calm under pressure, emotional equilibrium, and setback recovery',
    accentColor: '#22d3ee',
    badgeLabel: 'Big Five: Stability',
    questionCount: 6,
    highLabel: 'Calm & Unshakeable',
    lowLabel: 'Alert & High-Sensitivity',
  },
  {
    id: 'decision_style',
    title: 'Analytical vs. Intuitive Judgment',
    shortTitle: 'Judgment Style',
    subtitle: 'First-principles evidence modeling versus rapid intuitive leaps',
    accentColor: '#818cf8',
    badgeLabel: 'Cognitive Axis',
    questionCount: 6,
    highLabel: 'Data & First-Principles Driven',
    lowLabel: 'Intuitive & Instinct-Led',
  },
  {
    id: 'leadership_workstyle',
    title: 'Leadership & Autonomy',
    shortTitle: 'Leadership',
    subtitle: 'Strategic ownership, empowerment, accountability, and pace-setting',
    accentColor: '#fb7185',
    badgeLabel: 'Workstyle & Agency',
    questionCount: 6,
    highLabel: 'Autonomous & Decisive Leader',
    lowLabel: 'Collaborative Specialist',
  },
  {
    id: 'motivation_values',
    title: 'Core Drivers & Communication',
    shortTitle: 'Drivers & Candor',
    subtitle: 'Long-term purpose, mastery orientation, and direct feedback preference',
    accentColor: '#fbbf24',
    badgeLabel: 'Values & Alignment',
    questionCount: 6,
    highLabel: 'Purpose & Mastery Driven',
    lowLabel: 'Harmony & Near-Term Pragmatic',
  },
];

export const PERSONALITY_QUESTIONS: PersonalityQuestion[] = [
  // 1. Openness
  {
    id: 'openness_1',
    categoryId: 'openness',
    prompt: 'I actively seek unconventional ideas and fresh mental models rather than relying on familiar playbooks.',
    conversationalPrompt: 'When tackling an unfamiliar challenge, do you gravitate toward inventing fresh frameworks or sticking with proven playbooks?',
    facet: 'Ideation & Novelty',
    reverseScored: false,
  },
  {
    id: 'openness_2',
    categoryId: 'openness',
    prompt: 'I enjoy connecting concepts across unrelated industries, sciences, or arts to spot hidden patterns.',
    conversationalPrompt: 'Do you often find yourself borrowing ideas from totally different fields to solve a problem at hand?',
    facet: 'Cross-Domain Synthesis',
    reverseScored: false,
  },
  {
    id: 'openness_3',
    categoryId: 'openness',
    prompt: 'Ambiguous, open-ended questions energize me more than strictly defined checklists.',
    conversationalPrompt: 'How do you feel about open-ended ambiguity versus having crisp, step-by-step requirements?',
    facet: 'Cognitive Exploration',
    reverseScored: false,
  },
  {
    id: 'openness_4',
    categoryId: 'openness',
    prompt: 'I would rather test an ambitious prototype than keep polishing a safe status quo.',
    conversationalPrompt: 'Are you usually drawn toward bold experiments even when a safe routine already works?',
    facet: 'Creative Risk-Taking',
    reverseScored: false,
  },
  {
    id: 'openness_5',
    categoryId: 'openness',
    prompt: 'I prefer sticking closely to established routines and feel uneasy when plans keep shifting.',
    conversationalPrompt: 'Do steady, predictable routines make you feel noticeably more comfortable than constant experimentation?',
    facet: 'Preference for Familiarity',
    reverseScored: true,
  },
  {
    id: 'openness_6',
    categoryId: 'openness',
    prompt: 'Theoretical or philosophical "what-if" conversations quickly lose my interest.',
    conversationalPrompt: 'Do abstract "what-if" discussions pull you in, or do they feel like a distraction from practical work?',
    facet: 'Abstract Engagement',
    reverseScored: true,
  },

  // 2. Conscientiousness
  {
    id: 'conscientiousness_1',
    categoryId: 'conscientiousness',
    prompt: 'Once I commit to a milestone, I build concrete checkpoints and see it through to completion.',
    conversationalPrompt: 'Once you set an important goal, how structured are your checkpoints for making sure nothing slips?',
    facet: 'Follow-Through & Grit',
    reverseScored: false,
  },
  {
    id: 'conscientiousness_2',
    categoryId: 'conscientiousness',
    prompt: 'Before starting complex work, I organize priorities, edge cases, and timelines clearly.',
    conversationalPrompt: 'Before diving into a big initiative, do you usually map out timelines and dependencies first?',
    facet: 'Order & Planning',
    reverseScored: false,
  },
  {
    id: 'conscientiousness_3',
    categoryId: 'conscientiousness',
    prompt: 'Small inaccuracies or sloppy details bother me until I verify and clean them up.',
    conversationalPrompt: 'When you review finished work, how quickly do subtle formatting errors or edge-case flaws catch your eye?',
    facet: 'Precision & Standards',
    reverseScored: false,
  },
  {
    id: 'conscientiousness_4',
    categoryId: 'conscientiousness',
    prompt: 'People can count on me to deliver ahead of deadline without needing reminders.',
    conversationalPrompt: 'In a team setting, are you usually the person finishing early or working closest to the deadline rush?',
    facet: 'Reliability',
    reverseScored: false,
  },
  {
    id: 'conscientiousness_5',
    categoryId: 'conscientiousness',
    prompt: 'I frequently put off tedious administrative tasks until urgency forces my hand.',
    conversationalPrompt: 'How often do routine admin tasks wait until the very last moment before getting done?',
    facet: 'Task Initiation',
    reverseScored: true,
  },
  {
    id: 'conscientiousness_6',
    categoryId: 'conscientiousness',
    prompt: 'My workspace, notes, or files often feel scattered when projects get busy.',
    conversationalPrompt: 'When things speed up, do your systems and notes stay tidy or get scattered until the sprint ends?',
    facet: 'Systematic Organization',
    reverseScored: true,
  },

  // 3. Extraversion
  {
    id: 'extraversion_1',
    categoryId: 'extraversion',
    prompt: 'Lively brainstorming rooms and active group discussions leave me feeling noticeably energized.',
    conversationalPrompt: 'After an hour of lively group brainstorming, do you walk away energized or ready for quiet solitude?',
    facet: 'Social Vitality',
    reverseScored: false,
  },
  {
    id: 'extraversion_2',
    categoryId: 'extraversion',
    prompt: 'I naturally speak up early in meetings and enjoy steering the room into conversation.',
    conversationalPrompt: 'In a new meeting room, do you tend to jump into the discussion early or observe first?',
    facet: 'Assertive Presence',
    reverseScored: false,
  },
  {
    id: 'extraversion_3',
    categoryId: 'extraversion',
    prompt: 'I enjoy initiating conversations with new people at conferences, dinners, or client events.',
    conversationalPrompt: 'How natural does it feel for you to walk up and start a conversation with someone new at an event?',
    facet: 'Gregariousness',
    reverseScored: false,
  },
  {
    id: 'extraversion_4',
    categoryId: 'extraversion',
    prompt: 'I think out loud and sharpen my perspective faster by talking it through with others.',
    conversationalPrompt: 'Do you develop your sharpest ideas by thinking out loud with someone else, or quietly on your own?',
    facet: 'Expressive Processing',
    reverseScored: false,
  },
  {
    id: 'extraversion_5',
    categoryId: 'extraversion',
    prompt: 'Extended socializing quickly drains my battery and makes me crave uninterrupted solo time.',
    conversationalPrompt: 'Does back-to-back social interaction drain your energy quickly so you need quiet solo time to recharge?',
    facet: 'Solitude Recharge',
    reverseScored: true,
  },
  {
    id: 'extraversion_6',
    categoryId: 'extraversion',
    prompt: 'I usually keep my thoughts reserved unless someone specifically asks me to weigh in.',
    conversationalPrompt: 'Do you prefer holding your perspective back until invited, or sharing reactions spontaneously?',
    facet: 'Reserved Demeanor',
    reverseScored: true,
  },

  // 4. Agreeableness
  {
    id: 'agreeableness_1',
    categoryId: 'agreeableness',
    prompt: 'During disagreements, I instinctively try to understand the other person’s underlying concerns.',
    conversationalPrompt: 'When tension rises in a disagreement, how naturally do you pause to see the situation through the other side’s eyes?',
    facet: 'Perspective-Taking',
    reverseScored: false,
  },
  {
    id: 'agreeableness_2',
    categoryId: 'agreeableness',
    prompt: 'I look for win-win outcomes and shared momentum rather than treating negotiations as zero-sum.',
    conversationalPrompt: 'In a tough negotiation, do you aim first for a win-win bridge or push strictly for maximum leverage?',
    facet: 'Cooperative Diplomacy',
    reverseScored: false,
  },
  {
    id: 'agreeableness_3',
    categoryId: 'agreeableness',
    prompt: 'Colleagues or friends routinely come to me because they know I listen without judgment.',
    conversationalPrompt: 'Do people around you often turn to you as a calm, non-judgmental sounding board?',
    facet: 'Warmth & Empathy',
    reverseScored: false,
  },
  {
    id: 'agreeableness_4',
    categoryId: 'agreeableness',
    prompt: 'I generally assume positive intent in people until concrete actions prove otherwise.',
    conversationalPrompt: 'When meeting someone new in business or life, is your default starting posture open trust or cautious skepticism?',
    facet: 'Interpersonal Trust',
    reverseScored: false,
  },
  {
    id: 'agreeableness_5',
    categoryId: 'agreeableness',
    prompt: 'I prioritize winning the argument or proving the flaw over preserving the tone of the discussion.',
    conversationalPrompt: 'When someone states an idea you disagree with, does factual correction come ahead of softening the delivery?',
    facet: 'Debate Bluntness',
    reverseScored: true,
  },
  {
    id: 'agreeableness_6',
    categoryId: 'agreeableness',
    prompt: 'I tend to question people’s hidden motives early before extending trust.',
    conversationalPrompt: 'Do you find yourself scanning for hidden angles or motives early in new relationships?',
    facet: 'Guarded Skepticism',
    reverseScored: true,
  },

  // 5. Emotional Resilience
  {
    id: 'emotional_resilience_1',
    categoryId: 'emotional_resilience',
    prompt: 'When an urgent crisis hits, my tone and thinking stay steady while others get flustered.',
    conversationalPrompt: 'When something breaks urgently under a tight deadline, how steady does your internal calm stay?',
    facet: 'Crisis Composure',
    reverseScored: false,
  },
  {
    id: 'emotional_resilience_2',
    categoryId: 'emotional_resilience',
    prompt: 'After a frustrating setback or tough loss, I reset quickly and focus on the next move.',
    conversationalPrompt: 'After a painful setback, how quickly are you able to shake it off and lock onto your next move?',
    facet: 'Bounce-Back Speed',
    reverseScored: false,
  },
  {
    id: 'emotional_resilience_3',
    categoryId: 'emotional_resilience',
    prompt: 'My day-to-day mood stays fairly even even during high-pressure sprints.',
    conversationalPrompt: 'During demanding high-stakes weeks, does your mood hold steady or swing with each surprise?',
    facet: 'Affective Stability',
    reverseScored: false,
  },
  {
    id: 'emotional_resilience_4',
    categoryId: 'emotional_resilience',
    prompt: 'Sharp criticism gives me useful signal without lingering as self-doubt.',
    conversationalPrompt: 'When you get blunt critical feedback, does it feel mostly like data to use, or does it sting for a while?',
    facet: 'Feedback Equanimity',
    reverseScored: false,
  },
  {
    id: 'emotional_resilience_5',
    categoryId: 'emotional_resilience',
    prompt: 'I often replay stressful conversations or "what could go wrong" scenarios long after the moment passes.',
    conversationalPrompt: 'Do stressful moments or tense conversations tend to replay in your mind afterward?',
    facet: 'Stress Rumination',
    reverseScored: true,
  },
  {
    id: 'emotional_resilience_6',
    categoryId: 'emotional_resilience',
    prompt: 'Sudden uncertainty easily raises my stress and disrupts my focus.',
    conversationalPrompt: 'When key variables stay uncertain late in a project, how much does that weigh on your focus?',
    facet: 'Uncertainty Reactivity',
    reverseScored: true,
  },

  // 6. Decision Style (Analytical vs Intuitive)
  {
    id: 'decision_style_1',
    categoryId: 'decision_style',
    prompt: 'I prefer breaking high-stakes choices down into explicit metrics, probabilities, and trade-offs.',
    conversationalPrompt: 'For a major financial or strategic decision, do you build a structured pros/cons or probability model first?',
    facet: 'Quantitative Rigor',
    reverseScored: false,
  },
  {
    id: 'decision_style_2',
    categoryId: 'decision_style',
    prompt: 'Before endorsing a strategy, I test its root assumptions from first principles.',
    conversationalPrompt: 'When someone pitches an exciting plan, do you instinctively stress-test the core assumptions underneath it?',
    facet: 'First-Principles Audit',
    reverseScored: false,
  },
  {
    id: 'decision_style_3',
    categoryId: 'decision_style',
    prompt: 'I consciously separate verifiable facts from wishful thinking or hype.',
    conversationalPrompt: 'How disciplined are you about stripping out hype and demanding hard evidence before deciding?',
    facet: 'Evidence Discipline',
    reverseScored: false,
  },
  {
    id: 'decision_style_4',
    categoryId: 'decision_style',
    prompt: 'When data contradicts my initial hunch, I change course without ego.',
    conversationalPrompt: 'If clear numbers go against your favorite hypothesis, how easily do you pivot without hesitation?',
    facet: 'Bayesian Updating',
    reverseScored: false,
  },
  {
    id: 'decision_style_5',
    categoryId: 'decision_style',
    prompt: 'I usually rely on rapid gut feel first and look for supporting reasons afterward.',
    conversationalPrompt: 'Do most of your big calls come from an immediate gut instinct first, or deliberate step-by-step analysis?',
    facet: 'Instinct-First Judgment',
    reverseScored: true,
  },
  {
    id: 'decision_style_6',
    categoryId: 'decision_style',
    prompt: 'Detailed spreadsheets or formal decision matrices slow me down more than they help.',
    conversationalPrompt: 'Do structured decision frameworks sharpen your clarity, or feel like unnecessary friction?',
    facet: 'Heuristic Spontaneity',
    reverseScored: true,
  },

  // 7. Leadership & Autonomy
  {
    id: 'leadership_workstyle_1',
    categoryId: 'leadership_workstyle',
    prompt: 'When no one is clearly in charge, I naturally step up to set direction and align people.',
    conversationalPrompt: 'When a group stalls without clear ownership, how often are you the one who steps forward to organize the next move?',
    facet: 'Ownership Initiative',
    reverseScored: false,
  },
  {
    id: 'leadership_workstyle_2',
    categoryId: 'leadership_workstyle',
    prompt: 'I do my best work when given high autonomy and clear outcome targets rather than close supervision.',
    conversationalPrompt: 'Do you thrive best with wide autonomy over how you reach an outcome, or closer step-by-step alignment?',
    facet: 'Autonomy Drive',
    reverseScored: false,
  },
  {
    id: 'leadership_workstyle_3',
    categoryId: 'leadership_workstyle',
    prompt: 'I make firm calls with incomplete 70% information instead of letting teams stall waiting for 100% certainty.',
    conversationalPrompt: 'When you only have about 70% of the facts, are you comfortable making the call to keep momentum moving?',
    facet: 'Bias to Action',
    reverseScored: false,
  },
  {
    id: 'leadership_workstyle_4',
    categoryId: 'leadership_workstyle',
    prompt: 'I enjoy delegating outcomes clearly and trusting capable teammates to own their execution.',
    conversationalPrompt: 'How naturally do you delegate real ownership to others versus holding onto critical execution yourself?',
    facet: 'Empowering Delegation',
    reverseScored: false,
  },
  {
    id: 'leadership_workstyle_5',
    categoryId: 'leadership_workstyle',
    prompt: 'I prefer following well-defined guidance from others rather than carrying final accountability for a team’s direction.',
    conversationalPrompt: 'Do you enjoy carrying ultimate accountability for the direction of a project, or contributing as a focused specialist?',
    facet: 'Guided Contributor Preference',
    reverseScored: true,
  },
  {
    id: 'leadership_workstyle_6',
    categoryId: 'leadership_workstyle',
    prompt: 'I struggle to let go of details and tend to hover when someone else owns an important deliverable.',
    conversationalPrompt: 'When someone else handles a high-stakes task for you, is it easy or tough to step back and let them run it?',
    facet: 'Control Retention',
    reverseScored: true,
  },

  // 8. Core Drivers & Communication
  {
    id: 'motivation_values_1',
    categoryId: 'motivation_values',
    prompt: 'Building lasting impact and mastery matters far more to me than chasing quick short-term wins.',
    conversationalPrompt: 'What motivates you more right now: compounding long-term mastery and legacy, or capturing fast immediate wins?',
    facet: 'Legacy & Mastery',
    reverseScored: false,
  },
  {
    id: 'motivation_values_2',
    categoryId: 'motivation_values',
    prompt: 'I prefer direct, transparent feedback—even when uncomfortable—so we can improve fast.',
    conversationalPrompt: 'With people you work closely with, do you prefer ultra-direct candor or softer diplomatic phrasing?',
    facet: 'Radical Candor',
    reverseScored: false,
  },
  {
    id: 'motivation_values_3',
    categoryId: 'motivation_values',
    prompt: 'I continuously invest spare energy into learning new capabilities, tools, or craft.',
    conversationalPrompt: 'Outside urgent obligations, how much pull do you feel to keep upgrading your skills and edge?',
    facet: 'Growth Orientation',
    reverseScored: false,
  },
  {
    id: 'motivation_values_4',
    categoryId: 'motivation_values',
    prompt: 'I make choices aligned with my core principles even if it costs popularity in the room.',
    conversationalPrompt: 'When conviction clashes with consensus in a room, do you voice the principled stance anyway?',
    facet: 'Principled Integrity',
    reverseScored: false,
  },
  {
    id: 'motivation_values_5',
    categoryId: 'motivation_values',
    prompt: 'External applause or quick status signals drive my choices more than quiet personal conviction.',
    conversationalPrompt: 'How much does outside recognition weigh into your choices compared with your own internal scorecard?',
    facet: 'Extrinsic Validation',
    reverseScored: true,
  },
  {
    id: 'motivation_values_6',
    categoryId: 'motivation_values',
    prompt: 'I often soften or hold back important critique to avoid any awkwardness in conversation.',
    conversationalPrompt: 'When something needs honest critique, do you deliver it directly or hold parts back to avoid awkwardness?',
    facet: 'Conflict Avoidance',
    reverseScored: true,
  },
];

const QUESTION_MAP = new Map<string, PersonalityQuestion>(PERSONALITY_QUESTIONS.map((q) => [q.id, q]));

function emptySignals(): Record<PersonalityCategoryId, ConversationCategorySignal> {
  return {
    openness: { sum: 0, weight: 0, turnCount: 0, recentEvidence: [] },
    conscientiousness: { sum: 0, weight: 0, turnCount: 0, recentEvidence: [] },
    extraversion: { sum: 0, weight: 0, turnCount: 0, recentEvidence: [] },
    agreeableness: { sum: 0, weight: 0, turnCount: 0, recentEvidence: [] },
    emotional_resilience: { sum: 0, weight: 0, turnCount: 0, recentEvidence: [] },
    decision_style: { sum: 0, weight: 0, turnCount: 0, recentEvidence: [] },
    leadership_workstyle: { sum: 0, weight: 0, turnCount: 0, recentEvidence: [] },
    motivation_values: { sum: 0, weight: 0, turnCount: 0, recentEvidence: [] },
  };
}

export function createInitialPersonalityState(): PersonalityEvaluationState {
  return {
    version: 1,
    answers: {},
    conversationSignals: emptySignals(),
    conversationTurnsAnalyzed: 0,
    activeConversationalQuestionId: null,
    updatedAt: new Date().toISOString(),
  };
}

function normalizeState(raw: unknown): PersonalityEvaluationState {
  const base = createInitialPersonalityState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  const answers: Record<string, PersonalityAnswer> = {};
  if (obj.answers && typeof obj.answers === 'object') {
    for (const [k, v] of Object.entries(obj.answers as Record<string, any>)) {
      if (QUESTION_MAP.has(k) && v && Number(v.value) >= 1 && Number(v.value) <= 5) {
        answers[k] = {
          value: Math.round(Number(v.value)) as LikertValue,
          source: v.source === 'conversation' ? 'conversation' : 'quiz',
          answeredAt: typeof v.answeredAt === 'string' ? v.answeredAt : new Date().toISOString(),
          note: typeof v.note === 'string' ? v.note : undefined,
        };
      }
    }
  }
  const signals = emptySignals();
  if (obj.conversationSignals && typeof obj.conversationSignals === 'object') {
    const rawSigs = obj.conversationSignals as Record<string, any>;
    for (const cat of PERSONALITY_CATEGORIES) {
      const s = rawSigs[cat.id];
      if (s && typeof s === 'object') {
        signals[cat.id] = {
          sum: Number.isFinite(Number(s.sum)) ? Number(s.sum) : 0,
          weight: Number.isFinite(Number(s.weight)) ? Math.max(0, Number(s.weight)) : 0,
          turnCount: Number.isFinite(Number(s.turnCount)) ? Math.max(0, Number(s.turnCount)) : 0,
          recentEvidence: Array.isArray(s.recentEvidence)
            ? s.recentEvidence.slice(0, 6).map((x: unknown) => String(x))
            : [],
        };
      }
    }
  }
  return {
    version: 1,
    answers,
    conversationSignals: signals,
    conversationTurnsAnalyzed: Number.isFinite(Number(obj.conversationTurnsAnalyzed))
      ? Math.max(0, Number(obj.conversationTurnsAnalyzed))
      : 0,
    activeConversationalQuestionId:
      typeof obj.activeConversationalQuestionId === 'string' &&
      QUESTION_MAP.has(obj.activeConversationalQuestionId)
        ? obj.activeConversationalQuestionId
        : null,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };
}

export function loadPersonalityEvaluation(): PersonalityEvaluationState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createInitialPersonalityState();
  }
  try {
    const raw = window.localStorage.getItem(PERSONALITY_STORAGE_KEY);
    if (!raw) return createInitialPersonalityState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return createInitialPersonalityState();
  }
}

export function savePersonalityEvaluation(state: PersonalityEvaluationState): PersonalityEvaluationState {
  const normalized = normalizeState({ ...state, updatedAt: new Date().toISOString() });
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(PERSONALITY_STORAGE_KEY, JSON.stringify(normalized));
      window.dispatchEvent(new CustomEvent(PERSONALITY_CHANGE_EVENT, { detail: normalized }));
    } catch {
      // ignore storage quota errors
    }
  }
  return normalized;
}

export function resetPersonalityEvaluation(): PersonalityEvaluationState {
  return savePersonalityEvaluation(createInitialPersonalityState());
}

export function getQuestionsForCategory(categoryId: PersonalityCategoryId): PersonalityQuestion[] {
  return PERSONALITY_QUESTIONS.filter((q) => q.categoryId === categoryId);
}

export function recordQuizAnswer(
  state: PersonalityEvaluationState,
  questionId: string,
  value: number,
  source: 'quiz' | 'conversation' = 'quiz',
  note?: string
): PersonalityEvaluationState {
  if (!QUESTION_MAP.has(questionId)) return state;
  const clamped = Math.max(1, Math.min(5, Math.round(value))) as LikertValue;
  return {
    ...state,
    answers: {
      ...state.answers,
      [questionId]: {
        value: clamped,
        source,
        answeredAt: new Date().toISOString(),
        note: note?.trim() ? note.trim().slice(0, 180) : undefined,
      },
    },
    activeConversationalQuestionId:
      state.activeConversationalQuestionId === questionId ? null : state.activeConversationalQuestionId,
    updatedAt: new Date().toISOString(),
  };
}

export function setActiveConversationalQuestion(
  state: PersonalityEvaluationState,
  questionId: string | null
): PersonalityEvaluationState {
  return {
    ...state,
    activeConversationalQuestionId: questionId && QUESTION_MAP.has(questionId) ? questionId : null,
    updatedAt: new Date().toISOString(),
  };
}

export function recordConversationObservation(
  state: PersonalityEvaluationState,
  observation: {
    categoryId: PersonalityCategoryId;
    questionId?: string;
    score1to5?: number;
    delta?: number;
    weight?: number;
    evidence?: string;
  }
): PersonalityEvaluationState {
  let nextState = state;
  if (observation.questionId && observation.score1to5 !== undefined) {
    nextState = recordQuizAnswer(
      nextState,
      observation.questionId,
      observation.score1to5,
      'conversation',
      observation.evidence
    );
  }
  const cat = PERSONALITY_CATEGORIES.find((c) => c.id === observation.categoryId);
  if (!cat) return nextState;

  const existing = nextState.conversationSignals[cat.id] || {
    sum: 0,
    weight: 0,
    turnCount: 0,
    recentEvidence: [],
  };
  let targetScore100 = 55;
  if (typeof observation.score1to5 === 'number' && Number.isFinite(observation.score1to5)) {
    const q = observation.questionId ? QUESTION_MAP.get(observation.questionId) : undefined;
    const rawLikert = Math.max(1, Math.min(5, observation.score1to5));
    const adjusted = q?.reverseScored ? 6 - rawLikert : rawLikert;
    targetScore100 = ((adjusted - 1) / 4) * 100;
  } else if (typeof observation.delta === 'number' && Number.isFinite(observation.delta)) {
    const baseline = existing.weight > 0 ? existing.sum / existing.weight : 52;
    targetScore100 = Math.max(8, Math.min(96, baseline + observation.delta));
  }

  const w = Math.max(0.15, Math.min(1.0, observation.weight ?? 0.35));
  const cleanEvidence = observation.evidence?.trim().slice(0, 140);
  const nextEvidence = cleanEvidence
    ? [cleanEvidence, ...existing.recentEvidence.filter((e) => e !== cleanEvidence)].slice(0, 5)
    : existing.recentEvidence;

  return {
    ...nextState,
    conversationSignals: {
      ...nextState.conversationSignals,
      [cat.id]: {
        sum: existing.sum + targetScore100 * w,
        weight: existing.weight + w,
        turnCount: existing.turnCount + 1,
        recentEvidence: nextEvidence,
      },
    },
    updatedAt: new Date().toISOString(),
  };
}

interface SignalRule {
  categoryId: PersonalityCategoryId;
  pattern: RegExp;
  direction: 1 | -1;
  label: string;
}

const CONVO_SIGNAL_RULES: SignalRule[] = [
  {
    categoryId: 'openness',
    pattern: /\b(brainstorms?|innovate|creative|vision|what if|invent|first principles|novel|curious|experiments?|prototypes?|big picture|explore)\b/i,
    direction: 1,
    label: 'Exploratory, creative, or big-picture framing',
  },
  {
    categoryId: 'openness',
    pattern: /\b(stick to what works|only practical|hate surprises|keep it traditional|same routines?|no experiments)\b/i,
    direction: -1,
    label: 'Preference for familiar proven routines',
  },
  {
    categoryId: 'conscientiousness',
    pattern: /\b(checklists?|deadlines?|schedules?|organized|systematic|verify|precision|audit|milestones?|timelines?|step by step|deliverables?|plan ahead)\b/i,
    direction: 1,
    label: 'Structured, deadline-oriented execution language',
  },
  {
    categoryId: 'conscientiousness',
    pattern: /\b(procrastinate|last minute|wing it|disorganized|forgot to|scattered|messy)\b/i,
    direction: -1,
    label: 'Spontaneous or last-minute workflow tendency',
  },
  {
    categoryId: 'extraversion',
    pattern: /\b(energized by people|love networking|speak up|lead the room|brainstorm together|social|team energy|out loud|meet people)\b/i,
    direction: 1,
    label: 'High interpersonal engagement & outward energy',
  },
  {
    categoryId: 'extraversion',
    pattern: /\b(drained by people|need solitude|quiet time|introvert|work alone|rather listen|recharged alone|solo deep work)\b/i,
    direction: -1,
    label: 'Reflective, deep-focus & solitude recharge preference',
  },
  {
    categoryId: 'agreeableness',
    pattern: /\b(win-win|empathy|understand their side|help my team|collaborate|supportive|listen carefully|compassion|harmony|diplomatic)\b/i,
    direction: 1,
    label: 'Empathetic, collaborative, and win-win orientation',
  },
  {
    categoryId: 'agreeableness',
    pattern: /\b(win the argument|zero-sum|blunt truth|don'?t care how they feel|skeptical of everyone)\b/i,
    direction: -1,
    label: 'Direct challenging & competitive negotiation stance',
  },
  {
    categoryId: 'emotional_resilience',
    pattern: /\b(stay calm|under pressure|bounce back|reset quickly|steady|handle crisis|level-headed|not rattled|composed)\b/i,
    direction: 1,
    label: 'Composed stress-regulation and setback recovery',
  },
  {
    categoryId: 'emotional_resilience',
    pattern: /\b(overwhelmed|stressed out|anxious about|keep replaying|panic|spiraling|burnt out|burned out)\b/i,
    direction: -1,
    label: 'Heightened stress load or rumination noted in chat',
  },
  {
    categoryId: 'decision_style',
    pattern: /\b(data-driven|metrics|probability|roi|evidence|irr|cap rate|compare trade-offs|calculate|verify numbers|analytical|quantitative)\b/i,
    direction: 1,
    label: 'Evidence-first and quantitative modeling cues',
  },
  {
    categoryId: 'decision_style',
    pattern: /\b(trust my gut|pure instinct|skip the spreadsheet|decide by feel|impulse)\b/i,
    direction: -1,
    label: 'Rapid instinct-led intuitive decision cue',
  },
  {
    categoryId: 'leadership_workstyle',
    pattern: /\b(delegate|take ownership|lead the team|autonomy|strategic direction|accountability|executive|founder|manage|decide quickly)\b/i,
    direction: 1,
    label: 'High agency, ownership, and leadership framing',
  },
  {
    categoryId: 'leadership_workstyle',
    pattern: /\b(rather be told|prefer clear orders|hate delegating|micromanage|avoid taking charge)\b/i,
    direction: -1,
    label: 'Specialist contributor or close-control preference',
  },
  {
    categoryId: 'motivation_values',
    pattern: /\b(long-term|legacy|mastery|direct feedback|radical candor|keep learning|principles|mission|impact|transparency)\b/i,
    direction: 1,
    label: 'Mastery, long-term purpose, and candid growth values',
  },
  {
    categoryId: 'motivation_values',
    pattern: /\b(just want applause|avoid conflict|hate giving feedback|only care about quick wins)\b/i,
    direction: -1,
    label: 'Near-term validation or conflict-avoidant cue',
  },
];

function parseConversationalLikertReply(message: string): LikertValue | null {
  const clean = String(message || '').trim().toLowerCase();
  if (!clean || clean.length > 220) return null;
  const exactDigit = clean.match(/^(?:i(?:'d| would)? (?:say|rate|give(?: it)?|pick)|rating[:\s]*)?([1-5])(?:\s*\/\s*5)?\b/);
  if (exactDigit) {
    return Number(exactDigit[1]) as LikertValue;
  }
  if (/\b(strongly agree|definitely yes|100% agree|absolutely true|all the time|completely agree)\b/.test(clean)) {
    return 5;
  }
  if (/\b(mostly agree|agree|usually|often|yes,?\s*mostly|lean yes|tend to)\b/.test(clean) && !/\bdisagree\b/.test(clean)) {
    return 4;
  }
  if (/\b(neutral|in the middle|depends|50\/50|sometimes|neither|mixed)\b/.test(clean)) {
    return 3;
  }
  if (/\b(strongly disagree|definitely not|never|not at all|completely disagree)\b/.test(clean)) {
    return 1;
  }
  if (/\b(mostly disagree|disagree|rarely|not really|hardly|seldom|lean no)\b/.test(clean)) {
    return 2;
  }
  return null;
}

export function analyzeConversationTurn(
  state: PersonalityEvaluationState,
  userMessage: string
): {
  nextState: PersonalityEvaluationState;
  detectedCategories: PersonalityCategoryId[];
  answeredQuestionId: string | null;
} {
  const clean = String(userMessage || '').trim();
  if (!clean) {
    return { nextState: state, detectedCategories: [], answeredQuestionId: null };
  }

  let working = {
    ...state,
    conversationTurnsAnalyzed: state.conversationTurnsAnalyzed + 1,
    updatedAt: new Date().toISOString(),
  };
  const detected: PersonalityCategoryId[] = [];
  let answeredQuestionId: string | null = null;

  if (working.activeConversationalQuestionId) {
    const activeQ = QUESTION_MAP.get(working.activeConversationalQuestionId);
    const likert = parseConversationalLikertReply(clean);
    if (activeQ && likert !== null) {
      working = recordQuizAnswer(
        working,
        activeQ.id,
        likert,
        'conversation',
        clean.slice(0, 120)
      );
      answeredQuestionId = activeQ.id;
      detected.push(activeQ.categoryId);
    }
  }

  const matchedCats = new Set<PersonalityCategoryId>();
  for (const rule of CONVO_SIGNAL_RULES) {
    if (matchedCats.has(rule.categoryId)) continue;
    if (rule.pattern.test(clean)) {
      matchedCats.add(rule.categoryId);
      detected.push(rule.categoryId);
      const sig = working.conversationSignals[rule.categoryId] || {
        sum: 0,
        weight: 0,
        turnCount: 0,
        recentEvidence: [],
      };
      const prevAvg = sig.weight > 0 ? sig.sum / sig.weight : 54;
      const sampleScore =
        rule.direction === 1
          ? Math.min(92, Math.max(70, prevAvg + 14))
          : Math.max(18, Math.min(36, prevAvg - 14));
      const w = 0.35;
      working = {
        ...working,
        conversationSignals: {
          ...working.conversationSignals,
          [rule.categoryId]: {
            sum: sig.sum + sampleScore * w,
            weight: sig.weight + w,
            turnCount: sig.turnCount + 1,
            recentEvidence: [rule.label, ...sig.recentEvidence.filter((e) => e !== rule.label)].slice(0, 5),
          },
        },
      };
    }
  }

  return {
    nextState: working,
    detectedCategories: Array.from(new Set(detected)),
    answeredQuestionId,
  };
}

function getScoreBand(score: number | null): CategoryScoreReport['band'] {
  if (score === null) return 'Unassessed';
  if (score >= 78) return 'Very High';
  if (score >= 62) return 'High';
  if (score >= 42) return 'Moderate';
  return 'Developing / Low';
}

function describeCategoryScore(cat: PersonalityCategory, score: number | null): string {
  if (score === null) {
    return `Not yet assessed — start the 6-question "${cat.title}" burst or talk with Maya to build an accurate read.`;
  }
  if (score >= 78) {
    return `Strong signature toward "${cat.highLabel}" (${score}/100), showing consistent strength in ${cat.subtitle.toLowerCase()}.`;
  }
  if (score >= 60) {
    return `Clear leaning toward "${cat.highLabel}" (${score}/100) with balanced adaptability.`;
  }
  if (score >= 42) {
    return `Balanced, situationally adaptable (${score}/100) between "${cat.highLabel}" and "${cat.lowLabel}".`;
  }
  return `Clear preference for "${cat.lowLabel}" (${score}/100), favoring complementary traits in ${cat.shortTitle.toLowerCase()}.`;
}

export function computePersonalityReport(state: PersonalityEvaluationState): PersonalityReport {
  const categories: CategoryScoreReport[] = PERSONALITY_CATEGORIES.map((cat) => {
    const qs = getQuestionsForCategory(cat.id);
    const answeredItems = qs.filter((q) => Boolean(state.answers[q.id]));
    const answeredCount = answeredItems.length;
    const totalCount = qs.length;
    const percentComplete = Math.round((answeredCount / totalCount) * 100);
    const status: CategoryScoreReport['status'] =
      answeredCount === 0 ? 'not_started' : answeredCount >= totalCount ? 'completed' : 'in_progress';

    let quizScore: number | null = null;
    if (answeredCount > 0) {
      const normalizedTotal = answeredItems.reduce((acc, q) => {
        const rawVal = state.answers[q.id].value;
        const adj = q.reverseScored ? 6 - rawVal : rawVal;
        return acc + ((adj - 1) / 4) * 100;
      }, 0);
      quizScore = Math.round(normalizedTotal / answeredCount);
    }

    const sig = state.conversationSignals[cat.id];
    const conversationScore =
      sig && sig.weight > 0 ? Math.round(Math.max(0, Math.min(100, sig.sum / sig.weight))) : null;

    let combinedScore: number | null = null;
    if (quizScore !== null && conversationScore !== null) {
      const qWeight = answeredCount * 1.4;
      const cWeight = Math.min(2.5, sig.weight);
      combinedScore = Math.round((quizScore * qWeight + conversationScore * cWeight) / (qWeight + cWeight));
    } else if (quizScore !== null) {
      combinedScore = quizScore;
    } else if (conversationScore !== null) {
      combinedScore = conversationScore;
    }

    const quizConf = (answeredCount / totalCount) * 75;
    const convoConf = Math.min(25, ((sig?.weight || 0) / 1.5) * 25);
    const confidence = Math.round(quizConf + convoConf);

    return {
      categoryId: cat.id,
      title: cat.title,
      shortTitle: cat.shortTitle,
      subtitle: cat.subtitle,
      accentColor: cat.accentColor,
      highLabel: cat.highLabel,
      lowLabel: cat.lowLabel,
      answeredCount,
      totalCount,
      percentComplete,
      status,
      quizScore,
      conversationScore,
      combinedScore,
      band: getScoreBand(combinedScore),
      confidence,
      conversationTurnCount: sig?.turnCount || 0,
      recentEvidence: sig?.recentEvidence || [],
      descriptor: describeCategoryScore(cat, combinedScore),
    };
  });

  const totalQuestions = PERSONALITY_QUESTIONS.length;
  const answeredQuestions = categories.reduce((acc, c) => acc + c.answeredCount, 0);
  const remainingQuestions = totalQuestions - answeredQuestions;
  const overallPercent = Math.round((answeredQuestions / totalQuestions) * 100);
  const completedCategories = categories.filter((c) => c.status === 'completed').length;
  const inProgressCategories = categories.filter((c) => c.status === 'in_progress').length;
  const notStartedCategories = categories.filter((c) => c.status === 'not_started').length;
  const overallConfidence = Math.round(
    categories.reduce((acc, c) => acc + c.confidence, 0) / categories.length
  );

  const nextRecommendedCategory =
    categories.find((c) => c.status === 'in_progress') ||
    categories.find((c) => c.status === 'not_started') ||
    null;

  const nextUnansweredQuestion = nextRecommendedCategory
    ? getQuestionsForCategory(nextRecommendedCategory.categoryId).find((q) => !state.answers[q.id]) || null
    : null;

  const getScore = (id: PersonalityCategoryId, fallback = 50): number =>
    categories.find((c) => c.categoryId === id)?.combinedScore ?? fallback;

  const extraScore = getScore('extraversion');
  const openScore = getScore('openness');
  const logicAxis = Math.round(getScore('decision_style') * 0.65 + (100 - getScore('agreeableness')) * 0.35);
  const judgingScore = getScore('conscientiousness');

  const eLetter = extraScore >= 50 ? 'E' : 'I';
  const nLetter = openScore >= 50 ? 'N' : 'S';
  const tLetter = logicAxis >= 50 ? 'T' : 'F';
  const jLetter = judgingScore >= 50 ? 'J' : 'P';
  const cognitiveStyleCode = answeredQuestions === 0 && state.conversationTurnsAnalyzed === 0
    ? 'Pending'
    : `${eLetter}${nLetter}${tLetter}${jLetter}`;

  const cognitiveAxes: CognitiveAxisSummary[] = [
    {
      code: eLetter,
      leftPole: 'Extraversion (E)',
      rightPole: 'Introversion (I)',
      chosenPole: eLetter === 'E' ? 'Outward Energy (E)' : 'Deep Focus (I)',
      clarityPercent: Math.round(Math.abs(extraScore - 50) * 2),
    },
    {
      code: nLetter,
      leftPole: 'Visionary Intuition (N)',
      rightPole: 'Practical Sensing (S)',
      chosenPole: nLetter === 'N' ? 'Pattern Synthesis (N)' : 'Concrete Realism (S)',
      clarityPercent: Math.round(Math.abs(openScore - 50) * 2),
    },
    {
      code: tLetter,
      leftPole: 'Analytical Logic (T)',
      rightPole: 'Values & Empathy (F)',
      chosenPole: tLetter === 'T' ? 'First-Principles Logic (T)' : 'Human Harmony (F)',
      clarityPercent: Math.round(Math.abs(logicAxis - 50) * 2),
    },
    {
      code: jLetter,
      leftPole: 'Structured Execution (J)',
      rightPole: 'Adaptive Flow (P)',
      chosenPole: jLetter === 'J' ? 'Structured Planning (J)' : 'Adaptive Spontaneity (P)',
      clarityPercent: Math.round(Math.abs(judgingScore - 50) * 2),
    },
  ];

  const assessed = categories
    .filter((c) => c.combinedScore !== null)
    .sort((a, b) => (b.combinedScore ?? 0) - (a.combinedScore ?? 0));

  let archetype = {
    name: 'Evaluation In Progress',
    tagline: 'Start any 6-question category burst or chat naturally with Maya',
    summary:
      'Complete short 6-question category quizzes or continue conversing with Maya so your full psychometric archetype and tailored guidance can lock in.',
  };

  if (assessed.length > 0) {
    const topId = assessed[0].categoryId;
    if (topId === 'openness' || (getScore('openness') >= 68 && getScore('decision_style') >= 62)) {
      archetype = {
        name: 'Strategic Visionary',
        tagline: 'High-synthesis thinker pairing original vision with systems leverage',
        summary:
          'You connect cross-domain patterns early, look past conventional constraints, and perform best when given room to invent before locking execution.',
      };
    } else if (topId === 'decision_style' || (getScore('decision_style') >= 68 && getScore('conscientiousness') >= 60)) {
      archetype = {
        name: 'Analytical Architect',
        tagline: 'Evidence-driven builder who optimizes from first principles',
        summary:
          'You separate signal from noise quickly, stress-test assumptions before committing capital or time, and value crisp logical clarity.',
      };
    } else if (topId === 'conscientiousness' || topId === 'emotional_resilience') {
      archetype = {
        name: 'Composed Executor',
        tagline: 'Steady, dependable operator who turns strategy into finished outcomes',
        summary:
          'You stay level under pressure, notice subtle details early, and build reliable systems that compound steadily over time.',
      };
    } else if (topId === 'leadership_workstyle' || topId === 'motivation_values') {
      archetype = {
        name: 'Decisive Pace-Setter',
        tagline: 'Autonomous, mission-anchored leader focused on compounding impact',
        summary:
          'You step into ownership naturally when stakes rise, favor candid truth over polite ambiguity, and drive toward long-term mastery.',
      };
    } else if (topId === 'agreeableness' || topId === 'extraversion') {
      archetype = {
        name: 'Empathetic Catalyst',
        tagline: 'Human-centric connector aligning diverse stakeholders into momentum',
        summary:
          'You read interpersonal dynamics intuitively, build trust fast, and unlock win-win collaboration across groups.',
      };
    }
  }

  const topStrengths = assessed.slice(0, 3).map((c) => ({
    categoryId: c.categoryId,
    title: c.title,
    score: c.combinedScore ?? 0,
    insight: c.descriptor,
  }));

  const growthEdges = [...assessed]
    .reverse()
    .slice(0, 2)
    .filter((c) => !topStrengths.some((t) => t.categoryId === c.categoryId))
    .map((c) => ({
      categoryId: c.categoryId,
      title: c.title,
      score: c.combinedScore ?? 0,
      insight: `Score of ${c.combinedScore}/100 highlights an opportunity to balance "${c.highLabel}" with intentional habits or complementary partners.`,
    }));

  const mayaAdaptationTips: string[] = [];
  if (getScore('decision_style', 50) >= 62) {
    mayaAdaptationTips.push('Lead with hard numbers, explicit trade-offs, and first-principles reasoning.');
  } else if (assessed.some((c) => c.categoryId === 'decision_style')) {
    mayaAdaptationTips.push('Highlight concrete human outcomes and intuitive takeaways alongside concise metrics.');
  }
  if (getScore('motivation_values', 50) >= 62 || getScore('agreeableness', 50) < 48) {
    mayaAdaptationTips.push('Keep communication crisp, candid, and straight to the actionable point.');
  } else {
    mayaAdaptationTips.push('Maintain an encouraging, warm, step-by-step collaborative cadence.');
  }
  if (remainingQuestions > 0 && nextRecommendedCategory) {
    mayaAdaptationTips.push(
      `Next fastest confidence boost: complete the ${nextRecommendedCategory.totalCount - nextRecommendedCategory.answeredCount} remaining questions in "${nextRecommendedCategory.title}".`
    );
  }

  return {
    totalQuestions,
    answeredQuestions,
    remainingQuestions,
    overallPercent,
    completedCategories,
    inProgressCategories,
    notStartedCategories,
    overallConfidence,
    conversationTurnsAnalyzed: state.conversationTurnsAnalyzed,
    activeConversationalQuestionId: state.activeConversationalQuestionId,
    categories,
    nextRecommendedCategory,
    nextUnansweredQuestion,
    cognitiveStyleCode,
    cognitiveAxes,
    archetype,
    topStrengths,
    growthEdges,
    mayaAdaptationTips,
    updatedAt: state.updatedAt,
  };
}

export function buildPersonalityContextForAvatar(state: PersonalityEvaluationState): string {
  const report = computePersonalityReport(state);
  const completedList = report.categories
    .filter((c) => c.status === 'completed')
    .map((c) => `${c.shortTitle} (${c.combinedScore}/100)`);
  const inProgressList = report.categories
    .filter((c) => c.status === 'in_progress')
    .map((c) => `${c.shortTitle} (${c.answeredCount}/${c.totalCount})`);
  const notStartedList = report.categories
    .filter((c) => c.status === 'not_started')
    .map((c) => c.shortTitle);
  const activeQ = state.activeConversationalQuestionId
    ? QUESTION_MAP.get(state.activeConversationalQuestionId)
    : null;

  const lines = [
    `Overall Progress: ${report.answeredQuestions}/${report.totalQuestions} quiz questions answered (${report.overallPercent}%), ${report.completedCategories}/8 categories completed, confidence ${report.overallConfidence}%, conversation turns analyzed: ${report.conversationTurnsAnalyzed}.`,
    `Archetype: ${report.archetype.name} | Big Five Cognitive Style: ${report.cognitiveStyleCode}.`,
    `Completed Categories: ${completedList.length ? completedList.join(', ') : 'None yet'}.`,
    `In-Progress Categories: ${inProgressList.length ? inProgressList.join(', ') : 'None'}.`,
    `Not Started Categories: ${notStartedList.length ? notStartedList.join(', ') : 'None'}.`,
    `Trait Scores (Combined Quiz + Conversation): ${report.categories
      .map((c) => `${c.categoryId}=${c.combinedScore ?? 'unassessed'}(${c.answeredCount}/${c.totalCount})`)
      .join(', ')}.`,
  ];
  if (activeQ) {
    lines.push(
      `ACTIVE QUESTION AWAITING REPLY [${activeQ.id} / ${activeQ.categoryId}]: "${activeQ.conversationalPrompt}" (If the user answers it, call record_personality_observation with questionId="${activeQ.id}", categoryId="${activeQ.categoryId}", and score1to5 1-5).`
    );
  } else if (report.nextRecommendedCategory && report.nextUnansweredQuestion) {
    lines.push(
      `Next Recommended Burst: "${report.nextRecommendedCategory.title}" (${report.nextRecommendedCategory.answeredCount}/${report.nextRecommendedCategory.totalCount}). Suggested conversational question [${report.nextUnansweredQuestion.id}]: "${report.nextUnansweredQuestion.conversationalPrompt}"`
    );
  }
  return lines.join('\n');
}

export function isPersonalityProgressQuery(message: string): boolean {
  const clean = String(message || '').trim();
  if (!clean) return false;
  return /\b(personality\s+(?:progress|evaluation|profile|quiz|test|assessment|score|scores|report|results|categories|breakdown)|how\s+(?:far|close)\s+am\s+i\s+(?:on|with)\s+(?:my\s+)?personality|what\s+is\s+my\s+personality|share\s+my\s+personality\s+progress|assess\s+my\s+personality|take\s+(?:a\s+)?personality\s+(?:quiz|test)|ask\s+me\s+(?:a|another|the\s+next)\s+personality\s+question)\b/i.test(
    clean
  );
}

export function buildAvatarProgressBriefing(
  state: PersonalityEvaluationState,
  options?: { focusCategoryId?: PersonalityCategoryId }
): {
  text: string;
  spokenText: string;
  actions: Array<{ type: string; panel?: string; categoryId?: string; label: string }>;
} {
  const report = computePersonalityReport(state);
  const focus = options?.focusCategoryId
    ? report.categories.find((c) => c.categoryId === options.focusCategoryId)
    : null;
  const completed = report.categories.filter((c) => c.status === 'completed').map((c) => c.shortTitle);
  const inProgress = report.categories
    .filter((c) => c.status === 'in_progress')
    .map((c) => `${c.shortTitle} (${c.answeredCount}/6)`);
  const remaining = report.categories.filter((c) => c.status === 'not_started').map((c) => c.shortTitle);

  const lines = [
    `### Personality Evaluation Progress: **${report.answeredQuestions}/${report.totalQuestions} (${report.overallPercent}%)**`,
    `- **Profile Confidence:** ${report.overallConfidence}% • **Categories Complete:** ${report.completedCategories}/8 • **Convo Turns Analyzed:** ${report.conversationTurnsAnalyzed}`,
    `- **Emerging Archetype:** **${report.archetype.name}** (${report.cognitiveStyleCode})`,
    completed.length ? `- **Completed Categories:** ${completed.join(', ')}` : `- **Completed Categories:** None yet`,
    inProgress.length ? `- **In Progress:** ${inProgress.join(', ')}` : null,
    remaining.length ? `- **Remaining Categories:** ${remaining.join(', ')}` : `- **All 8 categories complete!**`,
  ].filter(Boolean) as string[];

  if (focus) {
    lines.push(
      `- **Focused Category (${focus.title}):** ${focus.answeredCount}/${focus.totalCount} answered (${focus.percentComplete}%) — Score: ${
        focus.combinedScore !== null ? `${focus.combinedScore}/100 (${focus.band})` : 'Not yet assessed'
      }.`
    );
  }
  if (report.topStrengths.length > 0) {
    lines.push(
      `- **Top Signals So Far:** ${report.topStrengths
        .map((s) => `${s.title.split('&')[0].trim()} (${s.score}/100)`)
        .join(' • ')}`
    );
  }
  if (report.nextRecommendedCategory) {
    const leftInBurst = report.nextRecommendedCategory.totalCount - report.nextRecommendedCategory.answeredCount;
    lines.push(
      `- **Next Recommended Burst:** *${report.nextRecommendedCategory.title}* (${leftInBurst} question${leftInBurst === 1 ? '' : 's'} remaining).`
    );
  }

  const spokenParts: string[] = [];
  if (report.answeredQuestions === 0 && report.conversationTurnsAnalyzed <= 1) {
    spokenParts.push(
      `Your personality evaluation is ready across 8 quick categories of 6 questions each, 48 questions total.`
    );
  } else {
    spokenParts.push(
      `You're ${report.overallPercent}% through your personality evaluation with ${report.answeredQuestions} of 48 questions completed and ${report.completedCategories} of 8 categories finished, at ${report.overallConfidence}% confidence.`
    );
  }
  if (report.topStrengths.length > 0) {
    spokenParts.push(
      `Your emerging archetype is ${report.archetype.name}, led by ${report.topStrengths
        .slice(0, 2)
        .map((s) => `${s.title} at ${s.score} out of 100`)
        .join(' and ')}.`
    );
  }
  if (report.nextRecommendedCategory) {
    const leftInBurst = report.nextRecommendedCategory.totalCount - report.nextRecommendedCategory.answeredCount;
    spokenParts.push(
      `Up next is a short burst in ${report.nextRecommendedCategory.title} with ${leftInBurst} question${leftInBurst === 1 ? '' : 's'} left. Want to answer one right here in conversation or open the category cards?`
    );
  } else {
    spokenParts.push(`Every category is 100% complete, and I'm continuing to refine your profile as we talk.`);
  }

  const actions: Array<{ type: string; panel?: string; categoryId?: string; label: string }> = [
    { type: 'ui_panel', panel: 'personality', label: 'Open Personality Progress Hub' },
  ];
  if (report.nextRecommendedCategory) {
    actions.push({
      type: 'personality_ask_question',
      categoryId: report.nextRecommendedCategory.categoryId,
      label: `Answer Next Question in Chat (${report.nextRecommendedCategory.shortTitle})`,
    });
  }

  return {
    text: lines.join('\n'),
    spokenText: spokenParts.join(' '),
    actions,
  };
}

export function buildConversationalQuestionPrompt(
  state: PersonalityEvaluationState,
  categoryId?: PersonalityCategoryId
): {
  nextState: PersonalityEvaluationState;
  question: PersonalityQuestion | null;
  category: PersonalityCategory | null;
  text: string;
  spokenText: string;
} {
  const report = computePersonalityReport(state);
  const targetCatId = categoryId || report.nextRecommendedCategory?.categoryId;
  const question = targetCatId
    ? getQuestionsForCategory(targetCatId).find((q) => !state.answers[q.id]) || report.nextUnansweredQuestion
    : report.nextUnansweredQuestion;

  if (!question) {
    const briefing = buildAvatarProgressBriefing(state);
    return {
      nextState: setActiveConversationalQuestion(state, null),
      question: null,
      category: null,
      text: `All **48/48** evaluation questions across all **8 categories** are complete!\n\n${briefing.text}`,
      spokenText: `All 48 questions across all 8 personality categories are complete. ${briefing.spokenText}`,
    };
  }

  const category = PERSONALITY_CATEGORIES.find((c) => c.id === question.categoryId) || PERSONALITY_CATEGORIES[0];
  const catReport = report.categories.find((c) => c.categoryId === category.id);
  const nextState = setActiveConversationalQuestion(state, question.id);
  const stepNum = (catReport?.answeredCount || 0) + 1;

  const text = [
    `**${category.title}** *(Question ${stepNum} of ${category.questionCount} • Overall ${report.answeredQuestions + 1}/${report.totalQuestions} toward 100%)*`,
    '',
    question.conversationalPrompt,
    '',
    `_Reply naturally in your own words, or answer **1** (Strongly Disagree) to **5** (Strongly Agree) for the statement: "${question.prompt}"_`,
  ].join('\n');

  const spokenText = `For ${category.title}, question ${stepNum} of ${category.questionCount}: ${question.conversationalPrompt} You can answer naturally or give a 1 to 5 rating.`;

  return {
    nextState,
    question,
    category,
    text,
    spokenText,
  };
}

export function exportPersonalityReportMarkdown(state: PersonalityEvaluationState): string {
  const report = computePersonalityReport(state);
  const lines: string[] = [
    '# sentAIent Maya — Comprehensive Personality Evaluation Dossier',
    '',
    `- **Generated:** ${new Date().toISOString()}`,
    `- **Overall Quiz Progress:** ${report.answeredQuestions}/${report.totalQuestions} (${report.overallPercent}%)`,
    `- **Categories Completed:** ${report.completedCategories}/8`,
    `- **Conversation Turns Analyzed:** ${report.conversationTurnsAnalyzed}`,
    `- **Overall Confidence:** ${report.overallConfidence}%`,
    `- **Executive Archetype:** ${report.archetype.name} — ${report.archetype.tagline}`,
    `- **Big Five–Mapped Cognitive Style:** ${report.cognitiveStyleCode}`,
    '',
    '## Archetype Summary',
    report.archetype.summary,
    '',
    '## Category Breakdown (Quiz + Ongoing Conversation)',
    '| Category | Progress | Quiz | Convo | Combined Score | Band |',
    '| :--- | :---: | :---: | :---: | :---: | :--- |',
  ];

  for (const cat of report.categories) {
    lines.push(
      `| ${cat.title} | ${cat.answeredCount}/${cat.totalCount} (${cat.percentComplete}%) | ${
        cat.quizScore ?? '—'
      } | ${cat.conversationScore ?? '—'} | ${cat.combinedScore ?? '—'} | ${cat.band} |`
    );
  }

  if (report.topStrengths.length > 0) {
    lines.push('', '## Key Strengths');
    for (const s of report.topStrengths) {
      lines.push(`- **${s.title} (${s.score}/100):** ${s.insight}`);
    }
  }
  if (report.growthEdges.length > 0) {
    lines.push('', '## Balancing & Growth Edges');
    for (const g of report.growthEdges) {
      lines.push(`- **${g.title} (${g.score}/100):** ${g.insight}`);
    }
  }
  if (report.mayaAdaptationTips.length > 0) {
    lines.push('', '## How Maya Adapts to Your Style');
    for (const tip of report.mayaAdaptationTips) {
      lines.push(`- ${tip}`);
    }
  }
  lines.push('');
  return lines.join('\n');
}
