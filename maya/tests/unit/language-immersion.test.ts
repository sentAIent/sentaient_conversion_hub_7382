import { beforeEach, describe, expect, it } from 'vitest';
import {
  IMMERSION_LANGUAGES,
  LANGUAGE_SCENARIOS,
  buildLanguageTutorSystemPrompt,
  clearSrsDeck,
  evaluatePronunciationAccuracy,
  getDueSrsCards,
  recordPracticeResult,
  reviewSrsCard,
  tokenizeForPronunciation,
  upsertSrsCard,
} from '@/lib/language-immersion';

describe('Foreign Language Immersion & SRS Engine', () => {
  beforeEach(() => {
    clearSrsDeck('es');
    clearSrsDeck('ja');
  });

  it('tokenizes CJK, Japanese, Arabic, Korean, and accented Latin scripts accurately', () => {
    expect(tokenizeForPronunciation('日々の集中').length).toBeGreaterThanOrEqual(4);
    expect(tokenizeForPronunciation('النجاح المستمر')).toEqual(['النجاح', 'المستمر']);
    expect(tokenizeForPronunciation('꾸준한 연습')).toEqual(['꾸준한', '연습']);
    expect(tokenizeForPronunciation('¿Café con leche?')).toEqual(['café', 'con', 'leche']);
  });

  it('grades Japanese and Spanish pronunciation accurately and records missed words into SRS', () => {
    const jaScore = evaluatePronunciationAccuracy('すみません、コーヒー', 'すみません');
    expect(jaScore.matchedWordCount).toBeGreaterThan(0);
    expect(jaScore.accuracyScore).toBeGreaterThan(0);
    expect(jaScore.accuracyScore).toBeLessThan(100);

    const esScore = evaluatePronunciationAccuracy(
      'Buenos días café con leche',
      'Buenos días leche'
    );
    expect(esScore.missedWords).toContain('café');
    expect(esScore.missedWords).toContain('con');

    const scheduled = recordPracticeResult('es', esScore);
    expect(scheduled.length).toBe(2);
    expect(getDueSrsCards('es').length).toBe(2);
  });

  it('advances intervals with SM-2 review quality and resets on failure', () => {
    const card = upsertSrsCard({ languageCode: 'es', term: 'colaborar' });
    const pass1 = reviewSrsCard(card.id, 'es', 4);
    expect(pass1?.repetitions).toBe(1);
    expect(pass1?.intervalDays).toBe(1);

    const pass2 = reviewSrsCard(card.id, 'es', 5);
    expect(pass2?.repetitions).toBe(2);
    expect(pass2?.intervalDays).toBe(6);

    const fail = reviewSrsCard(card.id, 'es', 1);
    expect(fail?.repetitions).toBe(0);
    expect(fail?.intervalDays).toBe(1);
  });

  it('builds CEFR-calibrated tutor prompts and includes 10 languages with scenarios', () => {
    expect(IMMERSION_LANGUAGES.length).toBeGreaterThanOrEqual(10);
    expect(LANGUAGE_SCENARIOS.length).toBeGreaterThanOrEqual(4);

    const prompt = buildLanguageTutorSystemPrompt({
      languageCode: 'ja',
      cefrLevel: 'A2',
      scenarioTitle: 'Travel & City Navigation',
      dueTerms: ['電車', '駅'],
    });
    expect(prompt).toContain('Japanese');
    expect(prompt).toContain('CEFR A2');
    expect(prompt).toContain('[Correction]');
    expect(prompt).toContain('[Phonetics]');
    expect(prompt).toContain('電車');
  });
});
