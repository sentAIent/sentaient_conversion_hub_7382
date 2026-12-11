import React, { useState } from 'react';
import { PY_API_BASE } from '../config/api';
import { useToast } from './ToastProvider';

export default function TextToAlphaCompiler({ onOpenPineInChart }) {
  const { addToast } = useToast();
  const [prompt, setPrompt] = useState('Sell NVDA iron condors 5 days pre-earnings when implied move > 1.25x realized move, sized by Half-Kelly');
  const [result, setResult] = useState(null);
  const [compiling, setCompiling] = useState(false);

  const handleCompile = async (e) => {
    e?.preventDefault();
    setCompiling(true);
    try {
      const res = await fetch(`${PY_API_BASE}/api/alpha/compile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      const json = await res.json();
      setResult(json);
      addToast(`Compiled ${json.archetype} with DSR ${json.walk_forward_validation.deflated_sharpe.deflated_sharpe_prob_pct}%`, 'success');
    } catch (err) {
      addToast(`Compile error: ${err.message}`, 'error');
    } finally {
      setCompiling(false);
    }
  };

  return (
    <div style={{ padding: '24px', color: '#e2e8f0', background: '#0a0d14', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ marginBottom: '20px', borderBottom: '1px solid #1e293b', paddingBottom: '16px' }}>
        <h1 style={{ fontSize: '22px', fontWeight: '700', color: '#f8fafc', margin: 0 }}>
          ✨ Text-to-Alpha Strategy Compiler & DSR Validator
        </h1>
        <p style={{ color: '#94a3b8', fontSize: '13px', margin: '6px 0 0 0' }}>
          Compile plain-English trading hypotheses into structured execution rules, Pine Script v5, and Walk-Forward Deflated Sharpe validation.
        </p>
      </div>

      <form onSubmit={handleCompile} style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '18px', marginBottom: '20px' }}>
        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          style={{ width: '100%', background: '#090d16', border: '1px solid #334155', borderRadius: '8px', padding: '12px', color: '#f8fafc', fontSize: '13px', marginBottom: '12px' }}
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              'Long BTC/SOL delta-neutral basis carry when 8h funding > 18% APY, Quarter-Kelly',
              'Breakout momentum on SPY & NVDA when VPIN < 0.45 and EMA20 > EMA50',
            ].map((preset, i) => (
              <button type="button" key={i} onClick={() => setPrompt(preset)} style={{ background: '#1e293b', color: '#94a3b8', border: 'none', padding: '5px 10px', borderRadius: '6px', fontSize: '11px', cursor: 'pointer' }}>
                Preset {i + 1}
              </button>
            ))}
          </div>
          <button type="submit" disabled={compiling} style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
            {compiling ? 'Compiling...' : '✨ Compile & Validate DSR'}
          </button>
        </div>
      </form>

      {result && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
          <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '18px' }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#38bdf8' }}>📋 Compiled Execution Spec ({result.archetype})</h3>
            <div style={{ fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div><strong>Universe:</strong> {result.universe.join(', ')}</div>
              <div><strong>Entry Rule:</strong> {result.parsed_rules.entry_condition}</div>
              <div><strong>Sizing:</strong> {result.parsed_rules.position_sizing}</div>
              <div><strong>Risk Guard:</strong> {result.parsed_rules.risk_guard}</div>
              <div style={{ marginTop: '8px', padding: '10px', background: '#090d16', borderRadius: '6px', border: '1px solid #10b981' }}>
                <strong>Walk-Forward OOS Sharpe:</strong> {result.walk_forward_validation.out_of_sample_sharpe} •{' '}
                <strong>DSR Prob:</strong> {result.walk_forward_validation.deflated_sharpe.deflated_sharpe_prob_pct}% ({result.walk_forward_validation.deflated_sharpe.overfitting_risk})
              </div>
            </div>
          </div>

          <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: '14px', color: '#eab308' }}>🌲 Generated Pine Script v5</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => onOpenPineInChart?.(result.generated_pine_script, result.universe?.[0])}
                  style={{ background: '#1e293b', color: '#38bdf8', border: '1px solid #334155', padding: '6px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
                >
                  📊 Load Pine in Chart Studio
                </button>
                <button
                  onClick={async () => {
                    try {
                      const res = await fetch(`${PY_API_BASE}/api/triggers/rules`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          name: `AlphaBot: ${result.archetype}`,
                          symbol: result.universe?.[0] || 'NVDA',
                          armed: true,
                          conditions: [{ metric: 'vpin', op: '<', threshold: 0.65 }],
                        }),
                      });
                      if (!res.ok) throw new Error(`HTTP ${res.status}`);
                      addToast(`Bot "${result.archetype}" armed in Trigger Mesh for ${result.universe?.[0] || 'NVDA'}`, 'success');
                    } catch (err) {
                      addToast(`Trigger Mesh arm failed: ${err.message}`, 'error');
                    }
                  }}
                  style={{ background: '#059669', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
                >
                  🚀 Deploy Bot
                </button>
              </div>
            </div>
            <pre style={{ background: '#090d16', padding: '12px', borderRadius: '8px', fontSize: '11px', color: '#38bdf8', overflowX: 'auto', margin: 0 }}>
              {result.generated_pine_script}
            </pre>
            {result.strategy_ast && (
              <div style={{ marginTop: '12px' }}>
                <div style={{ fontSize: '12px', fontWeight: '700', color: '#c084fc', marginBottom: '6px' }}>
                  🌳 Natural-Language-to-Strategy Abstract Syntax Tree (AST)
                </div>
                <pre style={{ background: '#090d16', padding: '10px', borderRadius: '8px', fontSize: '10px', color: '#e9d5ff', overflowX: 'auto', margin: 0 }}>
                  {JSON.stringify(result.strategy_ast, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
