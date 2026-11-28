import React, { useState, useEffect } from 'react';
import { PY_API_BASE } from '../config/api';
import { useToast } from './ToastProvider';
import { useTradeTicket } from './TradeTicketProvider';

export default function TriggerMeshBuilder() {
  const { addToast } = useToast();
  const { openTicket } = useTradeTicket();

  const [data, setData] = useState(null);
  const [vpinSim, setVpinSim] = useState(0.74);
  const [gexSim, setGexSim] = useState(-0.85);
  const [newName, setNewName] = useState('');
  const [newSymbol, setNewSymbol] = useState('NVDA');
  const [newThreshold, setNewThreshold] = useState(0.68);
  const [loading, setLoading] = useState(true);

  const evaluateMesh = async (v = vpinSim, g = gexSim) => {
    setLoading(true);
    try {
      const res = await fetch(`${PY_API_BASE}/api/triggers/rules?vpin=${v}&gex_billions=${g}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      addToast(`Trigger mesh error: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    evaluateMesh();
  }, []);

  const toggleRule = async (rule) => {
    try {
      const res = await fetch(`${PY_API_BASE}/api/triggers/rules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rule_id: rule.rule_id, armed: !rule.armed }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await evaluateMesh();
      addToast(`${rule.name} ${!rule.armed ? 'ARMED' : 'DISARMED'}`, 'info');
    } catch (err) {
      addToast(`Toggle failed: ${err.message}`, 'error');
    }
  };

  const createRule = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${PY_API_BASE}/api/triggers/rules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName || `${newSymbol} VPIN Shield`,
          symbol: newSymbol,
          armed: true,
          conditions: [{ metric: 'vpin', op: '>', threshold: Number(newThreshold) }],
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setNewName('');
      await evaluateMesh();
      addToast(`Added & armed trigger rule for ${newSymbol}`, 'success');
    } catch (err) {
      addToast(`Create rule failed: ${err.message}`, 'error');
    }
  };

  return (
    <div style={{ padding: '20px', color: '#e2e8f0', maxWidth: '1280px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#fbbf24' }}>⚡ Event-Driven "If-This-Then-Hedge" Trigger Mesh</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#94a3b8' }}>
            Stateful cross-engine condition evaluator with automated Trade Ticket hedge staging &amp; backtest hit-rates
          </p>
        </div>
        {data && (
          <div style={{ padding: '8px 14px', borderRadius: '6px', background: data.triggered_count > 0 ? 'rgba(239,68,68,0.18)' : 'rgba(16,185,129,0.14)', border: `1px solid ${data.triggered_count > 0 ? '#ef4444' : '#10b981'}`, fontWeight: 700, fontSize: '0.85rem' }}>
            Active Fires: {data.triggered_count} / {(data.rules || []).length}
          </div>
        )}
      </div>

      {/* Telemetry Simulator Sliders */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px', background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', borderRadius: '10px', padding: '14px', marginBottom: '18px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '4px' }}>
            Simulated Live VPIN Toxicity: <strong style={{ color: '#38bdf8' }}>{vpinSim.toFixed(2)}</strong>
          </label>
          <input type="range" min="0.20" max="0.95" step="0.02" value={vpinSim} onChange={(e) => setVpinSim(Number(e.target.value))} style={{ width: '100%' }} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '4px' }}>
            Simulated Dealer GEX ($B): <strong style={{ color: gexSim < 0 ? '#f87171' : '#34d399' }}>{gexSim.toFixed(2)}B</strong>
          </label>
          <input type="range" min="-2.5" max="2.5" step="0.1" value={gexSim} onChange={(e) => setGexSim(Number(e.target.value))} style={{ width: '100%' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
          <button
            onClick={() => evaluateMesh(vpinSim, gexSim)}
            disabled={loading}
            style={{ width: '100%', padding: '9px 14px', borderRadius: '6px', border: 'none', background: '#d97706', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
          >
            {loading ? 'Evaluating...' : '⚡ Evaluate Trigger Mesh'}
          </button>
        </div>
      </div>

      {/* Quick Rule Builder */}
      <form onSubmit={createRule} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '18px', background: '#0b1120', padding: '12px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.18)' }}>
        <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Rule Name (e.g. AAPL Toxic Guard)" style={{ flex: '1 1 200px', padding: '7px 10px', borderRadius: '5px', border: '1px solid #334155', background: '#020617', color: '#f8fafc' }} />
        <input type="text" value={newSymbol} onChange={(e) => setNewSymbol(e.target.value.toUpperCase())} placeholder="Ticker" style={{ width: '90px', padding: '7px 10px', borderRadius: '5px', border: '1px solid #334155', background: '#020617', color: '#f8fafc' }} />
        <input type="number" step="0.01" value={newThreshold} onChange={(e) => setNewThreshold(e.target.value)} placeholder="VPIN >" style={{ width: '100px', padding: '7px 10px', borderRadius: '5px', border: '1px solid #334155', background: '#020617', color: '#f8fafc' }} />
        <button type="submit" style={{ padding: '7px 16px', borderRadius: '5px', border: 'none', background: '#0284c7', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>+ Add Rule</button>
      </form>

      {/* Rules Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px' }}>
        {(data?.rules || []).map((rule) => (
          <div
            key={rule.rule_id}
            style={{
              background: '#0f172a',
              border: `1px solid ${rule.triggered ? '#ef4444' : 'rgba(148,163,184,0.22)'}`,
              borderRadius: '10px',
              padding: '16px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <strong style={{ color: '#f8fafc' }}>{rule.name}</strong>
              <span style={{ padding: '3px 8px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 800, background: rule.triggered ? 'rgba(239,68,68,0.22)' : 'rgba(148,163,184,0.14)', color: rule.triggered ? '#fca5a5' : '#94a3b8' }}>
                {rule.triggered ? '🔥 TRIGGERED' : rule.armed ? 'ARMED' : 'DISARMED'}
              </span>
            </div>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '10px' }}>
              Symbol: <strong style={{ color: '#38bdf8' }}>{rule.symbol}</strong> • Hit Rate: <strong>{rule.backtest_hit_rate_pct}%</strong> • Saved: <strong>{rule.avg_drawdown_saved_bps} bps</strong>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '12px' }}>
              {(rule.condition_breakdown || []).map((c, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 8px', borderRadius: '5px', background: '#020617', fontSize: '0.78rem' }}>
                  <span>{c.metric} {c.op} {c.threshold}</span>
                  <span style={{ color: c.met ? '#34d399' : '#94a3b8', fontWeight: 700 }}>
                    {c.current_value} {c.met ? '✓' : '✕'}
                  </span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => toggleRule(rule)}
                style={{ flex: 1, padding: '7px', borderRadius: '5px', border: '1px solid rgba(148,163,184,0.3)', background: '#1e293b', color: '#f8fafc', fontWeight: 600, fontSize: '0.78rem', cursor: 'pointer' }}
              >
                {rule.armed ? 'Disarm' : 'Arm Rule'}
              </button>
              <button
                onClick={() =>
                  openTicket({
                    symbol: rule.symbol,
                    side: rule.action?.side || 'BUY',
                    orderType: rule.action?.order_type || 'LIMIT',
                    quantity: rule.action?.quantity || 25,
                    sourceEngine: 'TRIGGER_MESH',
                  })
                }
                style={{ flex: 1, padding: '7px', borderRadius: '5px', border: '1px solid rgba(16,185,129,0.4)', background: 'rgba(16,185,129,0.16)', color: '#34d399', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
              >
                Stage Hedge
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
