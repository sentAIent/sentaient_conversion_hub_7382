import React, { useState, useEffect, useRef } from 'react';

const WORKSPACE_CATEGORIES = [
  { id: 'ALL', label: 'All Engines' },
  { id: 'Options & Vol', label: 'Options & Vol' },
  { id: 'Microstructure & Arb', label: 'Microstructure & Arb' },
  { id: 'Macro & Fundamentals', label: 'Macro & Fundamentals' },
  { id: 'Execution & Risk', label: 'Execution & Risk' },
  { id: 'Next-Gen Alpha', label: 'Next-Gen Alpha' },
];

export const ENGINE_REGISTRY = [
  { id: 'terminal', label: '🖥️ Main Trading Terminal', category: 'Execution & Risk', keywords: 'home chart oms' },
  { id: 'chart_studio', label: '📊 TradingView Pro Studio', category: 'Options & Vol', keywords: 'ta rsi macd ema pine' },
  { id: 'contango', label: '📉 Contango Curve', category: 'Options & Vol', keywords: 'vix futures term structure' },
  { id: 'vol', label: '🏔️ 3D Vol Surface', category: 'Options & Vol', keywords: 'svi implied volatility smile' },
  { id: 'gex', label: '🎯 GEX & 0DTE', category: 'Options & Vol', keywords: 'gamma exposure zero dte' },
  { id: 'options_strat', label: '🦅 Multi-Leg Options', category: 'Options & Vol', keywords: 'iron condor straddle spread' },
  { id: 'earnings_vol', label: '💥 Earnings Vol Screener', category: 'Options & Vol', keywords: 'iv crush straddle' },
  { id: 'convertible', label: '💎 Convertible Arb', category: 'Options & Vol', keywords: 'bond delta hedge' },
  { id: 'dom', label: '📖 Order Book DOM', category: 'Microstructure & Arb', keywords: 'depth of market level 2' },
  { id: 'darkpool', label: '🕵️ Dark Pool Tape', category: 'Microstructure & Arb', keywords: 'blocks institutional print' },
  { id: 'vpin', label: '🌊 VPIN Toxicity', category: 'Microstructure & Arb', keywords: 'order flow adverse selection' },
  { id: 'l3_replay', label: '⏱️ L3 Queue Replay', category: 'Microstructure & Arb', keywords: 'ouch itch fifo pro rata' },
  { id: 'statarb', label: '⚖️ Stat-Arb Scanner', category: 'Microstructure & Arb', keywords: 'cointegration pairs' },
  { id: 'carry', label: '🌾 Basis Carry', category: 'Microstructure & Arb', keywords: 'perp funding cash carry' },
  { id: 'triangular', label: '🔺 Triangular Arb', category: 'Microstructure & Arb', keywords: 'fx crypto loop' },
  { id: 'liquidations', label: '⚡ Liq Heatmap', category: 'Microstructure & Arb', keywords: 'crypto squeeze open interest' },
  { id: 'demark', label: '⏱️ DeMark Sequential', category: 'Microstructure & Arb', keywords: 'td9 td13 exhaustion' },
  { id: 'macro', label: '🌐 Macro Regime', category: 'Macro & Fundamentals', keywords: 'markov regime' },
  { id: 'macro_cal', label: '🌐 Macro & FOMC Calendar', category: 'Macro & Fundamentals', keywords: 'cpi nfp fedwatch rates' },
  { id: 'yield_curve', label: '📈 SOFR Yield Curve', category: 'Macro & Fundamentals', keywords: 'nss butterfly dv01 krd' },
  { id: 'lead_lag', label: '🔗 Lead-Lag Matrix', category: 'Macro & Fundamentals', keywords: 'granger causality correlation' },
  { id: 'commodity', label: '🌾 Commodity Roll', category: 'Macro & Fundamentals', keywords: 'wti natgas gold copper' },
  { id: 'fundamentals', label: '🏛️ Fundamentals & DCF', category: 'Macro & Fundamentals', keywords: 'altman piotroski beneish 10k' },
  { id: 'sec', label: '📜 SEC Semantic Diff', category: 'Macro & Fundamentals', keywords: 'edgar 10q redline' },
  { id: 'altdata', label: '🏛️ Alt-Data Alpha', category: 'Macro & Fundamentals', keywords: 'sentiment velocity' },
  { id: 'news', label: '📰 News Catalyst NLP', category: 'Macro & Fundamentals', keywords: 'squawk wire headlines' },
  { id: 'factor', label: '🔬 Factor Lab', category: 'Macro & Fundamentals', keywords: 'fama french attribution' },
  { id: 'algo', label: '⚡ Algo OMS', category: 'Execution & Risk', keywords: 'twap vwap iceberg' },
  { id: 'impact', label: '⚡ Optimal Execution', category: 'Execution & Risk', keywords: 'almgren chriss slippage' },
  { id: 'fix', label: '🛰️ FIX Router', category: 'Execution & Risk', keywords: 'fix 4.4 prime broker' },
  { id: 'autonomous_exec', label: '🤖 Autonomous Hub', category: 'Execution & Risk', keywords: 'dead man switch kill switch sor' },
  { id: 'risk', label: '🛡️ Stress Lab', category: 'Execution & Risk', keywords: 'var cvar monte carlo' },
  { id: 'kelly', label: '🛡️ Kelly Criterion', category: 'Execution & Risk', keywords: 'sizing ruin probability' },
  { id: 'hrp', label: '🌳 HRP Allocator', category: 'Execution & Risk', keywords: 'hierarchical risk parity' },
  { id: 'prop', label: '🛡️ Prop Firm Risk', category: 'Execution & Risk', keywords: 'drawdown rules' },
  { id: 'tax', label: '🌾 Tax-Loss Harvest', category: 'Execution & Risk', keywords: 'wash sale' },
  { id: 'tearsheet', label: '📊 LP Tear Sheet', category: 'Execution & Risk', keywords: 'gips sharpe sortino heatmap' },
  { id: 'audit_logs', label: '🛡️ WORM Audit Logs', category: 'Execution & Risk', keywords: 'sec 611 mifid compliance' },
  { id: 'risk_aggregator', label: '⚖️ Cross-Asset Risk', category: 'Execution & Risk', keywords: 'greeks beta dv01 var margin' },
  { id: 'qa_monitor', label: '🔬 Quant QA Monitor', category: 'Execution & Risk', keywords: 'invariant drift tca dsr tests' },
  { id: 'ai_pods', label: '🤖 AI Pod Allocator', category: 'Next-Gen Alpha', keywords: 'self driving capital allocator pods kelly' },
  { id: 'payoff_sim', label: '🦋 Options Payoff Sim', category: 'Next-Gen Alpha', keywords: 'iv crush straddle iron condor greeks' },
  { id: 'text_alpha', label: '🧬 Text-to-Alpha', category: 'Next-Gen Alpha', keywords: 'nlp compiler backtest strategy' },
  { id: 'crisis_replay', label: '⏳ Crisis Replay', category: 'Next-Gen Alpha', keywords: '2008 2020 volmageddon historical sandbox' },
  { id: 'voice_copilot', label: '🎙️ Voice Copilot', category: 'Next-Gen Alpha', keywords: 'speech voice assistant trade ticket' },
  { id: 'geo_map', label: '🌍 Geopolitical Map', category: 'Next-Gen Alpha', keywords: 'chokepoint supply chain taiwan hormuz' },
  { id: 'copy_trading', label: '🔐 Copy-Trading', category: 'Next-Gen Alpha', keywords: 'worm sha256 verified leaders mirror' },
  { id: 'launchpad', label: '🧩 Multi-Pane Launchpad', category: 'Next-Gen Alpha', keywords: 'bloomberg workspace dockable color link grid' },
  { id: 'trigger_mesh', label: '⚡ Trigger Mesh Rules', category: 'Next-Gen Alpha', keywords: 'if this then hedge automation vpin gex' },
  { id: 'transcript_tone', label: '🎙️ Earnings & FOMC Tone', category: 'Next-Gen Alpha', keywords: 'transcript nlp divergence hedging hawkish dovish' },
  { id: 'tca_console', label: '🔬 Post-Trade TCA', category: 'Execution & Risk', keywords: 'implementation shortfall slippage venue scorecard' },
  { id: 'contagion_graph', label: '🕸️ Contagion Network', category: 'Macro & Fundamentals', keywords: 'mst shock propagation correlation graph' },
  { id: 'flow_radar', label: '🌊 Capital Flow Radar', category: 'Microstructure & Arb', keywords: 'etf flows stablecoin mint burn whale wallets' },
  { id: 'research_vault', label: '📓 Research Vault', category: 'Next-Gen Alpha', keywords: 'notebook sha256 snapshot permalink brief' },
];

export default function CommandPalette({ isOpen, onClose, onSelectView, onSelectSymbol }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();
  const filtered = ENGINE_REGISTRY.filter((item) => {
    const matchesCat = category === 'ALL' || item.category === category;
    const matchesQuery =
      !q ||
      item.label.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q) ||
      item.keywords.includes(q);
    return matchesCat && matchesQuery;
  });

  const isTickerQuery = /^[a-z]{1,5}$/i.test(query.trim());

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(2, 6, 23, 0.78)',
        backdropFilter: 'blur(6px)',
        zIndex: 9998,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-start',
        paddingTop: '80px'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '640px',
          maxWidth: '92vw',
          background: '#0f172a',
          border: '1px solid #334155',
          borderRadius: '12px',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.7)',
          overflow: 'hidden',
          fontFamily: 'Inter, system-ui, sans-serif'
        }}
      >
        {/* Search Input */}
        <div style={{ padding: '14px 16px', borderBottom: '1px solid #1e293b', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ color: '#38bdf8', fontSize: '16px' }}>⌘</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any quant engine, workspace, or type a ticker (e.g. NVDA, vpin, kelly, qa)..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#f8fafc',
              fontSize: '14px'
            }}
          />
          <span style={{ fontSize: '11px', color: '#64748b', background: '#1e293b', padding: '2px 6px', borderRadius: '4px' }}>
            ESC
          </span>
        </div>

        {/* Workspace Category Filter Pills */}
        <div style={{ display: 'flex', gap: '6px', padding: '8px 16px', background: '#090d16', borderBottom: '1px solid #1e293b', overflowX: 'auto' }}>
          {WORKSPACE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategory(cat.id)}
              style={{
                background: category === cat.id ? '#2563eb' : '#1e293b',
                color: category === cat.id ? '#ffffff' : '#94a3b8',
                border: 'none',
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: '600',
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Results */}
        <div style={{ maxHeight: '380px', overflowY: 'auto', padding: '8px' }}>
          {isTickerQuery && onSelectSymbol && (
            <button
              onClick={() => {
                onSelectSymbol(query.trim().toUpperCase());
                onClose();
              }}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '10px 12px',
                marginBottom: '6px',
                borderRadius: '8px',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                background: 'rgba(16, 185, 129, 0.1)',
                color: '#34d399',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '13px',
                fontWeight: '700'
              }}
            >
              <span>🎯 Switch Active Ticker to {query.trim().toUpperCase()}</span>
              <span style={{ fontSize: '11px', opacity: 0.8 }}>SYMBOL</span>
            </button>
          )}

          {filtered.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                onSelectView(item.id);
                onClose();
              }}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: '8px',
                border: 'none',
                background: 'transparent',
                color: '#e2e8f0',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '13px'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#1e293b'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <span style={{ fontWeight: '600' }}>{item.label}</span>
              <span style={{ fontSize: '10px', color: '#64748b', background: '#090d16', padding: '2px 8px', borderRadius: '4px', border: '1px solid #1e293b' }}>
                {item.category}
              </span>
            </button>
          ))}

          {filtered.length === 0 && (
            <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
              No matching engines found for "{query}".
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
