import React, { useState, useEffect } from 'react';
import { PY_API_BASE, GO_API_BASE } from '../config/api';
import { useToast } from './ToastProvider';

const COV_LABELS = ['US Equities', 'Eq Options', 'Rates/SOFR', 'Crypto Perps'];

export default function PortfolioRiskAggregator() {
  const { addToast } = useToast();
  const [navInput, setNavInput] = useState(2500000);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchRisk = async (nav = navInput) => {
    setLoading(true);
    try {
      const res = await fetch(`${PY_API_BASE}/api/portfolio/risk-aggregate?nav_usd=${nav}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error('Failed to fetch cross-asset portfolio risk:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRisk(navInput);
  }, []);

  const greeks = data?.portfolio_greeks || {};
  const risk = data?.risk_metrics || {};
  const books = data?.books || [];
  const stress = data?.stress_scenarios || [];

  return (
    <div style={{ padding: '24px', color: '#e2e8f0', background: '#0a0d14', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid #1e293b', paddingBottom: '16px', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '24px' }}>⚖️</span>
            <h1 style={{ fontSize: '22px', fontWeight: '700', color: '#f8fafc', margin: 0 }}>
              Cross-Asset Portfolio Risk & Greeks Aggregator
            </h1>
            <span style={{ padding: '4px 10px', borderRadius: '12px', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', fontSize: '11px', fontWeight: '700', border: '1px solid rgba(56, 189, 248, 0.3)' }}>
              MARGIN UTIL: {data?.margin_utilization_pct ?? '—'}%
            </span>
          </div>
          <p style={{ color: '#94a3b8', fontSize: '13px', margin: '6px 0 0 0' }}>
            Unified net Equity Beta, Options Greeks (Δ, Γ, ν, Θ), Rates DV01, Crypto exposure, and 99% 1-day VaR/CVaR.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: '#94a3b8' }}>Fund NAV ($):</span>
          <input
            type="number"
            value={navInput}
            onChange={(e) => setNavInput(Number(e.target.value))}
            style={{ background: '#0f172a', border: '1px solid #334155', color: '#f8fafc', padding: '6px 10px', borderRadius: '6px', width: '130px', fontFamily: 'monospace' }}
          />
          <button
            onClick={() => fetchRisk(navInput)}
            style={{ background: '#2563eb', color: '#ffffff', border: 'none', padding: '8px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
          >
            {loading ? 'Aggregating...' : '🔄 Recalculate Book'}
          </button>
        </div>
      </div>

      {/* Top Cross-Asset Greeks & VaR Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px', marginBottom: '24px' }}>
        <div style={{ background: '#0f172a', padding: '14px', borderRadius: '10px', border: '1px solid #1e293b' }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>PORTFOLIO SPY BETA</div>
          <div style={{ fontSize: '22px', fontWeight: '800', color: '#38bdf8', marginTop: '4px', fontFamily: 'monospace' }}>
            {greeks.spy_beta ?? '—'}
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8' }}>Gross Lev: {data?.gross_leverage ?? '—'}x</div>
        </div>

        <div style={{ background: '#0f172a', padding: '14px', borderRadius: '10px', border: '1px solid #1e293b' }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>NET DELTA ($)</div>
          <div style={{ fontSize: '22px', fontWeight: '800', color: '#10b981', marginTop: '4px', fontFamily: 'monospace' }}>
            ${greeks.net_delta_usd?.toLocaleString() ?? '—'}
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8' }}>Equities + Options + Perps</div>
        </div>

        <div style={{ background: '#0f172a', padding: '14px', borderRadius: '10px', border: '1px solid #1e293b' }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>NET VEGA / THETA</div>
          <div style={{ fontSize: '18px', fontWeight: '800', color: '#c084fc', marginTop: '4px', fontFamily: 'monospace' }}>
            ν ${greeks.net_vega_1vol_usd?.toLocaleString() ?? '—'}
          </div>
          <div style={{ fontSize: '11px', color: '#10b981', fontFamily: 'monospace' }}>Θ +${greeks.net_theta_daily_usd?.toLocaleString() ?? '—'}/day</div>
        </div>

        <div style={{ background: '#0f172a', padding: '14px', borderRadius: '10px', border: '1px solid #1e293b' }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>RATES DV01</div>
          <div style={{ fontSize: '22px', fontWeight: '800', color: '#f59e0b', marginTop: '4px', fontFamily: 'monospace' }}>
            ${greeks.net_rates_dv01_usd ?? '—'}/bp
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8' }}>SOFR Swap Book</div>
        </div>

        <div style={{ background: '#0f172a', padding: '14px', borderRadius: '10px', border: '1px solid #1e293b' }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>99% 1-DAY VAR / CVAR</div>
          <div style={{ fontSize: '20px', fontWeight: '800', color: '#ef4444', marginTop: '4px', fontFamily: 'monospace' }}>
            ${risk.var_99_1day_usd?.toLocaleString() ?? '—'}
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', fontFamily: 'monospace' }}>
            MC VaR: ${risk.monte_carlo_var_99_usd?.toLocaleString() ?? risk.var_99_1day_usd?.toLocaleString() ?? '—'} • CVaR: ${risk.cvar_99_1day_usd?.toLocaleString() ?? '—'}
          </div>
        </div>

        <div style={{ background: '#0f172a', padding: '14px', borderRadius: '10px', border: '1px solid rgba(16,185,129,0.35)' }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>COVARIANCE &amp; KILL-SWITCH BREAKER</div>
          <div style={{ fontSize: '18px', fontWeight: '800', color: '#34d399', marginTop: '4px', fontFamily: 'monospace' }}>
            {data?.kill_switch_circuit_breaker?.armed ? 'ARMED (<5% DD)' : 'STANDBY'}
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8' }}>
            4×4 Shrinkage Σ Matrix Active
          </div>
        </div>
      </div>

      {/* Book Breakdown & Stress Shocks */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '20px', overflowX: 'auto' }}>
          <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#f8fafc', margin: '0 0 14px 0' }}>
            📚 Strategy Book Exposure Breakdown
          </h2>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#1e293b', color: '#94a3b8' }}>
                <th style={{ padding: '8px' }}>Asset Class</th>
                <th style={{ padding: '8px' }}>Book</th>
                <th style={{ padding: '8px' }}>Notional</th>
                <th style={{ padding: '8px' }}>Beta</th>
                <th style={{ padding: '8px' }}>Ann Vol</th>
              </tr>
            </thead>
            <tbody>
              {books.map((b, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #1e293b' }}>
                  <td style={{ padding: '8px', fontWeight: '700', color: '#f8fafc' }}>{b.asset_class}</td>
                  <td style={{ padding: '8px', color: '#38bdf8' }}>{b.book}</td>
                  <td style={{ padding: '8px', fontFamily: 'monospace' }}>${b.notional_usd.toLocaleString()}</td>
                  <td style={{ padding: '8px', fontFamily: 'monospace' }}>{b.beta_spy}</td>
                  <td style={{ padding: '8px', fontFamily: 'monospace', color: '#f59e0b' }}>{b.ann_vol_pct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '20px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#f8fafc', margin: '0 0 14px 0' }}>
            🌪️ Cross-Asset Macro Stress Shocks
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {stress.map((s, i) => (
              <div key={i} style={{ background: '#090d16', border: '1px solid #1e293b', borderRadius: '8px', padding: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                <span style={{ color: '#cbd5e1', fontWeight: '600' }}>{s.scenario}</span>
                <span style={{ fontFamily: 'monospace', fontWeight: '800', color: s.estimated_pnl_usd >= 0 ? '#10b981' : '#ef4444' }}>
                  {s.estimated_pnl_usd >= 0 ? `+$${s.estimated_pnl_usd.toLocaleString()}` : `-$${Math.abs(s.estimated_pnl_usd).toLocaleString()}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4x4 Cross-Asset Shrinkage Covariance Matrix & Kill-Switch Circuit Breaker */}
      <div style={{ marginTop: '24px', background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
          <div>
            <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#f8fafc', margin: 0 }}>
              🧮 4×4 Cross-Asset Shrinkage Covariance Matrix (Σ) &amp; Kill-Switch Breaker
            </h2>
            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '3px' }}>
              Daily/Annualized Ledoit-Wolf shrinkage covariance across books with live OMS circuit breaker
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={async () => {
                try {
                  const res = await fetch(`${GO_API_BASE}/api/autonomous/arm`, { method: 'POST', headers: { 'X-User-Role': 'TRADER' } });
                  const j = await res.json();
                  addToast(j.message || 'Kill-Switch Armed / Routing Active', 'success');
                } catch (e) { addToast(`Arm failed: ${e.message}`, 'error'); }
              }}
              style={{ background: 'rgba(16,185,129,0.16)', color: '#34d399', border: '1px solid #10b981', padding: '7px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
            >
              ⚡ Arm Routing
            </button>
            <button
              onClick={async () => {
                try {
                  const res = await fetch(`${GO_API_BASE}/api/autonomous/kill-switch`, { method: 'POST' });
                  const j = await res.json();
                  addToast(j.message || 'Kill-Switch Tripped', 'error');
                } catch (e) { addToast(`Kill-Switch failed: ${e.message}`, 'error'); }
              }}
              style={{ background: 'rgba(239,68,68,0.18)', color: '#f87171', border: '1px solid #ef4444', padding: '7px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
            >
              🛑 Trip Kill-Switch
            </button>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', fontFamily: 'monospace' }}>
            <thead>
              <tr style={{ background: '#1e293b', color: '#94a3b8' }}>
                <th style={{ padding: '8px', textAlign: 'left' }}>Book \ Book</th>
                {COV_LABELS.map((lbl) => (
                  <th key={lbl} style={{ padding: '8px', textAlign: 'right' }}>{lbl}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(data?.covariance_matrix || []).map((row, rIdx) => (
                <tr key={rIdx} style={{ borderBottom: '1px solid #1e293b' }}>
                  <td style={{ padding: '8px', fontWeight: '700', color: '#e2e8f0' }}>{COV_LABELS[rIdx] || `Book ${rIdx + 1}`}</td>
                  {row.map((val, cIdx) => (
                    <td
                      key={cIdx}
                      style={{
                        padding: '8px',
                        textAlign: 'right',
                        fontWeight: rIdx === cIdx ? '800' : '600',
                        color: val < 0 ? '#34d399' : rIdx === cIdx ? '#fbbf24' : '#38bdf8',
                        background: rIdx === cIdx ? 'rgba(251,191,36,0.08)' : val < 0 ? 'rgba(16,185,129,0.06)' : 'transparent',
                      }}
                    >
                      {Number(val).toFixed(4)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
