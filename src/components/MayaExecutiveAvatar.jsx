import React, { useState, useEffect, useRef } from 'react';
import Icon from './AppIcon';
import { apiUrl } from '../config/api';
import {
  collectAndSyncTelemetry,
  runFallbackEcosystemOrchestration,
} from '../services/pyramidAnalyticsBridge';

export default function MayaExecutiveAvatar({
  treasuryBalance = 14890.5,
  solvencyScore = 99.8,
  marginPct = 99.7,
  activeAppsCount = 14,
  onActionTrigger,
  onNavigateTab,
}) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'briefing' | 'commands'
  const [input, setInput] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'maya',
      text: `Maya Operations Brain online across all ${activeAppsCount} portfolio apps and 11 external business API domains. Ask me for full business reports, app/page/feature analytics, multi-app workflows, emails, banking, taxes, HR, or compliance tasks.`,
      intent: 'ready',
      executedTools: [],
    },
  ]);

  const feedEndRef = useRef(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      setSpeechSupported(true);
    }
  }, []);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages]);

  const speakBriefing = (text) => {
    if (!speechSupported || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.05;
    utterance.pitch = 1.08;
    const voices = window.speechSynthesis.getVoices();
    const naturalVoice =
      voices.find(
        (v) =>
          v.lang.includes('en') &&
          (v.name.includes('Samantha') || v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Siri'))
      ) || voices[0];
    if (naturalVoice) utterance.voice = naturalVoice;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const handleVocalBriefing = () => {
    const bal = typeof treasuryBalance === 'number' ? Math.round(treasuryBalance).toLocaleString() : '14,890';
    const mp = typeof marginPct === 'number' ? marginPct : 99.7;
    const briefingText = `Executive update: SentAient Pyramid operating at ${mp}% margin. Treasury holds ${bal} dollars. All ${activeAppsCount} portfolio apps and business APIs are standing by.`;
    speakBriefing(briefingText);
  };

  const handleStopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const startVoiceInput = () => {
    if (typeof window === 'undefined') return;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.onstart = () => setIsListening(true);
    rec.onend = () => setIsListening(false);
    rec.onerror = () => setIsListening(false);
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript;
      if (transcript) {
        sendChatCommand(transcript);
      }
    };
    rec.start();
  };

  const sendChatCommand = async (rawPrompt, { approved = false, connectorOverride = null } = {}) => {
    const promptText = String(rawPrompt || input).trim();
    if (!promptText || isBusy) return;

    if (!approved) {
      setInput('');
      setMessages((prev) => [
        ...prev,
        { id: `u_${Date.now()}`, role: 'user', text: promptText },
      ]);
    }
    setActiveTab('chat');
    setIsBusy(true);

    try {
      await collectAndSyncTelemetry();
      const res = await fetch(apiUrl('/api/maya/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: promptText,
          approved,
          connector_override: connectorOverride,
        }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      const replyMsg = {
        id: `m_${Date.now()}`,
        role: 'maya',
        text: data.reply || 'Command executed.',
        intent: data.intent,
        executedTools: data.executed_tools || [],
        structuredData: data.structured_data || null,
        approvalRequest: data.approval_request || null,
        suggestedActions: data.suggested_actions || [],
      };
      setMessages((prev) => [...prev, replyMsg]);
      if (voiceEnabled) speakBriefing(replyMsg.text);
    } catch {
      const fallback = await runFallbackEcosystemOrchestration(promptText);
      const replyText =
        fallback?.cohesiveBriefing ||
        `Prepared offline orchestration plan for "${promptText}". Start pyramid/backend/start_server.py on port 8085 for live tool execution.`;
      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'maya',
          text: replyText,
          intent: 'offline_fallback',
          executedTools: ['ecosystemBridge.fallback'],
          structuredData: fallback?.steps?.length ? { chain: fallback } : null,
        },
      ]);
    } finally {
      setIsBusy(false);
    }
  };

  const quickChips = [
    { label: 'Full Business & 14-App Report', prompt: 'Give me a full business report across all 14 apps, revenue, traffic, pages, and features' },
    { label: 'Traffic & Feature Matrix', prompt: 'Show user traffic, page dwell, and feature usage analytics' },
    { label: 'Legal + Liquid + Autopilot Deal', prompt: 'Orchestrate LegalEagle, Liquid, and Autopilot to close a new enterprise SaaS deal' },
    { label: 'Check Banks & Tax Reserve', prompt: 'Calculate 25% IRS tax escrow reserve and check Plaid bank balances' },
    { label: 'Run C-Suite Strategy DAG', prompt: 'Run C-Suite DAG strategy plan to scale Q4 enterprise ARR' },
    { label: 'Preview HR Payroll (Gusto)', prompt: 'Preview Gusto payroll run for executive sign-off' },
  ];

  const quickActions = [
    { id: 'autopilot', label: 'Launch Video & SEO Campaign', app: 'Autopilot', desc: '3 SEO videos & topic cluster' },
    { id: 'legaleagle', label: 'Commercial Contract Redline', app: 'LegalEagle', desc: 'Clause rubric & liability check' },
    { id: 'lim_quant', label: 'Harvest Tax Loss & Roll Yield', app: 'Contango Quant', desc: 'VIX contango roll yield capture' },
    { id: 'sphinx_security', label: 'Parcel Recon & Defense Audit', app: 'Sphinx', desc: 'Geospatial & zero-day scan' },
    { id: 'finance_app', label: 'GAAP Ledger & Tax Escrow', app: 'Liquid', desc: 'Reconcile treasury & 25% tax hold' },
    { id: 'lightspeed', label: 'Edge Security & CSP Check', app: 'LightSpeed', desc: 'Zero-trust headers & SLA audit' },
  ];

  return (
    <div className="w-full bg-[#0a0f1d]/95 backdrop-blur-xl border border-cyan-500/35 rounded-2xl p-4 sm:p-5 shadow-2xl shadow-cyan-950/40 text-slate-100 font-sans relative overflow-hidden">
      <div
        className={`absolute top-0 right-0 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none transition-opacity duration-700 ${
          isSpeaking || isBusy ? 'opacity-100 animate-pulse' : 'opacity-40'
        }`}
      />

      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-cyan-500/20 relative z-10">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div
              className={`w-12 h-12 rounded-xl bg-gradient-to-tr from-cyan-600 via-purple-600 to-amber-500 p-0.5 shadow-lg shadow-cyan-500/20 ${
                isSpeaking ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-black animate-pulse' : ''
              }`}
            >
              <div className="w-full h-full bg-[#0a101d] rounded-[10px] flex items-center justify-center relative">
                <Icon name="Bot" size={24} className="text-cyan-400" />
              </div>
            </div>
            <span className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${isSpeaking ? 'bg-amber-400' : 'bg-emerald-400'} opacity-75`} />
              <span className={`relative inline-flex rounded-full h-3.5 w-3.5 ${isSpeaking ? 'bg-amber-500' : 'bg-emerald-500'} border-2 border-slate-900`} />
            </span>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-bold text-sm text-white">Maya Operations Brain</h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-500/30 font-semibold">
                {activeAppsCount}-App Executive Orchestrator
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono">
              Reports • Cross-App Workflows • Email • Banking • Taxes • HR • Compliance • Strategy
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all ${
              voiceEnabled
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            Auto-Voice: {voiceEnabled ? 'ON' : 'OFF'}
          </button>

          {isSpeaking ? (
            <button
              type="button"
              onClick={handleStopSpeaking}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-semibold hover:bg-amber-500/30"
            >
              <Icon name="VolumeX" size={14} />
              <span>Mute</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleVocalBriefing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-md shadow-cyan-900/30"
            >
              <Icon name="Volume2" size={14} />
              <span>Briefing</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs border-b border-slate-800 pb-2 relative z-10">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`px-3 py-1 rounded-md font-semibold transition-all ${
              activeTab === 'chat' ? 'bg-cyan-500 text-black shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            Command Chatbot
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('briefing')}
            className={`px-3 py-1 rounded-md font-semibold transition-all ${
              activeTab === 'briefing' ? 'bg-cyan-500 text-black shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            Fleet Telemetry
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('commands')}
            className={`px-3 py-1 rounded-md font-semibold transition-all ${
              activeTab === 'commands' ? 'bg-cyan-500 text-black shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            Direct App Dispatch
          </button>
        </div>

        {onNavigateTab && (
          <div className="flex items-center gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="text-cyan-400 hover:underline font-mono"
            >
              Open Full Reports →
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('integrations')}
              className="text-purple-400 hover:underline font-mono"
            >
              External APIs →
            </button>
          </div>
        )}
      </div>

      {/* Tab 1: Interactive Maya Command Chatbot */}
      {activeTab === 'chat' && (
        <div className="space-y-3 relative z-10">
          {/* Message Feed */}
          <div className="max-h-80 overflow-y-auto space-y-2.5 pr-1">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-3 rounded-xl text-xs leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-cyan-950/50 border border-cyan-500/30 text-cyan-100 ml-8'
                    : 'bg-[#0d1629]/90 border border-slate-800 text-slate-200 mr-4'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono text-[10px] uppercase font-bold text-cyan-400">
                    {m.role === 'user' ? 'Executive Owner' : 'Maya Operations Brain'}
                  </span>
                  {m.executedTools && m.executedTools.length > 0 && (
                    <span className="font-mono text-[10px] text-emerald-400">
                      [{m.executedTools.join(', ')}]
                    </span>
                  )}
                </div>
                <p>{m.text}</p>

                {/* Inline Multi-App Chain Deliverables */}
                {m.structuredData?.chain?.steps && m.structuredData.chain.steps.length > 0 && (
                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {m.structuredData.chain.steps.map((s) => (
                      <div key={s.app_id} className="p-2 rounded-lg bg-slate-900/80 border border-slate-700/80 text-[11px]">
                        <div className="font-bold text-cyan-300">{s.app_name || s.app_id}</div>
                        <div className="text-slate-400 font-mono text-[10px]">{s.deliverable_title || s.summary}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Inline Executive KPI Snapshot */}
                {m.structuredData?.executive_kpis && (
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[10px]">
                    <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                      Rev: <strong className="text-amber-400">${m.structuredData.executive_kpis.gross_revenue_dollars.toLocaleString()}</strong>
                    </div>
                    <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                      Apps: <strong className="text-emerald-400">{m.structuredData.executive_kpis.available_portfolio_apps}/{m.structuredData.executive_kpis.total_portfolio_apps}</strong>
                    </div>
                    <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                      Traffic: <strong className="text-cyan-400">{m.structuredData.executive_kpis.total_sessions} sess</strong>
                    </div>
                    <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                      APIs: <strong className="text-purple-400">{m.structuredData.executive_kpis.external_connectors_ready}/{m.structuredData.executive_kpis.external_connectors_total}</strong>
                    </div>
                  </div>
                )}

                {/* Inline Human-in-the-Loop Approval Gate */}
                {m.approvalRequest && (
                  <div className="mt-2.5 p-2.5 rounded-lg bg-amber-950/40 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-amber-300">
                      Approval Gate: {m.approvalRequest.connector_name} → {m.approvalRequest.operation} ({m.approvalRequest.risk_level})
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          sendChatCommand(m.approvalRequest.original_message || 'Approve action', {
                            approved: true,
                            connectorOverride: m.approvalRequest.call_spec,
                          })
                        }
                        className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                      >
                        Approve &amp; Execute
                      </button>
                    </div>
                  </div>
                )}

                {/* Follow-up Action Chips */}
                {m.suggestedActions && m.suggestedActions.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.suggestedActions.map((act) => (
                      <button
                        key={act.label}
                        type="button"
                        onClick={() => sendChatCommand(act.prompt)}
                        className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] text-cyan-300 font-semibold"
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div ref={feedEndRef} />
          </div>

          {/* Quick Prompt Bar */}
          <div className="flex flex-wrap gap-1.5">
            {quickChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => sendChatCommand(chip.prompt)}
                className="px-2.5 py-1 rounded-full bg-slate-900/90 hover:bg-cyan-950/70 border border-slate-700 hover:border-cyan-500/40 text-[11px] text-slate-300 hover:text-cyan-200 transition-all"
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Command Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendChatCommand(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              aria-label="Command Maya Operations Brain"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tell Maya what to report, orchestrate across all 14 apps, email, reconcile, file, or execute..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <button
              type="button"
              aria-label="Voice Command"
              onClick={startVoiceInput}
              className={`p-2.5 rounded-xl border transition-all ${
                isListening
                  ? 'bg-rose-600 border-rose-400 text-white animate-pulse'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <Icon name="Mic" size={16} />
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-extrabold text-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              <Icon name={isBusy ? 'Loader2' : 'Send'} size={14} className={isBusy ? 'animate-spin' : ''} />
              <span>{isBusy ? 'Running...' : 'Execute'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Tab 2: Live Status */}
      {activeTab === 'briefing' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
            <span className="text-[10px] text-slate-400 block font-mono uppercase">Treasury Pool</span>
            <span className="font-mono font-bold text-amber-400 text-sm">
              {typeof treasuryBalance === 'number'
                ? `$${treasuryBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                : '—'}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
            <span className="text-[10px] text-slate-400 block font-mono uppercase">Fleet Margin</span>
            <span className="font-mono font-bold text-cyan-400 text-sm">{marginPct ?? 99.7}%</span>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
            <span className="text-[10px] text-slate-400 block font-mono uppercase">Solvency Health</span>
            <span className="font-mono font-bold text-emerald-400 text-sm">{solvencyScore ?? 99.8}%</span>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
            <span className="text-[10px] text-slate-400 block font-mono uppercase">Portfolio Mesh</span>
            <span className="font-mono font-bold text-purple-400 text-sm">{activeAppsCount}/14 Online</span>
          </div>
        </div>
      )}

      {/* Tab 3: Direct App Dispatch */}
      {activeTab === 'commands' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {quickActions.map((action) => (
            <button
              key={action.id}
              type="button"
              onClick={async () => {
                if (onActionTrigger) onActionTrigger(action.id);
                await sendChatCommand(`Run ${action.label} on ${action.app}`);
              }}
              className="p-2.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:border-cyan-500/40 hover:bg-[#0c1527] transition-all text-left flex items-start justify-between group"
            >
              <div>
                <span className="text-[10px] font-mono text-cyan-400 block">{action.app}</span>
                <span className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors block">
                  {action.label}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">{action.desc}</span>
              </div>
              <Icon name="ArrowUpRight" size={14} className="text-slate-500 group-hover:text-cyan-400 shrink-0 mt-1" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
