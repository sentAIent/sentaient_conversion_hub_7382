import React, { useState } from 'react';
import Icon from './AppIcon';
import MayaAvatarStage from './ecosystem/MayaAvatarStage';
import { loadPronunciations, sharedMayaVoicePlayer } from '../services/mayaEngine';

export default function MayaExecutiveAvatar({
  treasuryBalance = 14890.50,
  solvencyScore = 99.8,
  marginPct = 99.7,
  activeAppsCount = 9,
  onActionTrigger
}) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voicePaused, setVoicePaused] = useState(false);
  const [audioPlaybackPaused, setAudioPlaybackPaused] = useState(false);
  const [textPaused, setTextPaused] = useState(false);
  const [audioAnalyser, setAudioAnalyser] = useState(null);
  const [voiceSourceLabel, setVoiceSourceLabel] = useState('Gemini Neural Voice');
  const [lastMessage, setLastMessage] = useState(
    'Apex Executive Concierge online. All portfolio apps interconnected and ready to execute.'
  );
  const [activeTab, setActiveTab] = useState('briefing'); // 'briefing' | 'commands'

  const speakBriefing = async (text, forceSpeak = false) => {
    if (!textPaused) {
      setLastMessage(text);
    }
    if (voicePaused && !forceSpeak) {
      setVoiceSourceLabel('Audio Paused • Text Only (0 TTS Credits)');
      return;
    }
    const res = await sharedMayaVoicePlayer.speak(text, {
      voiceName: 'Aoede',
      pronunciations: loadPronunciations(),
      onAnalyser: (an) => setAudioAnalyser(an),
      onStart: ({ voiceSource, analyser }) => {
        setAudioPlaybackPaused(false);
        setIsSpeaking(true);
        if (analyser) setAudioAnalyser(analyser);
        setVoiceSourceLabel(
          voiceSource === 'gemini' ? 'Gemini 2.5 Neural Voice (Aoede)' : 'Browser Fallback Voice'
        );
      },
      onError: () => {
        setAudioPlaybackPaused(false);
        setIsSpeaking(false);
        setVoiceSourceLabel('Gemini Voice Busy');
      },
      onEnd: () => {
        setAudioPlaybackPaused(false);
        setIsSpeaking(false);
      },
    });
    if (res?.voiceSource === 'browser') {
      setVoiceSourceLabel('Browser Fallback Voice');
    }
  };

  const handleVocalBriefing = () => {
    const briefingText = `Executive update: SentAient Pyramid operating at ${marginPct}% margin. Fleet treasury holds ${Math.round(
      treasuryBalance
    ).toLocaleString()} dollars. All ${activeAppsCount} portfolio applications are connected with zero dispute flags. Ready for your directive.`;
    speakBriefing(briefingText);
  };

  const handleStopSpeaking = () => {
    sharedMayaVoicePlayer.stop();
    setAudioPlaybackPaused(false);
    setIsSpeaking(false);
  };

  const handleToggleVoicePaused = () => {
    const next = !voicePaused;
    setVoicePaused(next);
    if (next) {
      handleStopSpeaking();
      setVoiceSourceLabel('Audio Paused • Text Only (0 TTS Credits)');
    } else {
      setVoiceSourceLabel('Gemini Neural Voice');
    }
  };

  const handleTogglePlaybackPause = async () => {
    if (audioPlaybackPaused) {
      await sharedMayaVoicePlayer.resumePlayback();
      setAudioPlaybackPaused(false);
      setVoiceSourceLabel('Gemini 2.5 Neural Voice (Aoede)');
    } else {
      await sharedMayaVoicePlayer.pausePlayback();
      setAudioPlaybackPaused(true);
      setVoiceSourceLabel('Audio Playback Paused');
    }
  };

  const quickActions = [
    { id: 'autopilot', label: 'Launch Remotion Video Campaign', app: 'Autopilot', desc: 'Generate 3 SEO videos & topic cluster' },
    { id: 'legaleagle', label: 'Commercial Contract Redline', app: 'LegalEagle', desc: '10-point clause rubric & liability check' },
    { id: 'lim_clone', label: 'Harvest Tax Loss & Roll Yield', app: 'Lim Quant', desc: 'VIX contango roll yield capture' },
    { id: 'sphinx', label: 'Parcel Recon & Cap-Rate Audit', app: 'Sphinx Real Estate', desc: 'Geospatial zoning, NOI & deal telemetry' }
  ];

  return (
    <div className="w-full bg-[#0a0f1d]/90 backdrop-blur-xl border border-cyan-500/30 rounded-2xl p-4 sm:p-5 shadow-2xl shadow-cyan-950/40 text-slate-100 font-sans relative overflow-hidden">
      {/* Background Pulse Ambience */}
      <div
        className={`absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none transition-opacity duration-700 ${
          isSpeaking ? 'opacity-100 animate-pulse' : 'opacity-40'
        }`}
      />

      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-cyan-500/20">
        <div className="flex items-center gap-3">
          <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-cyan-400/40 shadow-lg shadow-cyan-500/20 shrink-0">
            <MayaAvatarStage
              avatarUrl="/avatars/vrm1-sample.vrm"
              framing="portrait"
              showExpressionBar={false}
              isSpeaking={isSpeaking && !audioPlaybackPaused}
              audioAnalyser={audioAnalyser}
              emotion="happy"
              gesture={isSpeaking && !audioPlaybackPaused ? 'nod' : 'idle'}
              className="w-16 h-16"
            />
            <span className="absolute bottom-1 right-1 flex h-2.5 w-2.5">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full ${
                  isSpeaking && !audioPlaybackPaused ? 'bg-amber-400' : 'bg-emerald-400'
                } opacity-75`}
              />
              <span
                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                  isSpeaking && !audioPlaybackPaused ? 'bg-amber-500' : 'bg-emerald-500'
                } border border-slate-900`}
              />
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
              {voiceSourceLabel} • Mesh Router V2
            </p>
          </div>
        </div>

        {/* Vocal & Text Modality Control Buttons */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={handleToggleVoicePaused}
            title={voicePaused ? 'Unpause Audio (Enable Gemini Voice)' : 'Pause Audio (Text-Only, 0 Voice Credits)'}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
              voicePaused
                ? 'bg-amber-500/20 border-amber-400/40 text-amber-200 hover:bg-amber-500/30'
                : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-cyan-500/40'
            }`}
          >
            <Icon name={voicePaused ? 'VolumeX' : 'Volume2'} size={13} />
            <span>{voicePaused ? 'Text-Only' : 'Audio ON'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTextPaused((v) => !v)}
            title={textPaused ? 'Show & Unpause Text' : 'Pause & Hide Text'}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
              textPaused
                ? 'bg-rose-500/20 border-rose-400/40 text-rose-200 hover:bg-rose-500/30'
                : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-emerald-500/40'
            }`}
          >
            <Icon name={textPaused ? 'MessageSquareOff' : 'MessageSquare'} size={13} />
            <span>{textPaused ? 'Text Paused' : 'Text ON'}</span>
          </button>

          {isSpeaking ? (
            <>
              <button
                type="button"
                onClick={handleTogglePlaybackPause}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-semibold hover:bg-cyan-500/30 transition-all cursor-pointer"
              >
                <Icon name={audioPlaybackPaused ? 'Play' : 'Pause'} size={13} />
                <span>{audioPlaybackPaused ? 'Resume' : 'Pause'}</span>
              </button>
              <button
                type="button"
                onClick={handleStopSpeaking}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-semibold hover:bg-amber-500/30 transition-all cursor-pointer"
              >
                <Icon name="Square" size={12} />
                <span>Stop</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleVocalBriefing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-md shadow-cyan-900/30 transition-all cursor-pointer"
            >
              <Icon name="Volume2" size={14} />
              <span>{voicePaused ? 'Run Briefing (Text)' : 'Executive Briefing'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Maya Speech Bubble */}
      <div className="p-3 rounded-xl bg-[#0d1629]/80 border border-cyan-500/20 mb-3 flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <Icon name="Sparkles" size={16} className="text-cyan-400 shrink-0 mt-0.5" />
          <p className="text-xs text-slate-200 leading-relaxed font-sans italic">
            {textPaused ? 'Text paused — click "Text Paused" above to resume reading replies.' : `"${lastMessage}"`}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 mb-3 text-xs border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('briefing')}
          className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
            activeTab === 'briefing' ? 'bg-cyan-500 text-black shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          Fleet Telemetry
        </button>
        <button
          onClick={() => setActiveTab('commands')}
          className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
            activeTab === 'commands' ? 'bg-cyan-500 text-black shadow' : 'text-slate-400 hover:text-white'
          }`}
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
              className="p-2.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:border-cyan-500/40 hover:bg-[#0c1527] transition-all text-left flex items-start justify-between group cursor-pointer"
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
