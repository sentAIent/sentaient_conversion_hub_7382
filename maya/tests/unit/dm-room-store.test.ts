import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearDmRoom,
  getLocalizedDmRoom,
  postDmMessage,
} from '@/lib/dm-room-store';
import { clearTranslationCache } from '@/lib/translation-engine';

describe('Bilingual Auto-Translated DM Room Store', () => {
  const roomId = 'test-vi-en-room';

  beforeEach(() => {
    clearDmRoom(roomId);
    clearTranslationCache();
    vi.restoreAllMocks();
  });

  it('stores DMs and auto-translates threads for Vietnamese and English viewers', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          translatedText: 'Chào bạn, dự án đã sẵn sàng cho buổi họp ngày mai.',
          detectedSourceLang: 'en',
          confidence: 0.97,
        }),
      })
    );

    const posted = await postDmMessage({
      roomId,
      senderId: 'user-en',
      senderName: 'Alex',
      senderLang: 'en',
      recipientLang: 'vi',
      text: 'Hello, the project is ready for tomorrow meeting.',
      register: 'business',
    });

    expect(posted.translation.translatedText).toContain('Chào bạn');
    expect(posted.translation.targetLang).toBe('vi');

    const localizedForVi = await getLocalizedDmRoom(roomId, 'vi', 'business');
    expect(localizedForVi).toHaveLength(1);
    expect(localizedForVi[0].translation.translatedText).toContain('Chào bạn');

    const localizedForEn = await getLocalizedDmRoom(roomId, 'en', 'business');
    expect(localizedForEn[0].translation.skipped).toBe(true);
    expect(localizedForEn[0].translation.translatedText).toBe(
      'Hello, the project is ready for tomorrow meeting.'
    );
  });
});
