import { describe, expect, it, vi } from 'vitest';
import { computePhonemeGopEstimate } from '@/lib/tone-and-script-trainer';
import {
  dubLocalizedMessage,
  startRoleplaySession,
  submitRoleplayTurn,
} from '@/lib/roleplay-dialogue';

describe('Multi-Turn Roleplay, Voice DM Dubbing & Phoneme GOP', () => {
  it('computes Goodness of Pronunciation (GOP) band from word accuracy, consonant release, and tone', () => {
    const nativeLike = computePhonemeGopEstimate({
      wordAccuracy: 95,
      finalConsonantDetected: true,
      toneContourAccuracy: 92,
    });
    expect(nativeLike.gopScore).toBeGreaterThanOrEqual(85);
    expect(nativeLike.band).toBe('Native-Like');

    const needsWork = computePhonemeGopEstimate({
      wordAccuracy: 50,
      finalConsonantDetected: false,
      toneContourAccuracy: 45,
    });
    expect(needsWork.gopScore).toBeLessThan(68);
    expect(needsWork.band).toBe('Needs Articulation');
  });

  it('runs multi-turn roleplay with instant vi->en contrastive diagnosis', async () => {
    const session = startRoleplaySession({
      trackId: 'vi->en',
      nativeLang: 'vi',
      targetLang: 'en',
      cefrLevel: 'B1',
      scenarioTitle: 'Workplace Standup',
    });
    expect(session.turns).toHaveLength(1);

    const next = await submitRoleplayTurn(session, 'Yesterday I work with two book.');
    expect(next.turns).toHaveLength(3);
    expect(next.turns[1].diagnostic?.isClean).toBe(false);
    expect(next.turns[1].diagnostic?.correctedSentence).toContain('worked');
    expect(next.turns[1].diagnostic?.correctedSentence).toContain('two books');
  });

  it('translates and dubs DMs aloud in recipient language', async () => {
    const onSpeakPhrase = vi.fn().mockResolvedValue(undefined);
    const res = await dubLocalizedMessage({
      messageId: 'dub-1',
      senderId: 'u1',
      senderLang: 'en',
      recipientLang: 'en',
      text: 'Welcome aboard!',
      onSpeakPhrase,
    });
    expect(res.translatedText).toBe('Welcome aboard!');
    expect(onSpeakPhrase).toHaveBeenCalledWith('Welcome aboard!', expect.any(String));
  });
});
