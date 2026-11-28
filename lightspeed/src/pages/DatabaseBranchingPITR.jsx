import React, { useState } from 'react';
import { 
  Database, 
  GitBranch, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  RotateCcw,
  Sparkles,
  FileCode,
  ShieldAlert
} from 'lucide-react';

export default function DatabaseBranchingPITR() {
  const [activeBranch, setActiveBranch] = useState('main');
  const [dryRunRan, setDryRunRan] = useState(false);
  const [migrationApproved, setMigrationApproved] = useState(false);

  const branches = [
    { id: 'main', name: 'main (Production Primary)', size: '24.2 GB', region: 'us-east-1', lastSync: 'Live (WAL Streaming)' },
    { id: 'preview-pr412', name: 'preview/pr-412-billing', size: '24.2 GB (CoW)', region: 'us-east-1', lastSync: '12m ago' },
    { id: 'staging-qa', name: 'staging-qa', size: '24.2 GB (CoW)', region: 'us-east-1', lastSync: '1h ago' }
  ];

  const migrationScript = `-- Proposed Migration: Add tenant_partition_key
ALTER TABLE enterprise_audit_logs 
  ADD COLUMN IF NOT EXISTS tenant_id UUID DEFAULT gen_random_uuid(),
  ADD CONSTRAINT fk_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) NOT VALID;
-- Dry-Run Safety: Uses NOT VALID to prevent exclusive table lock on 10M+ rows`;

  return (
    <div style={{ padding: '1.5rem', color: '#fff', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Database style={{ color: '#38bdf8' }} /> Database Branching & Safe Migration Dry-Runs
          </h1>
          <p style={{ margin: '0.4rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Copy-on-write DB branching, zero-lock migration dry-runs & PITR verification (vs. Neon / Supabase)
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
          <span style={{ background: 'rgba(56,189,248,0.15)', border: '1px solid rgba(56,189,248,0.3)', color: '#38bdf8', padding: '0.4rem 0.8rem', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600 }}>
            WAL Streaming: 100% Synced
          </span>
          <span style={{ background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.3)', color: '#22c55e', padding: '0.4rem 0.8rem', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600 }}>
            PITR Retention: 30 Days
          </span>
        </div>
      </div>

      {/* Core Benchmark Metric Banner */}
      <div style={{
        background: 'linear-gradient(90deg, rgba(56, 189, 248, 0.12), rgba(234, 179, 8, 0.12))',
        border: '1px solid rgba(56, 189, 248, 0.35)',
        borderRadius: '8px',
        padding: '0.9rem 1.2rem',
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.8rem'
      }}>
        <ShieldAlert style={{ color: '#fde047', flexShrink: 0 }} size={22} />
        <div style={{ fontSize: '0.85rem', color: '#fef08a', lineHeight: 1.4 }}>
          <strong>Database Reliability & Access Benchmark:</strong> 80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes.
          Manual ClickOps DDL changes in production databases lock critical tables and trigger catastrophic cascading outages. LightSpeed provides isolated copy-on-write schema preview branches.
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        {/* Branching Manager */}
        <div style={{ background: 'rgba(20, 20, 30, 0.7)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '12px', padding: '1.2rem 1.5rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <GitBranch size={18} style={{ color: '#00ffcc' }} /> Copy-on-Write Database Branches
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            {branches.map(b => (
              <div
                key={b.id}
                onClick={() => setActiveBranch(b.id)}
                style={{
                  background: activeBranch === b.id ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 255, 255, 0.02)',
                  border: activeBranch === b.id ? '1px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: '8px',
                  padding: '0.8rem 1rem',
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{b.name}</span>
                  <span style={{ color: '#38bdf8', fontSize: '0.75rem', fontWeight: 600 }}>{b.region}</span>
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Size: {b.size} • WAL: {b.lastSync}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* PITR Verification */}
        <div style={{ background: 'rgba(20, 20, 30, 0.7)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '12px', padding: '1.2rem 1.5rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Clock size={18} style={{ color: '#22c55e' }} /> Continuous PITR Backup Verification
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', fontSize: '0.85rem' }}>
            <div style={{ background: 'rgba(34, 197, 94, 0.08)', border: '1px solid rgba(34, 197, 94, 0.25)', borderRadius: '8px', padding: '0.8rem 1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#22c55e', fontWeight: 600, marginBottom: '0.3rem' }}>
                <CheckCircle2 size={16} /> Latest PITR Check: PASSED (14m ago)
              </div>
              <div style={{ color: '#ccc', fontSize: '0.8rem' }}>
                Restored 24GB snapshot into ephemeral scratch cluster in 42 seconds. Checksum verified: <code>sha256:7a4f9...89b1</code>
              </div>
            </div>

            <div style={{ background: 'rgba(0, 0, 0, 0.3)', borderRadius: '8px', padding: '0.8rem 1rem' }}>
              <div style={{ color: 'var(--text-muted)', marginBottom: '0.4rem', fontSize: '0.8rem' }}>Target Restore Timestamp:</div>
              <input 
                type="text" 
                defaultValue="2026-11-28 02:45:00 UTC (10 mins ago)" 
                style={{ width: '100%', padding: '0.5rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', color: '#fff', fontSize: '0.8rem' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Migration Dry Run Panel */}
      <div style={{ background: 'rgba(20, 20, 30, 0.7)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '12px', padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.8rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileCode size={18} style={{ color: '#00ffcc' }} /> Migration Safety Dry-Run (Zero Table Locks)
            </h2>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Evaluates DDL migration against live database branch before production execution
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.8rem' }}>
            <button
              onClick={() => setDryRunRan(true)}
              style={{
                background: 'rgba(56, 189, 248, 0.2)',
                border: '1px solid #38bdf8',
                color: '#38bdf8',
                borderRadius: '6px',
                padding: '0.5rem 1rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Run Pre-Flight Dry Run
            </button>
            {dryRunRan && !migrationApproved && (
              <button
                onClick={() => setMigrationApproved(true)}
                style={{
                  background: 'linear-gradient(135deg, #22c55e, #16a34a)',
                  border: 'none',
                  color: '#fff',
                  borderRadius: '6px',
                  padding: '0.5rem 1rem',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Approve & Execute via GitOps
              </button>
            )}
          </div>
        </div>

        <pre style={{ background: '#0a0a10', borderRadius: '8px', padding: '1rem', fontSize: '0.8rem', color: '#a5f3fc', overflowX: 'auto', margin: 0 }}>
          {migrationScript}
        </pre>

        {dryRunRan && (
          <div style={{ marginTop: '1rem', background: 'rgba(34, 197, 94, 0.1)', border: '1px solid rgba(34, 197, 94, 0.3)', borderRadius: '8px', padding: '0.8rem 1rem', fontSize: '0.85rem', color: '#bbf7d0' }}>
            <strong>Dry-Run Analysis Result:</strong> No Exclusive Table Locks detected. Estimated migration execution time: <strong>0.14 seconds</strong>. Constraint validation safely deferred via <code>NOT VALID</code>.
          </div>
        )}

        {migrationApproved && (
          <div style={{ marginTop: '1rem', background: 'rgba(0, 255, 204, 0.1)', border: '1px solid #00ffcc', borderRadius: '8px', padding: '0.8rem 1rem', fontSize: '0.85rem', color: '#00ffcc', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle2 size={16} /> Migration PR #419 merged into GitOps pipeline with canary deployment.
          </div>
        )}
      </div>
    </div>
  );
}
