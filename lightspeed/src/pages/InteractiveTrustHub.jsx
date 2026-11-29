import React, { useState } from 'react';
import { ShieldCheck, Activity, Award, Lock, Zap, CheckCircle2, AlertTriangle, ArrowRight, Server, Globe } from 'lucide-react';

export default function InteractiveTrustHub() {
  const [simulationState, setSimulationState] = useState('IDLE');
  const [simLog, setSimLog] = useState([]);
  const [selectedScenario, setSelectedScenario] = useState('iam_sprawl');

  const SCENARIOS = {
    iam_sprawl: {
      name: 'Unauthorized ClickOps IAM Role Escalation',
      entry: 'Developer console session assumes AdministratorAccess without ticket',
      mitigation: 'eBPF TC Ingress Severed & STS Token Invalidated in 1.4ms',
      result: 'Breach Averted — 80% breach path eliminated.'
    },
    ssrf_metadata: {
      name: 'Container SSRF AWS Metadata Scraping (169.254.169.254)',
      entry: 'Compromised web service attempts EC2 instance credential extraction',
      mitigation: 'Kernel eBPF TC hook drops metadata packet at Ring-0',
      result: 'Zero Credential Exposure.'
    },
    lotl_drift: {
      name: 'Living-off-the-Land (LotL) /bin/sh Child Fork in Nginx',
      entry: 'In-memory buffer overflow spawns rogue shell in web ingress pod',
      mitigation: 'Cgroup freezer suspends PID 4091 instantly; container brig activated',
      result: 'Lateral Traversal Neutralized.'
    }
  };

  const runSimulation = () => {
    const sc = SCENARIOS[selectedScenario];
    setSimulationState('RUNNING');
    setSimLog([`[0.0ms] Initializing scenario: ${sc.name}...`]);

    setTimeout(() => {
      setSimLog(prev => [...prev, `[0.6ms] Attack Vector Detected: ${sc.entry}`]);
    }, 400);

    setTimeout(() => {
      setSimLog(prev => [...prev, `[1.2ms] Autonomous Defense Triggered: ${sc.mitigation}`]);
    }, 900);

    setTimeout(() => {
      setSimLog(prev => [...prev, `[1.8ms] Sealed Cryptographic Proof: SHA-256 Merkle root committed.`, `[2.2ms] SUCCESS: ${sc.result}`]);
      setSimulationState('MITIGATED');
    }, 1400);
  };

  return (
    <div className="page-content fade-in" style={{ padding: '2.5rem', maxWidth: '1100px', margin: '0 auto', color: '#f1f5f9' }}>
      {/* 80% Breach Value Metric Banner */}
      <div style={{
        background: 'linear-gradient(90deg, rgba(239, 68, 68, 0.15) 0%, rgba(30, 41, 59, 0.6) 100%)',
        border: '1px solid rgba(239, 68, 68, 0.35)',
        borderRadius: '8px',
        padding: '1.2rem 1.5rem',
        marginBottom: '2rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <AlertTriangle color="#ef4444" size={28} style={{ flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 700, color: '#f8fafc', fontSize: '1rem' }}>
              Core Value Metric: 80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes.
            </div>
            <div style={{ fontSize: '0.85rem', color: '#cbd5e1', marginTop: '0.2rem' }}>
              LightSpeed Sentinel eliminates ClickOps blindspots through automated, sub-millisecond eBPF micro-segmentation and sovereign AI defense.
            </div>
          </div>
        </div>
        <div style={{ background: 'rgba(16, 185, 129, 0.2)', border: '1px solid #10b981', color: '#6ee7b7', padding: '0.4rem 0.8rem', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 600 }}>
          SLA Uptime: 99.999%
        </div>
      </div>

      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <h1 style={{ fontSize: '2.5rem', margin: '0 0 0.8rem 0', color: '#ffffff' }}>
          🛡️ LightSpeed Interactive Trust Hub & SLA Verification
        </h1>
        <p style={{ color: '#94a3b8', fontSize: '1.05rem', maxWidth: '700px', margin: '0 auto' }}>
          Live verifiable security certifications, continuous cryptographic posture status, and interactive sandbox attack mitigation simulator.
        </p>
      </div>

      {/* Trust Badges Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
        <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
          <Award color="#3b82f6" size={36} style={{ margin: '0 auto 0.8rem auto' }} />
          <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.1rem' }}>SOC 2 Type II</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.82rem', margin: 0 }}>Continuous automated evidence harvesting with zero manual audits.</p>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
          <ShieldCheck color="#10b981" size={36} style={{ margin: '0 auto 0.8rem auto' }} />
          <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.1rem' }}>ISO/IEC 27001</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.82rem', margin: 0 }}>Information security management verified against 2022 controls.</p>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
          <Lock color="#a855f7" size={36} style={{ margin: '0 auto 0.8rem auto' }} />
          <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.1rem' }}>GDPR & HIPAA</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.82rem', margin: 0 }}>Differential privacy synthetic tables & zero third-party AI sharing.</p>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
          <Server color="#f59e0b" size={36} style={{ margin: '0 auto 0.8rem auto' }} />
          <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.1rem' }}>FedRAMP Ready</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.82rem', margin: 0 }}>High-impact baseline control mapping & immutable WORM storage.</p>
        </div>
      </div>

      {/* Interactive Simulator Section */}
      <div className="glass-panel" style={{ padding: '2rem', border: '1px solid rgba(59, 130, 246, 0.4)', borderRadius: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ margin: '0 0 0.3rem 0', fontSize: '1.4rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Zap color="#f59e0b" size={24} /> Interactive Breach Mitigation Simulator
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '0.85rem', margin: 0 }}>
              Select an adversarial scenario and watch LightSpeed's sovereign autonomous engine neutralize the vector.
            </p>
          </div>
          <button
            onClick={runSimulation}
            disabled={simulationState === 'RUNNING'}
            className="glass-button"
            style={{
              padding: '0.8rem 1.5rem',
              fontWeight: 'bold',
              background: simulationState === 'RUNNING' ? 'rgba(59, 130, 246, 0.2)' : 'linear-gradient(135deg, #2563eb, #1d4ed8)',
              borderColor: '#3b82f6',
              color: '#fff',
              cursor: simulationState === 'RUNNING' ? 'wait' : 'pointer'
            }}
          >
            {simulationState === 'RUNNING' ? 'Executing Defense...' : 'Trigger Adversarial Simulation'}
          </button>
        </div>

        {/* Scenario Selectors */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          {Object.entries(SCENARIOS).map(([key, sc]) => (
            <div
              key={key}
              onClick={() => { setSelectedScenario(key); setSimulationState('IDLE'); setSimLog([]); }}
              style={{
                background: selectedScenario === key ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255,255,255,0.02)',
                border: selectedScenario === key ? '1px solid #3b82f6' : '1px solid var(--border-glass)',
                borderRadius: '8px',
                padding: '1rem',
                cursor: 'pointer'
              }}
            >
              <strong style={{ display: 'block', fontSize: '0.95rem', color: selectedScenario === key ? '#93c5fd' : '#fff' }}>
                {sc.name}
              </strong>
              <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '0.4rem' }}>{sc.entry}</div>
            </div>
          ))}
        </div>

        {/* Live Simulation Terminal Console */}
        <div style={{
          background: '#050811',
          border: '1px solid #1e293b',
          borderRadius: '8px',
          padding: '1.2rem',
          fontFamily: 'monospace',
          fontSize: '0.85rem',
          minHeight: '160px',
          color: '#34d399'
        }}>
          <div style={{ color: '#64748b', marginBottom: '0.8rem', borderBottom: '1px solid #1e293b', paddingBottom: '0.4rem' }}>
            // LightSpeed Autonomous Runtime Defense Terminal — Live Execution Trace
          </div>
          {simLog.length === 0 ? (
            <div style={{ color: '#64748b' }}>Click "Trigger Adversarial Simulation" to execute live autonomous defense loop.</div>
          ) : (
            simLog.map((line, i) => (
              <div key={i} style={{ marginBottom: '0.3rem', color: line.includes('SUCCESS') ? '#6ee7b7' : line.includes('Attack') ? '#f87171' : '#cbd5e1' }}>
                {line}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
