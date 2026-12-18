-- Autopilot Content Governance Rules, Brand Profiles (Theme/Logos/Offers/Data) & Approval Queue
CREATE TABLE IF NOT EXISTS public.autopilot_content_rules (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text,
  category text NOT NULL DEFAULT 'prompt_instruction',
  severity text NOT NULL DEFAULT 'medium',
  enabled boolean NOT NULL DEFAULT true,
  priority integer NOT NULL DEFAULT 50,
  conditions jsonb DEFAULT '[]'::jsonb,
  actions jsonb DEFAULT '{}'::jsonb,
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.autopilot_brand_profiles (
  id text PRIMARY KEY,
  name text NOT NULL,
  client_type text NOT NULL DEFAULT 'internal',
  risk_tier text NOT NULL DEFAULT 'low',
  audience_segment text DEFAULT 'b2b_executive',
  web_url text,
  category text,
  theme jsonb DEFAULT '{}'::jsonb,
  assets jsonb DEFAULT '{}'::jsonb,
  verified_offers jsonb DEFAULT '[]'::jsonb,
  approved_facts jsonb DEFAULT '[]'::jsonb,
  approved_ctas jsonb DEFAULT '[]'::jsonb,
  forbidden_claims jsonb DEFAULT '[]'::jsonb,
  voice_guidelines text,
  hashtags jsonb DEFAULT '[]'::jsonb,
  approval_policy jsonb DEFAULT '{}'::jsonb,
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.autopilot_approval_queue (
  id text PRIMARY KEY,
  run_id text,
  brand_id text NOT NULL,
  brand_name text,
  platform text,
  format_id text,
  status text NOT NULL DEFAULT 'awaiting_approval',
  title text,
  copy_payload jsonb DEFAULT '{}'::jsonb,
  rule_evaluation jsonb DEFAULT '{}'::jsonb,
  card_url text,
  approver_note text,
  decided_by text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_autopilot_rules_priority ON public.autopilot_content_rules (priority DESC);
CREATE INDEX IF NOT EXISTS idx_autopilot_approval_status ON public.autopilot_approval_queue (status, created_at DESC);

ALTER TABLE public.autopilot_content_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.autopilot_brand_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.autopilot_approval_queue ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'autopilot_content_rules' AND policyname = 'service_role_autopilot_rules') THEN
    CREATE POLICY service_role_autopilot_rules ON public.autopilot_content_rules FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'autopilot_content_rules' AND policyname = 'public_read_autopilot_rules') THEN
    CREATE POLICY public_read_autopilot_rules ON public.autopilot_content_rules FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'autopilot_brand_profiles' AND policyname = 'service_role_autopilot_brands') THEN
    CREATE POLICY service_role_autopilot_brands ON public.autopilot_brand_profiles FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'autopilot_brand_profiles' AND policyname = 'public_read_autopilot_brands') THEN
    CREATE POLICY public_read_autopilot_brands ON public.autopilot_brand_profiles FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'autopilot_approval_queue' AND policyname = 'service_role_autopilot_approvals') THEN
    CREATE POLICY service_role_autopilot_approvals ON public.autopilot_approval_queue FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'autopilot_approval_queue' AND policyname = 'public_read_autopilot_approvals') THEN
    CREATE POLICY public_read_autopilot_approvals ON public.autopilot_approval_queue FOR SELECT TO anon, authenticated USING (true);
  END IF;
END $$;
