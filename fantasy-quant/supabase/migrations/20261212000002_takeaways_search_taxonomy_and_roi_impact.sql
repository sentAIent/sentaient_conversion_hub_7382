-- Migration: Search Best-Practice Taxonomy, FTS TSVECTOR, GIN Indexes & Predictability/Profitability Attribution
-- Strictly admin-only (inherits hard RLS lockdown with zero public/authenticated policies).

ALTER TABLE public.quant_running_takeaways_ledger
  DROP CONSTRAINT IF EXISTS quant_running_takeaways_ledger_category_check;

ALTER TABLE public.quant_running_takeaways_ledger
  ADD CONSTRAINT quant_running_takeaways_ledger_category_check CHECK (
    category IN (
      'MODEL_WEIGHT_PROMOTION',
      'FEATURE_PREDICTABILITY_ROI',
      'BLIND_WALKFORWARD_VALIDATION',
      'DC_SCHEME_RESILIENCE',
      'PROP_VARIANCE_CALIBRATION',
      'PORTFOLIO_CORRELATION',
      'RB_TIMESHARE_USAGE',
      'INJURY_DATA_INTEGRITY',
      'V1_VS_V2_POSTGAME_AUDIT',
      'GAME_ENVIRONMENT'
    )
  );

ALTER TABLE public.quant_running_takeaways_ledger
  ADD COLUMN IF NOT EXISTS domain_group TEXT NOT NULL DEFAULT 'POSTGAME_AUDIT'
    CHECK (domain_group IN ('DATA_PIPELINE', 'FEATURE_WEIGHTS', 'CALIBRATION_MATH', 'PORTFOLIO_RISK', 'POSTGAME_AUDIT')),
  ADD COLUMN IF NOT EXISTS change_commit_stage TEXT NOT NULL DEFAULT 'W14_TNF_POSTGAME_V2',
  ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS affected_features TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS affected_modules TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS predictability_delta JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS profitability_delta JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.quant_running_takeaways_ledger
  ADD COLUMN IF NOT EXISTS search_vector TSVECTOR GENERATED ALWAYS AS (
    setweight(to_tsvector('english', COALESCE(title, '')), 'A') ||
    setweight(
      to_tsvector(
        'english',
        COALESCE(category, '') || ' ' ||
        COALESCE(domain_group, '') || ' ' ||
        COALESCE(change_commit_stage, '') || ' ' ||
        COALESCE(game_id, '') || ' ' ||
        array_to_string(tags, ' ') || ' ' ||
        array_to_string(affected_features, ' ') || ' ' ||
        array_to_string(affected_modules, ' ')
      ),
      'B'
    ) ||
    setweight(
      to_tsvector(
        'english',
        COALESCE(quant_evidence, '') || ' ' ||
        COALESCE(action_rule, '') || ' ' ||
        COALESCE(observation, '') || ' ' ||
        COALESCE(root_cause, '') || ' ' ||
        COALESCE(v1_vs_v2_verdict, '') || ' ' ||
        COALESCE(predictability_delta->>'summary', '') || ' ' ||
        COALESCE(profitability_delta->>'summary', '')
      ),
      'C'
    )
  ) STORED;

CREATE INDEX IF NOT EXISTS idx_takeaways_fts
  ON public.quant_running_takeaways_ledger USING GIN (search_vector);

CREATE INDEX IF NOT EXISTS idx_takeaways_tags_gin
  ON public.quant_running_takeaways_ledger USING GIN (tags);

CREATE INDEX IF NOT EXISTS idx_takeaways_features_gin
  ON public.quant_running_takeaways_ledger USING GIN (affected_features);

CREATE INDEX IF NOT EXISTS idx_takeaways_modules_gin
  ON public.quant_running_takeaways_ledger USING GIN (affected_modules);

CREATE INDEX IF NOT EXISTS idx_takeaways_faceted_btree
  ON public.quant_running_takeaways_ledger (domain_group, category, severity, status, season, week);
