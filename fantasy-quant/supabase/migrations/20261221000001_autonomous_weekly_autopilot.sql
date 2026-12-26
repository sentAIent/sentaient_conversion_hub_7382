-- Autonomous Weekly NFL Slate Formulation, Pre-Kickoff Refresh & Post-Game Grading
-- Guarantees week-over-week rollover (Week 15 -> 16 -> 17 -> 18 -> Playoffs -> future seasons)
-- with cryptographic pre-game projection sealing and strict admin/service-role RLS.

CREATE TABLE IF NOT EXISTS public.quant_autonomous_week_slates (
  slate_key TEXT PRIMARY KEY,
  season INTEGER NOT NULL,
  season_type INTEGER NOT NULL CHECK (season_type IN (2, 3)),
  week INTEGER NOT NULL CHECK (week BETWEEN 1 AND 22),
  model_version TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'ESPN_LIVE',
  sealed_pregame_hash TEXT NOT NULL,
  games_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  scorecard_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_synced_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quant_auto_slates_season_week
  ON public.quant_autonomous_week_slates (season DESC, week DESC);

CREATE TABLE IF NOT EXISTS public.quant_weekly_automation_runs (
  run_id TEXT PRIMARY KEY,
  mode TEXT NOT NULL CHECK (mode IN ('formulate', 'pre_kickoff', 'post_game', 'full')),
  season INTEGER NOT NULL,
  week INTEGER NOT NULL,
  espn_sync_ok BOOLEAN NOT NULL DEFAULT false,
  espn_games_found INTEGER NOT NULL DEFAULT 0,
  newly_graded_count INTEGER NOT NULL DEFAULT 0,
  formulated_weeks TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  rolled_over_to_week INTEGER,
  summary TEXT NOT NULL,
  executed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quant_auto_runs_executed
  ON public.quant_weekly_automation_runs (executed_at DESC);

ALTER TABLE public.quant_autonomous_week_slates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quant_weekly_automation_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin read autonomous week slates" ON public.quant_autonomous_week_slates;
CREATE POLICY "Admin read autonomous week slates"
  ON public.quant_autonomous_week_slates
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid()
        AND (u.is_admin = true OR u.subscription_tier = 'admin')
    )
  );

DROP POLICY IF EXISTS "Service role manage autonomous week slates" ON public.quant_autonomous_week_slates;
CREATE POLICY "Service role manage autonomous week slates"
  ON public.quant_autonomous_week_slates
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Admin read weekly automation runs" ON public.quant_weekly_automation_runs;
CREATE POLICY "Admin read weekly automation runs"
  ON public.quant_weekly_automation_runs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid()
        AND (u.is_admin = true OR u.subscription_tier = 'admin')
    )
  );

DROP POLICY IF EXISTS "Service role manage weekly automation runs" ON public.quant_weekly_automation_runs;
CREATE POLICY "Service role manage weekly automation runs"
  ON public.quant_weekly_automation_runs
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
