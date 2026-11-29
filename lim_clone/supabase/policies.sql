-- Supabase Row-Level Security (RLS) & Tenant Isolation Policies
ALTER TABLE IF EXISTS public.quant_portfolios ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.quant_trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.strategy_ast_trees ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.ai_content_reports ENABLE ROW LEVEL SECURITY;
