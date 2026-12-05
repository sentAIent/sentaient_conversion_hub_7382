import { beforeEach, describe, expect, it } from 'vitest';
import {
  IELTS_LISTENING_TESTS,
  IELTS_READING_TESTS,
  IELTS_TASK1_CHART,
  scoreIeltsListening,
  scoreIeltsReading,
} from '@/lib/ielts-mock-exams';
import { buildDailyStudyPlan, seedBand7LexiconIntoSrs } from '@/lib/daily-study-loop';
import { evaluateShadowingRhythm } from '@/lib/shadowing-rhythm';
import { clearSrsDeck, getDueSrsCards } from '@/lib/language-immersion';

describe('4-Skill IELTS Mocks, Daily Study Loop & Shadowing Rhythm', () => {
  beforeEach(() => {
    clearSrsDeck('en');
  });

  it('grades IELTS Listening and Academic Reading mocks onto the Band scale', () => {
    const lScore = scoreIeltsListening(IELTS_LISTENING_TESTS[0].id, {
      'lq-1': 'Thursday',
      'lq-2': 'Room 204',
      'lq-3': '15',
    });
    expect(lScore.correct).toBe(3);
    expect(lScore.estimatedBand).toBe(8.5);

    const rScore = scoreIeltsReading(IELTS_READING_TESTS[0].id, {
      'rq-1': 'TRUE',
      'rq-2': 'FALSE',
      'rq-3': 'NOT GIVEN',
    });
    expect(rScore.correct).toBe(3);
    expect(rScore.estimatedBand).toBe(8.5);
    expect(IELTS_TASK1_CHART.series).toHaveLength(4);
  });

  it('builds a 3-step 15-minute daily study plan and seeds Band 7.0 AWL cards into SRS', () => {
    const seeded = seedBand7LexiconIntoSrs('en');
    expect(seeded).toBeGreaterThanOrEqual(6);
    expect(getDueSrsCards('en').length).toBeGreaterThanOrEqual(6);

    const plan = buildDailyStudyPlan({ nativeLang: 'vi', targetLang: 'en' });
    expect(plan.steps).toHaveLength(3);
    expect(plan.totalMinutes).toBe(15);
    expect(plan.dueCount).toBeGreaterThanOrEqual(6);
  });

  it('evaluates shadowing speaking pace (WPM) against Band 7.0+ rhythm', () => {
    const natural = evaluateShadowingRhythm({
      spokenTranscript: 'one two three four five six seven eight nine ten',
      elapsedMs: 4000, // 150 WPM
    });
    expect(natural.spokenWpm).toBe(150);
    expect(natural.paceBand).toBe('Natural Band 7.0+');

    const slow = evaluateShadowingRhythm({
      spokenTranscript: 'hello world',
      elapsedMs: 5000,
    });
    expect(slow.paceBand).toBe('Too Slow');
  });
});
