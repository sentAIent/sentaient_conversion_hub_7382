-- Interstellar Galactic Factions & Hyperspace Time Trials
CREATE TABLE IF NOT EXISTS public.interstellar_factions (
  faction_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  control_pct INT NOT NULL DEFAULT 33,
  moto TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.interstellar_factions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read factions" ON public.interstellar_factions FOR SELECT USING (true);

INSERT INTO public.interstellar_factions (faction_id, name, color, control_pct, moto)
VALUES
  ('vanguard', 'Aether Vanguard', '#00f3ff', 42, 'Order & Cosmic Stability'),
  ('syndicate', 'Sol Syndicate', '#ffaa00', 35, 'Profit & Free Enterprise'),
  ('collective', 'Void Collective', '#b5179e', 23, 'Evolutionary Synthetic Singularity')
ON CONFLICT (faction_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.interstellar_time_trials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pilot_name TEXT NOT NULL,
  best_time TEXT NOT NULL,
  ship_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.interstellar_time_trials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read time trials" ON public.interstellar_time_trials FOR SELECT USING (true);

CREATE OR REPLACE FUNCTION public.contribute_faction_control(p_faction_id TEXT)
RETURNS SETOF public.interstellar_factions
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.interstellar_factions
  SET control_pct = LEAST(80, control_pct + 1), updated_at = NOW()
  WHERE faction_id = p_faction_id;

  RETURN QUERY SELECT * FROM public.interstellar_factions ORDER BY control_pct DESC;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_interstellar_pvp_escrows_host ON public.interstellar_pvp_escrows(host_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_interstellar_time_trials_best ON public.interstellar_time_trials(best_time ASC);
