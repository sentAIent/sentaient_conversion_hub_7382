import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearTranslationCache,
  detectMessageLanguage,
  translateDirectMessage,
  translateDmThread,
} from '@/lib/translation-engine';

describe('Translation Engine & Automatic Direct Messaging Translation', () => {
  beforeEach(() => {
    clearTranslationCache();
    vi.restoreAllMocks();
  });

  it('detects Vietnamese, Mandarin, Russian, Spanish, Italian, German, Japanese, and English', () => {
    expect(detectMessageLanguage('Chào anh, hôm nay anh có khỏe không?')).toBe('vi');
    expect(detectMessageLanguage('请给我两杯热茶。')).toBe('zh');
    expect(detectMessageLanguage('Я сейчас в офисе.')).toBe('ru');
    expect(detectMessageLanguage('¿Trabajas aquí todos los días?')).toBe('es');
    expect(detectMessageLanguage('Buongiorno, posso avere il conto?')).toBe('it');
    expect(detectMessageLanguage('Morgen kaufe ich einen Kaffee.')).toBe('de');
    expect(detectMessageLanguage('すみません、コーヒーを一つお願いします。')).toBe('ja');
    expect(detectMessageLanguage('Can we schedule a product demo tomorrow?')).toBe('en');
  });

  it('skips translation when sender and recipient share the same language', async () => {
    const result = await translateDirectMessage({
      messageId: 'dm-1',
      senderId: 'u1',
      senderLang: 'en',
      recipientLang: 'en',
      text: 'Hello there!',
    });
    expect(result.skipped).toBe(true);
    expect(result.translatedText).toBe('Hello there!');
  });

  it('translates DM threads via /api/translate and caches repeated lookups', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        translatedText: 'Xin chào, chúng ta có thể họp lúc 3 giờ chiều không?',
        detectedSourceLang: 'en',
        confidence: 0.98,
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const thread = await translateDmThread(
      [
        {
          messageId: 'dm-100',
          senderId: 'alice',
          senderLang: 'auto',
          text: 'Hi, can we meet at 3 PM?',
        },
      ],
      'vi',
      'business'
    );

    expect(thread[0].translation.translatedText).toContain('Xin chào');
    expect(thread[0].translation.sourceLang).toBe('en');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const cached = await translateDirectMessage({
      messageId: 'dm-100',
      senderId: 'alice',
      senderLang: 'en',
      recipientLang: 'vi',
      text: 'Hi, can we meet at 3 PM?',
      register: 'business',
    });
    expect(cached.cached).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
