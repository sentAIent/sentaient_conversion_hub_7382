import { describe, it, expect } from 'vitest';
import {
  IMMERSION_LANGUAGES,
  LANGUAGE_SCENARIOS,
  buildLanguageTutorSystemPrompt,
} from '@/lib/language-immersion';
import {
  CURRICULUM_TRACKS,
  getCurriculumTrack,
  type SupportedLangPairCode,
} from '@/lib/language-curriculum';
import { diagnoseContrastiveError } from '@/lib/contrastive-diagnostics';
import { getPlacementQuestions } from '@/lib/cefr-placement';
import { getStoriesForTrack } from '@/lib/interactive-stories';
import { startRoleplaySession } from '@/lib/roleplay-dialogue';
import { SCRIPT_DRILLS } from '@/lib/tone-and-script-trainer';

const TOP_NON_EN_LANGS: Exclude<SupportedLangPairCode, 'en'>[] = [
  'es',
  'fr',
  'ja',
  'ko',
  'zh',
  'de',
  'it',
  'pt',
  'ar',
  'hi',
  'vi',
  'ru',
];

describe('Bidirectional Top Global Languages Coverage', () => {
  it('includes all 12 top languages plus English in IMMERSION_LANGUAGES and all 4 scenarios', () => {
    const codes = new Set(IMMERSION_LANGUAGES.map((l) => l.code));
    expect(codes.has('en')).toBe(true);
    for (const code of TOP_NON_EN_LANGS) {
      expect(codes.has(code)).toBe(true);
    }

    for (const scenario of LANGUAGE_SCENARIOS) {
      expect(scenario.phrases.en?.phrase).toBeTruthy();
      for (const code of TOP_NON_EN_LANGS) {
        expect(scenario.phrases[code]?.phrase).toBeTruthy();
      }
    }
  });

  it('provides full bidirectional curriculum tracks (en->X and X->en) for all 12 languages', () => {
    expect(CURRICULUM_TRACKS.length).toBeGreaterThanOrEqual(24);
    for (const code of TOP_NON_EN_LANGS) {
      const enToX = getCurriculumTrack('en', code);
      const xToEn = getCurriculumTrack(code, 'en');
      expect(enToX?.units.length).toBeGreaterThanOrEqual(2);
      expect(xToEn?.units.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('diagnoses contrastive L1->L2 transfer errors across new bidirectional pairs', () => {
    expect(diagnoseContrastiveError('fr->en', 'I am agree').isClean).toBe(false);
    expect(diagnoseContrastiveError('en->fr', 'Je suis 25 ans').correctedSentence.toLowerCase()).toContain('j’ai 25 ans');
    expect(diagnoseContrastiveError('ja->en', 'I need laptop').correctedSentence).toContain('a laptop');
    expect(diagnoseContrastiveError('ko->en', 'I have two book').correctedSentence).toContain('two books');
    expect(diagnoseContrastiveError('pt->en', 'Have a meeting').correctedSentence).toContain('There is a meeting');
    expect(diagnoseContrastiveError('ar->en', 'I in office').correctedSentence).toContain('I am at the office');
    expect(diagnoseContrastiveError('hi->en', 'I am understanding').correctedSentence).toContain('I understand');
  });

  it('builds bidirectional tutor system prompts for English speakers and non-English speakers learning English', () => {
    const enToJa = buildLanguageTutorSystemPrompt({
      languageCode: 'ja',
      nativeLanguageCode: 'en',
      cefrLevel: 'A2',
    });
    expect(enToJa).toContain('English (English) → Japanese (日本語)');

    const koToEn = buildLanguageTutorSystemPrompt({
      languageCode: 'en',
      nativeLanguageCode: 'ko',
      cefrLevel: 'B1',
    });
    expect(koToEn).toContain('Korean (한국어) → English (English)');
    expect(koToEn).toContain('Korean');
  });

  it('provides placement questions, interactive stories, roleplay openings, and script drills', () => {
    for (const code of TOP_NON_EN_LANGS) {
      expect(getPlacementQuestions(`en->${code}`).length).toBeGreaterThan(0);
      expect(getPlacementQuestions(`${code}->en`).length).toBeGreaterThan(0);
      expect(getStoriesForTrack(`en->${code}`).length).toBeGreaterThan(0);
      const rp = startRoleplaySession({
        trackId: `en->${code}`,
        nativeLang: 'en',
        targetLang: code,
        cefrLevel: 'A2',
        scenarioTitle: 'Team Sync',
      });
      expect(rp.turns[0].text.length).toBeGreaterThan(5);
    }
    const scriptLangs = new Set(SCRIPT_DRILLS.map((d) => d.language));
    for (const s of ['ru', 'zh', 'ja', 'ko', 'ar', 'hi'] as const) {
      expect(scriptLangs.has(s)).toBe(true);
    }
  });
});
