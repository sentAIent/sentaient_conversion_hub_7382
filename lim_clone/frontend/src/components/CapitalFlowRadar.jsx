import React, { useState, useEffect } from 'react';
import { PY_API_BASE } from '../config/api';
import { useToast } from './ToastProvider';

export default function CapitalFlowRadar() {
  const { addToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadFlows = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${PY_API_BASE}/api/flows/institutional`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
    } catch (err) {
      addToast(`Failed to load institutional flows: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFlows();
  }, []);

  return (
    <div style={{ padding: '20px', color: '#e2e8f0', maxWidth: '1320px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#34d399' }}>🌊 Institutional Capital Flow Radar</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#94a3b8' }}>
            Spot ETF Creations/Redemptions, Stablecoin Mint/Burn Liquidity Pulse &amp; Whale Custody Accumulation
          </p>
        </div>
        {data && (
          <div style={{ padding: '8px 14px', borderRadius: '6px', background: 'rgba(16,185,129,0.14)', border: '1px solid rgba(16,185,129,0.4)', fontWeight: 700, fontSize: '0.85rem' }}>
            Liquidity Pulse: <strong style={{ color: '#34d399' }}>{data.liquidity_pulse_score}/100</strong> ({data.liquidity_regime})
          </div>
        )}
      </div>

      {data && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
          {/* Spot ETF Flows */}
          <div style={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', borderRadius: '10px', padding: '16px' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1rem', color: '#38bdf8' }}>
              📊 Spot ETF Net Flows (1D: ${data.total_etf_net_1d_m}M)
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {data.etf_flows.map((e) => (
                <div key={e.ticker} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderRadius: '6px', background: '#020617', fontSize: '0.82rem' }}>
                  <div>
                    <strong style={{ color: '#f8fafc' }}>{e.ticker}</strong>{' '}
                    <span style={{ color: '#94a3b8' }}>({e.issuer} • {e.asset})</span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, color: e.net_flow_1d_m >= 0 ? '#34d399' : '#f87171' }}>
                      {e.net_flow_1d_m >= 0 ? '+' : ''}${e.net_flow_1d_m}M (1D)
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>5D: ${e.net_flow_5d_m}M • AUM ${e.aum_b}B</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Stablecoin Liquidity Pulse */}
          <div style={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', borderRadius: '10px', padding: '16px' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1rem', color: '#fbbf24' }}>
              💵 Stablecoin Mint / Burn Velocity (7D: +${data.total_stablecoin_7d_m}M)
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {data.stablecoin_pulse.map((s) => (
                <div key={s.symbol} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderRadius: '6px', background: '#020617', fontSize: '0.82rem' }}>
                  <div>
                    <strong style={{ color: '#f8fafc' }}>{s.symbol}</strong>{' '}
                    <span style={{ color: '#94a3b8' }}>Supply ${s.supply_b}B</span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, color: s.mint_burn_24h_m >= 0 ? '#34d399' : '#f87171' }}>
                      {s.mint_burn_24h_m >= 0 ? '+' : ''}${s.mint_burn_24h_m}M (24h)
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{s.regime}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Whale Custody Flows */}
          <div style={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', borderRadius: '10px', padding: '16px' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1rem', color: '#c084fc' }}>
              🐋 Exchange Whale Inflow / Outflow Pressure
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {data.whale_wallets.map((w, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderRadius: '6px', background: '#020617', fontSize: '0.82rem' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#f8fafc' }}>{w.cluster}</div>
                    <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{w.asset} • {w.signal}</div>
                  </div>
                  <div style={{ fontWeight: 700, color: w.net_exchange_flow_usd_m < 0 ? '#34d399' : '#f87171' }}>
                    {w.net_exchange_flow_usd_m >= 0 ? '+' : ''}${w.net_exchange_flow_usd_m}M
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
