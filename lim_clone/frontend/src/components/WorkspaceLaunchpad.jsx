import React, { useState } from 'react';
import TranscriptToneAnalyzer from './TranscriptToneAnalyzer';
import AiPodAllocator from './AiPodAllocator';
import OptionsPayoffSimulator from './OptionsPayoffSimulator';
import GeopoliticalAlphaMap from './GeopoliticalAlphaMap';
import TriggerMeshBuilder from './TriggerMeshBuilder';
import TcaAttributionConsole from './TcaAttributionConsole';
import ContagionNetworkGraph from './ContagionNetworkGraph';
import CapitalFlowRadar from './CapitalFlowRadar';
import ResearchNotebookVault from './ResearchNotebookVault';

const PANE_OPTIONS = [
  { id: 'transcript_tone', label: '🎙️ Transcript Tone Analyzer' },
  { id: 'contagion_graph', label: '🕸️ Contagion Network Graph' },
  { id: 'trigger_mesh', label: '⚡ Trigger Mesh Rules' },
  { id: 'tca_console', label: '🔬 Post-Trade TCA' },
  { id: 'flow_radar', label: '🌊 Institutional Flow Radar' },
  { id: 'ai_pods', label: '🤖 AI Pod Allocator' },
  { id: 'payoff_sim', label: '🦋 Options Payoff Sim' },
  { id: 'geo_map', label: '🌍 Geopolitical Alpha Map' },
  { id: 'research_vault', label: '📓 Research Notebook Vault' },
];

const DESK_PRESETS = {
  MACRO_TRANSCRIPTS: {
    label: 'Macro & Transcripts',
    layout: '2x2',
    panes: ['transcript_tone', 'contagion_graph', 'flow_radar', 'research_vault'],
  },
  EXECUTION_RISK: {
    label: 'Execution & Risk Desk',
    layout: '2x2',
    panes: ['trigger_mesh', 'tca_console', 'ai_pods', 'payoff_sim'],
  },
  GLOBAL_ALPHA: {
    label: 'Global Geopolitics & Flows',
    layout: '2x1',
    panes: ['geo_map', 'contagion_graph'],
  },
};

export default function WorkspaceLaunchpad() {
  const [layout, setLayout] = useState('2x2');
  const [linkColor, setLinkColor] = useState('RED');
  const [linkedSymbol, setLinkedSymbol] = useState('NVDA');
  const [panes, setPanes] = useState(DESK_PRESETS.MACRO_TRANSCRIPTS.panes);

  const visibleCount = layout === '2x1' ? 2 : 4;

  const renderPaneComponent = (viewId) => {
    switch (viewId) {
      case 'transcript_tone':
        return <TranscriptToneAnalyzer linkedSymbol={linkedSymbol} />;
      case 'contagion_graph':
        return <ContagionNetworkGraph linkedSymbol={linkedSymbol} />;
      case 'trigger_mesh':
        return <TriggerMeshBuilder />;
      case 'tca_console':
        return <TcaAttributionConsole linkedSymbol={linkedSymbol} />;
      case 'flow_radar':
        return <CapitalFlowRadar />;
      case 'ai_pods':
        return <AiPodAllocator />;
      case 'payoff_sim':
        return <OptionsPayoffSimulator />;
      case 'geo_map':
        return <GeopoliticalAlphaMap />;
      case 'research_vault':
        return <ResearchNotebookVault />;
      default:
        return <TranscriptToneAnalyzer linkedSymbol={linkedSymbol} />;
    }
  };

  return (
    <div style={{ padding: '16px', color: '#e2e8f0' }}>
      {/* Launchpad Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          background: '#0f172a',
          border: '1px solid rgba(56,189,248,0.3)',
          borderRadius: '10px',
          padding: '12px 16px',
          marginBottom: '16px',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#38bdf8' }}>
            🧩 Bloomberg Launchpad &amp; Color-Linked Multi-Pane Desk
          </h2>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
            Synchronize multiple quant engines side-by-side with live color-linked ticker groups
          </div>
        </div>

        {/* Color-Linked Ticker Sync */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 700 }}>LINK GROUP:</span>
          {[
            { id: 'RED', hex: '#ef4444' },
            { id: 'BLUE', hex: '#38bdf8' },
            { id: 'GREEN', hex: '#10b981' },
          ].map((g) => (
            <button
              key={g.id}
              onClick={() => setLinkColor(g.id)}
              style={{
                width: '22px',
                height: '22px',
                borderRadius: '50%',
                border: linkColor === g.id ? '2px solid #fff' : '1px solid rgba(255,255,255,0.2)',
                background: g.hex,
                cursor: 'pointer',
              }}
              title={`Color Link Group ${g.id}`}
            />
          ))}
          <input
            type="text"
            value={linkedSymbol}
            onChange={(e) => setLinkedSymbol(e.target.value.toUpperCase())}
            placeholder="Ticker"
            style={{
              width: '86px',
              padding: '5px 8px',
              borderRadius: '5px',
              border: '1px solid rgba(148,163,184,0.35)',
              background: '#020617',
              color: '#f8fafc',
              fontWeight: 700,
              fontSize: '0.82rem',
            }}
          />

          {/* Desk Presets */}
          {Object.entries(DESK_PRESETS).map(([key, preset]) => (
            <button
              key={key}
              onClick={() => {
                setLayout(preset.layout);
                setPanes(preset.panes);
              }}
              style={{
                padding: '6px 10px',
                borderRadius: '5px',
                border: '1px solid rgba(148,163,184,0.28)',
                background: '#1e293b',
                color: '#e2e8f0',
                fontSize: '0.76rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {preset.label}
            </button>
          ))}

          <button
            onClick={() => setLayout((l) => (l === '2x2' ? '2x1' : '2x2'))}
            style={{
              padding: '6px 10px',
              borderRadius: '5px',
              border: '1px solid rgba(56,189,248,0.4)',
              background: 'rgba(56,189,248,0.14)',
              color: '#38bdf8',
              fontSize: '0.76rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Grid: {layout}
          </button>
        </div>
      </div>

      {/* Multi-Pane Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(540px, 1fr))',
          gap: '14px',
        }}
      >
        {panes.slice(0, visibleCount).map((paneId, idx) => (
          <div
            key={idx}
            style={{
              background: '#080e1a',
              border: '1px solid rgba(148,163,184,0.22)',
              borderRadius: '10px',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 12px',
                background: '#0f172a',
                borderBottom: '1px solid rgba(148,163,184,0.15)',
              }}
            >
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#94a3b8' }}>
                PANE {idx + 1} • LINK: {linkColor} ({linkedSymbol})
              </span>
              <select
                value={paneId}
                onChange={(e) => {
                  const next = [...panes];
                  next[idx] = e.target.value;
                  setPanes(next);
                }}
                style={{
                  padding: '4px 8px',
                  borderRadius: '4px',
                  border: '1px solid rgba(148,163,184,0.3)',
                  background: '#020617',
                  color: '#f8fafc',
                  fontSize: '0.78rem',
                }}
              >
                {PANE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ maxHeight: '540px', overflowY: 'auto' }}>
              {renderPaneComponent(paneId)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
