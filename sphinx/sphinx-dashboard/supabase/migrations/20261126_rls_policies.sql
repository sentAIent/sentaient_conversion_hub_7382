-- SPHINX Tactical OS - Row Level Security (RLS) Policy Manifest
-- Zero-Leakage Access Control Guarantee

-- 1. Enable RLS on ALL Tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tactical_pins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sitrep_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geofence_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offline_cache_metadata ENABLE ROW LEVEL SECURITY;

-- 2. Profiles Policies
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id);

-- 3. Tactical Pins Policies
DROP POLICY IF EXISTS "Users can manage own pins" ON public.tactical_pins;
CREATE POLICY "Users can manage own pins"
    ON public.tactical_pins FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- 4. SITREP Reports Policies
DROP POLICY IF EXISTS "Users can manage own sitreps" ON public.sitrep_reports;
CREATE POLICY "Users can manage own sitreps"
    ON public.sitrep_reports FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view public emergency sitreps" ON public.sitrep_reports;
CREATE POLICY "Users can view public emergency sitreps"
    ON public.sitrep_reports FOR SELECT
    USING (is_public = true);

-- 5. Geofence Zones Policies
DROP POLICY IF EXISTS "Users can manage own geofences" ON public.geofence_zones;
CREATE POLICY "Users can manage own geofences"
    ON public.geofence_zones FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- 6. Offline Cache Policies
DROP POLICY IF EXISTS "Users can manage own offline cache records" ON public.offline_cache_metadata;
CREATE POLICY "Users can manage own offline cache records"
    ON public.offline_cache_metadata FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);
