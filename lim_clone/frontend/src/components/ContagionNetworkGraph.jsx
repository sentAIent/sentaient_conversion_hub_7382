import React, { useState, useEffect } from 'react';
import { PY_API_BASE } from '../config/api';
import { useToast } from './ToastProvider';

export default function ContagionNetworkGraph({ linkedSymbol }) {
  const { addToast } = useToast();
  const [shockNode, setShockNode] = useState(linkedSymbol || 'US10Y');
  const [shockPct, setShockPct] = useState(8.0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const runSimulation = async (node = shockNode, pct = shockPct) => {
    setLoading(true);
    try {
      const res = await fetch(
        `${PY_API_BASE}/api/network/contagion?shock_node=${encodeURIComponent(node)}&shock_pct=${encodeURIComponent(pct)}`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
    } catch (err) {
      addToast(`Contagion simulation failed: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSimulation(shockNode, shockPct);
  }, []);

  const nodeMap = {};
  (data?.nodes || []).forEach((n) => {
    nodeMap[n.id] = n;
  });

  const impactColor = (imp) => {
    if (imp > 1.5) return '#34d399';
    if (imp < -1.5) return '#f87171';
    return '#38bdf8';
  };

  return (
    <div style={{ padding: '20px', color: '#e2e8f0', maxWidth: '1320px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#38bdf8' }}>🕸️ Systemic Contagion &amp; Shock-Propagation Network</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#94a3b8' }}>
            Click any asset node in the MST topology to simulate 1st- &amp; 2nd-order cross-asset contagion ripples
          </p>
        </div>
        {data && (
          <div style={{ padding: '8px 14px', borderRadius: '6px', background: data.portfolio_impact_pct < 0 ? 'rgba(239,68,68,0.16)' : 'rgba(16,185,129,0.16)', border: `1px solid ${data.portfolio_impact_pct < 0 ? '#ef4444' : '#10b981'}`, fontWeight: 700, fontSize: '0.85rem' }}>
            Net Portfolio Shock: {data.portfolio_impact_pct >= 0 ? '+' : ''}{data.portfolio_impact_pct}%
          </div>
        )}
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'center', background: '#0f172a', padding: '12px 16px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.2)', marginBottom: '16px' }}>
        <label style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
          Origin Shock ({shockPct >= 0 ? '+' : ''}{shockPct}%):
          <input
            type="range"
            min="-20"
            max="20"
            step="1"
            value={shockPct}
            onChange={(e) => {
              const v = Number(e.target.value);
              setShockPct(v);
              runSimulation(shockNode, v);
            }}
            style={{ marginLeft: '10px', verticalAlign: 'middle' }}
          />
        </label>
        <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
          Active Origin: <strong style={{ color: '#fbbf24' }}>{data?.shock_origin || shockNode}</strong>
        </span>
      </div>

      {/* Interactive SVG Topology */}
      <div style={{ background: '#040914', border: '1px solid rgba(148,163,184,0.22)', borderRadius: '10px', padding: '12px', marginBottom: '16px' }}>
        <svg viewBox="0 0 920 460" style={{ width: '100%', height: 'auto', display: 'block' }}>
          {(data?.edges || []).map((e, i) => {
            const s = nodeMap[e.source];
            const t = nodeMap[e.target];
            if (!s || !t) return null;
            const pos = e.corr >= 0;
            return (
              <g key={i}>
                <line
                  x1={s.x}
                  y1={s.y}
                  x2={t.x}
                  y2={t.y}
                  stroke={pos ? 'rgba(56,189,248,0.35)' : 'rgba(248,113,113,0.35)'}
                  strokeWidth={e.mst ? 2.5 : 1.2}
                  strokeDasharray={e.mst ? undefined : '4 4'}
                />
                <text x={(s.x + t.x) / 2} y={(s.y + t.y) / 2 - 4} fill="#64748b" fontSize="10" textAnchor="middle">
                  {e.corr.toFixed(2)}
                </text>
              </g>
            );
          })}

          {(data?.nodes || []).map((n) => {
            const isOrigin = n.id === data.shock_origin;
            const col = isOrigin ? '#fbbf24' : impactColor(n.shock_impact_pct);
            return (
              <g
                key={n.id}
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  setShockNode(n.id);
                  runSimulation(n.id, shockPct);
                }}
              >
                <circle cx={n.x} cy={n.y} r={isOrigin ? 30 : 22} fill={col} opacity={0.18} />
                <circle cx={n.x} cy={n.y} r={isOrigin ? 20 : 15} fill="#0f172a" stroke={col} strokeWidth={isOrigin ? 3 : 2} />
                <text x={n.x} y={n.y + 4} fill="#f8fafc" fontSize="11" fontWeight="700" textAnchor="middle">
                  {n.id}
                </text>
                <text x={n.x} y={n.y + 30} fill={col} fontSize="11" fontWeight="700" textAnchor="middle">
                  {n.shock_impact_pct >= 0 ? '+' : ''}{n.shock_impact_pct}%
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Top Affected Nodes */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
        {(data?.top_affected || []).map((n) => (
          <div key={n.id} style={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', borderRadius: '8px', padding: '10px' }}>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{n.cluster} (Hop {n.hop})</div>
            <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc' }}>{n.id}</div>
            <div style={{ fontSize: '0.9rem', fontWeight: 800, color: impactColor(n.shock_impact_pct) }}>
              {n.shock_impact_pct >= 0 ? '+' : ''}{n.shock_impact_pct}%
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
