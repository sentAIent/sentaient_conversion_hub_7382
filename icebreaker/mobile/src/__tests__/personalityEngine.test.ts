import {
  PERSONALITY_CATEGORIES,
  ALL_PERSONALITY_QUESTIONS,
  evaluatePersonalityAnswers,
  computeMultiRelationshipCompatibility,
} from '../utils/personalityEngine';

describe('Modular Personality Evaluation & Multi-Relationship Matching Engine', () => {
  it('defines 6 short-burst categories with 5 questions each (30 unique questions total)', () => {
    expect(PERSONALITY_CATEGORIES).toHaveLength(6);
    expect(ALL_PERSONALITY_QUESTIONS).toHaveLength(30);
    for (const cat of PERSONALITY_CATEGORIES) {
      expect(cat.questions).toHaveLength(5);
    }
    const uniqueIds = new Set(ALL_PERSONALITY_QUESTIONS.map((q) => q.id));
    expect(uniqueIds.size).toBe(30);
  });

  it('applies reverse-scoring accurately on Likert items', () => {
    // se_1 (forward) = 5, se_2 (reverse) = 1 -> both score 100 on extraversion
    const highExtravert = evaluatePersonalityAnswers({ se_1: 5, se_2: 1, se_5: 5 });
    expect(highExtravert.traitScores.extraversion).toBe(100);

    // Answering 5 on reverse-scored se_2 drops extraversion score sharply
    const lowExtravert = evaluatePersonalityAnswers({ se_1: 1, se_2: 5, se_5: 1 });
    expect(lowExtravert.traitScores.extraversion).toBe(0);
  });

  it('tracks incremental category completion and confidence tiers toward 30/30', () => {
    const partialAnswers: Record<string, number> = {
      se_1: 4, se_2: 2, se_3: 4, se_4: 2, se_5: 5,
    };
    const eval5 = evaluatePersonalityAnswers(partialAnswers);
    expect(eval5.answeredCount).toBe(5);
    expect(eval5.completionPct).toBe(17);
    expect(eval5.completedCategories).toEqual(['social_energy']);
    expect(eval5.confidenceTier).toBe('Starter');

    // Add 2 more categories -> 15/30 = 50% (Calibrated)
    for (const q of [...PERSONALITY_CATEGORIES[1].questions, ...PERSONALITY_CATEGORIES[2].questions]) {
      partialAnswers[q.id] = 4;
    }
    const eval15 = evaluatePersonalityAnswers(partialAnswers);
    expect(eval15.answeredCount).toBe(15);
    expect(eval15.completionPct).toBe(50);
    expect(eval15.confidenceTier).toBe('Calibrated');

    // Complete all 30 -> Master Blueprint
    for (const q of ALL_PERSONALITY_QUESTIONS) {
      partialAnswers[q.id] = 4;
    }
    const eval30 = evaluatePersonalityAnswers(partialAnswers);
    expect(eval30.answeredCount).toBe(30);
    expect(eval30.completionPct).toBe(100);
    expect(eval30.completedCategories).toHaveLength(6);
    expect(eval30.confidenceTier).toBe('Master Blueprint');
  });

  it('computes distinct context-aware scores for Business vs Friendship vs Dating vs Relationship', () => {
    // High-grit risk-taking founder A + High-grit lower-risk operator B (ideal business complementarity)
    const founderA = evaluatePersonalityAnswers({
      de_1: 5, de_3: 1, de_5: 5, de_2: 5, de_4: 5, cs_1: 5, cs_3: 1, cs_5: 5, co_1: 5, co_5: 5,
    }).traitScores;
    const operatorB = evaluatePersonalityAnswers({
      de_1: 5, de_3: 1, de_5: 5, de_2: 3, de_4: 3, cs_1: 5, cs_3: 1, cs_5: 5, co_1: 5, co_5: 5,
    }).traitScores;

    const bizCompat = computeMultiRelationshipCompatibility(founderA, operatorB, 1);
    expect(bizCompat.businessScore).toBeGreaterThanOrEqual(85);
    expect(bizCompat.synergyHighlights.length).toBeGreaterThan(0);

    // High-security + high-values pair should score strongly on Relationship & Dating
    const partnerA = evaluatePersonalityAnswers({
      vr_1: 5, vr_2: 5, vr_3: 1, vr_4: 5, vr_5: 5, ew_1: 5, ew_2: 5, ew_3: 1, cs_2: 5, cs_4: 5,
    }).traitScores;
    const partnerB = evaluatePersonalityAnswers({
      vr_1: 5, vr_2: 5, vr_3: 1, vr_4: 5, vr_5: 5, ew_1: 5, ew_2: 5, ew_3: 1, cs_2: 5, cs_4: 5,
    }).traitScores;

    const relCompat = computeMultiRelationshipCompatibility(partnerA, partnerB, 3);
    expect(relCompat.relationshipScore).toBeGreaterThanOrEqual(90);
    expect(relCompat.datingScore).toBeGreaterThanOrEqual(85);
    expect(relCompat.friendshipScore).toBeGreaterThanOrEqual(85);
  });
});
