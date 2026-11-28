import React, { useState, useEffect } from 'react';
import Icon from './AppIcon';

export default function MayaExecutiveAvatar({
  treasuryBalance = 14890.50,
  solvencyScore = 99.8,
  marginPct = 99.7,
  activeAppsCount = 9,
  onActionTrigger
}) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [lastMessage, setLastMessage] = useState(
    "Apex Executive Concierge online. All 9 portfolio apps interconnected and ready to execute."
  );
  const [activeTab, setActiveTab] = useState('briefing'); // 'briefing' | 'commands' | 'bundles'

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      setSpeechSupported(true);
    }
  }, []);

  const speakBriefing = (text) => {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.05;
    utterance.pitch = 1.1;

    // Pick a natural voice if available
    const voices = window.speechSynthesis.getVoices();
    const naturalVoice = voices.find(
      (v) => v.lang.includes('en') && (v.name.includes('Samantha') || v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Siri'))
    ) || voices[0];
    if (naturalVoice) utterance.voice = naturalVoice;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
    setLastMessage(text);
  };

  const handleVocalBriefing = () => {
    const briefingText = `Executive update: SentAient Pyramid operating at ${marginPct}% margin. Fleet treasury holds ${Math.round(treasuryBalance).toLocaleString()} dollars. All ${activeAppsCount} portfolio applications are connected with zero dispute flags. Ready for your directive.`;
    speakBriefing(briefingText);
  };

  const handleStopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const quickActions = [
    { id: 'autopilot', label: 'Launch Remotion Video Campaign', app: 'Autopilot', desc: 'Generate 3 SEO videos & topic cluster' },
    { id: 'legaleagle', label: 'Commercial Contract Redline', app: 'LegalEagle', desc: '10-point clause rubric & liability check' },
    { id: 'lim_clone', label: 'Harvest Tax Loss & Roll Yield', app: 'Lim Quant', desc: 'VIX contango roll yield capture' },
    { id: 'sphinx', label: 'OWASP Zero-Day Security Scan', app: 'Sphinx Core', desc: 'Full repository penetration audit' }
  ];

  return (
    <div className="w-full bg-[#0a0f1d]/90 backdrop-blur-xl border border-cyan-500/30 rounded-2xl p-4 sm:p-5 shadow-2xl shadow-cyan-950/40 text-slate-100 font-sans relative overflow-hidden">
      {/* Background Pulse Ambience */}
      <div className={`absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none transition-opacity duration-700 ${isSpeaking ? 'opacity-100 animate-pulse' : 'opacity-40'}`} />

      {/* Top Bar */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-cyan-500/20">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-tr from-cyan-600 via-purple-600 to-amber-500 p-0.5 shadow-lg shadow-cyan-500/20 ${isSpeaking ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-black animate-pulse' : ''}`}>
              <div className="w-full h-full bg-[#0a101d] rounded-[10px] flex items-center justify-center overflow-hidden relative">
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/20 via-transparent to-purple-500/20" />
                <Icon name="Bot" size={24} className="text-cyan-400 relative z-10" />
              </div>
            </div>
            <span className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${isSpeaking ? 'bg-amber-400' : 'bg-emerald-400'} opacity-75`} />
              <span className={`relative inline-flex rounded-full h-3.5 w-3.5 ${isSpeaking ? 'bg-amber-500' : 'bg-emerald-500'} border-2 border-slate-900`} />
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-white flex items-center gap-1.5">
                Maya 3D Avatar
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-500/30 font-semibold">
                  Apex Concierge
                </span>
              </h3>
            </div>
            <p className="text-[11px] text-slate-400 font-mono">
              Voice-Activated Executive Interface • Mesh Router V2
            </p>
          </div>
        </div>

        {/* Vocal Control Buttons */}
        <div className="flex items-center gap-2">
          {isSpeaking ? (
            <button
              onClick={handleStopSpeaking}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-semibold hover:bg-amber-500/30 transition-all"
            >
              <Icon name="VolumeX" size={14} />
              <span>Mute</span>
            </button>
          ) : (
            <button
              onClick={handleVocalBriefing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-md shadow-cyan-900/30 transition-all"
            >
              <Icon name="Volume2" size={14} />
              <span>Executive Briefing</span>
            </button>
          )}
        </div>
      </div>

      {/* Maya Speech Bubble */}
      <div className="p-3 rounded-xl bg-[#0d1629]/80 border border-cyan-500/20 mb-3 flex items-start gap-2.5">
        <Icon name="Sparkles" size={16} className="text-cyan-400 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-200 leading-relaxed font-sans italic">
          "{lastMessage}"
        </p>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 mb-3 text-xs border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('briefing')}
          className={`px-3 py-1 rounded-md font-semibold transition-all ${activeTab === 'briefing' ? 'bg-cyan-500 text-black shadow' : 'text-slate-400 hover:text-white'}`}
        >
          Fleet Telemetry
        </button>
        <button
          onClick={() => setActiveTab('commands')}
          className={`px-3 py-1 rounded-md font-semibold transition-all ${activeTab === 'commands' ? 'bg-cyan-500 text-black shadow' : 'text-slate-400 hover:text-white'}`}
        >
          Vocal Directives
        </button>
      </div>

      {/* Tab 1: Live Status */}
      {activeTab === 'briefing' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
            <span className="text-[10px] text-slate-400 block font-mono uppercase">Treasury Pool</span>
            <span className="font-mono font-bold text-amber-400 text-sm">
              ${treasuryBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
            <span className="text-[10px] text-slate-400 block font-mono uppercase">Fleet Margin</span>
            <span className="font-mono font-bold text-cyan-400 text-sm">{marginPct}%</span>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
            <span className="text-[10px] text-slate-400 block font-mono uppercase">Solvency Health</span>
            <span className="font-mono font-bold text-emerald-400 text-sm">{solvencyScore}%</span>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
            <span className="text-[10px] text-slate-400 block font-mono uppercase">Portfolio Mesh</span>
            <span className="font-mono font-bold text-purple-400 text-sm">{activeAppsCount}/9 Online</span>
          </div>
        </div>
      )}

      {/* Tab 2: Quick Vocal Directives */}
      {activeTab === 'commands' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {quickActions.map((action) => (
            <button
              key={action.id}
              onClick={async () => {
                const msg = `Dispatching ${action.label} to SentAient ${action.app}.`;
                speakBriefing(msg);
                if (onActionTrigger) onActionTrigger(action.id);
                try {
                  const res = await fetch('/api/mesh/dispatch', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      vertical_id: action.id,
                      title: action.label,
                      budget_dollars: 120.0
                    })
                  });
                  if (res.ok) {
                    const data = await res.json();
                    if (data.success && data.result) {
                      setLastMessage(`${action.app} signed deliverable: ${data.result.deliverable_title} (${data.result.native_signature}).`);
                    }
                  }
                } catch {
                  // Backend offline; local UI vertical selection still applied
                }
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
              <Icon name="ArrowUpRight" size={14} className="text-slate-500 group-hover:text-cyan-400 transition-colors shrink-0 mt-1" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
