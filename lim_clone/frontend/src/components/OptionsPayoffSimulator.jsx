import React, { useState, useEffect } from 'react';
import { PY_API_BASE } from '../config/api';
import { useTradeTicket } from './TradeTicketProvider';

export default function OptionsPayoffSimulator() {
  const { openTicket } = useTradeTicket();
  const [strategy, setStrategy] = useState('IRON_CONDOR');
  const [spot, setSpot] = useState(140);
  const [dteDays, setDteDays] = useState(14);
  const [ivShift, setIvShift] = useState(-25);
  const [contracts, setContracts] = useState(10);
  const [data, setData] = useState(null);

  const runSim = async () => {
    try {
      const res = await fetch(`${PY_API_BASE}/api/options/payoff-sim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ strategy, spot, base_iv_pct: 65, dte_days: dteDays, iv_shift_pct: ivShift, contracts }),
      });
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error('Payoff sim error:', err);
    }
  };

  useEffect(() => {
    runSim();
  }, [strategy, spot, dteDays, ivShift, contracts]);

  const curve = data?.payoff_curve || [];
  const maxAbs = Math.max(100, ...curve.map((c) => Math.max(Math.abs(c.simulated_pnl_usd), Math.abs(c.expiration_pnl_usd))));

  // Build SVG polyline points
  const width = 720;
  const height = 220;
  const toXY = (idx, val) => {
    const x = (idx / Math.max(1, curve.length - 1)) * (width - 40) + 20;
    const y = height / 2 - (val / maxAbs) * (height / 2 - 20);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  };
  const simPoints = curve.map((c, i) => toXY(i, c.simulated_pnl_usd)).join(' ');
  const expPoints = curve.map((c, i) => toXY(i, c.expiration_pnl_usd)).join(' ');

  return (
    <div style={{ padding: '24px', color: '#e2e8f0', background: '#0a0d14', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid #1e293b', paddingBottom: '16px', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: '700', color: '#f8fafc', margin: 0 }}>
            🎯 Interactive Options Payoff & IV-Crush Flight Simulator
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '13px', margin: '6px 0 0 0' }}>
            Drag Spot, Days to Expiration (Theta), and IV Crush sliders to watch Black-Scholes P&amp;L and Probability of Profit morph live.
          </p>
        </div>

        <button
          onClick={() => openTicket({ symbol: 'NVDA', side: 'BUY', orderType: 'LIMIT', quantity: contracts, limitPrice: spot, sourceEngine: `OPTIONS_SIM_${strategy}` })}
          style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
        >
          🎫 Stage Structure in OMS
        </button>
      </div>

      {/* Interactive Sliders */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', background: '#0f172a', padding: '16px', borderRadius: '10px', border: '1px solid #1e293b', marginBottom: '20px' }}>
        <div>
          <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>Strategy</label>
          <select value={strategy} onChange={(e) => setStrategy(e.target.value)} style={{ width: '100%', background: '#090d16', color: '#f8fafc', border: '1px solid #334155', padding: '8px', borderRadius: '6px' }}>
            <option value="IRON_CONDOR">Iron Condor</option>
            <option value="LONG_STRADDLE">Long Straddle</option>
            <option value="SHORT_STRANGLE">Short Strangle</option>
            <option value="BULL_CALL_SPREAD">Bull Call Spread</option>
          </select>
        </div>
        <div>
          <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>Days to Expiration (DTE): <strong style={{ color: '#38bdf8' }}>{dteDays}d</strong></label>
          <input type="range" min="0" max="45" value={dteDays} onChange={(e) => setDteDays(Number(e.target.value))} style={{ width: '100%' }} />
        </div>
        <div>
          <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>IV Crush / Expansion: <strong style={{ color: ivShift < 0 ? '#10b981' : '#f59e0b' }}>{ivShift > 0 ? `+${ivShift}%` : `${ivShift}%`}</strong></label>
          <input type="range" min="-45" max="45" value={ivShift} onChange={(e) => setIvShift(Number(e.target.value))} style={{ width: '100%' }} />
        </div>
        <div>
          <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>Contracts: <strong style={{ color: '#f8fafc' }}>{contracts}x</strong></label>
          <input type="range" min="1" max="50" value={contracts} onChange={(e) => setContracts(Number(e.target.value))} style={{ width: '100%' }} />
        </div>
      </div>

      {/* KPI Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px', marginBottom: '20px' }}>
        <div style={{ background: '#0f172a', padding: '14px', borderRadius: '8px', border: '1px solid #1e293b' }}>
          <div style={{ fontSize: '11px', color: '#64748b' }}>PROB. OF PROFIT</div>
          <div style={{ fontSize: '22px', fontWeight: '800', color: '#38bdf8', fontFamily: 'monospace' }}>{data?.probability_of_profit_pct ?? '—'}%</div>
        </div>
        <div style={{ background: '#0f172a', padding: '14px', borderRadius: '8px', border: '1px solid #1e293b' }}>
          <div style={{ fontSize: '11px', color: '#64748b' }}>MAX SIM PROFIT</div>
          <div style={{ fontSize: '22px', fontWeight: '800', color: '#10b981', fontFamily: 'monospace' }}>+${data?.max_simulated_profit_usd?.toLocaleString() ?? '—'}</div>
        </div>
        <div style={{ background: '#0f172a', padding: '14px', borderRadius: '8px', border: '1px solid #1e293b' }}>
          <div style={{ fontSize: '11px', color: '#64748b' }}>MAX SIM LOSS</div>
          <div style={{ fontSize: '22px', fontWeight: '800', color: '#ef4444', fontFamily: 'monospace' }}>${data?.max_simulated_loss_usd?.toLocaleString() ?? '—'}</div>
        </div>
        <div style={{ background: '#0f172a', padding: '14px', borderRadius: '8px', border: '1px solid #1e293b' }}>
          <div style={{ fontSize: '11px', color: '#64748b' }}>SIMULATED IV</div>
          <div style={{ fontSize: '22px', fontWeight: '800', color: '#c084fc', fontFamily: 'monospace' }}>{data?.simulated_iv_pct ?? '—'}%</div>
        </div>
      </div>

      {/* Interactive SVG Payoff Chart */}
      <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '12px' }}>
          <span style={{ fontWeight: '700' }}>Payoff Diagram (-25% to +25% Spot Move)</span>
          <div style={{ display: 'flex', gap: '16px' }}>
            <span style={{ color: '#38bdf8' }}>━ Live T+{dteDays}d Curve</span>
            <span style={{ color: '#10b981' }}>┄ At Expiration</span>
          </div>
        </div>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: '240px', background: '#090d16', borderRadius: '8px' }}>
          <line x1="20" y1={height / 2} x2={width - 20} y2={height / 2} stroke="#334155" strokeDasharray="4 4" />
          {expPoints && <polyline fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="5 4" points={expPoints} />}
          {simPoints && <polyline fill="none" stroke="#38bdf8" strokeWidth="3" points={simPoints} />}
        </svg>
      </div>
    </div>
  );
}
