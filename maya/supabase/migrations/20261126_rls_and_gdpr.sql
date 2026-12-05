-- Self-contained, idempotent Supabase schema, Row-Level Security (RLS) & GDPR/Account Deletion setup
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Core user, settings, and conversation tables
CREATE TABLE IF NOT EXISTS public.users (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.maya_settings (
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE PRIMARY KEY,
  userTier TEXT DEFAULT 'free' CHECK (userTier IN ('free', 'pro', 'ultra')),
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  push_subscription JSONB,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.maya_settings
  ADD COLUMN IF NOT EXISTS settings JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Language mastery, SM-2 SRS Cards, and Realtime DM translation tables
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

-- 3. AI Content Moderation & Reporting table (Apple Guideline 1.2 & Google Play AI Safety)
CREATE TABLE IF NOT EXISTS public.ai_content_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  message_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  details TEXT,
  excerpt TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Enable Row-Level Security (RLS) across all 8 tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maya_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.language_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.srs_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dm_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_content_reports ENABLE ROW LEVEL SECURITY;

-- 5. Recreate owner / authenticated isolation policies cleanly
DROP POLICY IF EXISTS "users_self_select" ON public.users;
CREATE POLICY "users_self_select" ON public.users
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "users_self_update" ON public.users;
CREATE POLICY "users_self_update" ON public.users
  FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "settings_owner_all" ON public.maya_settings;
CREATE POLICY "settings_owner_all" ON public.maya_settings
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "conversations_owner_all" ON public.conversations;
CREATE POLICY "conversations_owner_all" ON public.conversations
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "language_progress_owner_all" ON public.language_progress;
CREATE POLICY "language_progress_owner_all" ON public.language_progress
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "srs_cards_owner_all" ON public.srs_cards;
CREATE POLICY "srs_cards_owner_all" ON public.srs_cards
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "dm_messages_participant_select" ON public.dm_messages;
DROP POLICY IF EXISTS "dm_messages_authenticated_select" ON public.dm_messages;
CREATE POLICY "dm_messages_authenticated_select" ON public.dm_messages
  FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "dm_messages_sender_insert" ON public.dm_messages;
CREATE POLICY "dm_messages_sender_insert" ON public.dm_messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "message_translations_authenticated_select" ON public.message_translations;
CREATE POLICY "message_translations_authenticated_select" ON public.message_translations
  FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "ai_reports_insert_own" ON public.ai_content_reports;
CREATE POLICY "ai_reports_insert_own" ON public.ai_content_reports
  FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "ai_reports_select_own" ON public.ai_content_reports;
CREATE POLICY "ai_reports_select_own" ON public.ai_content_reports
  FOR SELECT USING (auth.uid() = user_id);

-- 6. Self-service account deletion RPC (Apple Guideline 5.1.1(v) & Google Play)
CREATE OR REPLACE FUNCTION public.delete_user()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  DELETE FROM auth.users WHERE id = auth.uid();
END;
$$;
