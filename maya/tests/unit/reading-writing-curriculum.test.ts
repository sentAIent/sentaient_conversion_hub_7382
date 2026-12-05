import { describe, expect, it } from 'vitest';
import {
  READING_STRATEGY_LESSONS,
  WRITING_CRAFT_LESSONS,
  MULTILANG_READ_WRITE_MODULES,
  analyzeWritingCraft,
  evaluateWritingCraftDrill,
} from '@/lib/reading-writing-curriculum';
import {
  IELTS_LISTENING_TESTS,
  IELTS_READING_TESTS,
  IELTS_TASK1_PROMPTS,
  IELTS_TASK2_PROMPTS,
  computeCompositeIeltsBand,
  scoreIeltsListening,
  scoreIeltsReading,
} from '@/lib/ielts-mock-exams';
import { gradeIeltsWritingWithAI } from '@/lib/ielts-engine';

describe('Comprehensive Reading & Writing Curriculum + Multi-Section IELTS Bank', () => {
  it('provides A2-C1 reading strategy and writing craft lessons', () => {
    expect(READING_STRATEGY_LESSONS.length).toBeGreaterThanOrEqual(5);
    expect(WRITING_CRAFT_LESSONS.length).toBeGreaterThanOrEqual(4);
    for (const r of READING_STRATEGY_LESSONS) {
      expect(r.options[r.correctIndex]).toBeTruthy();
      expect(r.distractorExplanation).toBeTruthy();
    }
  });

  it('analyzes essay craft structure (paragraphs, cohesion, subordination, concession)', () => {
    const weak = analyzeWritingCraft('AI is good. Apps help.');
    expect(weak.paragraphCount).toBe(1);
    expect(weak.hasConcessionFraming).toBe(false);
    expect(weak.actionableFixes.length).toBeGreaterThanOrEqual(3);

    const strong = analyzeWritingCraft(
      [
        'Although automated tools cannot replace experienced human mentorship, they significantly expand daily speaking access.',
        'Furthermore, spaced repetition reinforces long-term memory because learners review target phrases right before forgetting.',
        'Admittedly, passive screens distract young readers; nevertheless, structured analytical drills restore sustained reading focus.',
        'Overall, combining guided academic practice with timely feedback consistently produces durable exam fluency.',
      ].join('\n\n')
    );
    expect(strong.paragraphCount).toBe(4);
    expect(strong.hasCohesiveDevices).toBe(true);
    expect(strong.hasComplexSubordination).toBe(true);
    expect(strong.hasConcessionFraming).toBe(true);
    expect(strong.actionableFixes).toHaveLength(0);
  });

  it('includes multi-section IELTS Listening (1, 3, 4) and Academic Reading (Passages 1-3)', () => {
    expect(IELTS_LISTENING_TESTS.length).toBeGreaterThanOrEqual(3);
    expect(IELTS_READING_TESTS.length).toBeGreaterThanOrEqual(3);

    const sec3 = scoreIeltsListening('ielts-list-2', {
      'lq-2-1': '240',
      'lq-2-2': '34 percent',
      'lq-2-3': 'Wednesday',
    });
    expect(sec3.correct).toBe(3);
    expect(sec3.estimatedBand).toBe(8.5);

    const pass2 = scoreIeltsReading('ielts-read-2', {
      'rq-2-1': 'TRUE',
      'rq-2-2': 'FALSE',
      'rq-2-3': 'NOT GIVEN',
    });
    expect(pass2.correct).toBe(3);
    expect(pass2.estimatedBand).toBe(8.5);
  });

  it('covers Listening Sec 2, General Training Reading, Visual Prompts, Composite Band, Craft Drills, Multi-Lang & AI Grader', async () => {
    expect(IELTS_LISTENING_TESTS.map((t) => t.section)).toEqual(expect.arrayContaining([1, 2, 3, 4]));
    expect(IELTS_READING_TESTS.length).toBeGreaterThanOrEqual(4);
    expect(IELTS_TASK1_PROMPTS.length).toBeGreaterThanOrEqual(3);
    expect(IELTS_TASK2_PROMPTS.length).toBeGreaterThanOrEqual(3);
    expect(MULTILANG_READ_WRITE_MODULES.map((m) => m.langCode)).toEqual(['es', 'fr', 'ja', 'ko', 'zh', 'vi']);

    const gt = scoreIeltsReading('ielts-read-4-gt', {
      'rq-gt-1': 'Equipment Reimbursement Rules',
      'rq-gt-2': '30',
    });
    expect(gt.correct).toBe(2);
    expect(gt.estimatedBand).toBe(8.5);

    const composite = computeCompositeIeltsBand({ listening: 7.5, reading: 7.0, writing: 6.5, speaking: 7.0 });
    expect(composite.completedSkills).toBe(4);
    expect(composite.overallBand).toBe(7.0);

    const drillOk = evaluateWritingCraftDrill(
      'rw-write-3',
      'Admittedly, AI apps feel mechanical; nevertheless, daily speaking drills build lasting fluency.'
    );
    expect(drillOk.passed).toBe(true);

    const aiRes = await gradeIeltsWritingWithAI({
      taskType: 'task2',
      prompt: IELTS_TASK2_PROMPTS[0].prompt,
      essay: 'AI companions help students practice every day because they are always available.',
    });
    expect(aiRes.heuristic.wordCount).toBeGreaterThan(10);
    expect(aiRes.band8Rewrite.length).toBeGreaterThan(20);
  });
});
