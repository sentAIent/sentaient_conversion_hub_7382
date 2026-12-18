-- Autopilot Proactive Content Planner, Check-In Prompts & Notification Preferences
CREATE TABLE IF NOT EXISTS public.autopilot_content_plans (
  id text PRIMARY KEY,
  horizon text NOT NULL,
  days_count integer NOT NULL DEFAULT 7,
  title text,
  status text NOT NULL DEFAULT 'approved',
  checkin_id text,
  selected_options jsonb DEFAULT '[]'::jsonb,
  schedule_slots jsonb DEFAULT '[]'::jsonb,
  created_by text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.autopilot_checkin_prompts (
  id text PRIMARY KEY,
  horizon text NOT NULL DEFAULT 'week',
  title text NOT NULL,
  summary text,
  deep_link text,
  status text NOT NULL DEFAULT 'pending',
  recommendations jsonb DEFAULT '[]'::jsonb,
  trailing_summary jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.autopilot_notification_prefs (
  id text PRIMARY KEY,
  email text,
  phone text,
  email_enabled boolean DEFAULT true,
  sms_enabled boolean DEFAULT true,
  mobile_push_enabled boolean DEFAULT true,
  in_app_enabled boolean DEFAULT true,
  default_horizon text DEFAULT 'week',
  cadence text DEFAULT 'daily_morning',
  fcm_token text,
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_autopilot_plans_created ON public.autopilot_content_plans (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_autopilot_checkins_created ON public.autopilot_checkin_prompts (created_at DESC);

ALTER TABLE public.autopilot_content_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.autopilot_checkin_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.autopilot_notification_prefs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'autopilot_content_plans' AND policyname = 'service_role_autopilot_plans') THEN
    CREATE POLICY service_role_autopilot_plans ON public.autopilot_content_plans FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'autopilot_content_plans' AND policyname = 'public_read_autopilot_plans') THEN
    CREATE POLICY public_read_autopilot_plans ON public.autopilot_content_plans FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'autopilot_checkin_prompts' AND policyname = 'service_role_autopilot_checkins') THEN
    CREATE POLICY service_role_autopilot_checkins ON public.autopilot_checkin_prompts FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'autopilot_checkin_prompts' AND policyname = 'public_read_autopilot_checkins') THEN
    CREATE POLICY public_read_autopilot_checkins ON public.autopilot_checkin_prompts FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'autopilot_notification_prefs' AND policyname = 'service_role_autopilot_notify_prefs') THEN
    CREATE POLICY service_role_autopilot_notify_prefs ON public.autopilot_notification_prefs FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;
END $$;
