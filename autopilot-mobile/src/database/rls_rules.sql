-- AutoPilot Strict Row Level Security (RLS) Policies

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE audio_stems ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_deletion_ledger ENABLE ROW LEVEL SECURITY;

-- 1. Users can only select and update their own profile
CREATE POLICY user_self_isolation ON users
    FOR ALL
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- 2. Campaigns can only be accessed by the campaign owner
CREATE POLICY campaign_owner_isolation ON campaigns
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- 3. Audio stems can only be accessed by the campaign owner
CREATE POLICY audio_stem_owner_isolation ON audio_stems
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM campaigns
            WHERE campaigns.id = audio_stems.campaign_id
            AND campaigns.user_id = auth.uid()
        )
    );

-- 4. Audit ledger is insert-only for system services, read-restricted
CREATE POLICY audit_deletion_insert_only ON audit_deletion_ledger
    FOR INSERT
    WITH CHECK (true);
