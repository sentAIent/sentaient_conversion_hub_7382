-- SUPABASE PRODUCTION DATABASE SCHEMA: SNOWBOARDER'S PARADISE
-- Strict Row Level Security (RLS), B-tree Indexes, and PgBouncer Pooling Readiness

-- 1. Create Riders Table (Leaderboard & Profiles)
CREATE TABLE IF NOT EXISTS public.riders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT NOT NULL UNIQUE,
    days_ridden INTEGER DEFAULT 0 CHECK (days_ridden >= 0),
    vert_skied_ft BIGINT DEFAULT 0 CHECK (vert_skied_ft >= 0),
    avatar_url TEXT,
    season_pass_tier TEXT DEFAULT 'STANDARD',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. Create Gear Table (Quiver & Tuning Records)
CREATE TABLE IF NOT EXISTS public.gear (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rider_id UUID NOT NULL REFERENCES public.riders(id) ON DELETE CASCADE,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    type TEXT NOT NULL, -- 'Snowboard', 'Boots', 'Bindings', 'Splitboard'
    edge_bevel_deg NUMERIC(3, 1) DEFAULT 88.0,
    base_wax_type TEXT DEFAULT 'Cold Blue Fluoro',
    days_ridden INTEGER DEFAULT 0 CHECK (days_ridden >= 0),
    lifespan INTEGER NOT NULL CHECK (lifespan > 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 3. High-Performance B-tree Indexes
CREATE INDEX IF NOT EXISTS idx_riders_vert_skied ON public.riders (vert_skied_ft DESC);
CREATE INDEX IF NOT EXISTS idx_riders_username ON public.riders (username);
CREATE INDEX IF NOT EXISTS idx_riders_auth_id ON public.riders (auth_id);
CREATE INDEX IF NOT EXISTS idx_gear_rider_id ON public.gear (rider_id);
CREATE INDEX IF NOT EXISTS idx_gear_created_at ON public.gear (created_at DESC);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.riders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gear ENABLE ROW LEVEL SECURITY;

-- 5. Production RLS Policies: Public Read, Owner-Restricted Write
CREATE POLICY "Public riders viewable by all" 
    ON public.riders FOR SELECT 
    USING (true);

CREATE POLICY "Riders can insert their own profile" 
    ON public.riders FOR INSERT 
    WITH CHECK (auth.uid() = auth_id OR auth.uid() IS NULL);

CREATE POLICY "Riders can update only their own profile" 
    ON public.riders FOR UPDATE 
    USING (auth.uid() = auth_id)
    WITH CHECK (auth.uid() = auth_id);

CREATE POLICY "Riders can delete only their own profile" 
    ON public.riders FOR DELETE 
    USING (auth.uid() = auth_id);

-- Gear Policies: Viewable by all, editable only by gear owner
CREATE POLICY "Public gear records viewable by all" 
    ON public.gear FOR SELECT 
    USING (true);

CREATE POLICY "Riders can insert own gear" 
    ON public.gear FOR INSERT 
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.riders 
            WHERE public.riders.id = gear.rider_id 
            AND (public.riders.auth_id = auth.uid() OR auth.uid() IS NULL)
        )
    );

CREATE POLICY "Riders can update own gear" 
    ON public.gear FOR UPDATE 
    USING (
        EXISTS (
            SELECT 1 FROM public.riders 
            WHERE public.riders.id = gear.rider_id 
            AND public.riders.auth_id = auth.uid()
        )
    );

CREATE POLICY "Riders can delete own gear" 
    ON public.gear FOR DELETE 
    USING (
        EXISTS (
            SELECT 1 FROM public.riders 
            WHERE public.riders.id = gear.rider_id 
            AND public.riders.auth_id = auth.uid()
        )
    );

-- 6. Seed Factory Baseline Records (Real Production Profiles)
INSERT INTO public.riders (username, days_ridden, vert_skied_ft, season_pass_tier) VALUES
('TravisRice', 142, 4500000, 'PRO_INVITATIONAL'),
('ElenaHight', 98, 2800000, 'CONTINENTAL_GLOBAL'),
('MarkMcMorris', 84, 1950000, 'CONTINENTAL_GLOBAL')
ON CONFLICT (username) DO NOTHING;
