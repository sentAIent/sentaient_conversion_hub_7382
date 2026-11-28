import React, { useState, useEffect } from 'react';
import { PY_API_BASE } from '../config/api';

export default function MacroCalendarRadar() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMacro = async () => {
    try {
      const res = await fetch(`${PY_API_BASE}/api/macro/calendar`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error("Failed to fetch macro calendar:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMacro();
  }, []);

  const catalysts = data?.upcoming_catalysts || [];
  const fomc = data?.fomc_rate_probability_curves || [];
  const banks = data?.central_bank_nlp_posture || {};

  return (
    <div style={{ padding: '24px', color: '#e2e8f0', background: '#0a0d14', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid #1e293b', paddingBottom: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '24px' }}>🌐</span>
            <h1 style={{ fontSize: '22px', fontWeight: '700', color: '#f8fafc', margin: 0 }}>
              Global Macroeconomic Calendar & Central Bank Radar
            </h1>
            <span style={{ padding: '4px 10px', borderRadius: '12px', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', fontSize: '11px', fontWeight: '600', letterSpacing: '0.05em', border: '1px solid rgba(56, 189, 248, 0.3)' }}>
              FED TARGET: {data?.current_fed_funds_target || '4.50% - 4.75%'}
            </span>
          </div>
          <p style={{ color: '#94a3b8', fontSize: '13px', margin: '6px 0 0 0' }}>
            Tier-1 economic releases, FOMC FedWatch target rate probabilities, and central bank statement NLP sentiment.
          </p>
        </div>

        <button
          onClick={fetchMacro}
          style={{
            background: '#1e293b',
            color: '#38bdf8',
            border: '1px solid #334155',
            padding: '8px 14px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: '600',
            cursor: 'pointer'
          }}
        >
          🔄 Refresh Prints
        </button>
      </div>

      {/* FOMC Rate Probability Curves */}
      <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '20px', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#f8fafc', margin: '0 0 16px 0' }}>
          🎯 FOMC FedWatch Policy Rate Target Probabilities
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          {fomc.map((meeting, idx) => (
            <div key={idx} style={{ background: '#090d16', padding: '16px', borderRadius: '8px', border: '1px solid #1e293b' }}>
              <div style={{ fontSize: '13px', fontWeight: '700', color: '#38bdf8', marginBottom: '12px' }}>
                📅 FOMC Meeting: {meeting.meeting_date}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {meeting.probabilities.map((p, pIdx) => (
                  <div key={pIdx} style={{ fontSize: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                      <span style={{ color: p.dominant ? '#10b981' : '#94a3b8', fontWeight: p.dominant ? '700' : '500' }}>
                        {p.rate_bracket}
                      </span>
                      <span style={{ fontFamily: 'monospace', fontWeight: '700', color: p.dominant ? '#10b981' : '#cbd5e1' }}>
                        {p.prob_pct}%
                      </span>
                    </div>
                    <div style={{ height: '6px', background: '#1e293b', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${p.prob_pct}%`, height: '100%', background: p.dominant ? '#10b981' : '#38bdf8', borderRadius: '3px' }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Central Bank Policy Sentiment NLP */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px' }}>
        {Object.entries(banks).map(([bankKey, b]) => {
          const isDovish = b.sentiment_score > 0.2;
          const isHawkish = b.sentiment_score < -0.2;
          const col = isDovish ? '#10b981' : isHawkish ? '#ef4444' : '#f59e0b';

          return (
            <div key={bankKey} style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '16px', borderLeft: `4px solid ${col}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', fontWeight: '800', color: '#f8fafc', textTransform: 'uppercase' }}>
                  {bankKey.replace('_', ' ')}
                </span>
                <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', background: `${col}22`, color: col, fontWeight: '700' }}>
                  {b.stance}
                </span>
              </div>
              <div style={{ fontSize: '12px', fontStyle: 'italic', color: '#cbd5e1', background: '#090d16', padding: '10px', borderRadius: '6px', lineHeight: 1.4 }}>
                "{b.key_phrase}"
              </div>
            </div>
          );
        })}
      </div>

      {/* Tier-1 Upcoming Economic Prints */}
      <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '20px' }}>
        <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#f8fafc', margin: '0 0 16px 0' }}>
          ⚡ Tier-1 Global Economic Release Calendar
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {catalysts.map((ev, idx) => (
            <div key={idx} style={{ background: '#090d16', border: '1px solid #1e293b', borderRadius: '8px', padding: '14px', display: 'grid', gridTemplateColumns: '130px 1fr 100px 100px 100px', gap: '16px', alignItems: 'center', fontSize: '12px' }}>
              <div>
                <div style={{ color: '#f8fafc', fontWeight: '700', fontFamily: 'monospace' }}>{ev.date}</div>
                <div style={{ color: '#64748b', fontSize: '11px' }}>{ev.time_utc} UTC</div>
              </div>

              <div>
                <div style={{ color: '#f8fafc', fontWeight: '700', fontSize: '13px' }}>{ev.event}</div>
                <div style={{ color: '#94a3b8', fontSize: '11px', marginTop: '2px' }}>{ev.trading_bias}</div>
              </div>

              <div>
                <div style={{ color: '#64748b', fontSize: '10px' }}>CONSENSUS</div>
                <div style={{ fontWeight: '700', color: '#38bdf8', fontFamily: 'monospace' }}>{ev.consensus}</div>
              </div>

              <div>
                <div style={{ color: '#64748b', fontSize: '10px' }}>PREVIOUS</div>
                <div style={{ fontWeight: '700', color: '#cbd5e1', fontFamily: 'monospace' }}>{ev.previous}</div>
              </div>

              <div>
                <div style={{ color: '#64748b', fontSize: '10px' }}>MODEL EST</div>
                <div style={{ fontWeight: '700', color: '#10b981', fontFamily: 'monospace' }}>{ev.forecast}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
