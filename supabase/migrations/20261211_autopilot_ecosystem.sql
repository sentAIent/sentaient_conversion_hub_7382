-- Autopilot Publisher, Icebreaker Native Feed, Maya Daily Briefings & Comment Replies
CREATE TABLE IF NOT EXISTS public.autopilot_content (
  id text PRIMARY KEY,
  content_number bigint,
  piece_id text,
  timestamp timestamptz DEFAULT now(),
  type text DEFAULT 'video',
  title text,
  app_name text,
  website_url text,
  brand_name text,
  content text,
  platform text,
  status text,
  overall_score integer DEFAULT 80,
  score_grade text DEFAULT 'A',
  target_market text,
  category text,
  details jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.icebreaker_autopilot_feed (
  id text PRIMARY KEY,
  brand_id text NOT NULL,
  brand_name text NOT NULL,
  format_id text NOT NULL,
  avatar_name text,
  title text NOT NULL,
  script text,
  cta_url text,
  signup_url text,
  maya_handoff_url text,
  duration_sec integer DEFAULT 15,
  lang text DEFAULT 'en',
  payload jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.maya_daily_briefings (
  id text PRIMARY KEY,
  brand_id text NOT NULL,
  brand_name text NOT NULL,
  format_id text NOT NULL,
  avatar_id text,
  avatar_name text,
  hook text NOT NULL,
  script text,
  web_url text,
  maya_handoff_url text,
  lang text DEFAULT 'en',
  payload jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.autopilot_comment_replies (
  comment_id text PRIMARY KEY,
  platform text NOT NULL,
  brand_id text,
  intent text,
  reply_message text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_autopilot_content_brand_created ON public.autopilot_content (brand_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_icebreaker_feed_created ON public.icebreaker_autopilot_feed (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_maya_briefings_created ON public.maya_daily_briefings (created_at DESC);

ALTER TABLE public.autopilot_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.icebreaker_autopilot_feed ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maya_daily_briefings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.autopilot_comment_replies ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'autopilot_content' AND policyname = 'service_role_autopilot_content') THEN
    CREATE POLICY service_role_autopilot_content ON public.autopilot_content FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'icebreaker_autopilot_feed' AND policyname = 'public_read_icebreaker_feed') THEN
    CREATE POLICY public_read_icebreaker_feed ON public.icebreaker_autopilot_feed FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'icebreaker_autopilot_feed' AND policyname = 'service_role_icebreaker_feed') THEN
    CREATE POLICY service_role_icebreaker_feed ON public.icebreaker_autopilot_feed FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'maya_daily_briefings' AND policyname = 'public_read_maya_briefings') THEN
    CREATE POLICY public_read_maya_briefings ON public.maya_daily_briefings FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'maya_daily_briefings' AND policyname = 'service_role_maya_briefings') THEN
    CREATE POLICY service_role_maya_briefings ON public.maya_daily_briefings FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'autopilot_comment_replies' AND policyname = 'service_role_comment_replies') THEN
    CREATE POLICY service_role_comment_replies ON public.autopilot_comment_replies FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;
END $$;
