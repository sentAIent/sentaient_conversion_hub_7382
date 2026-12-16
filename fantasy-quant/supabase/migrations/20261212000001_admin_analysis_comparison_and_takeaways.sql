-- Migration: Admin-Only V1 vs V2 Analysis Snapshots & Running Takeaways Ledger
-- Strictly isolated to service-role / admin session queries only (zero public/authenticated RLS policies).

CREATE TABLE IF NOT EXISTS public.quant_analysis_snapshots (
  snapshot_id TEXT PRIMARY KEY,
  season INTEGER NOT NULL DEFAULT 2026,
  week INTEGER NOT NULL DEFAULT 14,
  variant TEXT NOT NULL CHECK (variant IN ('V1_INITIAL', 'V2_REANALYZED')),
  locked_at TIMESTAMPTZ NOT NULL,
  methodology_notes TEXT NOT NULL,
  schedule_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  bets_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  fantasy_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  graded_summary_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quant_analysis_snapshots_season_week
  ON public.quant_analysis_snapshots (season, week, variant);

CREATE TABLE IF NOT EXISTS public.quant_running_takeaways_ledger (
  takeaway_id TEXT PRIMARY KEY,
  season INTEGER NOT NULL DEFAULT 2026,
  week INTEGER NOT NULL DEFAULT 14,
  game_id TEXT,
  category TEXT NOT NULL CHECK (
    category IN (
      'DC_SCHEME_RESILIENCE',
      'PROP_VARIANCE_CALIBRATION',
      'PORTFOLIO_CORRELATION',
      'RB_TIMESHARE_USAGE',
      'INJURY_DATA_INTEGRITY',
      'V1_VS_V2_POSTGAME_AUDIT',
      'GAME_ENVIRONMENT'
    )
  ),
  severity TEXT NOT NULL CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'INFO')),
  title TEXT NOT NULL,
  observation TEXT NOT NULL,
  root_cause TEXT NOT NULL,
  quant_evidence TEXT NOT NULL,
  action_rule TEXT NOT NULL,
  v1_vs_v2_verdict TEXT NOT NULL DEFAULT 'PENDING_GAME',
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'TESTING', 'ADOPTED_IN_MODEL', 'ARCHIVED')),
  created_by TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quant_running_takeaways_week_status
  ON public.quant_running_takeaways_ledger (season, week, status);

-- Hard RLS Lockdown: Admin/Service-Role Only (NO anon or regular user access)
ALTER TABLE public.quant_analysis_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quant_running_takeaways_ledger ENABLE ROW LEVEL SECURITY;
