-- Matrix Autonomous Engineering Lab — Normalized Schema & RLS Policies

CREATE TABLE IF NOT EXISTS public.matrix_workspaces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.matrix_audits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES public.matrix_workspaces(id) ON DELETE CASCADE,
    target_id TEXT NOT NULL,
    overall_percentage INTEGER NOT NULL CHECK (overall_percentage >= 0 AND overall_percentage <= 100),
    report_json JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.matrix_crashes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES public.matrix_workspaces(id) ON DELETE CASCADE,
    platform TEXT NOT NULL,
    error_message TEXT NOT NULL,
    stack_trace TEXT,
    resolved BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_matrix_workspaces_owner ON public.matrix_workspaces(owner_id);
CREATE INDEX IF NOT EXISTS idx_matrix_audits_workspace_created ON public.matrix_audits(workspace_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_matrix_crashes_workspace_resolved ON public.matrix_crashes(workspace_id, resolved);

ALTER TABLE public.matrix_workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matrix_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matrix_crashes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "workspace_owner_all" ON public.matrix_workspaces
    FOR ALL USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "audits_workspace_member" ON public.matrix_audits
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.matrix_workspaces w WHERE w.id = workspace_id AND w.owner_id = auth.uid())
    );

CREATE POLICY "crashes_workspace_member" ON public.matrix_crashes
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.matrix_workspaces w WHERE w.id = workspace_id AND w.owner_id = auth.uid())
    );
