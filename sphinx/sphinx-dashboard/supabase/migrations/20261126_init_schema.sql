-- SPHINX Tactical OS - Core Relational Schema
-- PostGIS / Vector / Cryptographic Schema Definition

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. User Profiles & Subscriptions
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    callsign TEXT,
    tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'pro', 'sovereign')),
    public_key TEXT,
    preferences JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tactical Custom Pins & Markers
CREATE TABLE IF NOT EXISTS public.tactical_pins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL DEFAULT 'recon' CHECK (category IN ('recon', 'hazard', 'checkpoint', 'evac', 'rally', 'sar')),
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    altitude DOUBLE PRECISION,
    properties JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Incident SITREPs
CREATE TABLE IF NOT EXISTS public.sitrep_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    situation_summary TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'advisory' CHECK (severity IN ('info', 'advisory', 'warning', 'critical')),
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    is_public BOOLEAN DEFAULT false,
    media_attachments TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Geofence Zones & Tactical Tripwires
CREATE TABLE IF NOT EXISTS public.geofence_zones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    zone_type TEXT NOT NULL DEFAULT 'safe_haven' CHECK (zone_type IN ('exclusion', 'threat', 'safe_haven', 'perimeter')),
    geojson_geometry JSONB NOT NULL,
    alert_on_entry BOOLEAN DEFAULT true,
    alert_on_exit BOOLEAN DEFAULT true,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Offline Tile Cache Metadata
CREATE TABLE IF NOT EXISTS public.offline_cache_metadata (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    pack_name TEXT NOT NULL,
    bounds JSONB NOT NULL,
    min_zoom INTEGER NOT NULL DEFAULT 0,
    max_zoom INTEGER NOT NULL DEFAULT 14,
    size_bytes BIGINT NOT NULL DEFAULT 0,
    downloaded_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '30 days')
);

-- Indices for Geospatial Spatial Lookups
CREATE INDEX IF NOT EXISTS idx_tactical_pins_coords ON public.tactical_pins(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_sitrep_reports_coords ON public.sitrep_reports(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_tactical_pins_user_id ON public.tactical_pins(user_id);
CREATE INDEX IF NOT EXISTS idx_sitrep_reports_user_id ON public.sitrep_reports(user_id);

-- Ephemeral Telemetry Auto-Purge Procedure (30-day retention)
CREATE OR REPLACE FUNCTION public.purge_stale_telemetry(days_old INT DEFAULT 30)
RETURNS VOID AS $$
BEGIN
    DELETE FROM public.offline_cache_metadata
    WHERE expires_at < NOW();

    DELETE FROM public.sitrep_reports
    WHERE is_public = false AND created_at < NOW() - (days_old || ' days')::INTERVAL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
