-- Telemetry, Crash Reporting, AI Content Moderation & MLOps Retraining Persistence
CREATE TABLE IF NOT EXISTS public.analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_name text NOT NULL,
  path text,
  properties jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.crash_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message text NOT NULL,
  stack text,
  component_stack text,
  url text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_moderation_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_snippet text NOT NULL,
  reason text NOT NULL,
  status text DEFAULT 'RECEIVED_FOR_MODERATION',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.mlops_retrain_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  previous_version text,
  new_version text,
  trigger_reason text,
  current_psi numeric,
  expected_brier numeric,
  recalibration_summary jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at ON public.analytics_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_crash_reports_created_at ON public.crash_reports (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_moderation_reports_created_at ON public.ai_moderation_reports (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mlops_retrain_runs_created_at ON public.mlops_retrain_runs (created_at DESC);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crash_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_moderation_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mlops_retrain_runs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'analytics_events' AND policyname = 'service_role_all_analytics_events') THEN
    CREATE POLICY service_role_all_analytics_events ON public.analytics_events FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'crash_reports' AND policyname = 'service_role_all_crash_reports') THEN
    CREATE POLICY service_role_all_crash_reports ON public.crash_reports FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'ai_moderation_reports' AND policyname = 'service_role_all_ai_moderation_reports') THEN
    CREATE POLICY service_role_all_ai_moderation_reports ON public.ai_moderation_reports FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'mlops_retrain_runs' AND policyname = 'service_role_all_mlops_retrain_runs') THEN
    CREATE POLICY service_role_all_mlops_retrain_runs ON public.mlops_retrain_runs FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;
END $$;
