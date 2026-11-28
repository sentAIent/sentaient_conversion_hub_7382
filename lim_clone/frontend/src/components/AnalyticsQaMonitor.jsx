import React, { useState, useEffect } from 'react';
import { PY_API_BASE } from '../config/api';

export default function AnalyticsQaMonitor() {
  const [qaData, setQaData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [autoPoll, setAutoPoll] = useState(true);

  const runQaSuite = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${PY_API_BASE}/api/analytics/qa-monitor`);
      const json = await res.json();
      setQaData(json);
    } catch (err) {
      console.error('Failed to run QA monitor:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runQaSuite();
  }, []);

  useEffect(() => {
    if (!autoPoll) return;
    const interval = setInterval(runQaSuite, 15000);
    return () => clearInterval(interval);
  }, [autoPoll]);

  const allPassed = qaData?.overall_status === 'ALL_INVARIANTS_PASSED';
  const checks = qaData?.checks || [];
  const dsr = qaData?.deflated_sharpe_audit || {};
  const tca = qaData?.tca_benchmark_sample || {};

  return (
    <div style={{ padding: '24px', color: '#e2e8f0', background: '#0a0d14', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid #1e293b', paddingBottom: '16px', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '24px' }}>🔬</span>
            <h1 style={{ fontSize: '22px', fontWeight: '700', color: '#f8fafc', margin: 0 }}>
              Continuous Analytics QA & Model Calibration Monitor
            </h1>
            <span style={{
              padding: '4px 10px',
              borderRadius: '12px',
              background: allPassed ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              color: allPassed ? '#10b981' : '#ef4444',
              fontSize: '11px',
              fontWeight: '700',
              border: `1px solid ${allPassed ? '#10b981' : '#ef4444'}44`
            }}>
              {qaData?.overall_status || 'RUNNING_CHECKS'}
            </span>
          </div>
          <p style={{ color: '#94a3b8', fontSize: '13px', margin: '6px 0 0 0' }}>
            Ongoing mathematical invariant assertions, NSS yield calibration RMSE, Deflated Sharpe overfitting checks, and post-trade TCA slippage.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={() => setAutoPoll(!autoPoll)}
            style={{
              background: autoPoll ? 'rgba(16, 185, 129, 0.15)' : '#0f172a',
              color: autoPoll ? '#10b981' : '#94a3b8',
              border: `1px solid ${autoPoll ? '#10b981' : '#334155'}`,
              padding: '8px 12px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            {autoPoll ? '● Auto-Verify (15s)' : '○ Auto-Verify Paused'}
          </button>
          <button
            onClick={runQaSuite}
            style={{
              background: '#2563eb',
              color: '#ffffff',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            {loading ? 'Running...' : '▶ Run All Invariant Assertions'}
          </button>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{ background: '#0f172a', padding: '16px', borderRadius: '10px', border: '1px solid #1e293b' }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>INVARIANTS PASSED</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: allPassed ? '#10b981' : '#ef4444', marginTop: '4px', fontFamily: 'monospace' }}>
            {qaData ? `${qaData.passed_count} / ${qaData.total_checks}` : '—'}
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Latency: {qaData?.execution_time_ms || 0} ms</div>
        </div>

        <div style={{ background: '#0f172a', padding: '16px', borderRadius: '10px', border: '1px solid #1e293b' }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>NSS YIELD CURVE RMSE</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#38bdf8', marginTop: '4px', fontFamily: 'monospace' }}>
            {qaData?.calibration_metrics?.nss_yield_curve_rmse_bps ?? '—'} bps
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Threshold: &lt; 15.0 bps</div>
        </div>

        <div style={{ background: '#0f172a', padding: '16px', borderRadius: '10px', border: '1px solid #1e293b' }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>DEFLATED SHARPE PROB (DSR)</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#a855f7', marginTop: '4px', fontFamily: 'monospace' }}>
            {dsr.deflated_sharpe_prob_pct ?? '—'}%
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Overfit Risk: {dsr.overfitting_risk || '—'}</div>
        </div>

        <div style={{ background: '#0f172a', padding: '16px', borderRadius: '10px', border: '1px solid #1e293b' }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>TCA ARRIVAL SHORTFALL</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#10b981', marginTop: '4px', fontFamily: 'monospace' }}>
            {tca.arrival_shortfall_bps ?? '—'} bps
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Grade: {tca.execution_grade || '—'}</div>
        </div>
      </div>

      {/* Live Assertion Matrix */}
      <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '20px' }}>
        <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#f8fafc', margin: '0 0 16px 0' }}>
          🧪 Live Quantitative Engine Mathematical Assertions
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#1e293b', color: '#94a3b8' }}>
                <th style={{ padding: '10px' }}>Status</th>
                <th style={{ padding: '10px' }}>Quant Engine</th>
                <th style={{ padding: '10px' }}>Mathematical Invariant</th>
                <th style={{ padding: '10px' }}>Observed Telemetry</th>
              </tr>
            </thead>
            <tbody>
              {checks.map((c, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #1e293b' }}>
                  <td style={{ padding: '10px' }}>
                    <span style={{
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: c.passed ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                      color: c.passed ? '#10b981' : '#ef4444',
                      fontWeight: '700',
                      fontSize: '11px'
                    }}>
                      {c.passed ? 'PASS' : 'FAIL'}
                    </span>
                  </td>
                  <td style={{ padding: '10px', fontWeight: '700', color: '#f8fafc' }}>{c.engine}</td>
                  <td style={{ padding: '10px', color: '#cbd5e1', fontFamily: 'monospace' }}>{c.assertion}</td>
                  <td style={{ padding: '10px', color: '#38bdf8', fontFamily: 'monospace' }}>{c.observed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
