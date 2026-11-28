-- Pyramid Autonomous Profit Engine — Relational Schema & Row-Level Security (RLS)
-- Compatible with PostgreSQL 15+ / Supabase

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Organizations & Tenants
CREATE TABLE IF NOT EXISTS organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    plan_tier TEXT NOT NULL DEFAULT 'enterprise',
    daily_spend_cap_cents INTEGER NOT NULL DEFAULT 2000,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Users & Auth Parity (Apple Sign-In, Google, Email)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    auth_provider TEXT NOT NULL CHECK (auth_provider IN ('apple', 'google', 'email', 'passkey')),
    provider_subject TEXT,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member', 'auditor')),
    ai_consent_accepted_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Autonomous Orders
CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    vertical_id TEXT NOT NULL,
    tier_title TEXT NOT NULL,
    amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
    compute_cost_cents INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'queued',
    stripe_session_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Double-Entry Ledger Entries
CREATE TABLE IF NOT EXISTS ledger_entries (
    entry_id TEXT PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    reference_order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
    app_id TEXT NOT NULL,
    debit_account TEXT NOT NULL,
    credit_account TEXT NOT NULL,
    amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
    entry_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Hybrid RAG Document Store (Dense Vector + Sparse BM25)
CREATE TABLE IF NOT EXISTS rag_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    doc_title TEXT NOT NULL,
    chunk_index INTEGER NOT NULL DEFAULT 0,
    content TEXT NOT NULL,
    tsv tsvector GENERATED ALWAYS AS (to_tsvector('english', content)) STORED,
    embedding DOUBLE PRECISION[],
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Human-in-the-Loop Policy & Approval Queue
CREATE TABLE IF NOT EXISTS approval_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    policy_name TEXT NOT NULL,
    max_auto_spend_cents INTEGER NOT NULL DEFAULT 50000,
    require_dual_signoff BOOLEAN NOT NULL DEFAULT TRUE,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS approval_queue (
    id TEXT PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    requested_by TEXT NOT NULL,
    action_type TEXT NOT NULL,
    amount_cents INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    signature_hash TEXT,
    decided_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Cryptographic Audit & AI Content Moderation Reports
CREATE TABLE IF NOT EXISTS audit_manifests (
    manifest_id TEXT PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    job_id TEXT NOT NULL,
    sha256_digest TEXT NOT NULL,
    dual_auditor_cert_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS moderation_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    job_id TEXT NOT NULL,
    reason TEXT NOT NULL,
    details TEXT,
    status TEXT NOT NULL DEFAULT 'open',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_orders_org_created ON orders (org_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ledger_org_order ON ledger_entries (org_id, reference_order_id);
CREATE INDEX IF NOT EXISTS idx_rag_tsv_gin ON rag_documents USING GIN (tsv);
CREATE INDEX IF NOT EXISTS idx_approvals_org_status ON approval_queue (org_id, status);

-- Row-Level Security (RLS) Tenant Isolation
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE rag_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_manifests ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_orders ON orders
    USING (org_id = current_setting('app.current_org_id', true)::uuid);
CREATE POLICY tenant_isolation_ledger ON ledger_entries
    USING (org_id = current_setting('app.current_org_id', true)::uuid);
CREATE POLICY tenant_isolation_rag ON rag_documents
    USING (org_id = current_setting('app.current_org_id', true)::uuid);
CREATE POLICY tenant_isolation_approvals ON approval_queue
    USING (org_id = current_setting('app.current_org_id', true)::uuid);
CREATE POLICY tenant_isolation_manifests ON audit_manifests
    USING (org_id = current_setting('app.current_org_id', true)::uuid);
