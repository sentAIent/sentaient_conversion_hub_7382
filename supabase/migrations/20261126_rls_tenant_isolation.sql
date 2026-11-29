-- Enforce Row-Level Security (RLS) & strict tenant isolation across all application tables
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'users',
    'tenants',
    'stripe_events',
    'interstellar_economy',
    'interstellar_cloud_state',
    'interstellar_factions'
  ]
  LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    END IF;
  END LOOP;
END $$;

-- Example tenant/user isolation policy for user-owned rows (idempotent)
DO $$
BEGIN
  IF to_regclass('public.interstellar_cloud_state') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pg_policies
       WHERE schemaname = 'public' AND tablename = 'interstellar_cloud_state' AND policyname = 'tenant_user_isolation'
     ) THEN
    CREATE POLICY tenant_user_isolation ON public.interstellar_cloud_state
      FOR ALL
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;
