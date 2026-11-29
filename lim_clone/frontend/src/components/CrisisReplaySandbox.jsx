import React, { useState, useEffect } from 'react';
import { PY_API_BASE } from '../config/api';
import { useToast } from './ToastProvider';

export default function CrisisReplaySandbox() {
  const { addToast } = useToast();
  const [scenario, setScenario] = useState('2020_COVID');
  const [data, setData] = useState(null);
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [simCash, setSimCash] = useState(100000);
  const [simShares, setSimShares] = useState(0);

  useEffect(() => {
    setPlaying(false);
    setFrameIdx(0);
    setSimCash(100000);
    setSimShares(0);
    fetch(`${PY_API_BASE}/api/replay/crisis?scenario=${scenario}`)
      .then((r) => r.json())
      .then(setData)
      .catch((e) => console.error(e));
  }, [scenario]);

  const frames = data?.frames || [];
  useEffect(() => {
    if (!playing || frames.length === 0) return;
    const id = setInterval(() => {
      setFrameIdx((prev) => {
        if (prev >= frames.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 350);
    return () => clearInterval(id);
  }, [playing, frames.length]);

  const current = frames[frameIdx] || {};
  const equity = simCash + simShares * (current.price || 0);

  return (
    <div style={{ padding: '24px', color: '#e2e8f0', background: '#0a0d14', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #1e293b', paddingBottom: '16px', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: '700', color: '#f8fafc', margin: 0 }}>
            ⏳ Time-Travel Historical Crisis Sandbox ("Market Flight Simulator")
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '13px', margin: '6px 0 0 0' }}>
            Scrub or replay historical liquidity shocks bar-by-bar with synchronized VIX, VPIN toxicity, and live paper training execution.
          </p>
        </div>

        <select value={scenario} onChange={(e) => setScenario(e.target.value)} style={{ background: '#0f172a', color: '#f8fafc', border: '1px solid #334155', padding: '8px 12px', borderRadius: '8px', fontSize: '12px' }}>
          <option value="2020_COVID">Feb–Mar 2020 COVID Shock (SPY)</option>
          <option value="2022_RATES">2022 Rate Hike Bear (QQQ)</option>
          <option value="2023_SVB">Mar 2023 SVB Bank Run (KRE)</option>
          <option value="2024_YEN_CARRY">Aug 2024 Yen Carry Unwind (NVDA)</option>
        </select>
      </div>

      {/* Playback Controls */}
      <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '16px', marginBottom: '20px', display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center' }}>
        <button onClick={() => setPlaying(!playing)} style={{ background: playing ? '#f59e0b' : '#10b981', color: '#090d16', border: 'none', padding: '8px 16px', borderRadius: '6px', fontWeight: '800', cursor: 'pointer' }}>
          {playing ? '⏸ Pause' : '▶ Play Replay'}
        </button>
        <input type="range" min="0" max={Math.max(0, frames.length - 1)} value={frameIdx} onChange={(e) => setFrameIdx(Number(e.target.value))} style={{ flex: 1, minWidth: '180px' }} />
        <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#38bdf8' }}>
          Bar {frameIdx + 1} / {frames.length} ({current.label || '—'})
        </span>
      </div>

      {/* Live Telemetry */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px', marginBottom: '20px' }}>
        <div style={{ background: '#0f172a', padding: '14px', borderRadius: '8px', border: '1px solid #1e293b' }}>
          <div style={{ fontSize: '11px', color: '#64748b' }}>{data?.symbol || 'SPY'} PRICE</div>
          <div style={{ fontSize: '22px', fontWeight: '800', color: '#f8fafc', fontFamily: 'monospace' }}>${current.price ?? '—'}</div>
        </div>
        <div style={{ background: '#0f172a', padding: '14px', borderRadius: '8px', border: '1px solid #1e293b' }}>
          <div style={{ fontSize: '11px', color: '#64748b' }}>IMPLIED VIX</div>
          <div style={{ fontSize: '22px', fontWeight: '800', color: '#f59e0b', fontFamily: 'monospace' }}>{current.vix ?? '—'}</div>
        </div>
        <div style={{ background: '#0f172a', padding: '14px', borderRadius: '8px', border: '1px solid #1e293b' }}>
          <div style={{ fontSize: '11px', color: '#64748b' }}>VPIN TOXICITY</div>
          <div style={{ fontSize: '22px', fontWeight: '800', color: (current.vpin || 0) > 0.65 ? '#ef4444' : '#10b981', fontFamily: 'monospace' }}>{current.vpin ?? '—'}</div>
        </div>
        <div style={{ background: '#0f172a', padding: '14px', borderRadius: '8px', border: '1px solid #1e293b' }}>
          <div style={{ fontSize: '11px', color: '#64748b' }}>SANDBOX EQUITY</div>
          <div style={{ fontSize: '22px', fontWeight: '800', color: equity >= 100000 ? '#10b981' : '#ef4444', fontFamily: 'monospace' }}>${equity.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
        </div>
      </div>

      {/* Training Execution Buttons */}
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button
          onClick={() => {
            if (!current.price) return;
            setSimShares((s) => s + 100);
            setSimCash((c) => c - 100 * current.price);
            addToast(`Sim BUY 100 ${data?.symbol} @ $${current.price}`, 'success');
          }}
          style={{ background: '#059669', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}
        >
          Buy 100 Shares
        </button>
        <button
          onClick={() => {
            if (!current.price) return;
            setSimShares((s) => s - 100);
            setSimCash((c) => c + 100 * current.price);
            addToast(`Sim SELL 100 ${data?.symbol} @ $${current.price}`, 'info');
          }}
          style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}
        >
          Short / Sell 100 Shares
        </button>
        <button
          onClick={() => {
            if (!current.price || simShares === 0) return;
            setSimCash((c) => c + simShares * current.price);
            setSimShares(0);
            addToast(`Flattened position @ $${current.price}`, 'warning');
          }}
          style={{ background: '#334155', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}
        >
          Flatten ({simShares} shs)
        </button>
      </div>
    </div>
  );
}
