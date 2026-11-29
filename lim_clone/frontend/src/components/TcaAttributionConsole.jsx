import React, { useState, useEffect } from 'react';
import { PY_API_BASE } from '../config/api';
import { useToast } from './ToastProvider';

export default function TcaAttributionConsole({ linkedSymbol }) {
  const { addToast } = useToast();
  const [symbol, setSymbol] = useState(linkedSymbol || 'NVDA');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadTca = async (sym = symbol) => {
    setLoading(true);
    try {
      const res = await fetch(`${PY_API_BASE}/api/tca/attribution?symbol=${encodeURIComponent(sym)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
    } catch (err) {
      addToast(`TCA attribution failed: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const s = linkedSymbol || symbol;
    setSymbol(s);
    loadTca(s);
  }, [linkedSymbol]);

  return (
    <div style={{ padding: '20px', color: '#e2e8f0', maxWidth: '1320px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#10b981' }}>🔬 Post-Trade Implementation Shortfall &amp; Venue Scorecard</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#94a3b8' }}>
            Basis-point slippage attribution (Delay, Spread, Market Impact, Venue Fee) vs. Arrival &amp; VWAP benchmarks
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {['NVDA', 'AAPL', 'SPY', 'TSLA'].map((s) => (
            <button
              key={s}
              onClick={() => {
                setSymbol(s);
                loadTca(s);
              }}
              style={{
                padding: '6px 12px',
                borderRadius: '5px',
                border: `1px solid ${symbol === s ? '#10b981' : 'rgba(148,163,184,0.25)'}`,
                background: symbol === s ? 'rgba(16,185,129,0.2)' : '#0f172a',
                color: '#f8fafc',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {data && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '12px', marginBottom: '18px' }}>
            {[
              { label: 'Avg Total Shortfall', val: `${data.summary.avg_total_is_bps} bps`, color: '#fbbf24' },
              { label: 'Delay Cost', val: `${data.summary.avg_delay_bps} bps`, color: '#38bdf8' },
              { label: 'Spread Cost', val: `${data.summary.avg_spread_bps} bps`, color: '#c084fc' },
              { label: 'Market Impact', val: `${data.summary.avg_impact_bps} bps`, color: '#f87171' },
              { label: 'Vs. VWAP Slippage', val: `${data.summary.avg_vs_vwap_bps} bps`, color: '#34d399' },
            ].map((k) => (
              <div key={k.label} style={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', borderRadius: '8px', padding: '12px' }}>
                <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>{k.label}</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: k.color, marginTop: '4px' }}>{k.val}</div>
              </div>
            ))}
          </div>

          {/* Fills Table */}
          <div style={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', borderRadius: '10px', padding: '14px', marginBottom: '18px', overflowX: 'auto' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '0.98rem' }}>Execution Fills Attribution ({data.symbol})</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', color: '#94a3b8', borderBottom: '1px solid #1e293b' }}>
                  <th style={{ padding: '8px' }}>Order ID</th>
                  <th>Algo</th>
                  <th>Venue</th>
                  <th>Side/Qty</th>
                  <th>Arrival</th>
                  <th>Fill</th>
                  <th>Delay</th>
                  <th>Spread</th>
                  <th>Impact</th>
                  <th>Total IS</th>
                </tr>
              </thead>
              <tbody>
                {data.fills.map((f) => (
                  <tr key={f.order_id} style={{ borderBottom: '1px solid rgba(30,41,59,0.6)' }}>
                    <td style={{ padding: '8px', fontWeight: 700 }}>{f.order_id}</td>
                    <td>{f.algo}</td>
                    <td style={{ color: '#38bdf8', fontWeight: 600 }}>{f.venue}</td>
                    <td style={{ color: f.side === 'BUY' ? '#34d399' : '#f87171' }}>{f.side} {f.qty}</td>
                    <td>${f.arrival_px}</td>
                    <td>${f.fill_px}</td>
                    <td>{f.delay_cost_bps} bps</td>
                    <td>{f.spread_cost_bps} bps</td>
                    <td>{f.market_impact_bps} bps</td>
                    <td style={{ fontWeight: 700, color: '#fbbf24' }}>{f.total_is_bps} bps</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Venue Scorecard */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
            {data.venue_scorecard.map((v) => (
              <div key={v.venue} style={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', borderRadius: '8px', padding: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <strong style={{ color: '#38bdf8' }}>{v.venue}</strong>
                  <span style={{ padding: '2px 7px', borderRadius: '4px', background: 'rgba(16,185,129,0.16)', color: '#34d399', fontSize: '0.75rem', fontWeight: 800 }}>
                    Score {v.score}
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>Fill Rate: {v.fill_rate_pct}% • Latency: {v.avg_latency_ms}ms</div>
                <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Eff. Spread: {v.effective_spread_bps} bps • Toxicity: {v.adverse_selection_bps} bps</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
