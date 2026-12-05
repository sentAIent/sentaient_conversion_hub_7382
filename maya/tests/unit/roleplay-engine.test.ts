import { describe, it, expect } from 'vitest';
import {
  ROLEPLAY_SCENARIOS,
  evaluateRoleplayPerformance,
  type RoleplayScenario,
} from '@/lib/roleplay-engine';

describe('Roleplay Rehearsal Engine & Communication Scorecard', () => {
  it('loads high-impact roleplay scenarios with complete personas', () => {
    expect(ROLEPLAY_SCENARIOS.length).toBeGreaterThanOrEqual(4);

    const salary = ROLEPLAY_SCENARIOS.find((s) => s.id === 'salary-negotiation');
    expect(salary).toBeDefined();
    expect(salary?.opponentPersona.name).toBe('Vance Sterling');
    expect(salary?.opponentPersona.hiddenObstacle).toBeDefined();
    expect(salary?.suggestedOpeners.length).toBeGreaterThan(0);
  });

  it('evaluates roleplay dialogue and computes 4-pillar scorecard metrics', () => {
    const scenario: RoleplayScenario = ROLEPLAY_SCENARIOS[0];
    const userDialogue = [
      "Over the last three quarters, our architectural migration reduced server overhead by 42%.",
      "I hear your budget concerns, Vance, but given this $340k in client retention impact, what would make a 20% adjustment viable for Q3?",
    ];

    const scorecard = evaluateRoleplayPerformance(scenario, userDialogue);

    expect(scorecard.overallScore).toBeGreaterThanOrEqual(60);
    expect(scorecard.metrics.clarity).toBeGreaterThan(0);
    expect(scorecard.metrics.diplomacy).toBeGreaterThan(0);
    expect(scorecard.metrics.assertiveness).toBeGreaterThan(0);
    expect(scorecard.metrics.strategicLeverage).toBeGreaterThan(0);
    expect(scorecard.keyStrengths.length).toBeGreaterThan(0);
    expect(scorecard.goldenRewrite.betterAlternative).toBeDefined();
    expect(scorecard.tierRating).toBeDefined();
  });

  it('identifies blind spots when user messages lack quantitative anchors', () => {
    const scenario: RoleplayScenario = ROLEPLAY_SCENARIOS[0];
    const weakDialogue = ["I worked hard and feel I should get more money."];

    const scorecard = evaluateRoleplayPerformance(scenario, weakDialogue);
    expect(scorecard.blindSpots.some((b) => b.includes('quantitative') || b.includes('brief'))).toBe(true);
    expect(scorecard.goldenRewrite.originalQuote).toContain('worked hard');
  });
});
