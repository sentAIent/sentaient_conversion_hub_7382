import React, { useState, useEffect } from 'react';
import { PY_API_BASE } from '../config/api';

export default function AnalyticsQaMonitor() {
  const [qaData, setQaData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [autoPoll, setAutoPoll] = useState(true);
  const [dsrInput, setDsrInput] = useState({ observed_sharpe: 2.15, num_trials: 12, n_obs: 252 });
  const [dsrResult, setDsrResult] = useState(null);
  const [tcaInput, setTcaInput] = useState({ side: 'BUY', arrival_px: 140.0, fill_px: 140.09, vwap_px: 140.05, shares: 500 });
  const [tcaResult, setTcaResult] = useState(null);

  const runDsrLab = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${PY_API_BASE}/api/analytics/dsr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dsrInput),
      });
      setDsrResult(await res.json());
    } catch (err) {
      console.error('DSR calc error:', err);
    }
  };

  const runTcaLab = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${PY_API_BASE}/api/analytics/tca`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tcaInput),
      });
      setTcaResult(await res.json());
    } catch (err) {
      console.error('TCA calc error:', err);
    }
  };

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

      {/* Interactive DSR & TCA Calculators */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px', marginTop: '24px' }}>
        <form onSubmit={runDsrLab} style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '18px' }}>
          <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#c084fc' }}>🧪 Interactive Deflated Sharpe Ratio (DSR) Lab</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '12px' }}>
            <label style={{ fontSize: '11px', color: '#94a3b8' }}>
              Observed Sharpe
              <input type="number" step="0.05" value={dsrInput.observed_sharpe} onChange={(e) => setDsrInput({ ...dsrInput, observed_sharpe: Number(e.target.value) })} style={{ width: '100%', padding: '6px', background: '#020617', border: '1px solid #334155', color: '#fff', borderRadius: '5px', marginTop: '4px' }} />
            </label>
            <label style={{ fontSize: '11px', color: '#94a3b8' }}>
              Trials (N)
              <input type="number" min="1" value={dsrInput.num_trials} onChange={(e) => setDsrInput({ ...dsrInput, num_trials: Number(e.target.value) })} style={{ width: '100%', padding: '6px', background: '#020617', border: '1px solid #334155', color: '#fff', borderRadius: '5px', marginTop: '4px' }} />
            </label>
            <label style={{ fontSize: '11px', color: '#94a3b8' }}>
              Obs (Days)
              <input type="number" min="20" value={dsrInput.n_obs} onChange={(e) => setDsrInput({ ...dsrInput, n_obs: Number(e.target.value) })} style={{ width: '100%', padding: '6px', background: '#020617', border: '1px solid #334155', color: '#fff', borderRadius: '5px', marginTop: '4px' }} />
            </label>
          </div>
          <button type="submit" style={{ background: '#7e22ce', color: '#fff', border: 'none', padding: '7px 14px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
            Compute DSR Probability
          </button>
          {dsrResult && (
            <div style={{ marginTop: '10px', padding: '10px', background: '#020617', borderRadius: '6px', fontSize: '12px', color: '#e9d5ff' }}>
              DSR Prob: <strong>{dsrResult.deflated_sharpe_prob_pct}%</strong> • Risk: <strong>{dsrResult.overfitting_risk}</strong>
            </div>
          )}
        </form>

        <form onSubmit={runTcaLab} style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '18px' }}>
          <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#10b981' }}>⚡ Interactive Post-Trade TCA Slippage Lab</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '12px' }}>
            <label style={{ fontSize: '11px', color: '#94a3b8' }}>
              Side
              <select value={tcaInput.side} onChange={(e) => setTcaInput({ ...tcaInput, side: e.target.value })} style={{ width: '100%', padding: '6px', background: '#020617', border: '1px solid #334155', color: '#fff', borderRadius: '5px', marginTop: '4px' }}>
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
              </select>
            </label>
            <label style={{ fontSize: '11px', color: '#94a3b8' }}>
              Arrival $
              <input type="number" step="0.01" value={tcaInput.arrival_px} onChange={(e) => setTcaInput({ ...tcaInput, arrival_px: Number(e.target.value) })} style={{ width: '100%', padding: '6px', background: '#020617', border: '1px solid #334155', color: '#fff', borderRadius: '5px', marginTop: '4px' }} />
            </label>
            <label style={{ fontSize: '11px', color: '#94a3b8' }}>
              Fill $
              <input type="number" step="0.01" value={tcaInput.fill_px} onChange={(e) => setTcaInput({ ...tcaInput, fill_px: Number(e.target.value) })} style={{ width: '100%', padding: '6px', background: '#020617', border: '1px solid #334155', color: '#fff', borderRadius: '5px', marginTop: '4px' }} />
            </label>
            <label style={{ fontSize: '11px', color: '#94a3b8' }}>
              VWAP $
              <input type="number" step="0.01" value={tcaInput.vwap_px} onChange={(e) => setTcaInput({ ...tcaInput, vwap_px: Number(e.target.value) })} style={{ width: '100%', padding: '6px', background: '#020617', border: '1px solid #334155', color: '#fff', borderRadius: '5px', marginTop: '4px' }} />
            </label>
          </div>
          <button type="submit" style={{ background: '#059669', color: '#fff', border: 'none', padding: '7px 14px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
            Evaluate Implementation Shortfall
          </button>
          {tcaResult && (
            <div style={{ marginTop: '10px', padding: '10px', background: '#020617', borderRadius: '6px', fontSize: '12px', color: '#a7f3d0' }}>
              Arrival Shortfall: <strong>{tcaResult.arrival_shortfall_bps} bps</strong> • Vs VWAP: <strong>{tcaResult.vwap_slippage_bps} bps</strong> • Grade: <strong>{tcaResult.execution_grade}</strong>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
