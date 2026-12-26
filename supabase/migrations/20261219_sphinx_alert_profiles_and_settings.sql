-- SPHINX Tactical OS - 24/7 Cloud Watch Alert Profiles & User Settings Sync
-- Idempotent migration (safe to re-run on existing Supabase databases)

-- 1. 24/7 Cloud Watch Alert Profiles (service_role only via Netlify Functions)
CREATE TABLE IF NOT EXISTS public.sphinx_alert_profiles (
  profile_id TEXT PRIMARY KEY,
  background_monitoring_enabled BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_sphinx_alert_profiles_active
  ON public.sphinx_alert_profiles (updated_at DESC)
  WHERE background_monitoring_enabled = true;

ALTER TABLE public.sphinx_alert_profiles ENABLE ROW LEVEL SECURITY;

-- No anon/authenticated policies: accessed strictly through Netlify Functions using SUPABASE_SERVICE_ROLE_KEY.

-- 2. User Settings (authenticated user own-row access via RLS)
CREATE TABLE IF NOT EXISTS public.user_settings (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  home_location JSONB,
  home_location_configured BOOLEAN NOT NULL DEFAULT false,
  home_locations JSONB DEFAULT '[]'::jsonb,
  active_home_location_id TEXT,
  saved_locations JSONB DEFAULT '[]'::jsonb,
  custom_pins JSONB DEFAULT '[]'::jsonb,
  default_timeframe TEXT DEFAULT '24h',
  layers JSONB DEFAULT '{}'::jsonb,
  clustering_enabled BOOLEAN DEFAULT true,
  tier TEXT DEFAULT 'free',
  cursor JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safely add new columns if user_settings already existed from an earlier deployment
ALTER TABLE public.user_settings
  ADD COLUMN IF NOT EXISTS home_location_configured BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.user_settings
  ADD COLUMN IF NOT EXISTS home_locations JSONB DEFAULT '[]'::jsonb;

ALTER TABLE public.user_settings
  ADD COLUMN IF NOT EXISTS active_home_location_id TEXT;

ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_settings_select_own" ON public.user_settings;
CREATE POLICY "user_settings_select_own"
  ON public.user_settings
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = id);

DROP POLICY IF EXISTS "user_settings_insert_own" ON public.user_settings;
CREATE POLICY "user_settings_insert_own"
  ON public.user_settings
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "user_settings_update_own" ON public.user_settings;
CREATE POLICY "user_settings_update_own"
  ON public.user_settings
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "user_settings_delete_own" ON public.user_settings;
CREATE POLICY "user_settings_delete_own"
  ON public.user_settings
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = id);
