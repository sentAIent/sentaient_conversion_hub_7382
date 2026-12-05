/**
 * High-Stakes Crisis & Negotiation Simulator Engine
 * Adversarial training scenarios against uncompromising virtual executives,
 * hostile journalists, and dissatisfied enterprise clients.
 */

export type ResistanceLevel = 'diplomatic' | 'assertive' | 'ruthless';

export interface NegotiationScenario {
  id: string;
  title: string;
  opponentRole: string;
  opponentPersona: string;
  avatarPresetId: string;
  description: string;
  initialPrompt: string;
  pressureFactors: string[];
  winConditions: string[];
}

export interface NegotiationTurnAnalysis {
  turnIndex: number;
  emotionalComposure: number; // 0 to 100
  legalLiabilityRisk: number; // 0 to 100
  assertivenessIndex: number; // 0 to 100
  hesitationScore: number; // 0 to 100
  opponentCounterStatement: string;
  opponentSentiment: 'hostile' | 'skeptical' | 'neutral' | 'receptive';
  actionableFeedback: string;
}

export interface NegotiationFinalVerdict {
  scenarioId: string;
  totalTurns: number;
  overallScore: number; // 0 to 100
  outcome: 'breakthrough_deal' | 'tentative_agreement' | 'stalemate' | 'walkout';
  keyStrengths: string[];
  areasForImprovement: string[];
}

export const CRISIS_SCENARIOS: NegotiationScenario[] = [
  {
    id: 'ruthless_cfo',
    title: 'Ruthless CFO Budget Review',
    opponentRole: 'Chief Financial Officer',
    opponentPersona: 'Marcus Vance, veteran enterprise CFO. Skeptical, numbers-obsessed, demands hard ROI.',
    avatarPresetId: 'maya',
    description: 'Defend your $450k engineering and AI tooling budget before the company-wide spending freeze.',
    initialPrompt: 'I have looked at your expansion proposal. Frankly, it is bloated. Give me one compelling reason why I should not slash your budget by 40% right now.',
    pressureFactors: ['Recessionary austerity', 'Strict 90-day payback period', 'Demands vendor concessions'],
    winConditions: ['Demonstrate clear net cost savings', 'Propose phased milestone allocation', 'Avoid defensive tone']
  },
  {
    id: 'hostile_pr_conference',
    title: 'Hostile Media PR Crisis Defense',
    opponentRole: 'Investigative Tech Journalist',
    opponentPersona: 'Rachel Hayes, syndicated tech investigative reporter. Sharp, prosecutorial.',
    avatarPresetId: 'alicia',
    description: 'Address the press conference following a cloud service outage and suspected data leak.',
    initialPrompt: 'Reports are circulating that your team knew about the security vulnerability three weeks ago. Why was the public not alerted immediately?',
    pressureFactors: ['Legal liability exposure', 'Public panic', 'Strict regulatory disclosure rules'],
    winConditions: ['Avoid admitting unverified fault', 'Highlight immediate containment actions', 'Maintain unwavering calm']
  },
  {
    id: 'executive_salary',
    title: 'High-Stakes Executive Salary & Equity',
    opponentRole: 'Managing Director / Hiring Partner',
    opponentPersona: 'Claire Sterling, formidable talent negotiator who uses silence as a weapon.',
    avatarPresetId: 'maya',
    description: 'Negotiate your VP-level compensation package including base, signing bonus, and equity clawbacks.',
    initialPrompt: 'We are thrilled with your background, but our initial offer of $220k plus standard stock options is at the top of our band. Why should we bend the compensation tier for you?',
    pressureFactors: ['Internal equity parity', 'Exploding offer deadline', 'Alternative candidate waiting'],
    winConditions: ['Anchor to unique market value', 'Negotiate performance-based equity accelerators', 'Maintain high collaborative energy']
  }
];

/**
 * Analyzes a user response during a negotiation turn and simulates opponent reaction
 */
export function evaluateNegotiationTurn(
  scenario: NegotiationScenario,
  userSpeech: string,
  turnIndex: number,
  resistance: ResistanceLevel = 'assertive'
): NegotiationTurnAnalysis {
  const text = userSpeech.toLowerCase();

  // Metrics heuristics
  let composure = 85;
  let liability = 15;
  let assertiveness = 75;
  let hesitation = 20;

  // Defensive or hesitating words
  if (text.includes('sorry') || text.includes('maybe') || text.includes('i think') || text.includes('um')) {
    composure -= 25;
    hesitation += 30;
    assertiveness -= 20;
  }

  // Hard metrics and data
  if (/\d+%|\$\d+|roi|metrics|sla|milestone|data/.test(text)) {
    composure += 10;
    assertiveness += 15;
    hesitation -= 15;
  }

  // Risky admissions
  if (text.includes('our fault') || text.includes('we screwed up') || text.includes('lawsuit')) {
    liability += 50;
    composure -= 20;
  }

  // Opponent reaction synthesis
  let sentiment: 'hostile' | 'skeptical' | 'neutral' | 'receptive' = 'skeptical';
  let counter = '';
  let feedback = '';

  if (scenario.id === 'ruthless_cfo') {
    if (assertiveness > 80 && composure > 75) {
      sentiment = 'receptive';
      counter = 'Fair point on the efficiency gains. But I want milestone releases tied to Q2 delivery metrics before unlocking the second tranche.';
      feedback = 'Excellent framing with verifiable business value. You held your ground without being adversarial.';
    } else {
      sentiment = 'hostile';
      counter = 'Those sound like generic assurances. If you cannot provide concrete unit economics right now, the 40% reduction stands.';
      feedback = 'Avoid vague promises. Anchor your response in hard dollar savings or productivity hours gained.';
    }
  } else if (scenario.id === 'hostile_pr_conference') {
    if (liability > 40) {
      sentiment = 'hostile';
      counter = 'You just essentially conceded that protocols were breached. Did leadership actively conceal this information?';
      feedback = 'Caution: You made statements that increase legal liability. State verified facts only and emphasize ongoing third-party audits.';
    } else {
      sentiment = 'neutral';
      counter = 'Understood on the technical mitigation. What concrete assurances do our affected enterprise customers have today?';
      feedback = 'Strong crisis discipline. You kept emotional composure high and prevented speculative admissions.';
    }
  } else {
    // Executive salary
    if (assertiveness > 75) {
      sentiment = 'receptive';
      counter = 'I appreciate your candor and track record. While base salary is capped by HR bands, we can structure performance RSUs and an upfront sign-on.';
      feedback = 'Great job anchoring on your unique value rather than personal need.';
    } else {
      sentiment = 'skeptical';
      counter = 'We have multiple qualified candidates at this tier. Are you ready to commit to the role at the offered package?';
      feedback = 'You gave up leverage too quickly. Reiterate your specific competitive advantage before agreeing to terms.';
    }
  }

  return {
    turnIndex,
    emotionalComposure: Math.max(10, Math.min(100, composure)),
    legalLiabilityRisk: Math.max(5, Math.min(100, liability)),
    assertivenessIndex: Math.max(10, Math.min(100, assertiveness)),
    hesitationScore: Math.max(5, Math.min(100, hesitation)),
    opponentCounterStatement: counter,
    opponentSentiment: sentiment,
    actionableFeedback: feedback
  };
}

/**
 * Computes overall scorecard and final agreement outcome
 */
export function finalizeNegotiationVerdict(
  scenarioId: string,
  turns: NegotiationTurnAnalysis[]
): NegotiationFinalVerdict {
  if (turns.length === 0) {
    return {
      scenarioId,
      totalTurns: 0,
      overallScore: 50,
      outcome: 'stalemate',
      keyStrengths: ['Initiated discussion'],
      areasForImprovement: ['Complete multiple rounds of negotiation']
    };
  }

  const avgComposure = turns.reduce((acc, t) => acc + t.emotionalComposure, 0) / turns.length;
  const avgAssertiveness = turns.reduce((acc, t) => acc + t.assertivenessIndex, 0) / turns.length;
  const avgLiability = turns.reduce((acc, t) => acc + t.legalLiabilityRisk, 0) / turns.length;

  const score = Math.round(avgComposure * 0.45 + avgAssertiveness * 0.45 - avgLiability * 0.2);

  let outcome: 'breakthrough_deal' | 'tentative_agreement' | 'stalemate' | 'walkout' = 'tentative_agreement';
  if (score >= 78 && avgLiability < 30) {
    outcome = 'breakthrough_deal';
  } else if (score < 55 || avgLiability > 60) {
    outcome = 'walkout';
  } else if (score < 68) {
    outcome = 'stalemate';
  }

  return {
    scenarioId,
    totalTurns: turns.length,
    overallScore: Math.max(0, Math.min(100, score)),
    outcome,
    keyStrengths: [
      avgComposure > 75 ? 'Maintained calm under aggressive cross-examination.' : 'Responded quickly to pressure.',
      avgAssertiveness > 70 ? 'Advocated clearly for core priorities.' : 'Kept collaborative dialogue open.'
    ],
    areasForImprovement: [
      avgLiability > 35 ? 'Reduce speculative statements that create legal liability.' : 'Eliminate filler hesitation words.',
      score < 80 ? 'Anchor counter-offers with quantifiable economic proof.' : 'Keep practicing higher resistance levels.'
    ]
  };
}
