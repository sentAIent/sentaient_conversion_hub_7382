-- Cross-device Language Mastery, SM-2 SRS Cards, and Auto-Translated Realtime Direct Messaging

CREATE TABLE IF NOT EXISTS public.language_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  track_id TEXT NOT NULL,
  xp INTEGER NOT NULL DEFAULT 0,
  streak_days INTEGER NOT NULL DEFAULT 1,
  estimated_cefr TEXT NOT NULL DEFAULT 'A1',
  completed_lesson_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  lesson_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, track_id)
);

CREATE TABLE IF NOT EXISTS public.srs_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  language_code TEXT NOT NULL,
  term TEXT NOT NULL,
  phonetic TEXT,
  translation TEXT,
  ease_factor REAL NOT NULL DEFAULT 2.5,
  interval_days INTEGER NOT NULL DEFAULT 0,
  repetitions INTEGER NOT NULL DEFAULT 0,
  next_review_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, language_code, term)
);

CREATE TABLE IF NOT EXISTS public.dm_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id TEXT NOT NULL,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_name TEXT NOT NULL,
  sender_lang TEXT NOT NULL DEFAULT 'auto',
  original_text TEXT NOT NULL,
  register TEXT NOT NULL DEFAULT 'casual',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.message_translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES public.dm_messages(id) ON DELETE CASCADE,
  target_lang TEXT NOT NULL,
  translated_text TEXT NOT NULL,
  register TEXT NOT NULL DEFAULT 'casual',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (message_id, target_lang, register)
);

ALTER TABLE public.language_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.srs_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dm_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_translations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own language_progress" ON public.language_progress
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own srs_cards" ON public.srs_cards
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authenticated users read/insert dm_messages" ON public.dm_messages
  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Senders insert own dm_messages" ON public.dm_messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Authenticated users read message_translations" ON public.message_translations
  FOR SELECT USING (auth.role() = 'authenticated');
