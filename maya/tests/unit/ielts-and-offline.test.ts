import { describe, expect, it } from 'vitest';
import {
  IELTS_12_MONTH_ROADMAP,
  gradeIeltsSpeakingTurn,
  gradeIeltsWritingTask,
} from '@/lib/ielts-engine';
import { translateOfflineFallback } from '@/lib/offline-edge-translator';

describe('12-Month IELTS Band 7.0 Accelerator & Offline Edge Fallback', () => {
  it('defines a complete 12-month Band 4.5 -> 7.5 progression reaching C1', () => {
    expect(IELTS_12_MONTH_ROADMAP).toHaveLength(12);
    expect(IELTS_12_MONTH_ROADMAP[0].bandTarget).toBe(4.5);
    expect(IELTS_12_MONTH_ROADMAP[11].bandTarget).toBeGreaterThanOrEqual(7.0);
    expect(IELTS_12_MONTH_ROADMAP[11].cefrTarget).toBe('C1');
    expect(IELTS_12_MONTH_ROADMAP[11].cumulativeWordFamilies).toBeGreaterThanOrEqual(8000);
  });

  it('scores IELTS Speaking across 4 criteria and flags Vietnamese L1 interference', () => {
    const strong = gradeIeltsSpeakingTurn({
      part: 3,
      finalConsonantDetected: true,
      transcript:
        'Although traditional classrooms offer valuable face-to-face accountability, AI tutors personalize spaced repetition at scale. Furthermore, learners who practice complex pronunciation daily build lasting confidence, whereas passive study rarely improves spoken fluency under pressure.',
    });
    expect(strong.overallBand).toBeGreaterThanOrEqual(6.5);
    expect(strong.diagnosticIssuesCount).toBe(0);

    const weak = gradeIeltsSpeakingTurn({
      part: 3,
      finalConsonantDetected: false,
      transcript: 'Yesterday I work with two book and she very happy.',
    });
    expect(weak.overallBand).toBeLessThan(6.0);
    expect(weak.diagnosticIssuesCount).toBeGreaterThan(0);
    expect(weak.upgrades.length).toBeGreaterThan(0);
  });

  it('scores IELTS Writing Task 2 with word-count, paragraph, and cohesion checks', () => {
    const shortRes = gradeIeltsWritingTask({
      taskType: 'task2',
      essay: 'AI is useful for learning.',
    });
    expect(shortRes.overallBand).toBeLessThan(5.5);
    expect(shortRes.upgrades[0]).toContain('Under length');

    const fillerPara = Array.from({ length: 55 }, (_, i) => `word${i}`).join(' ');
    const fullEssay = [
      `Although rapid technological change disrupts conventional education, personalized tutors improve outcomes. ${fillerPara}`,
      `Furthermore, deliberate pronunciation practice accelerates speaking fluency, whereas passive memorization stalls progress. ${fillerPara}`,
      `Consequently, combining structured human feedback with adaptive repetition yields durable mastery. ${fillerPara}`,
      `In conclusion, balanced practice ensures consistent academic performance. ${fillerPara}`,
    ].join('\n\n');

    const fullRes = gradeIeltsWritingTask({ taskType: 'task2', essay: fullEssay });
    expect(fullRes.wordCount).toBeGreaterThanOrEqual(250);
    expect(fullRes.overallBand).toBeGreaterThanOrEqual(6.5);
  });

  it('translates common bilingual phrases via offline phrasebook fallback', () => {
    const hit = translateOfflineFallback('Thank you', 'en', 'vi');
    expect(hit.matchedPhrasebook).toBe(true);
    expect(hit.translatedText).toBe('Cảm ơn bạn');
  });
});
