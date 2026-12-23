-- Automated Weekly Model Diagnostic Reports & Shadow Weight Audit Trail
-- Populated automatically every week after games finish via post-game-review / post-game-reconciliation.

CREATE TABLE IF NOT EXISTS public.quant_weekly_model_diagnostics (
  report_id TEXT PRIMARY KEY,
  season INTEGER NOT NULL,
  week INTEGER NOT NULL CHECK (week BETWEEN 1 AND 22),
  model_version TEXT NOT NULL,
  graded_games_count INTEGER NOT NULL DEFAULT 0,
  vegas_benchmark_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  market_breakdown_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  recommendations_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  proposed_shadow_weights_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  governance_guardrail_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  executive_summary TEXT NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quant_weekly_diag_season_week
  ON public.quant_weekly_model_diagnostics (season DESC, week DESC);

ALTER TABLE public.quant_weekly_model_diagnostics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin read weekly model diagnostics" ON public.quant_weekly_model_diagnostics;
CREATE POLICY "Admin read weekly model diagnostics"
  ON public.quant_weekly_model_diagnostics
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid()
        AND (u.is_admin = true OR u.subscription_tier = 'admin')
    )
  );

DROP POLICY IF EXISTS "Service role manage weekly model diagnostics" ON public.quant_weekly_model_diagnostics;
CREATE POLICY "Service role manage weekly model diagnostics"
  ON public.quant_weekly_model_diagnostics
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
