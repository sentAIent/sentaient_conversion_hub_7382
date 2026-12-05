import { supabase } from '@/components/supabase-provider';
import type { TrackProgress } from './language-curriculum';
import type { SrsCard } from './language-immersion';
import { translateDirectMessage, type TranslationRegister } from './translation-engine';

export async function syncTrackProgressToSupabase(
  userId: string,
  progress: TrackProgress
): Promise<boolean> {
  if (!userId || userId === 'local-demo-user') return false;
  try {
    const { error } = await supabase.from('language_progress').upsert({
      user_id: userId,
      track_id: progress.trackId,
      xp: progress.xp,
      streak_days: progress.streakDays,
      estimated_cefr: progress.estimatedCefr,
      completed_lesson_ids: progress.completedLessonIds,
      lesson_scores: progress.lessonScores,
      updated_at: new Date().toISOString(),
    });
    return !error;
  } catch {
    return false;
  }
}

export async function syncSrsCardToSupabase(
  userId: string,
  card: SrsCard
): Promise<boolean> {
  if (!userId || userId === 'local-demo-user') return false;
  try {
    const { error } = await supabase.from('srs_cards').upsert({
      user_id: userId,
      language_code: card.languageCode,
      term: card.term,
      phonetic: card.phonetic || null,
      translation: card.translation || null,
      ease_factor: card.easeFactor,
      interval_days: card.intervalDays,
      repetitions: card.repetitions,
      next_review_at: card.nextReviewAt,
      updated_at: new Date().toISOString(),
    });
    return !error;
  } catch {
    return false;
  }
}

/**
 * Subscribes to Supabase Realtime inserts on dm_messages and automatically
 * translates each incoming message into the viewer's preferred language.
 */
export function subscribeToRealtimeDmRoom(params: {
  roomId: string;
  viewerLang: string;
  register?: TranslationRegister;
  onLocalizedMessage: (payload: {
    id: string;
    senderName: string;
    originalText: string;
    translatedText: string;
    sourceLang: string;
    targetLang: string;
  }) => void;
}): () => void {
  try {
    const channel = supabase
      .channel(`dm_room:${params.roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'dm_messages',
          filter: `room_id=eq.${params.roomId}`,
        },
        async (payload: any) => {
          const row = payload?.new;
          if (!row?.original_text) return;
          const translated = await translateDirectMessage({
            messageId: String(row.id),
            senderId: String(row.sender_id || 'remote'),
            senderLang: String(row.sender_lang || 'auto'),
            recipientLang: params.viewerLang,
            text: String(row.original_text),
            register: params.register || (row.register as TranslationRegister) || 'casual',
          });
          params.onLocalizedMessage({
            id: String(row.id),
            senderName: String(row.sender_name || 'User'),
            originalText: String(row.original_text),
            translatedText: translated.translatedText,
            sourceLang: translated.sourceLang,
            targetLang: translated.targetLang,
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  } catch {
    return () => {};
  }
}

export interface IeltsMockAttemptRecord {
  id: string;
  compositeBand: number;
  listening?: number;
  reading?: number;
  writing?: number;
  speaking?: number;
  createdAt: string;
}

const IELTS_HISTORY_KEY = 'maya_ielts_mock_history_v1';

export function loadIeltsMockHistory(): IeltsMockAttemptRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(IELTS_HISTORY_KEY);
    return raw ? (JSON.parse(raw) as IeltsMockAttemptRecord[]) : [];
  } catch {
    return [];
  }
}

export async function saveIeltsMockAttempt(
  userId: string,
  record: IeltsMockAttemptRecord
): Promise<IeltsMockAttemptRecord[]> {
  const existing = loadIeltsMockHistory();
  const next = [record, ...existing].slice(0, 20);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(IELTS_HISTORY_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  if (userId && userId !== 'local-demo-user') {
    try {
      await supabase.from('ielts_mock_attempts').upsert({
        id: record.id,
        user_id: userId,
        composite_band: record.compositeBand,
        listening_band: record.listening ?? null,
        reading_band: record.reading ?? null,
        writing_band: record.writing ?? null,
        speaking_band: record.speaking ?? null,
        created_at: record.createdAt,
      });
    } catch {
      // client fallback already persisted locally
    }
  }
  return next;
}

export async function loadIeltsMockHistoryFromSupabase(
  userId: string
): Promise<IeltsMockAttemptRecord[]> {
  const local = loadIeltsMockHistory();
  if (!userId || userId === 'local-demo-user') return local;
  try {
    const { data, error } = await supabase
      .from('ielts_mock_attempts')
      .select('id, composite_band, listening_band, reading_band, writing_band, speaking_band, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);
    if (error || !Array.isArray(data)) return local;
    const remote: IeltsMockAttemptRecord[] = data.map((r: any) => ({
      id: String(r.id),
      compositeBand: Number(r.composite_band),
      listening: r.listening_band ?? undefined,
      reading: r.reading_band ?? undefined,
      writing: r.writing_band ?? undefined,
      speaking: r.speaking_band ?? undefined,
      createdAt: String(r.created_at),
    }));
    return remote.length > 0 ? remote : local;
  } catch {
    return local;
  }
}
