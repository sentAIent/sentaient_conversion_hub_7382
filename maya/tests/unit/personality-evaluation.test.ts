import { describe, it, expect, beforeEach } from 'vitest';
import {
  PERSONALITY_CATEGORIES,
  PERSONALITY_QUESTIONS,
  PERSONALITY_STORAGE_KEY,
  analyzeConversationTurn,
  buildAvatarProgressBriefing,
  buildConversationalQuestionPrompt,
  buildPersonalityContextForAvatar,
  computePersonalityReport,
  createInitialPersonalityState,
  exportPersonalityReportMarkdown,
  getQuestionsForCategory,
  isPersonalityProgressQuery,
  loadPersonalityEvaluation,
  recordConversationObservation,
  recordQuizAnswer,
  resetPersonalityEvaluation,
  savePersonalityEvaluation,
} from '@/lib/personality-evaluation';

describe('Comprehensive Dual-Channel Personality Evaluation Engine', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as Record<string, unknown>).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, String(v));
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
      dispatchEvent: () => true,
    };
    if (typeof (globalThis as Record<string, unknown>).CustomEvent === 'undefined') {
      (globalThis as Record<string, unknown>).CustomEvent = class {
        type: string;
        detail: unknown;
        constructor(type: string, init?: { detail?: unknown }) {
          this.type = type;
          this.detail = init?.detail;
        }
      };
    }
  });

  it('defines 8 short-burst categories with 6 balanced forward/reverse questions each (48 total)', () => {
    expect(PERSONALITY_CATEGORIES).toHaveLength(8);
    expect(PERSONALITY_QUESTIONS).toHaveLength(48);

    const uniqueIds = new Set(PERSONALITY_QUESTIONS.map((q) => q.id));
    expect(uniqueIds.size).toBe(48);

    for (const cat of PERSONALITY_CATEGORIES) {
      const qs = getQuestionsForCategory(cat.id);
      expect(qs).toHaveLength(6);
      expect(qs.some((q) => !q.reverseScored)).toBe(true);
      expect(qs.some((q) => q.reverseScored)).toBe(true);
      for (const q of qs) {
        expect(q.prompt.length).toBeGreaterThan(20);
        expect(q.conversationalPrompt.length).toBeGreaterThan(20);
        expect(q.facet.length).toBeGreaterThan(3);
      }
    }
  });

  it('accurately scores forward and reverse-keyed Likert items and tracks burst & goal progress', () => {
    let state = createInitialPersonalityState();

    // Answer all 6 questions in openness maximally toward high openness:
    // openness_1..4 forward=5, openness_5..6 reverseScored=1 -> normalized 100
    const opennessQs = getQuestionsForCategory('openness');
    for (const q of opennessQs) {
      state = recordQuizAnswer(state, q.id, q.reverseScored ? 1 : 5, 'quiz');
    }

    // Answer 2 questions in conscientiousness mid-high (1/3 through burst -> in_progress)
    const consQs = getQuestionsForCategory('conscientiousness');
    state = recordQuizAnswer(state, consQs[0].id, 4, 'quiz');
    state = recordQuizAnswer(state, consQs[1].id, 4, 'quiz');

    const report = computePersonalityReport(state);
    expect(report.totalQuestions).toBe(48);
    expect(report.answeredQuestions).toBe(8);
    expect(report.remainingQuestions).toBe(40);
    expect(report.overallPercent).toBe(17); // 8 / 48 = 16.66 -> 17%
    expect(report.completedCategories).toBe(1);
    expect(report.inProgressCategories).toBe(1);
    expect(report.notStartedCategories).toBe(6);

    const openReport = report.categories.find((c) => c.categoryId === 'openness')!;
    expect(openReport.status).toBe('completed');
    expect(openReport.answeredCount).toBe(6);
    expect(openReport.quizScore).toBe(100);
    expect(openReport.combinedScore).toBe(100);
    expect(openReport.band).toBe('Very High');

    // Prioritizes finishing in-progress category first!
    expect(report.nextRecommendedCategory?.categoryId).toBe('conscientiousness');
    expect(report.nextUnansweredQuestion?.id).toBe(consQs[2].id);
  });

  it('continuously detects personality signals from natural conversation and captures active question answers', () => {
    let state = createInitialPersonalityState();

    // Regular conversation turn with analytical + structured + leadership cues
    const turn1 = analyzeConversationTurn(
      state,
      'I build checklists, compare trade-offs with hard metrics and ROI, and take ownership with clear deadlines.'
    );
    expect(turn1.nextState).not.toBe(state); // immutability
    expect(turn1.detectedCategories).toContain('conscientiousness');
    expect(turn1.detectedCategories).toContain('decision_style');
    expect(turn1.detectedCategories).toContain('leadership_workstyle');
    expect(turn1.nextState.conversationTurnsAnalyzed).toBe(1);

    // Ask a question via avatar & answer naturally in the next message
    const promptRes = buildConversationalQuestionPrompt(turn1.nextState, 'emotional_resilience');
    expect(promptRes.question?.id).toBe('emotional_resilience_1');
    expect(promptRes.nextState.activeConversationalQuestionId).toBe('emotional_resilience_1');

    const turn2 = analyzeConversationTurn(
      promptRes.nextState,
      'Definitely yes — I always stay calm and handle crisis deadlines without panic.'
    );
    expect(turn2.answeredQuestionId).toBe('emotional_resilience_1');
    expect(turn2.nextState.answers['emotional_resilience_1']?.value).toBe(5);
    expect(turn2.nextState.answers['emotional_resilience_1']?.source).toBe('conversation');
    expect(turn2.nextState.activeConversationalQuestionId).toBeNull();

    // Tool-recorded Gemini observation
    const withTool = recordConversationObservation(turn2.nextState, {
      categoryId: 'motivation_values',
      delta: 18,
      evidence: 'Prioritizes long-term legacy and direct feedback in strategy talk.',
    });
    const report = computePersonalityReport(withTool);
    const mv = report.categories.find((c) => c.categoryId === 'motivation_values')!;
    expect(mv.conversationScore).toBeGreaterThan(60);
    expect(mv.recentEvidence[0]).toContain('long-term legacy');
  });

  it('generates accurate avatar progress briefings, LLM context blocks, and Markdown dossier exports', () => {
    let state = createInitialPersonalityState();
    const q = getQuestionsForCategory('decision_style');
    state = recordQuizAnswer(state, q[0].id, 5, 'quiz');
    state = recordQuizAnswer(state, q[1].id, 5, 'quiz');

    expect(isPersonalityProgressQuery('What is my personality evaluation progress?')).toBe(true);
    expect(isPersonalityProgressQuery('Ask me the next personality question')).toBe(true);
    expect(isPersonalityProgressQuery('Show me the weather in Tokyo')).toBe(false);

    const ctx = buildPersonalityContextForAvatar(state);
    expect(ctx).toContain('2/48 quiz questions answered');
    expect(ctx).toContain('decision_style');

    const briefing = buildAvatarProgressBriefing(state);
    expect(briefing.text).toContain('2/48');
    expect(briefing.spokenText).toContain('2 of 48 questions completed');
    expect(briefing.actions.some((a) => a.type === 'personality_ask_question')).toBe(true);

    const md = exportPersonalityReportMarkdown(state);
    expect(md).toContain('# sentAIent Maya — Comprehensive Personality Evaluation Dossier');
    expect(md).toContain('Curiosity & Creative Vision');
  });

  it('persists and resets state cleanly in localStorage under the shared key', () => {
    let state = createInitialPersonalityState();
    state = recordQuizAnswer(state, 'openness_1', 5, 'quiz');
    savePersonalityEvaluation(state);

    const stored = globalThis.window.localStorage.getItem(PERSONALITY_STORAGE_KEY);
    expect(stored).toBeTruthy();

    const loaded = loadPersonalityEvaluation();
    expect(loaded.answers['openness_1']?.value).toBe(5);

    const wiped = resetPersonalityEvaluation();
    expect(Object.keys(wiped.answers)).toHaveLength(0);
    expect(computePersonalityReport(wiped).answeredQuestions).toBe(0);
  });
});
