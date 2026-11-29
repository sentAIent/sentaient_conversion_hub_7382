import React, { useState, useEffect } from 'react';
import { PY_API_BASE } from '../config/api';
import { useToast } from './ToastProvider';

export default function AiPodAllocator() {
  const { addToast } = useToast();
  const [regime, setRegime] = useState('RISK_ON_EXPANSION');
  const [vpinOverride, setVpinOverride] = useState(0.32);
  const [capital, setCapital] = useState(5000000);
  const [data, setData] = useState(null);

  const fetchAllocations = async (reg = regime, vpin = vpinOverride, cap = capital) => {
    try {
      const res = await fetch(`${PY_API_BASE}/api/pods/allocate?regime=${reg}&vpin_override=${vpin}&total_capital_usd=${cap}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error('Failed to fetch pod allocations:', err);
    }
  };

  useEffect(() => {
    fetchAllocations();
  }, [regime, vpinOverride, capital]);

  const pods = data?.pods || [];
  const reasons = data?.explainability_log || [];

  return (
    <div style={{ padding: '24px', color: '#e2e8f0', background: '#0a0d14', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid #1e293b', paddingBottom: '16px', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '24px' }}>🧠</span>
            <h1 style={{ fontSize: '22px', fontWeight: '700', color: '#f8fafc', margin: 0 }}>
              Self-Driving Multi-Strategy Capital Allocator (AI Pod CIO)
            </h1>
            <span style={{ padding: '4px 10px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', fontSize: '11px', fontWeight: '700', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
              EXP APY: {data?.blended_expected_apy_pct ?? '—'}% | SHARPE: {data?.blended_sharpe ?? '—'}
            </span>
          </div>
          <p style={{ color: '#94a3b8', fontSize: '13px', margin: '6px 0 0 0' }}>
            Dynamically rotates capital across 6 institutional alpha pods conditioned on Macro Regime & Order Flow VPIN Toxicity.
          </p>
        </div>

        <button
          onClick={() => addToast(`Deployed $${capital.toLocaleString()} across 6 AI-weighted pods (${regime})`, 'success')}
          style={{ background: '#059669', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
        >
          ⚡ Rebalance Live Capital
        </button>
      </div>

      {/* Controls */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px', background: '#0f172a', padding: '16px', borderRadius: '10px', border: '1px solid #1e293b' }}>
        <div>
          <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>Macro Regime</label>
          <select value={regime} onChange={(e) => setRegime(e.target.value)} style={{ width: '100%', background: '#090d16', color: '#f8fafc', border: '1px solid #334155', padding: '8px', borderRadius: '6px' }}>
            <option value="RISK_ON_EXPANSION">Risk-On Expansion</option>
            <option value="CALIBRATED_EASING">Calibrated Easing</option>
            <option value="HIGH_VOL_CRISIS">High-Vol Crisis</option>
            <option value="INFLATION_SHOCK">Inflation Shock</option>
          </select>
        </div>
        <div>
          <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>Simulated VPIN Toxicity: <strong style={{ color: '#38bdf8' }}>{vpinOverride.toFixed(2)}</strong></label>
          <input type="range" min="0.10" max="0.90" step="0.02" value={vpinOverride} onChange={(e) => setVpinOverride(Number(e.target.value))} style={{ width: '100%' }} />
        </div>
        <div>
          <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>Total Capital ($)</label>
          <input type="number" step="250000" value={capital} onChange={(e) => setCapital(Number(e.target.value) || 1000000)} style={{ width: '100%', background: '#090d16', color: '#f8fafc', border: '1px solid #334155', padding: '8px', borderRadius: '6px', fontFamily: 'monospace' }} />
        </div>
      </div>

      {/* Pods Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        {pods.map((p) => (
          <div key={p.pod_id} style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '13px', fontWeight: '700', color: '#f8fafc' }}>{p.name}</span>
              <span style={{ fontSize: '11px', color: '#38bdf8', fontWeight: '800', fontFamily: 'monospace' }}>{p.weight_pct}%</span>
            </div>
            <div style={{ height: '6px', background: '#1e293b', borderRadius: '3px', overflow: 'hidden', marginBottom: '10px' }}>
              <div style={{ width: `${p.weight_pct}%`, height: '100%', background: 'linear-gradient(90deg, #2563eb, #10b981)' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8' }}>
              <span>${p.allocated_capital_usd.toLocaleString()}</span>
              <span>Sharpe {p.trailing_sharpe} • APY {p.expected_apy_pct}%</span>
            </div>
          </div>
        ))}
      </div>

      {/* Explainability Log */}
      <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '20px' }}>
        <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#f8fafc', margin: '0 0 12px 0' }}>
          🔍 CIO Explainability Log ("Why It Rebalanced")
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {reasons.map((r, i) => (
            <div key={i} style={{ background: '#090d16', padding: '10px 14px', borderRadius: '6px', borderLeft: '3px solid #38bdf8', fontSize: '12px', color: '#cbd5e1' }}>
              {r}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
