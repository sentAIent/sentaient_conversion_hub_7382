-- ====================================================================
-- LEGAL EAGLE: PRODUCTION ROW-LEVEL SECURITY (RLS) & TENANT ISOLATION
-- ====================================================================

-- 1. Enable RLS on core tables
ALTER TABLE IF EXISTS documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS document_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS clauses ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS case_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS ai_content_reports ENABLE ROW LEVEL SECURITY;

-- 2. Tenant Isolation Policies for Documents
-- Users can only select, insert, update, or delete their own documents
DROP POLICY IF EXISTS "Users can only view their own documents" ON documents;
CREATE POLICY "Users can only view their own documents"
    ON documents FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own documents" ON documents;
CREATE POLICY "Users can create their own documents"
    ON documents FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own documents" ON documents;
CREATE POLICY "Users can update their own documents"
    ON documents FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own documents" ON documents;
CREATE POLICY "Users can delete their own documents"
    ON documents FOR DELETE
    USING (auth.uid() = user_id);

-- 3. Document Versions Policies (Inherit document ownership)
DROP POLICY IF EXISTS "Users can view versions of their own documents" ON document_versions;
CREATE POLICY "Users can view versions of their own documents"
    ON document_versions FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM documents
            WHERE documents.id = document_versions.document_id
            AND documents.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can insert versions for their own documents" ON document_versions;
CREATE POLICY "Users can insert versions for their own documents"
    ON document_versions FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM documents
            WHERE documents.id = document_versions.document_id
            AND documents.user_id = auth.uid()
        )
    );

-- 4. Clause Library Policies
-- Standard clauses are readable by all authenticated users; custom clauses are tenant-isolated
DROP POLICY IF EXISTS "Standard clauses are readable by everyone" ON clauses;
CREATE POLICY "Standard clauses are readable by everyone"
    ON clauses FOR SELECT
    USING (is_standard = true OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage their custom clauses" ON clauses;
CREATE POLICY "Users can manage their custom clauses"
    ON clauses FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- 5. Cases & Multi-Tenant Team Workspaces
DROP POLICY IF EXISTS "Users can access their organization cases" ON cases;
CREATE POLICY "Users can access their organization cases"
    ON cases FOR ALL
    USING (auth.uid() = user_id OR auth.uid() = created_by)
    WITH CHECK (auth.uid() = user_id OR auth.uid() = created_by);

-- 6. Audit Logs (Append-Only Immutable Security Trail)
DROP POLICY IF EXISTS "Users can view their audit logs" ON audit_logs;
CREATE POLICY "Users can view their audit logs"
    ON audit_logs FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated users can insert audit logs" ON audit_logs;
CREATE POLICY "Authenticated users can insert audit logs"
    ON audit_logs FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Disallow updates/deletions on audit logs to guarantee immutable compliance
DROP POLICY IF EXISTS "Audit logs cannot be updated or deleted" ON audit_logs;

-- 7. AI Content Reports (User Flagging for Apple 1.2 & Google Play AI Safety)
CREATE TABLE IF NOT EXISTS ai_content_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    reason TEXT NOT NULL,
    details TEXT,
    content_snippet TEXT NOT NULL,
    source_context TEXT DEFAULT 'contract_analysis',
    status TEXT DEFAULT 'pending_review',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

DROP POLICY IF EXISTS "Users can submit AI content reports" ON ai_content_reports;
CREATE POLICY "Users can submit AI content reports"
    ON ai_content_reports FOR INSERT
    WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view reports they created" ON ai_content_reports;
CREATE POLICY "Users can view reports they created"
    ON ai_content_reports FOR SELECT
    USING (auth.uid() = user_id);
