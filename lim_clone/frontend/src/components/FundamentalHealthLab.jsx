import React, { useState, useEffect } from 'react';
import { PY_API_BASE } from '../config/api';

export default function FundamentalHealthLab({ symbol: propSymbol }) {
  const [symbol, setSymbol] = useState(propSymbol || 'NVDA');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (propSymbol) setSymbol(propSymbol);
  }, [propSymbol]);

  const fetchFundamentals = async (sym) => {
    setLoading(true);
    try {
      const res = await fetch(`${PY_API_BASE}/api/fundamental/health?symbol=${sym}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error("Failed to fetch fundamental data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFundamentals(symbol);
  }, [symbol]);

  const forensic = data?.forensic_scoring || {};
  const dcf = data?.dcf_valuation_model || {};
  const multiples = data?.valuation_multiples || {};
  const statements = data?.financial_statements || {};

  const zColor = forensic.altman_zone === 'SAFE_ZONE' ? '#10b981' : forensic.altman_zone === 'GREY_ZONE' ? '#f59e0b' : '#ef4444';
  const fColor = forensic.piotroski_f_score >= 7 ? '#10b981' : forensic.piotroski_f_score >= 5 ? '#f59e0b' : '#ef4444';
  const mColor = forensic.beneish_status === 'NON_MANIPULATOR' ? '#10b981' : '#ef4444';

  return (
    <div style={{ padding: '24px', color: '#e2e8f0', background: '#0a0d14', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid #1e293b', paddingBottom: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '24px' }}>🏛️</span>
            <h1 style={{ fontSize: '22px', fontWeight: '700', color: '#f8fafc', margin: 0 }}>
              Fundamental Health & Quality Scoring Lab
            </h1>
            <span style={{ padding: '4px 10px', borderRadius: '12px', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', fontSize: '11px', fontWeight: '600', letterSpacing: '0.05em', border: '1px solid rgba(56, 189, 248, 0.3)' }}>
              SEC EDGAR XBRL AUDITED
            </span>
          </div>
          <p style={{ color: '#94a3b8', fontSize: '13px', margin: '6px 0 0 0' }}>
            Automated 3-statement modeling, Altman Z-Score, Piotroski F-Score, Beneish M-Score, and DCF/WACC intrinsic value.
          </p>
        </div>

        {/* Ticker Switcher */}
        <div style={{ display: 'flex', gap: '8px', background: '#0f172a', padding: '4px', borderRadius: '8px', border: '1px solid #1e293b' }}>
          {['NVDA', 'AAPL', 'MSFT'].map(t => (
            <button
              key={t}
              onClick={() => setSymbol(t)}
              style={{
                background: symbol === t ? '#2563eb' : 'transparent',
                color: symbol === t ? '#ffffff' : '#94a3b8',
                border: 'none',
                padding: '6px 14px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer',
                fontFamily: 'monospace'
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Forensic Scoring Overview Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
        {/* Altman Z-Score */}
        <div style={{ background: '#0f172a', padding: '16px', borderRadius: '10px', border: '1px solid #1e293b', borderLeft: `4px solid ${zColor}` }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>ALTMAN Z-SCORE (BANKRUPTCY)</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: zColor, marginTop: '4px', fontFamily: 'monospace' }}>
            {forensic.altman_z_score || '—'}
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
            Status: <strong style={{ color: zColor }}>{forensic.altman_zone?.replace('_', ' ')}</strong>
          </div>
        </div>

        {/* Piotroski F-Score */}
        <div style={{ background: '#0f172a', padding: '16px', borderRadius: '10px', border: '1px solid #1e293b', borderLeft: `4px solid ${fColor}` }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>PIOTROSKI F-SCORE (QUALITY)</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: fColor, marginTop: '4px', fontFamily: 'monospace' }}>
            {forensic.piotroski_f_score}/9
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
            Rating: <strong style={{ color: fColor }}>{forensic.piotroski_status?.replace(/_/g, ' ')}</strong>
          </div>
        </div>

        {/* Beneish M-Score */}
        <div style={{ background: '#0f172a', padding: '16px', borderRadius: '10px', border: '1px solid #1e293b', borderLeft: `4px solid ${mColor}` }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>BENEISH M-SCORE (EARNINGS)</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: mColor, marginTop: '4px', fontFamily: 'monospace' }}>
            {forensic.beneish_m_score || '—'}
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
            Risk: <strong style={{ color: mColor }}>{forensic.beneish_status?.replace(/_/g, ' ')}</strong>
          </div>
        </div>

        {/* DCF Valuation */}
        <div style={{ background: '#0f172a', padding: '16px', borderRadius: '10px', border: '1px solid #1e293b', borderLeft: '4px solid #38bdf8' }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>DCF INTRINSIC VALUE</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#38bdf8', marginTop: '4px', fontFamily: 'monospace' }}>
            ${dcf.dcf_intrinsic_value}
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
            Margin: <strong style={{ color: dcf.model_upside_pct >= 0 ? '#10b981' : '#ef4444' }}>{dcf.model_upside_pct > 0 ? `+${dcf.model_upside_pct}%` : `${dcf.model_upside_pct}%`}</strong>
          </div>
        </div>
      </div>

      {/* Valuation Multiples & DCF Assumptions */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px', marginBottom: '24px' }}>
        {/* Left: Financial Valuation Multiples */}
        <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '20px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#f8fafc', margin: '0 0 16px 0' }}>
            📊 Valuation Multiples & Margin Analysis ({data?.company_name})
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', fontSize: '12px' }}>
            <div style={{ background: '#090d16', padding: '12px', borderRadius: '8px', border: '1px solid #1e293b' }}>
              <span style={{ color: '#64748b' }}>Trailing P/E:</span>
              <div style={{ fontSize: '16px', fontWeight: '700', color: '#f8fafc', marginTop: '4px', fontFamily: 'monospace' }}>{multiples.trailing_pe}x</div>
            </div>
            <div style={{ background: '#090d16', padding: '12px', borderRadius: '8px', border: '1px solid #1e293b' }}>
              <span style={{ color: '#64748b' }}>Forward P/E:</span>
              <div style={{ fontSize: '16px', fontWeight: '700', color: '#38bdf8', marginTop: '4px', fontFamily: 'monospace' }}>{multiples.forward_pe}x</div>
            </div>
            <div style={{ background: '#090d16', padding: '12px', borderRadius: '8px', border: '1px solid #1e293b' }}>
              <span style={{ color: '#64748b' }}>PEG Ratio:</span>
              <div style={{ fontSize: '16px', fontWeight: '700', color: '#10b981', marginTop: '4px', fontFamily: 'monospace' }}>{multiples.peg_ratio}</div>
            </div>
            <div style={{ background: '#090d16', padding: '12px', borderRadius: '8px', border: '1px solid #1e293b' }}>
              <span style={{ color: '#64748b' }}>Gross Margin:</span>
              <div style={{ fontSize: '16px', fontWeight: '700', color: '#10b981', marginTop: '4px', fontFamily: 'monospace' }}>{multiples.gross_margin_pct}%</div>
            </div>
            <div style={{ background: '#090d16', padding: '12px', borderRadius: '8px', border: '1px solid #1e293b' }}>
              <span style={{ color: '#64748b' }}>Operating Margin:</span>
              <div style={{ fontSize: '16px', fontWeight: '700', color: '#10b981', marginTop: '4px', fontFamily: 'monospace' }}>{multiples.operating_margin_pct}%</div>
            </div>
            <div style={{ background: '#090d16', padding: '12px', borderRadius: '8px', border: '1px solid #1e293b' }}>
              <span style={{ color: '#64748b' }}>Free Cash Flow (TTM):</span>
              <div style={{ fontSize: '16px', fontWeight: '700', color: '#f8fafc', marginTop: '4px', fontFamily: 'monospace' }}>${multiples.fcf_ttm_billions}B</div>
            </div>
          </div>
        </div>

        {/* Right: DCF Parameters & Model Verdict */}
        <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '20px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#f8fafc', margin: '0 0 16px 0' }}>
            🎯 DCF Fair Value Verdict
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #1e293b', paddingBottom: '6px' }}>
              <span style={{ color: '#94a3b8' }}>Current Market Price:</span>
              <span style={{ fontWeight: '700', color: '#f8fafc', fontFamily: 'monospace' }}>${dcf.current_market_price}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #1e293b', paddingBottom: '6px' }}>
              <span style={{ color: '#94a3b8' }}>Discount Rate (WACC):</span>
              <span style={{ fontWeight: '700', color: '#38bdf8', fontFamily: 'monospace' }}>{dcf.wacc_discount_rate_pct}%</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #1e293b', paddingBottom: '6px' }}>
              <span style={{ color: '#94a3b8' }}>Perpetual Terminal Growth:</span>
              <span style={{ fontWeight: '700', color: '#a855f7', fontFamily: 'monospace' }}>{dcf.perpetual_growth_rate_pct}%</span>
            </div>
            <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid #10b981', padding: '10px', borderRadius: '8px', textAlign: 'center', marginTop: '8px' }}>
              <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '700' }}>ANALYST RECOMMENDATION</div>
              <div style={{ fontSize: '14px', fontWeight: '800', color: '#10b981', marginTop: '2px' }}>
                {dcf.verdict}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3-Statement Explorer */}
      <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '20px' }}>
        <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#f8fafc', margin: '0 0 16px 0' }}>
          📑 Multi-Year Income Statement Trendline ($ Billions)
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#1e293b', color: '#94a3b8' }}>
                <th style={{ padding: '10px' }}>Period</th>
                <th style={{ padding: '10px' }}>Revenue ($B)</th>
                <th style={{ padding: '10px' }}>Gross Profit ($B)</th>
                <th style={{ padding: '10px' }}>Operating Income ($B)</th>
                <th style={{ padding: '10px' }}>Net Income ($B)</th>
              </tr>
            </thead>
            <tbody>
              {statements.income_statement?.map((row, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #1e293b' }}>
                  <td style={{ padding: '10px', fontWeight: '700', color: '#f8fafc' }}>{row.period}</td>
                  <td style={{ padding: '10px', color: '#38bdf8', fontFamily: 'monospace', fontWeight: '700' }}>${row.revenue_b}B</td>
                  <td style={{ padding: '10px', color: '#10b981', fontFamily: 'monospace' }}>${row.gross_profit_b}B</td>
                  <td style={{ padding: '10px', color: '#f59e0b', fontFamily: 'monospace' }}>${row.operating_income_b}B</td>
                  <td style={{ padding: '10px', color: '#c084fc', fontFamily: 'monospace', fontWeight: '700' }}>${row.net_income_b}B</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
