-- AutoPilot Production Relational Schema (PostgreSQL 16+)

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    tier TEXT DEFAULT 'FREE' CHECK (tier IN ('FREE', 'PRO', 'ENTERPRISE')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    hook_score NUMERIC(5,2) DEFAULT 0.0,
    status TEXT DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'STAGED', 'ACTIVE', 'SCALED', 'PAUSED')),
    target_regions TEXT[] DEFAULT ARRAY['US'],
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audio_stems (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    sample_rate INT DEFAULT 44100,
    bit_depth INT DEFAULT 16,
    format TEXT DEFAULT 'WAV',
    duration_sec NUMERIC(6,2),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_deletion_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_hash TEXT NOT NULL,
    requested_at TIMESTAMPTZ DEFAULT NOW(),
    purged_at TIMESTAMPTZ DEFAULT NOW(),
    compliance_standard TEXT DEFAULT 'Apple5.1.1v_GooglePlay2026'
);
