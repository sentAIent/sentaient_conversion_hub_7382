import React, { useState, useEffect } from 'react';
import { PY_API_BASE } from '../config/api';
import { useToast } from './ToastProvider';
import { useTradeTicket } from './TradeTicketProvider';

export default function GeopoliticalAlphaMap() {
  const { addToast } = useToast();
  const { openTicket } = useTradeTicket();

  const [data, setData] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadChokepoints = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${PY_API_BASE}/api/geopolitics/chokepoints`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
      if (!selectedId && json?.chokepoints?.length) {
        setSelectedId(json.chokepoints[0].id);
      }
    } catch (err) {
      addToast(`Failed to fetch geopolitical chokepoints: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChokepoints();
  }, []);

  const chokepoints = data?.chokepoints || [];
  const activePoint = chokepoints.find((c) => c.id === selectedId) || chokepoints[0] || null;

  const severityColor = (sev) => {
    const s = (sev || '').toUpperCase();
    if (s === 'CRITICAL') return '#ef4444';
    if (s === 'HIGH' || s === 'ELEVATED') return '#f59e0b';
    return '#10b981';
  };

  return (
    <div style={{ padding: '20px', color: '#e2e8f0', maxWidth: '1320px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#f59e0b' }}>🌍 Global Supply-Chain &amp; Geopolitical Chokepoint Alpha Map</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#94a3b8' }}>
            Real-time maritime &amp; semiconductor supply-chain disruption telemetry with 1-click tradeable hedge staging
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {data && (
            <div style={{ padding: '8px 14px', borderRadius: '6px', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.35)', fontSize: '0.85rem' }}>
              Global Supply Stress Index:{' '}
              <strong style={{ color: '#fbbf24' }}>{Number(data.global_supply_stress_index || 0).toFixed(1)} / 100</strong>
            </div>
          )}
          <button
            onClick={loadChokepoints}
            disabled={loading}
            style={{
              padding: '8px 14px',
              borderRadius: '6px',
              border: '1px solid rgba(148,163,184,0.35)',
              background: '#1e293b',
              color: '#f8fafc',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.82rem',
            }}
          >
            {loading ? 'Refreshing...' : '↻ Refresh Telemetry'}
          </button>
        </div>
      </div>

      {/* Interactive SVG World Chokepoint Map */}
      <div style={{ background: '#070d19', border: '1px solid rgba(148,163,184,0.22)', borderRadius: '10px', padding: '14px', marginBottom: '20px' }}>
        <svg viewBox="0 0 1000 460" style={{ width: '100%', height: 'auto', display: 'block', background: '#040914', borderRadius: '6px' }}>
          {/* Subtle Latitude/Longitude Grid */}
          {[100, 200, 300, 400, 500, 600, 700, 800, 900].map((x) => (
            <line key={`vx-${x}`} x1={x} y1={0} x2={x} y2={460} stroke="rgba(56,189,248,0.08)" strokeWidth="1" />
          ))}
          {[92, 184, 276, 368].map((y) => (
            <line key={`hy-${y}`} x1={0} y1={y} x2={1000} y2={y} stroke="rgba(56,189,248,0.08)" strokeWidth="1" />
          ))}

          {/* Stylized Continental Silhouettes */}
          <path d="M90,85 L260,75 L295,155 L220,210 L145,195 L95,140 Z" fill="#111c33" stroke="#1e293b" strokeWidth="1.5" />
          <path d="M235,235 L315,245 L340,330 L285,420 L240,385 L225,295 Z" fill="#111c33" stroke="#1e293b" strokeWidth="1.5" />
          <path d="M430,75 L560,65 L595,145 L495,170 L435,140 Z" fill="#111c33" stroke="#1e293b" strokeWidth="1.5" />
          <path d="M450,185 L565,180 L595,295 L525,385 L465,335 L435,240 Z" fill="#111c33" stroke="#1e293b" strokeWidth="1.5" />
          <path d="M585,80 L860,70 L895,195 L790,255 L650,235 L590,165 Z" fill="#111c33" stroke="#1e293b" strokeWidth="1.5" />
          <path d="M775,305 L885,300 L905,385 L815,405 L765,365 Z" fill="#111c33" stroke="#1e293b" strokeWidth="1.5" />

          {/* Chokepoint Nodes */}
          {chokepoints.map((cp) => {
            const cx = ((cp.coords?.x_pct ?? 50) / 100) * 1000;
            const cy = ((cp.coords?.y_pct ?? 50) / 100) * 460;
            const color = severityColor(cp.severity);
            const isSelected = activePoint?.id === cp.id;
            return (
              <g key={cp.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedId(cp.id)}>
                <circle cx={cx} cy={cy} r={isSelected ? 22 : 16} fill={color} opacity={0.18} />
                <circle
                  cx={cx}
                  cy={cy}
                  r={isSelected ? 10 : 7}
                  fill={color}
                  stroke={isSelected ? '#ffffff' : '#0f172a'}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                />
                <text x={cx + 14} y={cy + 4} fill="#e2e8f0" fontSize="12" fontWeight="600">
                  {cp.name} ({cp.disruption_score})
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Details + Chokepoint Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        {chokepoints.map((cp) => {
          const color = severityColor(cp.severity);
          const isSelected = activePoint?.id === cp.id;
          return (
            <div
              key={cp.id}
              onClick={() => setSelectedId(cp.id)}
              style={{
                background: isSelected ? 'rgba(30,41,59,0.95)' : '#0f172a',
                border: `1px solid ${isSelected ? color : 'rgba(148,163,184,0.2)'}`,
                borderRadius: '10px',
                padding: '16px',
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <strong style={{ fontSize: '1.02rem', color: '#f8fafc' }}>{cp.name}</strong>
                <span style={{ padding: '3px 8px', borderRadius: '4px', background: `${color}22`, color, fontSize: '0.75rem', fontWeight: 700 }}>
                  {cp.severity} • {cp.disruption_score}/100
                </span>
              </div>
              <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginBottom: '8px' }}>
                {cp.region} • Global Flow: <strong style={{ color: '#e2e8f0' }}>{cp.global_flow_share}</strong>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
                {(cp.impacted_tickers || []).map((t) => (
                  <span key={t} style={{ padding: '2px 7px', borderRadius: '4px', background: 'rgba(56,189,248,0.12)', color: '#7dd3fc', fontSize: '0.75rem', fontWeight: 600 }}>
                    {t}
                  </span>
                ))}
              </div>
              {cp.trade_idea && (
                <div style={{ borderTop: '1px solid rgba(148,163,184,0.15)', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                  <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                    <strong>{cp.trade_idea.side} {cp.trade_idea.symbol}:</strong> {cp.trade_idea.rationale}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openTicket({
                        symbol: cp.trade_idea.symbol,
                        side: cp.trade_idea.side,
                        orderType: 'LIMIT',
                        quantity: 50,
                        sourceEngine: 'GEOPOLITICAL_ALPHA_MAP',
                      });
                    }}
                    style={{
                      flexShrink: 0,
                      padding: '6px 12px',
                      borderRadius: '5px',
                      border: '1px solid rgba(16,185,129,0.4)',
                      background: 'rgba(16,185,129,0.16)',
                      color: '#10b981',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                    }}
                  >
                    Stage Hedge
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
