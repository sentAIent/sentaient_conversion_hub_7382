-- 5-Pass Pre-Game Quintuple-Check Verification & Offensive/Defensive Injury Cascade Audit Table

CREATE TABLE IF NOT EXISTS public.quant_pregame_verifications (
  verification_id text PRIMARY KEY,
  season int NOT NULL,
  week int NOT NULL,
  game_id text NOT NULL,
  matchup_label text NOT NULL,
  overall_status text NOT NULL CHECK (overall_status IN ('VERIFIED_READY', 'WARNING_MONITOR', 'BLOCKED_HOLD')),
  passes_passed int NOT NULL,
  passes_total int NOT NULL DEFAULT 5,
  verification_score_pct numeric(5,2) NOT NULL,
  publish_gate text NOT NULL,
  passes_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  confirmed_lineups_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  injury_cascades_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  player_impacts_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  game_adjustment_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  sources_checked text[] NOT NULL DEFAULT ARRAY[]::text[],
  verified_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quant_pregame_verifications_season_week_game
  ON public.quant_pregame_verifications (season, week, game_id);

CREATE INDEX IF NOT EXISTS idx_quant_pregame_verifications_verified_at
  ON public.quant_pregame_verifications (verified_at DESC);

ALTER TABLE public.quant_pregame_verifications ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'quant_pregame_verifications'
      AND policyname = 'service_role_all_quant_pregame_verifications'
  ) THEN
    CREATE POLICY service_role_all_quant_pregame_verifications
      ON public.quant_pregame_verifications
      FOR ALL
      USING (auth.role() = 'service_role')
      WITH CHECK (auth.role() = 'service_role');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'quant_pregame_verifications'
      AND policyname = 'public_read_quant_pregame_verifications'
  ) THEN
    CREATE POLICY public_read_quant_pregame_verifications
      ON public.quant_pregame_verifications
      FOR SELECT
      USING (true);
  END IF;
END $$;
