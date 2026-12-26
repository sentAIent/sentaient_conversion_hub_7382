/**
 * Multi-Avatar Simultaneous Panel Engine ("Shark Tank" & 3-Judge Committees)
 * Coordinates 2-3 simultaneous 3D avatars with spatial staging, individual personalities,
 * live reaction states, and turn-taking interjections.
 */

export interface PanelJudge {
  id: string;
  name: string;
  role: string;
  avatarId: string;
  voiceName: string;
  personality: string;
  attitude: 'skeptical' | 'visionary' | 'analytical' | 'supportive' | 'demanding';
  position3D: [number, number, number]; // [x, y, z] in Three.js scene
  rotation3D: [number, number, number];
  currentReaction: 'listening' | 'impressed' | 'skeptical' | 'interjecting' | 'nodding';
  interjectionOdds: number; // 0.0 - 1.0 likelihood to challenge
}

export interface PanelScenario {
  id: string;
  title: string;
  category: 'pitch' | 'interview' | 'defense' | 'debate';
  summary: string;
  userRole: string;
  objective: string;
  judges: PanelJudge[];
  openingStatementPrompt: string;
  scoringCriteria: string[];
}

export const PANEL_SCENARIOS: PanelScenario[] = [
  {
    id: 'shark-tank-pitch',
    title: 'The Venture Shark Tank (3-Partner Pitch)',
    category: 'pitch',
    summary: 'Defend your startup valuation, gross margins, and customer acquisition CAC with three contrasting venture partners.',
    userRole: 'Startup Founder & CEO',
    objective: 'Secure an offer without giving up more than 15% equity while defending your unit economics.',
    scoringCriteria: [
      'Valuation defense & financial sanity',
      'Defensibility against Big Tech incumbents',
      'Founder conviction & speed of response',
    ],
    openingStatementPrompt: 'Welcome to the tank. We have reviewed your one-pager. You have 60 seconds: what makes your solution a generational monopoly rather than a fleeting feature?',
    judges: [
      {
        id: 'judge-kevin',
        name: 'Kevin Vance',
        role: 'Managing Partner (Unit Economics & Valuation)',
        avatarId: '/avatars/enterprise/business-male-04.glb',
        voiceName: 'Puck',
        personality: 'Relentless on gross margins, CAC/LTV ratios, and valuation sanity. Zero tolerance for hand-waving.',
        attitude: 'skeptical',
        position3D: [-0.44, 0.02, 0.05],
        rotation3D: [0, 0.26, 0],
        currentReaction: 'listening',
        interjectionOdds: 0.75,
      },
      {
        id: 'judge-elena',
        name: 'Angle Rostova',
        role: 'General Partner (Product & Market Vision)',
        avatarId: '/avatars/vrm1-sample.vrm',
        voiceName: 'Aoede',
        personality: 'Cares deeply about network effects, user delight, retention curves, and transformative product magic.',
        attitude: 'visionary',
        position3D: [0, 0.04, -0.02],
        rotation3D: [0, 0, 0],
        currentReaction: 'listening',
        interjectionOdds: 0.5,
      },
      {
        id: 'judge-marcus',
        name: 'Marcus Sterling',
        role: 'Founding Partner (Enterprise Go-to-Market)',
        avatarId: '/avatars/avatar-sample-c.vrm',
        voiceName: 'Fenrir',
        personality: 'Direct, focused on sales pipelines, outbound velocity, contract lock-ins, and enterprise moat.',
        attitude: 'analytical',
        position3D: [0.44, 0.02, 0.05],
        rotation3D: [0, -0.26, 0],
        currentReaction: 'listening',
        interjectionOdds: 0.65,
      },
    ],
  },
  {
    id: 'c-suite-committee',
    title: 'C-Suite Hiring Committee (Executive Panel)',
    category: 'interview',
    summary: 'Face the CEO, CTO, and CFO in a rigorous final-round executive alignment panel.',
    userRole: 'VP of Product / Engineering Candidate',
    objective: 'Demonstrate strategic cross-functional ownership, fiscal responsibility, and technical scalability.',
    scoringCriteria: [
      'Cross-functional empathy & executive presence',
      'Strategic prioritization under resource constraints',
      'Clear conflict resolution examples',
    ],
    openingStatementPrompt: 'Thanks for meeting the three of us together. To start, walk us through a pivotal decision where your engineering and financial teams were in complete deadlock, and how you broke the stalemate.',
    judges: [
      {
        id: 'judge-ceo',
        name: 'Samantha Hughes',
        role: 'Chief Executive Officer',
        avatarId: '/avatars/avatar-sample-a.vrm',
        voiceName: 'Leda',
        personality: 'Inspirational, values cultural stewardship, mission alignment, and decisive velocity.',
        attitude: 'supportive',
        position3D: [-0.42, 0.02, 0.05],
        rotation3D: [0, 0.24, 0],
        currentReaction: 'listening',
        interjectionOdds: 0.45,
      },
      {
        id: 'judge-cto',
        name: 'David Chen',
        role: 'Chief Technology Officer',
        avatarId: '/avatars/enterprise/business-male-04.glb',
        voiceName: 'Puck',
        personality: 'Pragmatic, architectural purist, probes for technical debt, SLA guarantees, and scalability bottlenecks.',
        attitude: 'analytical',
        position3D: [0, 0.04, -0.02],
        rotation3D: [0, 0, 0],
        currentReaction: 'listening',
        interjectionOdds: 0.6,
      },
      {
        id: 'judge-cfo',
        name: 'Arthur Pendelton',
        role: 'Chief Financial Officer',
        avatarId: '/avatars/sculpt-bust.glb',
        voiceName: 'Charon',
        personality: 'Conservative with capital, demands ROI benchmarks, questions headcount growth and infrastructure burn.',
        attitude: 'demanding',
        position3D: [0.42, 0.02, 0.05],
        rotation3D: [0, -0.24, 0],
        currentReaction: 'listening',
        interjectionOdds: 0.7,
      },
    ],
  },
];

export interface PanelTurnVerdict {
  activeSpeakerJudgeId: string;
  reactionUpdates: Record<string, 'listening' | 'impressed' | 'skeptical' | 'interjecting' | 'nodding'>;
  critiqueSummary: string;
  consensusScore: number; // 0 - 100
}

/**
 * Determines which judge reacts or interjects next based on user message content
 */
export function evaluatePanelTurn(
  scenario: PanelScenario,
  userMessage: string,
  turnCount: number
): PanelTurnVerdict {
  const lower = userMessage.toLowerCase();
  const reactionUpdates: Record<string, 'listening' | 'impressed' | 'skeptical' | 'interjecting' | 'nodding'> = {};

  // Financial / metrics keywords trigger the skeptical/CFO judge
  const hasNumbers = /\b(\d+k|\d+m|\$|\%|margin|ebitda|cac|ltv|revenue)\b/i.test(lower);
  const hasVision = /\b(vision|future|paradigm|ai|autonomous|revolution|transform)\b/i.test(lower);
  const hasTech = /\b(architecture|latency|database|scalability|system|security|pipeline)\b/i.test(lower);

  let activeJudge = scenario.judges[turnCount % scenario.judges.length];

  scenario.judges.forEach((judge) => {
    if (judge.attitude === 'skeptical' || judge.attitude === 'demanding') {
      if (hasNumbers) {
        reactionUpdates[judge.id] = 'impressed';
      } else if (lower.length < 50) {
        reactionUpdates[judge.id] = 'skeptical';
        activeJudge = judge;
      } else {
        reactionUpdates[judge.id] = 'listening';
      }
    } else if (judge.attitude === 'visionary' || judge.attitude === 'supportive') {
      if (hasVision) {
        reactionUpdates[judge.id] = 'nodding';
      } else {
        reactionUpdates[judge.id] = 'listening';
      }
    } else {
      reactionUpdates[judge.id] = hasTech ? 'nodding' : 'listening';
    }
  });

  reactionUpdates[activeJudge.id] = 'interjecting';

  const baseScore = Math.min(95, Math.max(50, 65 + (hasNumbers ? 15 : 0) + (hasVision ? 10 : 0) + (hasTech ? 10 : 0) - (lower.length < 40 ? 15 : 0)));

  return {
    activeSpeakerJudgeId: activeJudge.id,
    reactionUpdates,
    critiqueSummary: `Panel evaluated turn ${turnCount + 1}: ${activeJudge.name} took the lead to address your response.`,
    consensusScore: baseScore,
  };
}
