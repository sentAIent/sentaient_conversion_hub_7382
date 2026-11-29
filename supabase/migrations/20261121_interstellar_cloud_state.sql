-- Interstellar Cloud Sync, World Bosses & Faction/Time Trial State
CREATE TABLE IF NOT EXISTS public.interstellar_player_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  hangar_loadout JSONB NOT NULL DEFAULT '{}'::jsonb,
  ship_aesthetics JSONB NOT NULL DEFAULT '{}'::jsonb,
  citadel_outpost JSONB NOT NULL DEFAULT '{}'::jsonb,
  chartered_stars JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.interstellar_player_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own interstellar profile"
  ON public.interstellar_player_profiles
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.interstellar_world_bosses (
  boss_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  max_hp BIGINT NOT NULL,
  current_hp BIGINT NOT NULL CHECK (current_hp >= 0),
  active_pilots INT NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.interstellar_world_bosses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read world bosses"
  ON public.interstellar_world_bosses FOR SELECT
  USING (true);

INSERT INTO public.interstellar_world_bosses (boss_id, name, max_hp, current_hp, active_pilots)
VALUES
  ('gorgon_harvester', 'Gorgon Planet-Harvester', 2500000, 1684200, 38),
  ('chronos_forge', 'Chronos AI Dyson Construct', 4000000, 3850000, 24)
ON CONFLICT (boss_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.strike_world_boss(p_boss_id TEXT, p_damage BIGINT)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_next_hp BIGINT;
BEGIN
  IF p_damage <= 0 OR p_damage > 50000 THEN
    RAISE EXCEPTION 'Invalid strike damage';
  END IF;

  UPDATE public.interstellar_world_bosses
  SET
    current_hp = GREATEST(0, current_hp - p_damage),
    updated_at = NOW()
  WHERE boss_id = p_boss_id
  RETURNING current_hp INTO v_next_hp;

  RETURN COALESCE(v_next_hp, 0);
END;
$$;
