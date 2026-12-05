import { describe, expect, it } from 'vitest';
import {
  VI_EN_MINIMAL_PAIRS,
  analyzeVoicePhonetics,
  classifyVietnameseLearnerError,
} from '@/lib/vi-to-en-tutor';
import { getCurriculumTrack } from '@/lib/language-curriculum';

describe('Vietnamese -> English Contrastive Tutor Engine', () => {
  it('diagnoses common Vietnamese L1->L2 interference errors and suggests natural English', () => {
    const res = classifyVietnameseLearnerError(
      'Yesterday I work with two book and discuss about informations. She very happy.'
    );

    expect(res.isClean).toBe(false);
    const categories = res.issues.map((i) => i.category);
    expect(categories).toContain('tense_marker_literal');
    expect(categories).toContain('missing_plural_or_ending');
    expect(categories).toContain('preposition_transfer');
    expect(categories).toContain('uncountable_plural');
    expect(categories).toContain('missing_copula');

    expect(res.correctedSentence).toContain('worked');
    expect(res.correctedSentence).toContain('two books');
    expect(res.correctedSentence).toContain('discuss information');
    expect(res.correctedSentence).toContain('She is very happy');

    const clean = classifyVietnameseLearnerError('I have a book and two friends.');
    expect(clean.isClean).toBe(true);
    expect(clean.issues).toHaveLength(0);
  });

  it('provides extended A1-C1 units for vi->en and minimal pair pronunciation drills', () => {
    const track = getCurriculumTrack('vi', 'en');
    expect(track).toBeDefined();
    const levels = track?.units.map((u) => u.cefrLevel);
    expect(levels).toContain('A1');
    expect(levels).toContain('B1');
    expect(levels).toContain('B2');
    expect(levels).toContain('C1');
    expect(VI_EN_MINIMAL_PAIRS.length).toBeGreaterThanOrEqual(5);
  });

  it('detects final consonant high-frequency bursts and pitch contours from audio frames', () => {
    const samples = new Float32Array(512);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = Math.sin((2 * Math.PI * 180 * i) / 48000) * 0.2;
    }
    const highFreqBins = new Uint8Array(64);
    for (let i = 32; i < 64; i++) {
      highFreqBins[i] = 200; // Strong /s/ or /ʃ/ high-frequency energy
    }

    const metrics = analyzeVoicePhonetics(samples, highFreqBins, 48000);
    expect(metrics.rmsEnergy).toBeGreaterThan(0.1);
    expect(metrics.highFreqConsonantRatio).toBeGreaterThan(0.5);
    expect(metrics.finalConsonantDetected).toBe(true);
  });
});
