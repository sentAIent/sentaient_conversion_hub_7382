import { describe, expect, it } from 'vitest';
import { getPlacementQuestions, scorePlacementTest } from '@/lib/cefr-placement';
import {
  SCRIPT_DRILLS,
  TONE_CONTOURS,
  scoreToneContourMatch,
} from '@/lib/tone-and-script-trainer';
import { scheduleDueSrsReminder } from '@/lib/study-reminders';

describe('CEFR Placement, Tone Contours, Script Drills & Reminders', () => {
  it('places learners accurately across A1..B2 from placement answers', () => {
    const qs = getPlacementQuestions('vi->en');
    const allCorrect = qs.map((q) => q.correctIndex);
    const high = scorePlacementTest('vi->en', allCorrect);
    expect(high.estimatedCefr).toBe('B2');
    expect(high.score).toBe(qs.length);

    const low = scorePlacementTest('vi->en', qs.map(() => -1));
    expect(low.estimatedCefr).toBe('A1');
    expect(low.score).toBe(0);
  });

  it('scores Vietnamese/Mandarin pitch contour matches accurately', () => {
    const risingSac = TONE_CONTOURS.find((t) => t.id === 'vi-sac')!;
    const goodRising = scoreToneContourMatch(risingSac.normalizedCurve, [140, 165, 190, 220, 250]);
    expect(goodRising.accuracy).toBeGreaterThanOrEqual(85);

    const wrongFalling = scoreToneContourMatch(risingSac.normalizedCurve, [250, 220, 190, 165, 140]);
    expect(wrongFalling.accuracy).toBeLessThan(goodRising.accuracy);

    expect(SCRIPT_DRILLS.length).toBeGreaterThanOrEqual(5);
  });

  it('schedules study reminders cleanly with in-app fallback in headless environments', async () => {
    const res = await scheduleDueSrsReminder('vi', 4);
    expect(res.scheduled).toBe(true);
    expect(res.message).toContain('4-day streak');
  });
});
