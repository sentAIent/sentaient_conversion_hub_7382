import React, { useState } from 'react';
import { 
  AlertTriangle, 
  RotateCcw, 
  CheckCircle2, 
  Activity, 
  Terminal, 
  Cpu, 
  ShieldAlert, 
  GitBranch, 
  Clock, 
  ArrowRight, 
  Sparkles,
  Search,
  Filter
} from 'lucide-react';

export default function AutonomousIncidentRCA() {
  const [selectedIncident, setSelectedIncident] = useState('inc-9481');
  const [isRollingBack, setIsRollingBack] = useState(false);
  const [rollbackComplete, setRollbackComplete] = useState(false);
  const [activeTab, setActiveTab] = useState('rca'); // rca | logs | traces

  const incidents = [
    {
      id: 'inc-9481',
      service: 'payment-gateway-vpc',
      cluster: 'prod-us-east-1',
      severity: 'CRITICAL',
      trigger: 'Syscall Anomaly: Unauthorized ptrace on PID 4018',
      timestamp: '2 mins ago',
      confidence: 96,
      rootCause: 'Manual ClickOps edit granted AdministratorAccess to payment-worker-role, leading to out-of-band reverse proxy attachment.',
      blastRadius: '3 Kubernetes Pods, 1 RDS Replica, AWS IAM PaymentRole',
      driftDetected: 'IAM Policy drift detected via CloudTrail 8 minutes prior to ptrace invocation.'
    },
    {
      id: 'inc-9478',
      service: 'auth-broker-edge',
      cluster: 'prod-eu-west-1',
      severity: 'HIGH',
      trigger: 'HTTP 502 Surge & Memory Drift (+480MB)',
      timestamp: '24 mins ago',
      confidence: 92,
      rootCause: 'RBOM Drift: Unpinned dependency injection in base image spawned unverified child process listening on port 9090.',
      blastRadius: '2 Edge Workers, Cloudflare Worker Route',
      driftDetected: 'GitOps commit hash desynchronized with live container runtime.'
    }
  ];

  const currentInc = incidents.find(i => i.id === selectedIncident) || incidents[0];

  const handleRollback = () => {
    setIsRollingBack(true);
    setTimeout(() => {
      setIsRollingBack(false);
      setRollbackComplete(true);
    }, 2200);
  };

  return (
    <div style={{ padding: '1.5rem', color: '#fff', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Activity style={{ color: '#ef4444' }} /> Autonomous Incident RCA & Instant Rollback
          </h1>
          <p style={{ margin: '0.4rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            AI-driven root cause correlation (vs. Datadog Bits AI) • OpenTelemetry logs, eBPF syscalls & GitOps reconciliation
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
          <span style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', padding: '0.4rem 0.8rem', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600 }}>
            Active Incidents: {incidents.length}
          </span>
          <span style={{ background: 'rgba(0,255,204,0.1)', border: '1px solid rgba(0,255,204,0.3)', color: '#00ffcc', padding: '0.4rem 0.8rem', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600 }}>
            Automated RCA: Active
          </span>
        </div>
      </div>

      {/* Core Benchmark Metric Banner */}
      <div style={{
        background: 'linear-gradient(90deg, rgba(234, 179, 8, 0.15), rgba(239, 68, 68, 0.15))',
        border: '1px solid rgba(234, 179, 8, 0.4)',
        borderRadius: '8px',
        padding: '0.9rem 1.2rem',
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.8rem'
      }}>
        <ShieldAlert style={{ color: '#fde047', flexShrink: 0 }} size={22} />
        <div style={{ fontSize: '0.85rem', color: '#fef08a', lineHeight: 1.4 }}>
          <strong>Core Root Cause Analysis Benchmark:</strong> 80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes.
          LightSpeed automatically correlates CloudTrail ClickOps drift with live kernel syscall anomalies to isolate root causes in under 3 seconds.
        </div>
      </div>

      {/* Grid Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '1.5rem' }}>
        {/* Incident Selector Sidebar */}
        <div style={{ background: 'rgba(20, 20, 30, 0.7)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '12px', padding: '1rem' }}>
          <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.8rem', letterSpacing: '0.05em' }}>
            Live Incidents ({incidents.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            {incidents.map((inc) => (
              <div
                key={inc.id}
                onClick={() => { setSelectedIncident(inc.id); setRollbackComplete(false); }}
                style={{
                  background: selectedIncident === inc.id ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.02)',
                  border: selectedIncident === inc.id ? '1px solid #00ffcc' : '1px solid rgba(255, 255, 255, 0.05)',
                  borderRadius: '8px',
                  padding: '0.9rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{inc.service}</span>
                  <span style={{ background: 'rgba(239,68,68,0.2)', color: '#ef4444', fontSize: '0.7rem', padding: '0.15rem 0.4rem', borderRadius: '4px', fontWeight: 700 }}>
                    {inc.severity}
                  </span>
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                  {inc.trigger}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#aaa' }}>
                  <span>{inc.cluster}</span>
                  <span>{inc.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RCA Deep Dive & Rollback Action */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
          {/* Main Incident Card */}
          <div style={{ background: 'rgba(20, 20, 30, 0.7)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '12px', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.2rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.3rem' }}>
                  <span style={{ fontSize: '1.2rem', fontWeight: 700 }}>{currentInc.service}</span>
                  <span style={{ background: 'rgba(0, 255, 204, 0.15)', color: '#00ffcc', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>
                    {currentInc.confidence}% AI Confidence
                  </span>
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Cluster: <code>{currentInc.cluster}</code> • Trigger: {currentInc.trigger}
                </div>
              </div>

              {/* 1-Click Rollback Action */}
              <div>
                {rollbackComplete ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(34, 197, 94, 0.15)', border: '1px solid #22c55e', color: '#22c55e', padding: '0.6rem 1rem', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600 }}>
                    <CheckCircle2 size={18} /> Rollback Deployed to GitOps Main (Canary Verified)
                  </div>
                ) : (
                  <button
                    onClick={handleRollback}
                    disabled={isRollingBack}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '0.7rem 1.2rem',
                      fontSize: '0.9rem',
                      fontWeight: 700,
                      cursor: isRollingBack ? 'not-allowed' : 'pointer',
                      boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)'
                    }}
                  >
                    <RotateCcw size={18} style={{ animation: isRollingBack ? 'spin 1s linear infinite' : 'none' }} />
                    {isRollingBack ? 'Executing Safe GitOps Rollback...' : 'One-Click Instant Rollback'}
                  </button>
                )}
              </div>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', marginBottom: '1.2rem' }}>
              <button
                onClick={() => setActiveTab('rca')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: activeTab === 'rca' ? '#00ffcc' : 'var(--text-muted)',
                  borderBottom: activeTab === 'rca' ? '2px solid #00ffcc' : '2px solid transparent',
                  padding: '0.5rem 0.2rem',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.85rem'
                }}
              >
                Autonomous Root Cause Analysis
              </button>
              <button
                onClick={() => setActiveTab('logs')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: activeTab === 'logs' ? '#00ffcc' : 'var(--text-muted)',
                  borderBottom: activeTab === 'logs' ? '2px solid #00ffcc' : '2px solid transparent',
                  padding: '0.5rem 0.2rem',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.85rem'
                }}
              >
                Correlated Telemetry Logs
              </button>
              <button
                onClick={() => setActiveTab('traces')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: activeTab === 'traces' ? '#00ffcc' : 'var(--text-muted)',
                  borderBottom: activeTab === 'traces' ? '2px solid #00ffcc' : '2px solid transparent',
                  padding: '0.5rem 0.2rem',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.85rem'
                }}
              >
                eBPF Trace Graph
              </button>
            </div>

            {/* Tab Contents */}
            {activeTab === 'rca' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ background: 'rgba(0, 0, 0, 0.3)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '8px', padding: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#00ffcc', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.4rem' }}>
                    <Sparkles size={16} /> Autonomous Diagnostic Synthesis:
                  </div>
                  <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.5, color: '#e2e8f0' }}>
                    {currentInc.rootCause}
                  </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ background: 'rgba(234, 179, 8, 0.05)', border: '1px solid rgba(234, 179, 8, 0.2)', borderRadius: '8px', padding: '1rem' }}>
                    <div style={{ color: '#fde047', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                      ClickOps Out-of-Band Mutation
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#ddd' }}>
                      {currentInc.driftDetected}
                    </div>
                  </div>

                  <div style={{ background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '8px', padding: '1rem' }}>
                    <div style={{ color: '#ef4444', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                      Impacted Blast Radius
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#ddd' }}>
                      {currentInc.blastRadius}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'logs' && (
              <div style={{ background: '#0a0a10', borderRadius: '8px', padding: '1rem', fontFamily: 'monospace', fontSize: '0.8rem', color: '#38bdf8', maxHeight: '250px', overflowY: 'auto' }}>
                <div>[10:14:02.102Z] CloudTrail: iam:AttachRolePolicy by ClickOpsConsoleUser (admin-bypass)</div>
                <div>[10:14:08.450Z] eBPF tracepoint: sys_enter_ptrace caller=payment-worker-4018 target=10.0.4.12</div>
                <div style={{ color: '#f87171' }}>[10:14:09.112Z] ALERT: Anomaly score 0.96 exceeding threshold (0.40). Isolating process.</div>
                <div>[10:14:09.250Z] GitOps Sentinel: Initiated canary rollback PR #1048 to revoke out-of-band role attachment.</div>
              </div>
            )}

            {activeTab === 'traces' && (
              <div style={{ background: '#0a0a10', borderRadius: '8px', padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                <GitBranch size={32} style={{ color: '#00ffcc', margin: '0 auto 0.5rem' }} />
                <div>eBPF Kernel Trace Flow: Pod <code>payment-gateway-4f9</code> ➔ Syscall <code>ptrace</code> intercepted ➔ Kernel blocked egress ➔ Workload isolated.</div>
              </div>
            )}
          </div>
        </div>
      </div>
      <style>{`
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
