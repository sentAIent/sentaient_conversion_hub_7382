import { beforeEach, describe, expect, it } from 'vitest';
import { alignPhonemeTokens } from '@/lib/phoneme-alignment';
import {
  clearTranslationMemory,
  saveTranslationMemory,
  upsertTenantGlossary,
} from '@/lib/translation-memory';
import { clearTranslationCache, translateDirectMessage } from '@/lib/translation-engine';
import { getStoriesForTrack, scoreStoryChoice } from '@/lib/interactive-stories';

describe('Phoneme Alignment, Translation Memory & Interactive Stories', () => {
  beforeEach(() => {
    clearTranslationMemory('default');
    clearTranslationCache();
  });

  it('aligns words and flags missing -s/-ed endings and /th/ phonemes', () => {
    const res = alignPhonemeTokens(
      'I worked with two books today',
      'I work two book today',
      false
    );
    const worked = res.tokens.find((t) => t.word === 'worked');
    const books = res.tokens.find((t) => t.word === 'books');
    const withTok = res.tokens.find((t) => t.word === 'with');

    expect(worked?.status).toBe('missing_ending');
    expect(books?.status).toBe('missing_ending');
    expect(withTok?.status).toBe('missed');
    expect(res.criticalPhonemesMissed.length).toBeGreaterThan(0);
  });

  it('serves approved Translation Memory hits instantaneously and applies tenant glossaries', async () => {
    saveTranslationMemory({
      sourceLang: 'en',
      targetLang: 'vi',
      sourceText: 'Welcome to Maya Enterprise',
      translatedText: 'Chào mừng đến với Maya Enterprise',
      approved: true,
    });
    upsertTenantGlossary('default', { 'Maya Enterprise': 'Sentaient Maya Enterprise' });

    const res = await translateDirectMessage({
      messageId: 'tm-dm-1',
      senderId: 'u1',
      senderLang: 'en',
      recipientLang: 'vi',
      text: 'Welcome to Maya Enterprise',
    });

    expect(res.cached).toBe(true);
    expect(res.confidence).toBe(1);
    expect(res.translatedText).toContain('Sentaient Maya Enterprise');
  });

  it('scores interactive branching audio stories and awards XP', () => {
    const stories = getStoriesForTrack('vi->en');
    expect(stories.length).toBeGreaterThan(0);
    const story = stories[0];
    const pass = scoreStoryChoice(story.id, story.correctIndex);
    expect(pass.correct).toBe(true);
    expect(pass.xpEarned).toBe(story.xpReward);

    const miss = scoreStoryChoice(story.id, (story.correctIndex + 1) % story.options.length);
    expect(miss.correct).toBe(false);
  });
});
