import React, { useState, useEffect } from 'react';
import { GO_API_BASE } from '../config/api';
import { useToast } from './ToastProvider';

export default function VerifiedCopyTrading() {
  const { addToast } = useToast();

  const [standard, setStandard] = useState('');
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [capitalUsd, setCapitalUsd] = useState(100000);
  const [riskMultiplier, setRiskMultiplier] = useState(1.0);
  const [mirroringId, setMirroringId] = useState(null);
  const [receipt, setReceipt] = useState(null);

  const fetchLeaders = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${GO_API_BASE}/api/copy-trading/verified-leaders`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setStandard(data?.verification_standard || 'SHA-256 WORM Audit Chain');
      setLeaders(data?.leaders || []);
    } catch (err) {
      addToast(`Failed to load verified leaders: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaders();
  }, []);

  const handleMirror = async (leader) => {
    setMirroringId(leader.leader_id);
    try {
      const res = await fetch(`${GO_API_BASE}/api/copy-trading/mirror`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': 'TRADER',
        },
        body: JSON.stringify({
          leader_id: leader.leader_id,
          follower_capital_usd: Number(capitalUsd),
          risk_multiplier: Number(riskMultiplier),
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || `HTTP ${res.status}`);
      }
      const data = await res.json();
      setReceipt({ ...data, leader_name: leader.name, strategy_name: leader.strategy_name });
      addToast(`Mirrored ${leader.name} ($${Number(data.scaled_allocation_usd).toLocaleString()} Kelly allocation)`, 'success');
    } catch (err) {
      addToast(`Copy-trading mirror failed: ${err.message}`, 'error');
    } finally {
      setMirroringId(null);
    }
  };

  return (
    <div style={{ padding: '20px', color: '#e2e8f0', maxWidth: '1280px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#c084fc' }}>🔐 Verified Copy-Trading &amp; Cryptographic WORM Track Records</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#94a3b8' }}>
            {standard || 'SEC 17a-4 / MiFID II SHA-256 WORM-sealed performance records'} — mirror leaders with proportional Kelly sizing
          </p>
        </div>
        <button
          onClick={fetchLeaders}
          disabled={loading}
          style={{
            padding: '8px 14px',
            borderRadius: '6px',
            border: '1px solid rgba(192,132,252,0.35)',
            background: 'rgba(192,132,252,0.12)',
            color: '#e9d5ff',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '0.82rem',
          }}
        >
          {loading ? 'Verifying...' : '↻ Verify WORM Proofs'}
        </button>
      </div>

      {/* Allocation Controls */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '14px',
          background: '#0f172a',
          border: '1px solid rgba(148,163,184,0.2)',
          borderRadius: '10px',
          padding: '16px',
          marginBottom: '20px',
        }}
      >
        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '6px' }}>
            Follower Capital (USD)
          </label>
          <input
            type="number"
            min="1000"
            step="5000"
            value={capitalUsd}
            onChange={(e) => setCapitalUsd(Number(e.target.value))}
            style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid rgba(148,163,184,0.3)', background: '#020617', color: '#f8fafc' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '6px' }}>
            Risk Multiplier ({riskMultiplier.toFixed(2)}x Kelly)
          </label>
          <input
            type="range"
            min="0.25"
            max="2.0"
            step="0.25"
            value={riskMultiplier}
            onChange={(e) => setRiskMultiplier(Number(e.target.value))}
            style={{ width: '100%', marginTop: '8px' }}
          />
        </div>
      </div>

      {/* WORM Mirror Receipt */}
      {receipt && (
        <div
          style={{
            marginBottom: '20px',
            padding: '14px 16px',
            borderRadius: '8px',
            background: 'rgba(16,185,129,0.12)',
            border: '1px solid rgba(16,185,129,0.4)',
          }}
        >
          <div style={{ fontWeight: 700, color: '#34d399', marginBottom: '4px' }}>
            ✅ WORM Copy-Trading Mirror Active: {receipt.leader_name} ({receipt.strategy_name})
          </div>
          <div style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>
            Scaled Kelly Allocation: <strong>${Number(receipt.scaled_allocation_usd).toLocaleString()}</strong> • Event ID:{' '}
            <code>{receipt.event_id}</code>
          </div>
          <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '4px', wordBreak: 'break-all' }}>
            WORM Proof Hash: <code>{receipt.worm_proof_hash}</code>
          </div>
        </div>
      )}

      {/* Leaders Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '16px' }}>
        {leaders.map((leader) => (
          <div
            key={leader.leader_id}
            style={{
              background: '#0f172a',
              border: '1px solid rgba(148,163,184,0.22)',
              borderRadius: '10px',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                <div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc' }}>{leader.name}</div>
                  <div style={{ fontSize: '0.8rem', color: '#c084fc' }}>{leader.strategy_name}</div>
                </div>
                <span style={{ padding: '3px 8px', borderRadius: '4px', background: 'rgba(16,185,129,0.15)', color: '#34d399', fontSize: '0.74rem', fontWeight: 700 }}>
                  {leader.worm_audit_count} WORM Seals
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginTop: '12px', fontSize: '0.82rem' }}>
                <div style={{ background: '#020617', padding: '8px', borderRadius: '6px' }}>
                  <div style={{ color: '#94a3b8', fontSize: '0.72rem' }}>Sharpe Ratio</div>
                  <div style={{ fontWeight: 700, color: '#38bdf8' }}>{Number(leader.sharpe).toFixed(2)}</div>
                </div>
                <div style={{ background: '#020617', padding: '8px', borderRadius: '6px' }}>
                  <div style={{ color: '#94a3b8', fontSize: '0.72rem' }}>Max Drawdown</div>
                  <div style={{ fontWeight: 700, color: '#f87171' }}>{Number(leader.max_drawdown_pct).toFixed(1)}%</div>
                </div>
                <div style={{ background: '#020617', padding: '8px', borderRadius: '6px' }}>
                  <div style={{ color: '#94a3b8', fontSize: '0.72rem' }}>Win Rate</div>
                  <div style={{ fontWeight: 700, color: '#34d399' }}>{Number(leader.win_rate_pct).toFixed(1)}%</div>
                </div>
                <div style={{ background: '#020617', padding: '8px', borderRadius: '6px' }}>
                  <div style={{ color: '#94a3b8', fontSize: '0.72rem' }}>Kelly Scale</div>
                  <div style={{ fontWeight: 700, color: '#fbbf24' }}>{(Number(leader.kelly_scale) * 100).toFixed(0)}%</div>
                </div>
              </div>

              <div style={{ marginTop: '10px', fontSize: '0.72rem', color: '#94a3b8', wordBreak: 'break-all' }}>
                SHA-256: <code style={{ color: '#cbd5e1' }}>{leader.worm_proof_hash}</code>
              </div>
            </div>

            <button
              onClick={() => handleMirror(leader)}
              disabled={mirroringId === leader.leader_id}
              style={{
                width: '100%',
                padding: '9px 14px',
                borderRadius: '6px',
                border: '1px solid rgba(192,132,252,0.45)',
                background: 'rgba(192,132,252,0.18)',
                color: '#f3e8ff',
                fontWeight: 700,
                cursor: mirroringId === leader.leader_id ? 'wait' : 'pointer',
              }}
            >
              {mirroringId === leader.leader_id
                ? 'Sealing WORM Mirror...'
                : `Mirror Strategy ($${Math.round(capitalUsd * leader.kelly_scale * riskMultiplier).toLocaleString()})`}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
