import { describe, expect, it } from 'vitest';
import {
  CURRICULUM_TRACKS,
  getCurriculumTrack,
  getNextRecommendedLesson,
  recordLessonOutcome,
} from '@/lib/language-curriculum';

describe('Contrastive Bidirectional Language Curriculum', () => {
  const expectedPairs: Array<[any, any]> = [
    ['en', 'vi'],
    ['vi', 'en'],
    ['en', 'zh'],
    ['zh', 'en'],
    ['en', 'es'],
    ['es', 'en'],
    ['en', 'it'],
    ['it', 'en'],
    ['en', 'de'],
    ['de', 'en'],
    ['en', 'ru'],
    ['ru', 'en'],
  ];

  it('includes all 12 bidirectional language tracks with contrastive L1<->L2 focus rules', () => {
    expect(CURRICULUM_TRACKS.length).toBeGreaterThanOrEqual(12);
    for (const [nativeLang, targetLang] of expectedPairs) {
      const track = getCurriculumTrack(nativeLang, targetLang);
      expect(track, `Missing track ${nativeLang}->${targetLang}`).toBeDefined();
      expect(track?.contrastiveFocus.length).toBeGreaterThanOrEqual(3);
      expect(track?.units[0]?.lessons[0]?.exercises.length).toBeGreaterThan(0);
      expect(track?.units.some((u) => u.cefrLevel === 'B2')).toBe(true);
    }
  });

  it('tracks XP, estimated CEFR level, and Birdbrain-style adaptive remedial flag', () => {
    const first = getNextRecommendedLesson('en->vi');
    expect(first).toBeTruthy();

    const lowAttempt = recordLessonOutcome('en->vi', first!.id, 55);
    expect(lowAttempt.shouldRepeatContrastiveDrill).toBe(true);
    expect(lowAttempt.progress.completedLessonIds).not.toContain(first!.id);

    const passedAttempt = recordLessonOutcome('en->vi', first!.id, 92);
    expect(passedAttempt.shouldRepeatContrastiveDrill).toBe(false);
    expect(passedAttempt.progress.completedLessonIds).toContain(first!.id);
    expect(passedAttempt.progress.xp).toBeGreaterThanOrEqual(35);
  });
});
