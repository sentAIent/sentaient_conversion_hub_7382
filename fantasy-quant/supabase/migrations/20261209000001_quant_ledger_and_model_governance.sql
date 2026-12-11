-- Quant Prediction Ledger, Multi-Format Fantasy Projections, Post-Game Reviews & Model Governance Audit Tables

CREATE TABLE IF NOT EXISTS public.quant_model_versions (
  version text PRIMARY KEY,
  status text NOT NULL CHECK (status IN ('CHAMPION', 'SHADOW_TESTING', 'RETIRED', 'ROLLED_BACK')),
  feature_weights jsonb NOT NULL,
  promoted_at timestamptz,
  cooldown_until timestamptz,
  baseline_metrics jsonb DEFAULT '{}'::jsonb,
  live_metrics jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.quant_model_change_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id text NOT NULL UNIQUE,
  from_version text NOT NULL,
  to_version text NOT NULL,
  verdict text NOT NULL,
  gate_results jsonb NOT NULL DEFAULT '[]'::jsonb,
  weight_diffs jsonb NOT NULL DEFAULT '[]'::jsonb,
  hypothesis_stats jsonb NOT NULL DEFAULT '{}'::jsonb,
  post_change_performance jsonb NOT NULL DEFAULT '{}'::jsonb,
  rationale text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.quant_bet_predictions (
  bet_id text PRIMARY KEY,
  season integer NOT NULL,
  week integer NOT NULL,
  game_id text NOT NULL,
  kickoff_iso timestamptz NOT NULL,
  category text NOT NULL CHECK (category IN ('GAME_LINE', 'PLAYER_PROP')),
  market text NOT NULL,
  player_name text,
  position text,
  team text NOT NULL,
  opponent text NOT NULL,
  pick text NOT NULL,
  sportsbook_line numeric NOT NULL,
  odds_american integer NOT NULL,
  model_projection numeric NOT NULL,
  model_std_dev numeric NOT NULL,
  model_prob numeric NOT NULL,
  implied_prob numeric NOT NULL,
  edge_pct numeric NOT NULL,
  kelly_units numeric NOT NULL,
  confidence_tier text NOT NULL,
  model_version text NOT NULL,
  status text NOT NULL DEFAULT 'PENDING',
  closing_line numeric,
  actual_value numeric,
  outcome text,
  profit_units numeric,
  clv_pct numeric,
  brier_error numeric,
  feature_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.quant_fantasy_projections (
  proj_id text PRIMARY KEY,
  season integer NOT NULL,
  week integer NOT NULL,
  game_id text NOT NULL,
  player_name text NOT NULL,
  position text NOT NULL CHECK (position IN ('QB', 'RB', 'WR', 'TE')),
  team text NOT NULL,
  opponent text NOT NULL,
  model_version text NOT NULL,
  ppr_proj numeric NOT NULL,
  half_ppr_proj numeric NOT NULL,
  std_proj numeric NOT NULL,
  tep_proj numeric NOT NULL,
  pass6_proj numeric NOT NULL,
  floor_p10 numeric NOT NULL,
  ceiling_p90 numeric NOT NULL,
  dk_salary integer NOT NULL,
  fd_salary integer NOT NULL,
  stat_line jsonb NOT NULL DEFAULT '{}'::jsonb,
  actual_ppr numeric,
  actual_half_ppr numeric,
  actual_std numeric,
  actual_tep numeric,
  abs_error_ppr numeric,
  actual_stat_line jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.quant_postgame_reviews (
  review_id text PRIMARY KEY,
  season integer NOT NULL,
  week integer NOT NULL,
  game_id text NOT NULL,
  completed_at timestamptz DEFAULT now(),
  bets_graded integer NOT NULL DEFAULT 0,
  roi_pct numeric NOT NULL DEFAULT 0,
  brier_score numeric NOT NULL DEFAULT 0,
  avg_clv_pct numeric NOT NULL DEFAULT 0,
  fantasy_mae_ppr numeric NOT NULL DEFAULT 0,
  psi_drift numeric NOT NULL DEFAULT 0,
  feature_residuals jsonb NOT NULL DEFAULT '{}'::jsonb,
  summary_notes text NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_quant_model_change_logs_created ON public.quant_model_change_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quant_bet_predictions_season_week ON public.quant_bet_predictions (season, week, game_id);
CREATE INDEX IF NOT EXISTS idx_quant_bet_predictions_status ON public.quant_bet_predictions (status, edge_pct DESC);
CREATE INDEX IF NOT EXISTS idx_quant_fantasy_projections_season_week ON public.quant_fantasy_projections (season, week, ppr_proj DESC);
CREATE INDEX IF NOT EXISTS idx_quant_postgame_reviews_week ON public.quant_postgame_reviews (season, week, completed_at DESC);

ALTER TABLE public.quant_model_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quant_model_change_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quant_bet_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quant_fantasy_projections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quant_postgame_reviews ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quant_model_versions' AND policyname = 'service_role_all_quant_model_versions') THEN
    CREATE POLICY service_role_all_quant_model_versions ON public.quant_model_versions FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quant_model_versions' AND policyname = 'auth_read_quant_model_versions') THEN
    CREATE POLICY auth_read_quant_model_versions ON public.quant_model_versions FOR SELECT USING (auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quant_model_change_logs' AND policyname = 'service_role_all_quant_model_change_logs') THEN
    CREATE POLICY service_role_all_quant_model_change_logs ON public.quant_model_change_logs FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quant_model_change_logs' AND policyname = 'auth_read_quant_model_change_logs') THEN
    CREATE POLICY auth_read_quant_model_change_logs ON public.quant_model_change_logs FOR SELECT USING (auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quant_bet_predictions' AND policyname = 'service_role_all_quant_bet_predictions') THEN
    CREATE POLICY service_role_all_quant_bet_predictions ON public.quant_bet_predictions FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quant_bet_predictions' AND policyname = 'auth_read_quant_bet_predictions') THEN
    CREATE POLICY auth_read_quant_bet_predictions ON public.quant_bet_predictions FOR SELECT USING (auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quant_fantasy_projections' AND policyname = 'service_role_all_quant_fantasy_projections') THEN
    CREATE POLICY service_role_all_quant_fantasy_projections ON public.quant_fantasy_projections FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quant_fantasy_projections' AND policyname = 'auth_read_quant_fantasy_projections') THEN
    CREATE POLICY auth_read_quant_fantasy_projections ON public.quant_fantasy_projections FOR SELECT USING (auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quant_postgame_reviews' AND policyname = 'service_role_all_quant_postgame_reviews') THEN
    CREATE POLICY service_role_all_quant_postgame_reviews ON public.quant_postgame_reviews FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quant_postgame_reviews' AND policyname = 'auth_read_quant_postgame_reviews') THEN
    CREATE POLICY auth_read_quant_postgame_reviews ON public.quant_postgame_reviews FOR SELECT USING (auth.role() = 'authenticated');
  END IF;
END $$;
