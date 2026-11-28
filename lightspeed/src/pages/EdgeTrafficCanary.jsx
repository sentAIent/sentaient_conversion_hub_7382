import React, { useState } from 'react';
import { 
  GitMerge, 
  Sliders, 
  ShieldAlert, 
  CheckCircle2, 
  AlertOctagon, 
  Globe, 
  Zap, 
  RotateCcw,
  Activity
} from 'lucide-react';

export default function EdgeTrafficCanary() {
  const [canaryWeight, setCanaryWeight] = useState(15);
  const [autoRollbackEnabled, setAutoRollbackEnabled] = useState(true);
  const [rollbackTriggered, setRollbackTriggered] = useState(false);

  const edgePops = [
    { pop: 'iad1 (US-East)', status: 'Healthy', p99: '18ms', errorRate: '0.01%' },
    { pop: 'sfo1 (US-West)', status: 'Healthy', p99: '22ms', errorRate: '0.00%' },
    { pop: 'lhr1 (London)', status: 'Healthy', p99: '28ms', errorRate: '0.02%' },
    { pop: 'nrt1 (Tokyo)', status: 'Healthy', p99: '45ms', errorRate: '0.01%' }
  ];

  const handleSimulateError = () => {
    setRollbackTriggered(true);
    setCanaryWeight(0);
  };

  return (
    <div style={{ padding: '1.5rem', color: '#fff', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <GitMerge style={{ color: '#00ffcc' }} /> Zero-Downtime Blue/Green & Canary Traffic Shifting
          </h1>
          <p style={{ margin: '0.4rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Edge worker traffic routing & automated error threshold rollback (vs. Vercel / Cloudflare)
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
          <span style={{ background: 'rgba(0,255,204,0.1)', border: '1px solid rgba(0,255,204,0.3)', color: '#00ffcc', padding: '0.4rem 0.8rem', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600 }}>
            Edge POPs: 4 Active
          </span>
          <span style={{ background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.3)', color: '#22c55e', padding: '0.4rem 0.8rem', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600 }}>
            Zero-Downtime Mesh
          </span>
        </div>
      </div>

      {/* Core Benchmark Metric Banner */}
      <div style={{
        background: 'linear-gradient(90deg, rgba(0, 255, 204, 0.1), rgba(59, 130, 246, 0.1))',
        border: '1px solid rgba(0, 255, 204, 0.3)',
        borderRadius: '8px',
        padding: '0.9rem 1.2rem',
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.8rem'
      }}>
        <ShieldAlert style={{ color: '#00ffcc', flexShrink: 0 }} size={22} />
        <div style={{ fontSize: '0.85rem', color: '#cffafe', lineHeight: 1.4 }}>
          <strong>Production Reliability Benchmark:</strong> 80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes.
          Manual ClickOps hotfixes in production often destabilize services. LightSpeed replaces dangerous ClickOps pushes with progressive edge traffic validation and sub-second automatic rollbacks.
        </div>
      </div>

      {/* Main Splitter Control */}
      <div style={{ background: 'rgba(20, 20, 30, 0.7)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '12px', padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>Edge Traffic Weighting</h2>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Stable: <code style={{ color: '#38bdf8' }}>v2.4.1 ({100 - canaryWeight}%)</code> • Canary: <code style={{ color: '#00ffcc' }}>v2.5.0 ({canaryWeight}%)</code>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.8rem' }}>
            <button
              onClick={handleSimulateError}
              style={{
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid #ef4444',
                color: '#ef4444',
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Simulate Canary Error Spike (5xx)
            </button>
            {rollbackTriggered && (
              <button
                onClick={() => { setRollbackTriggered(false); setCanaryWeight(10); }}
                style={{
                  background: 'rgba(0, 255, 204, 0.2)',
                  border: '1px solid #00ffcc',
                  color: '#00ffcc',
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Reset Canary
              </button>
            )}
          </div>
        </div>

        {/* Range Slider */}
        <div style={{ margin: '1.5rem 0' }}>
          <input 
            type="range" 
            min="0" 
            max="100" 
            value={canaryWeight} 
            onChange={(e) => { setCanaryWeight(Number(e.target.value)); setRollbackTriggered(false); }}
            style={{ width: '100%', accentColor: '#00ffcc', cursor: 'pointer' }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            <span>0% (100% Stable v2.4.1)</span>
            <span style={{ color: '#00ffcc', fontWeight: 700 }}>Canary: {canaryWeight}% Traffic</span>
            <span>100% (Full Rollout v2.5.0)</span>
          </div>
        </div>

        {/* Alert Banner if Rollback triggered */}
        {rollbackTriggered && (
          <div style={{ background: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', borderRadius: '8px', padding: '0.8rem 1rem', color: '#fca5a5', display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.85rem' }}>
            <AlertOctagon size={18} style={{ color: '#ef4444', flexShrink: 0 }} />
            <span><strong>Automated Rollback Executed:</strong> Canary error rate spiked to 1.8% (&gt; 0.5% SLO threshold). Traffic instantly shifted back to 100% Stable.</span>
          </div>
        )}
      </div>

      {/* Edge POPs Grid */}
      <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.8rem', color: '#aaa', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Global Edge Routing Telemetry
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
        {edgePops.map((pop) => (
          <div
            key={pop.pop}
            style={{
              background: 'rgba(20, 20, 30, 0.7)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '8px',
              padding: '1rem'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <span style={{ fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Globe size={14} style={{ color: '#00ffcc' }} /> {pop.pop}
              </span>
              <span style={{ color: '#22c55e', fontSize: '0.75rem', fontWeight: 600 }}>{pop.status}</span>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              p99 Latency: <strong style={{ color: '#fff' }}>{pop.p99}</strong> • 5xx Rate: <strong style={{ color: '#fff' }}>{pop.errorRate}</strong>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
