-- Contango Quant Relational SQL Schema, Indexes, Foreign Keys, RLS & GDPR Delete RPC

CREATE TABLE IF NOT EXISTS public.tenants (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  tier text NOT NULL DEFAULT 'INSTITUTIONAL',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.quant_portfolios (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  nav_usd numeric NOT NULL DEFAULT 1000000,
  kill_switch_armed boolean NOT NULL DEFAULT true,
  max_drawdown_pct numeric NOT NULL DEFAULT 5.0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.quant_trades (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  portfolio_id uuid NOT NULL REFERENCES public.quant_portfolios(id) ON DELETE CASCADE,
  symbol text NOT NULL,
  side text NOT NULL,
  quantity numeric NOT NULL,
  price numeric NOT NULL,
  worm_sha256 text NOT NULL,
  executed_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.strategy_ast_trees (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  natural_language_prompt text NOT NULL,
  ast_json jsonb NOT NULL,
  deflated_sharpe numeric,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_content_reports (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  engine text NOT NULL,
  reason text NOT NULL,
  excerpt text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quant_portfolios_user_id ON public.quant_portfolios(user_id);
CREATE INDEX IF NOT EXISTS idx_quant_trades_portfolio_symbol ON public.quant_trades(portfolio_id, symbol);
CREATE INDEX IF NOT EXISTS idx_strategy_ast_user_id ON public.strategy_ast_trees(user_id);

-- Row-Level Security (RLS) & Tenant Isolation
ALTER TABLE public.quant_portfolios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quant_trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strategy_ast_trees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_content_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users isolate own portfolios" ON public.quant_portfolios
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users isolate own trades" ON public.quant_trades
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users isolate own strategy ASTs" ON public.strategy_ast_trees
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users insert AI content reports" ON public.ai_content_reports
  FOR INSERT WITH CHECK (true);

-- Guideline 5.1.1(v) In-App Account Deletion RPC
CREATE OR REPLACE FUNCTION public.delete_user()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
AS $$
  DELETE FROM auth.users WHERE id = auth.uid();
$$;
