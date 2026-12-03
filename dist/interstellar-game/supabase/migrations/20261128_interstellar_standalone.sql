-- Interstellar Standalone Schema, Indexes, RLS & PgBouncer Pooling Reference (port 6543)
CREATE TABLE IF NOT EXISTS public.interstellar_galaxy_saves (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  slot_id text NOT NULL,
  galaxy_seed text NOT NULL DEFAULT 'AETHER-2026',
  state_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, slot_id)
);

CREATE INDEX IF NOT EXISTS idx_interstellar_saves_user_updated
  ON public.interstellar_galaxy_saves (user_id, updated_at DESC);

ALTER TABLE public.interstellar_galaxy_saves ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own galaxy saves" ON public.interstellar_galaxy_saves;
CREATE POLICY "Users manage own galaxy saves"
  ON public.interstellar_galaxy_saves
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
