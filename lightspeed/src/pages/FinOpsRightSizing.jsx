import React, { useState } from 'react';
import { 
  DollarSign, 
  TrendingDown, 
  Server, 
  Cpu, 
  Zap, 
  ShieldAlert, 
  CheckCircle2, 
  ExternalLink,
  Sliders,
  Sparkles,
  ArrowDownRight
} from 'lucide-react';

export default function FinOpsRightSizing() {
  const [appliedRecommendations, setAppliedRecommendations] = useState([]);
  const [selectedCloud, setSelectedCloud] = useState('all');

  const idleResources = [
    {
      id: 'res-gpu-01',
      name: 'ml-training-node-h100-08',
      provider: 'AWS',
      type: 'p5.48xlarge (8x H100 80GB)',
      utilization: '1.8% GPU, 3.2% CPU',
      idleDuration: '18h 42m',
      currentMonthlyCost: '$29,480',
      projectedSavings: '$28,100 / mo',
      recommendation: 'Downscale to ephemeral spot cluster with automatic idle termination.'
    },
    {
      id: 'res-ec2-02',
      name: 'analytics-aggregator-replica',
      provider: 'AWS',
      type: 'r6i.16xlarge',
      utilization: '4.1% CPU, 12% RAM',
      idleDuration: '6 days',
      currentMonthlyCost: '$3,620',
      projectedSavings: '$2,850 / mo',
      recommendation: 'Right-size to r6i.4xlarge based on 90-day p99 memory telemetry.'
    },
    {
      id: 'res-gcp-03',
      name: 'eval-pipeline-asia-east',
      provider: 'GCP',
      type: 'a2-ultragpu-4g (4x A100)',
      utilization: '0.0% GPU',
      idleDuration: '44 hours',
      currentMonthlyCost: '$14,200',
      projectedSavings: '$14,200 / mo',
      recommendation: 'Terminate zombie training cluster initiated via ClickOps console.'
    }
  ];

  const filtered = selectedCloud === 'all' 
    ? idleResources 
    : idleResources.filter(r => r.provider.toLowerCase() === selectedCloud.toLowerCase());

  const handleApply = (id) => {
    setAppliedRecommendations(prev => [...prev, id]);
  };

  return (
    <div style={{ padding: '1.5rem', color: '#fff', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <DollarSign style={{ color: '#22c55e' }} /> Multi-Cloud FinOps & Idle GPU/VM Right-Sizing
          </h1>
          <p style={{ margin: '0.4rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Autonomous spend anomaly & idle hardware right-sizing (vs. Vantage / CloudZero)
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
          <span style={{ background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.3)', color: '#22c55e', padding: '0.4rem 0.8rem', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 700 }}>
            Total Potential Savings: $45,150 / mo
          </span>
        </div>
      </div>

      {/* Core Benchmark Metric Banner */}
      <div style={{
        background: 'linear-gradient(90deg, rgba(34, 197, 94, 0.12), rgba(234, 179, 8, 0.12))',
        border: '1px solid rgba(34, 197, 94, 0.35)',
        borderRadius: '8px',
        padding: '0.9rem 1.2rem',
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.8rem'
      }}>
        <ShieldAlert style={{ color: '#fde047', flexShrink: 0 }} size={22} />
        <div style={{ fontSize: '0.85rem', color: '#fef08a', lineHeight: 1.4 }}>
          <strong>FinOps & ClickOps Correlation:</strong> 80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes.
          Over 64% of idle zombie cloud spend traces back to the exact same manual ClickOps changes where resources were provisioned outside of GitOps controls.
        </div>
      </div>

      {/* Cloud Selector Pills */}
      <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '1.2rem' }}>
        {['all', 'aws', 'gcp'].map((cloud) => (
          <button
            key={cloud}
            onClick={() => setSelectedCloud(cloud)}
            style={{
              background: selectedCloud === cloud ? '#00ffcc' : 'rgba(255, 255, 255, 0.05)',
              color: selectedCloud === cloud ? '#000' : '#fff',
              border: 'none',
              borderRadius: '6px',
              padding: '0.4rem 0.9rem',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
              textTransform: 'uppercase'
            }}
          >
            {cloud}
          </button>
        ))}
      </div>

      {/* Resource Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {filtered.map((res) => {
          const isApplied = appliedRecommendations.includes(res.id);

          return (
            <div
              key={res.id}
              style={{
                background: 'rgba(20, 20, 30, 0.7)',
                border: isApplied ? '1px solid #22c55e' : '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '12px',
                padding: '1.2rem 1.5rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem'
              }}
            >
              <div style={{ flex: '1 1 500px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.3rem' }}>
                  <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>{res.name}</span>
                  <span style={{ background: 'rgba(255, 255, 255, 0.1)', fontSize: '0.75rem', padding: '0.15rem 0.5rem', borderRadius: '4px', color: '#aaa' }}>
                    {res.provider} • {res.type}
                  </span>
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                  Utilization: <span style={{ color: '#ef4444', fontWeight: 600 }}>{res.utilization}</span> • Idle Duration: <span style={{ color: '#f59e0b' }}>{res.idleDuration}</span>
                </div>
                <div style={{ background: 'rgba(0, 0, 0, 0.3)', borderRadius: '6px', padding: '0.6rem 0.8rem', fontSize: '0.85rem', color: '#e2e8f0' }}>
                  <Sparkles size={14} style={{ color: '#00ffcc', display: 'inline', marginRight: '0.4rem' }} />
                  {res.recommendation}
                </div>
              </div>

              <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'flex-end' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Current Cost: {res.currentMonthlyCost}</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#22c55e' }}>
                    Save {res.projectedSavings}
                  </div>
                </div>

                {isApplied ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#22c55e', fontSize: '0.85rem', fontWeight: 600 }}>
                    <CheckCircle2 size={16} /> Terraform PR Created
                  </span>
                ) : (
                  <button
                    onClick={() => handleApply(res.id)}
                    style={{
                      background: 'rgba(34, 197, 94, 0.2)',
                      border: '1px solid #22c55e',
                      color: '#22c55e',
                      borderRadius: '6px',
                      padding: '0.5rem 1rem',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    1-Click Terraform PR
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
