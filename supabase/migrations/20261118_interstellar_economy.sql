-- Interstellar Server-Authoritative Economy & PvP Escrow Schema
CREATE TABLE IF NOT EXISTS public.interstellar_ledgers (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  compute_credits BIGINT NOT NULL DEFAULT 1250 CHECK (compute_credits >= 0),
  titanium_alloy BIGINT NOT NULL DEFAULT 180 CHECK (titanium_alloy >= 0),
  dark_matter_cores BIGINT NOT NULL DEFAULT 12 CHECK (dark_matter_cores >= 0),
  precursor_modules BIGINT NOT NULL DEFAULT 4 CHECK (precursor_modules >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.interstellar_ledgers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own interstellar ledger"
  ON public.interstellar_ledgers FOR SELECT
  USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.interstellar_pvp_escrows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  challenger_name TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  stake_amount BIGINT NOT NULL CHECK (stake_amount > 0),
  status TEXT NOT NULL DEFAULT 'settled',
  winner_user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.interstellar_pvp_escrows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own pvp escrows"
  ON public.interstellar_pvp_escrows FOR SELECT
  USING (auth.uid() = host_user_id);

-- Atomic credit helper
CREATE OR REPLACE FUNCTION public.credit_interstellar_ledger(p_amount BIGINT, p_reason TEXT DEFAULT 'reward')
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_next BIGINT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF p_amount <= 0 OR p_amount > 100000 THEN
    RAISE EXCEPTION 'Invalid credit amount';
  END IF;

  INSERT INTO public.interstellar_ledgers (user_id, compute_credits)
  VALUES (v_uid, 1250 + p_amount)
  ON CONFLICT (user_id)
  DO UPDATE SET
    compute_credits = public.interstellar_ledgers.compute_credits + p_amount,
    updated_at = NOW()
  RETURNING compute_credits INTO v_next;

  RETURN v_next;
END;
$$;

-- Atomic PvP escrow settlement helper
CREATE OR REPLACE FUNCTION public.settle_pvp_escrow(p_resource_type TEXT, p_stake_amount BIGINT, p_won BOOLEAN)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_delta BIGINT;
  v_next BIGINT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF p_stake_amount <= 0 OR p_stake_amount > 100000 THEN
    RAISE EXCEPTION 'Invalid stake amount';
  END IF;

  v_delta := CASE WHEN p_won THEN p_stake_amount ELSE -p_stake_amount END;

  INSERT INTO public.interstellar_ledgers (user_id, compute_credits)
  VALUES (v_uid, GREATEST(0, 1250 + v_delta))
  ON CONFLICT (user_id)
  DO UPDATE SET
    compute_credits = GREATEST(0, public.interstellar_ledgers.compute_credits + v_delta),
    updated_at = NOW()
  RETURNING compute_credits INTO v_next;

  RETURN v_next;
END;
$$;
