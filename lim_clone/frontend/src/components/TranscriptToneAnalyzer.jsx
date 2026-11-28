import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { PY_API_BASE, GO_API_BASE } from '../config/api';
import { useToast } from './ToastProvider';
import { useTradeTicket } from './TradeTicketProvider';

const PRESET_SYMBOLS = ['NVDA', 'FOMC', 'AAPL', 'TSLA', 'MSFT'];

const TAG_STYLE = {
  CONVICTION: { bg: 'rgba(16,185,129,0.16)', color: '#34d399', border: 'rgba(16,185,129,0.4)' },
  HEDGING: { bg: 'rgba(245,158,11,0.16)', color: '#fbbf24', border: 'rgba(245,158,11,0.4)' },
  HAWKISH: { bg: 'rgba(239,68,68,0.18)', color: '#f87171', border: 'rgba(239,68,68,0.45)' },
  DOVISH: { bg: 'rgba(56,189,248,0.16)', color: '#38bdf8', border: 'rgba(56,189,248,0.4)' },
  NEUTRAL: { bg: 'rgba(148,163,184,0.12)', color: '#cbd5e1', border: 'rgba(148,163,184,0.25)' },
};

export default function TranscriptToneAnalyzer({ linkedSymbol }) {
  const { addToast } = useToast();
  const { openTicket } = useTradeTicket();

  const [symbol, setSymbol] = useState(linkedSymbol || 'NVDA');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [customOpen, setCustomOpen] = useState(false);
  const [customSymbol, setCustomSymbol] = useState('CUSTOM');
  const [customText, setCustomText] = useState('');
  const [highlightFilter, setHighlightFilter] = useState('ALL');
  const [savingSnap, setSavingSnap] = useState(false);

  const loadPreset = async (sym) => {
    setLoading(true);
    try {
      const res = await fetch(`${PY_API_BASE}/api/transcripts/analyze?symbol=${encodeURIComponent(sym)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      addToast(`Transcript analyzer error: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (linkedSymbol && PRESET_SYMBOLS.includes(linkedSymbol.toUpperCase())) {
      setSymbol(linkedSymbol.toUpperCase());
      loadPreset(linkedSymbol.toUpperCase());
    } else {
      loadPreset(symbol);
    }
  }, [linkedSymbol]);

  const handleAnalyzeCustom = async (e) => {
    e.preventDefault();
    if (!customText.trim()) {
      addToast('Paste prepared remarks / Q&A text first.', 'warning');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${PY_API_BASE}/api/transcripts/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: customSymbol || 'CUSTOM',
          custom_text: customText,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
      setCustomOpen(false);
      addToast(`Analyzed custom transcript for ${json.symbol}`, 'success');
    } catch (err) {
      addToast(`Custom NLP analysis failed: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSnapshot = async () => {
    if (!data) return;
    setSavingSnap(true);
    try {
      const res = await fetch(`${GO_API_BASE}/api/research/snapshots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `${data.entity_name} Tone Divergence`,
          author: 'Transcript NLP Desk',
          symbol: data.symbol,
          engine_id: 'transcript_tone',
          parameters: {
            prepared_score: data.prepared_metrics?.sentiment_score,
            qa_score: data.qa_metrics?.sentiment_score,
            divergence_delta: data.divergence_delta,
            hedging_per_1k: data.overall_metrics?.hedging_per_1k,
          },
          notes_markdown: data.trade_bias?.rationale || '',
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const snap = await res.json();
      addToast(`Sealed research snapshot ${snap.snapshot_id}`, 'success');
    } catch (err) {
      addToast(`Snapshot save failed: ${err.message}`, 'error');
    } finally {
      setSavingSnap(false);
    }
  };

  const highlights = (data?.highlights || []).filter((h) => {
    if (highlightFilter === 'ALL') return true;
    if (highlightFilter === 'PREPARED' || highlightFilter === 'Q&A') return h.section === highlightFilter;
    return h.tag === highlightFilter;
  });

  const divergenceColor =
    (data?.divergence_delta ?? 0) <= -0.25
      ? '#f87171'
      : (data?.divergence_delta ?? 0) >= 0.1
      ? '#34d399'
      : '#38bdf8';

  return (
    <div style={{ padding: '20px', color: '#e2e8f0', maxWidth: '1360px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.45rem', color: '#38bdf8' }}>
            🎙️ Live Earnings Call &amp; FOMC Transcript Tone Analyzer
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#94a3b8' }}>
            Prepared-vs-Q&amp;A Sentiment Divergence, Hedging Density, Hawkish/Dovish Policy Vector &amp; Implied Move Calibration
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setCustomOpen((v) => !v)}
            style={{
              padding: '8px 14px',
              borderRadius: '6px',
              border: '1px solid rgba(168,85,247,0.45)',
              background: customOpen ? 'rgba(168,85,247,0.25)' : 'rgba(168,85,247,0.12)',
              color: '#e9d5ff',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            {customOpen ? '✕ Close Paste Mode' : '📝 Paste Custom Transcript'}
          </button>
          <button
            onClick={handleSaveSnapshot}
            disabled={savingSnap || !data}
            style={{
              padding: '8px 14px',
              borderRadius: '6px',
              border: '1px solid rgba(56,189,248,0.4)',
              background: 'rgba(56,189,248,0.12)',
              color: '#bae6fd',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            {savingSnap ? 'Sealing...' : '📌 Save SHA-256 Snapshot'}
          </button>
        </div>
      </div>

      {/* Preset Selector Bar */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px', alignItems: 'center' }}>
        <span style={{ fontSize: '0.78rem', color: '#94a3b8', fontWeight: 600 }}>TRANSCRIPT FEED:</span>
        {PRESET_SYMBOLS.map((sym) => {
          const active = data?.symbol === sym && data?.date !== 'LIVE_CUSTOM';
          return (
            <button
              key={sym}
              onClick={() => {
                setSymbol(sym);
                loadPreset(sym);
              }}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                border: `1px solid ${active ? '#38bdf8' : 'rgba(148,163,184,0.25)'}`,
                background: active ? 'rgba(56,189,248,0.2)' : '#0f172a',
                color: active ? '#f8fafc' : '#94a3b8',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              {sym}
            </button>
          );
        })}
        {data && (
          <span style={{ marginLeft: 'auto', fontSize: '0.8rem', color: '#cbd5e1' }}>
            <strong>{data.entity_name}</strong> • {data.date} ({data.event_type})
          </span>
        )}
      </div>

      {/* Custom Transcript Paste Drawer */}
      {customOpen && (
        <form
          onSubmit={handleAnalyzeCustom}
          style={{
            background: '#0f172a',
            border: '1px solid rgba(168,85,247,0.4)',
            borderRadius: '10px',
            padding: '16px',
            marginBottom: '18px',
          }}
        >
          <div style={{ display: 'flex', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
            <input
              type="text"
              value={customSymbol}
              onChange={(e) => setCustomSymbol(e.target.value.toUpperCase())}
              placeholder="Ticker / Event (e.g. AMD or FOMC)"
              style={{ width: '200px', padding: '8px 10px', borderRadius: '6px', border: '1px solid rgba(148,163,184,0.3)', background: '#020617', color: '#f8fafc' }}
            />
            <button
              type="submit"
              disabled={loading}
              style={{ padding: '8px 18px', borderRadius: '6px', border: 'none', background: '#9333ea', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
            >
              Run Real-Time NLP Tone Scoring
            </button>
          </div>
          <textarea
            rows={5}
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder='Paste earnings call or FOMC transcript here. Include "Q&A:" or "Question-and-Answer" to auto-split Prepared Remarks vs Q&A...'
            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid rgba(148,163,184,0.3)', background: '#020617', color: '#f8fafc', fontSize: '0.85rem' }}
          />
        </form>
      )}

      {data && (
        <>
          {/* Top KPI Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', marginBottom: '18px' }}>
            <div style={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', borderRadius: '10px', padding: '14px' }}>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Prepared Remarks Sentiment</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#34d399', marginTop: '4px' }}>
                {data.prepared_metrics?.sentiment_score >= 0 ? '+' : ''}
                {Number(data.prepared_metrics?.sentiment_score || 0).toFixed(2)}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#cbd5e1', marginTop: '4px' }}>
                Conviction: {data.prepared_metrics?.conviction_per_1k}/1k words
              </div>
            </div>

            <div style={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', borderRadius: '10px', padding: '14px' }}>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Q&amp;A Session Sentiment</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: (data.qa_metrics?.sentiment_score ?? 0) >= 0 ? '#38bdf8' : '#f87171', marginTop: '4px' }}>
                {data.qa_metrics?.sentiment_score >= 0 ? '+' : ''}
                {Number(data.qa_metrics?.sentiment_score || 0).toFixed(2)}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#cbd5e1', marginTop: '4px' }}>
                Hedging: {data.qa_metrics?.hedging_per_1k}/1k words
              </div>
            </div>

            <div style={{ background: '#0f172a', border: `1px solid ${divergenceColor}55`, borderRadius: '10px', padding: '14px' }}>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Prepared vs. Q&amp;A Divergence</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: divergenceColor, marginTop: '4px' }}>
                {data.divergence_delta >= 0 ? '+' : ''}
                {Number(data.divergence_delta || 0).toFixed(3)}
              </div>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: divergenceColor, marginTop: '4px' }}>
                {data.divergence_regime}
              </div>
            </div>

            <div style={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', borderRadius: '10px', padding: '14px' }}>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Hawkish / Dovish Vector</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: (data.overall_metrics?.hawk_dove_score ?? 0) > 0 ? '#f87171' : '#38bdf8', marginTop: '4px' }}>
                {data.overall_metrics?.hawk_dove_score >= 0 ? '+' : ''}
                {Number(data.overall_metrics?.hawk_dove_score || 0).toFixed(1)}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#cbd5e1', marginTop: '4px' }}>
                Implied ±{data.implied_move_pct}% vs Tone ±{data.tone_predicted_move_pct}%
              </div>
            </div>
          </div>

          {/* Actionable Trade Bias Banner */}
          {data.trade_bias && (
            <div
              style={{
                background: 'rgba(16,185,129,0.1)',
                border: '1px solid rgba(16,185,129,0.35)',
                borderRadius: '10px',
                padding: '14px 16px',
                marginBottom: '18px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#34d399' }}>
                  ACTIONABLE NLP ALPHA BIAS: {data.trade_bias.strategy} ({data.trade_bias.side} {data.trade_bias.symbol})
                </div>
                <div style={{ fontSize: '0.85rem', color: '#e2e8f0', marginTop: '3px' }}>
                  {data.trade_bias.rationale}
                </div>
              </div>
              <button
                onClick={() =>
                  openTicket({
                    symbol: data.trade_bias.symbol,
                    side: data.trade_bias.side,
                    orderType: 'LIMIT',
                    quantity: 25,
                    sourceEngine: 'TRANSCRIPT_TONE_ANALYZER',
                  })
                }
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: '1px solid rgba(16,185,129,0.5)',
                  background: '#059669',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                🎫 Stage {data.trade_bias.side} {data.trade_bias.symbol}
              </button>
            </div>
          )}

          {/* Chart + Annotated Highlights Split */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '16px' }}>
            {/* Historical Tone Drift */}
            <div style={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', borderRadius: '10px', padding: '16px' }}>
              <h3 style={{ margin: '0 0 12px', fontSize: '1rem', color: '#f8fafc' }}>
                📈 Historical Tone Drift &amp; Post-Event Realized Move
              </h3>
              <div style={{ width: '100%', height: '280px' }}>
                <ResponsiveContainer>
                  <ComposedChart data={data.historical_drift || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="period" stroke="#94a3b8" fontSize={12} />
                    <YAxis yAxisId="left" stroke="#38bdf8" domain={[-1, 1]} fontSize={12} />
                    <YAxis yAxisId="right" orientation="right" stroke="#fbbf24" fontSize={12} />
                    <Tooltip contentStyle={{ background: '#020617', border: '1px solid #334155', color: '#f8fafc' }} />
                    <Legend />
                    <Bar yAxisId="right" dataKey="post_move_pct" name="Post-Call Move %" fill="rgba(251,191,36,0.45)" radius={[4, 4, 0, 0]} />
                    <Line yAxisId="left" type="monotone" dataKey="prepared_score" name="Prepared Sentiment" stroke="#34d399" strokeWidth={2.5} dot={{ r: 4 }} />
                    <Line yAxisId="left" type="monotone" dataKey="qa_score" name="Q&A Sentiment" stroke="#f87171" strokeWidth={2.5} dot={{ r: 4 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Annotated Sentence Breakdown */}
            <div style={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', borderRadius: '10px', padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', color: '#f8fafc' }}>🔍 Annotated NLP Sentence Breakdown</h3>
                <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                  {['ALL', 'PREPARED', 'Q&A', 'CONVICTION', 'HEDGING', 'HAWKISH'].map((f) => (
                    <button
                      key={f}
                      onClick={() => setHighlightFilter(f)}
                      style={{
                        padding: '3px 8px',
                        borderRadius: '4px',
                        border: '1px solid rgba(148,163,184,0.25)',
                        background: highlightFilter === f ? 'rgba(56,189,248,0.22)' : '#020617',
                        color: highlightFilter === f ? '#38bdf8' : '#94a3b8',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '280px', overflowY: 'auto' }}>
                {highlights.map((h, i) => {
                  const st = TAG_STYLE[h.tag] || TAG_STYLE.NEUTRAL;
                  return (
                    <div
                      key={i}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '8px',
                        background: '#020617',
                        borderLeft: `3px solid ${st.color}`,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#94a3b8' }}>{h.section}</span>
                        <span style={{ padding: '2px 7px', borderRadius: '4px', background: st.bg, color: st.color, border: `1px solid ${st.border}`, fontSize: '0.68rem', fontWeight: 800 }}>
                          {h.tag}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.84rem', lineHeight: 1.45, color: '#e2e8f0' }}>{h.sentence}</div>
                      {h.matched_keywords?.length > 0 && (
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginTop: '6px' }}>
                          {h.matched_keywords.map((kw) => (
                            <span key={kw} style={{ fontSize: '0.68rem', padding: '1px 6px', borderRadius: '4px', background: 'rgba(148,163,184,0.14)', color: '#cbd5e1' }}>
                              #{kw}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
