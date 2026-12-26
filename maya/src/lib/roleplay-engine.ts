/**
 * Interactive Roleplay Rehearsal Engine & Communication Scorecard
 * Simulates high-stakes real-world scenarios (Salary, Boundary, Interview, Conflict)
 * Evaluates performance with granular communication analytics & actionable advice
 */

export interface RoleplayScenario {
  id: string;
  title: string;
  category: 'career' | 'business' | 'relationships' | 'conflict';
  difficulty: 'Beginner' | 'Intermediate' | 'Master';
  icon: string;
  summary: string;
  opponentPersona: {
    name: string;
    role: string;
    avatarId: string;
    voiceName: string;
    personality: string;
    hiddenObstacle: string;
  };
  userRole: string;
  userObjective: string;
  suggestedOpeners: string[];
  openingLine?: string;
}

export interface CommunicationScorecard {
  overallScore: number; // 0 - 100
  tierRating: 'Novice' | 'Competent' | 'Persuasive' | 'Executive Master';
  metrics: {
    clarity: number; // 0 - 100
    diplomacy: number; // 0 - 100
    assertiveness: number; // 0 - 100
    strategicLeverage: number; // 0 - 100
  };
  keyStrengths: string[];
  blindSpots: string[];
  goldenRewrite: {
    originalQuote: string;
    betterAlternative: string;
    reasoning: string;
  };
  summaryVerdict: string;
}

export const ROLEPLAY_SCENARIOS: RoleplayScenario[] = [
  {
    id: 'salary-negotiation',
    title: 'Salary & Promotion Negotiation',
    category: 'career',
    difficulty: 'Intermediate',
    icon: '💼',
    summary: 'Advocate for a 20% compensation raise and Senior Title with a budget-constrained VP.',
    opponentPersona: {
      name: 'Vance Sterling',
      role: 'VP of Engineering',
      avatarId: '/avatars/enterprise/business-male-04.glb',
      voiceName: 'Puck',
      personality: 'Data-driven, polite but firm, emphasizes company-wide budget freezes and fiscal prudence.',
      hiddenObstacle: 'Has discretionary retention budget, but will only tap into it if presented with quantified impact.',
    },
    userRole: 'Lead Software Engineer',
    userObjective: 'Secure a 20% salary increase or performance-linked equity bonus and formal promotion timeline.',
    suggestedOpeners: [
      "Thanks for making time, Vance. Over the last three quarters, our architectural migration reduced server overhead by 42%. Given this impact, I'd like to align on adjusting my compensation to market senior levels.",
      "Hi Vance, I wanted to review my recent milestone delivery on the payment infrastructure and discuss a corresponding promotion to Senior Architect.",
    ],
    openingLine: "Thanks for dropping by. I know you wanted to touch base regarding your annual review and comp, though as you know, leadership has asked us to maintain strict budget discipline this quarter. What did you want to go over?",
  },
  {
    id: 'angry-client',
    title: 'De-escalating an Irate Enterprise Client',
    category: 'business',
    difficulty: 'Master',
    icon: '⚡',
    summary: 'Manage an enterprise customer furious over an unexpected production outage during peak hours.',
    opponentPersona: {
      name: 'Victoria Cross',
      role: 'Chief Operating Officer',
      avatarId: '/avatars/vrm1-sample.vrm',
      voiceName: 'Kore',
      personality: 'Furious, demanding financial compensation and threatening to cancel the entire annual contract.',
      hiddenObstacle: 'Under immense pressure from her board; needs accountability and a zero-downtime SLA guarantee.',
    },
    userRole: 'Director of Customer Solutions',
    userObjective: 'Acknowledge impact, defuse emotional escalation, and present an unassailable post-incident recovery plan.',
    suggestedOpeners: [
      "Victoria, I hear your frustration loud and clear, and you are completely justified in holding us accountable. Our entire engineering leadership is on the line to walk through our root-cause mitigation.",
      "Hello Victoria. First, I want to apologize directly for the outage during your peak window. Here is the exact timeline and the permanent failover fix we implemented 20 minutes ago.",
    ],
    openingLine: "I have our entire executive board breathing down my neck because your systems went black during our highest volume trading window of the quarter. Why on earth shouldn't we terminate our contract right now?",
  },
  {
    id: 'executive-interview',
    title: 'C-Suite Behavioral Job Interview',
    category: 'career',
    difficulty: 'Master',
    icon: '🎯',
    summary: 'Answer tough behavioral and cross-functional leadership questions with a skeptical Executive.',
    opponentPersona: {
      name: 'Marcus Vance',
      role: 'Board Partner & Managing Director',
      avatarId: '/avatars/avatar-sample-c.vrm',
      voiceName: 'Fenrir',
      personality: 'Direct, incisive, probes for fluff, cuts through rehearsed buzzwords.',
      hiddenObstacle: 'Testing for genuine intellectual humility, high ownership, and ability to navigate ambiguity.',
    },
    userRole: 'Director Candidate',
    userObjective: 'Deliver structured STAR-framework responses demonstrating strategic vision and decisive execution.',
    suggestedOpeners: [
      "Great to meet you, Marcus. I'm excited to discuss how my background scaling product velocity from Series A to C maps directly to your roadmap goals.",
    ],
    openingLine: "Welcome. Let's skip the rehearsed elevator pitch—tell me about a time you made a catastrophic strategic decision, how you handled the fallout, and what you learned.",
  },
  {
    id: 'boundary-landlord',
    title: 'Landlord / Security Deposit Dispute',
    category: 'conflict',
    difficulty: 'Beginner',
    icon: '🏠',
    summary: 'Contest an unfair $1,200 move-out deduction with an evasive property manager.',
    opponentPersona: {
      name: 'Mr. Henderson',
      role: 'Property Manager',
      avatarId: '/avatars/sculpt-bust.glb',
      voiceName: 'Charon',
      personality: 'Evasive, cites boilerplate lease agreements, assumes tenants will not cite statutory rights.',
      hiddenObstacle: 'Wants to avoid small claims court or legal documentation at all costs.',
    },
    userRole: 'Tenant',
    userObjective: 'Itemize normal wear and tear with photographic documentation and recover full deposit within 14 days.',
    suggestedOpeners: [
      "Hi Mr. Henderson. I received the deposit deduction statement today. I have time-stamped move-in and move-out photos showing the property was returned in pristine condition beyond normal wear and tear.",
    ],
    openingLine: "Yes, I got your email about the deposit. Look, painting and professional deep cleaning are standard deductions outlined in clause 14 of your lease. What seems to be the problem?",
  },
];

/**
 * Calculates a dynamic Communication Scorecard based on conversation messages
 */
export function evaluateRoleplayPerformance(
  scenario: RoleplayScenario,
  userMessages: string[]
): CommunicationScorecard {
  const combinedText = userMessages.join(' ');
  const wordCount = combinedText.split(/\s+/).filter(Boolean).length;

  // Heuristic analytics
  const hasMetrics = /\d+%|\$\d+|\d+\s*(minutes|hours|days|quarters|users|x)/i.test(combinedText);
  const hasEmpathy = /(hear you|understand|apologize|completely agree|accountable|appreciate|collaborate)/i.test(combinedText);
  const hasAssertiveness = /(will not|propose|expect|timeline|stand behind|clear standard|our agreement)/i.test(combinedText);
  const hasQuestions = combinedText.includes('?');

  let clarity = Math.min(95, Math.max(55, 65 + (wordCount > 60 ? 15 : 5) + (hasMetrics ? 15 : 0)));
  let diplomacy = Math.min(98, Math.max(50, 60 + (hasEmpathy ? 25 : 0) + (hasQuestions ? 10 : 0)));
  let assertiveness = Math.min(96, Math.max(50, 60 + (hasAssertiveness ? 25 : 0) + (hasMetrics ? 10 : 0)));
  let strategicLeverage = Math.min(94, Math.max(48, 55 + (hasMetrics ? 25 : 0) + (wordCount > 80 ? 15 : 0)));

  const overallScore = Math.round((clarity + diplomacy + assertiveness + strategicLeverage) / 4);

  let tierRating: CommunicationScorecard['tierRating'] = 'Competent';
  if (overallScore >= 90) tierRating = 'Executive Master';
  else if (overallScore >= 78) tierRating = 'Persuasive';
  else if (overallScore < 65) tierRating = 'Novice';

  const keyStrengths: string[] = [];
  if (hasMetrics) keyStrengths.push('Anchored arguments in concrete numbers and measurable business impact.');
  if (hasEmpathy) keyStrengths.push('Validated counterpart emotional state before presenting counter-proposals.');
  if (hasAssertiveness) keyStrengths.push('Maintained steady boundaries without becoming defensive or apologetic.');
  if (keyStrengths.length === 0) keyStrengths.push('Maintained consistent engagement and polite professional demeanor.');

  const blindSpots: string[] = [];
  if (!hasMetrics) blindSpots.push('Lacked specific quantitative benchmarks; vague claims reduce bargaining power.');
  if (!hasQuestions) blindSpots.push('Did not ask calibrating open-ended questions (e.g. "What would make this viable for you?").');
  if (wordCount < 40) blindSpots.push('Replies were overly brief, missing opportunities to frame the context favorably.');
  if (blindSpots.length === 0) blindSpots.push('Watch pacing; ensure each concession is traded for a reciprocal commitment.');

  const sampleUserMsg = userMessages[0] || 'I think I deserve more compensation based on my hard work.';

  return {
    overallScore,
    tierRating,
    metrics: {
      clarity,
      diplomacy,
      assertiveness,
      strategicLeverage,
    },
    keyStrengths,
    blindSpots,
    goldenRewrite: {
      originalQuote: sampleUserMsg.length > 80 ? sampleUserMsg.slice(0, 80) + '...' : sampleUserMsg,
      betterAlternative:
        scenario.id === 'salary-negotiation'
          ? "Over the past two quarters, my deliverables directly generated $340k in client retention. To reflect this expanded scope, I propose bringing base compensation to $145k with a Q3 performance review milestone."
          : "I understand the urgency and take full accountability for this impact. Here is our three-point resolution plan with a guaranteed SLA commitment.",
      reasoning: "Switches from passive self-oriented justification to mutual strategic ROI and proactive accountability.",
    },
    summaryVerdict:
      overallScore >= 80
        ? `Outstanding execution in ${scenario.title}. You established authority while preserving collaborative rapport.`
        : `Solid foundation in ${scenario.title}. Sharpening your quantitative anchoring and calibrating questions will elevate your results.`,
  };
}
