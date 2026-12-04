-- Multi-visitor analytics sessions & event persistence for sentaient.com and standalone sub-apps
CREATE TABLE IF NOT EXISTS public.analytics_sessions (
  session_id text PRIMARY KEY,
  visitor_id text NOT NULL,
  entry_path text,
  referrer text,
  device_type text,
  screen_resolution text,
  total_duration_seconds integer DEFAULT 0,
  engagement_score integer DEFAULT 50,
  intent_score integer DEFAULT 20,
  intent_tier text DEFAULT 'Cold',
  inferred_persona text DEFAULT 'Explorer',
  demographics jsonb DEFAULT '{}'::jsonb,
  technographics jsonb DEFAULT '{}'::jsonb,
  firmographics jsonb DEFAULT '{}'::jsonb,
  behavioral jsonb DEFAULT '{}'::jsonb,
  worlds_visited jsonb DEFAULT '{}'::jsonb,
  apps_visited jsonb DEFAULT '{}'::jsonb,
  rage_clicks integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.analytics_events (
  id bigserial PRIMARY KEY,
  session_id text,
  visitor_id text,
  event_type text NOT NULL,
  app_name text,
  path text,
  payload jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_analytics_sessions_visitor_id ON public.analytics_sessions (visitor_id);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_intent_score ON public.analytics_sessions (intent_score DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_updated_at ON public.analytics_sessions (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_type_created ON public.analytics_events (event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_session_id ON public.analytics_events (session_id);

ALTER TABLE public.analytics_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'analytics_sessions' AND policyname = 'service_role_full_access_sessions'
  ) THEN
    CREATE POLICY service_role_full_access_sessions ON public.analytics_sessions
      FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'analytics_sessions' AND policyname = 'authenticated_read_sessions'
  ) THEN
    CREATE POLICY authenticated_read_sessions ON public.analytics_sessions
      FOR SELECT TO authenticated USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'analytics_events' AND policyname = 'service_role_full_access_events'
  ) THEN
    CREATE POLICY service_role_full_access_events ON public.analytics_events
      FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'analytics_events' AND policyname = 'authenticated_read_events'
  ) THEN
    CREATE POLICY authenticated_read_events ON public.analytics_events
      FOR SELECT TO authenticated USING (true);
  END IF;
END $$;
