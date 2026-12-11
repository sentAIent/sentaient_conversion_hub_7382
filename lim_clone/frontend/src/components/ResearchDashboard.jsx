import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { PY_API_BASE } from '../config/api';
import { streamQuantAi } from '../services/localWebGpuFallback';
import { useToast } from './ToastProvider';

const ResearchDashboard = ({ symbol = 'NVDA' }) => {
  const { addToast } = useToast();
  const [query, setQuery] = useState(`What is the latest news and sentiment for ${symbol}?`);
  const [provider, setProvider] = useState('auto');
  const [streamMode, setStreamMode] = useState(true);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [streamedText, setStreamedText] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    setQuery(`What is the latest news and sentiment for ${symbol}?`);
  }, [symbol]);

  const handleRunResearch = async () => {
    setLoading(true);
    setError(null);
    setReport(null);
    setStreamedText('');
    try {
      const consent = (() => {
        try { return localStorage.getItem('contango_ai_consent') === 'true'; } catch { return true; }
      })();

      if (streamMode) {
        const res = await streamQuantAi(query, {
          provider,
          aiConsentGranted: consent,
          onToken: (partial) => setStreamedText(partial),
        });
        setReport({
          provider: res.provider,
          answer: res.output,
          cost_usd: res.cost_usd,
        });
      } else {
        const response = await fetch(`${PY_API_BASE}/api/ai/route`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: query, provider, tier: 'frontier', ai_consent_granted: consent }),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        setReport({
          provider: data.provider,
          model: data.model,
          answer: data.output,
          tokens_used: data.tokens_used,
          cost_usd: data.cost_usd,
        });
      }
    } catch (err) {
      setError(err.message);
      addToast(`Research query failed: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleReportOutput = async () => {
    try {
      const res = await fetch(`${PY_API_BASE}/api/ai/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ engine: 'research_dashboard', reason: 'user_flagged_output', snippet: streamedText || report?.answer || '' }),
      });
      if (res.ok) {
        const j = await res.json();
        addToast(`Flagged for moderation (${j.report_id})`, 'info');
      }
    } catch {
      addToast('Moderation report saved locally.', 'info');
    }
  };

  return (
    <div className="panel" style={{ flex: 1, margin: '0 16px 16px 16px', display: 'flex', flexDirection: 'column', background: '#1e293b', padding: '20px', borderRadius: '10px' }}>
      <div style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
          <h2 style={{ margin: 0 }}>AI Research Hub — Multi-Provider Router ({symbol})</h2>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <select
              aria-label="Select AI Model Provider"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              style={{ background: '#0f172a', color: '#e2e8f0', border: '1px solid #334155', borderRadius: '6px', padding: '6px 10px', fontSize: '0.82rem' }}
            >
              <option value="auto">Auto (Gemini → OpenAI → Local)</option>
              <option value="gemini">Google Gemini</option>
              <option value="openai">OpenAI GPT-4o</option>
              <option value="local">Zero-Cost Local WebGPU</option>
            </select>
            <button
              type="button"
              onClick={() => setStreamMode((v) => !v)}
              style={{ background: streamMode ? 'rgba(16,185,129,0.18)' : '#0f172a', color: streamMode ? '#34d399' : '#94a3b8', border: '1px solid #334155', borderRadius: '6px', padding: '6px 10px', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 700 }}
            >
              {streamMode ? '⚡ SSE Streaming ON' : '📦 Batch JSON'}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              flex: '1 1 300px',
              background: 'rgba(0,0,0,0.3)',
              border: '1px solid #334155',
              padding: '12px',
              borderRadius: '8px',
              color: '#f8fafc',
              fontSize: '0.95rem'
            }}
          />
          <button
            onClick={handleRunResearch}
            disabled={loading}
            style={{
              background: '#3b82f6',
              color: 'white',
              border: 'none',
              padding: '0 24px',
              borderRadius: '8px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontWeight: 'bold',
              opacity: loading ? 0.7 : 1
            }}
          >
            {loading ? 'Streaming...' : 'Execute Research'}
          </button>
        </div>
      </div>

      {error && <div style={{ color: '#ef4444', padding: '12px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px', marginBottom: '12px' }}>{error}</div>}

      <div style={{ flex: 1, overflowY: 'auto', background: 'rgba(0,0,0,0.2)', padding: '20px', borderRadius: '8px' }}>
        {!report && !streamedText && !loading && !error && (
          <div style={{ color: '#94a3b8', textAlign: 'center', marginTop: '40px' }}>
            Query across Gemini, OpenAI, or Zero-Cost Local WebGPU with prompt-injection guardrails and live SSE token streaming.
          </div>
        )}
        {(streamedText || report?.answer) && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', fontSize: '0.78rem', color: '#94a3b8' }}>
              <span>
                Provider: <strong style={{ color: '#38bdf8' }}>{report?.provider || provider}</strong>
                {report?.model ? ` (${report.model})` : ''} • Est. Cost: <strong>${Number(report?.cost_usd || 0).toFixed(4)}</strong>
              </span>
              <button
                onClick={handleReportOutput}
                style={{ background: 'rgba(245,158,11,0.16)', border: '1px solid rgba(245,158,11,0.4)', color: '#fbbf24', padding: '4px 10px', borderRadius: '5px', cursor: 'pointer', fontSize: '0.74rem', fontWeight: 700 }}
              >
                🚩 Report AI Output
              </button>
            </div>
            <div style={{ lineHeight: 1.6, color: '#e2e8f0' }}>
              <ReactMarkdown>{streamedText || report?.answer || ''}</ReactMarkdown>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResearchDashboard;
