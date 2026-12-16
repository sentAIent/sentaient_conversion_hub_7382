import React from 'react';
import {
  Volume2,
  VolumeX,
  Pause,
  Play,
  Square,
  MessageSquare,
  MessageSquareOff,
  Eye,
  EyeOff,
  SlidersHorizontal,
  Smile,
  ZapOff,
  Trash2,
  Check,
} from 'lucide-react';

const MODE_PRESETS = [
  { id: 'full', label: 'Voice + Text', hint: 'Gemini chat + neural voice', accent: 'cyan' },
  { id: 'text_only', label: 'Text Only • 0 Voice Credits', hint: 'Pause all voice synthesis', accent: 'amber' },
  { id: 'voice_only', label: 'Voice Only • Hide Text', hint: 'Hide text transcript feed', accent: 'indigo' },
  { id: 'standby', label: 'All Paused • 0 AI Compute', hint: 'Pause both voice & text AI', accent: 'rose' },
];

function getActiveModeMeta(voicePaused, textPaused, textFeedHidden, isLightTheme = false) {
  if (isLightTheme) {
    if (voicePaused && textPaused) {
      return { id: 'standby', label: 'ALL PAUSED', cls: 'bg-rose-100 text-rose-900 border-rose-500/50' };
    }
    if (voicePaused) {
      return { id: 'text_only', label: 'TEXT ONLY', cls: 'bg-amber-100 text-amber-950 border-amber-500/70' };
    }
    if (textPaused) {
      return { id: 'text_paused', label: 'TEXT PAUSED', cls: 'bg-rose-100 text-rose-900 border-rose-500/50' };
    }
    if (textFeedHidden) {
      return { id: 'voice_only', label: 'VOICE ONLY', cls: 'bg-indigo-100 text-indigo-900 border-indigo-400/60' };
    }
    return { id: 'full', label: 'FULL AI', cls: 'bg-sky-100 text-sky-900 border-sky-400/60' };
  }
  if (voicePaused && textPaused) {
    return { id: 'standby', label: 'ALL PAUSED', cls: 'bg-rose-500/20 text-rose-200 border-rose-400/40' };
  }
  if (voicePaused) {
    return { id: 'text_only', label: 'TEXT ONLY', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/40' };
  }
  if (textPaused) {
    return { id: 'text_paused', label: 'TEXT PAUSED', cls: 'bg-rose-500/20 text-rose-200 border-rose-400/40' };
  }
  if (textFeedHidden) {
    return { id: 'voice_only', label: 'VOICE ONLY', cls: 'bg-indigo-500/25 text-indigo-200 border-indigo-400/40' };
  }
  return { id: 'full', label: 'FULL AI', cls: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/30' };
}

export function MayaMediaControlsBar({
  voicePaused,
  textPaused,
  textFeedHidden,
  lipSyncEnabled = true,
  lipSyncIntensity = 'balanced',
  audioPlaybackPaused,
  isSpeaking,
  isSynthesizingVoice,
  isPanelOpen,
  isLightTheme = false,
  onToggleVoicePaused,
  onToggleLipSync,
  onChangeLipSyncIntensity,
  onPausePlayback,
  onResumePlayback,
  onStopAudioNow,
  onToggleTextPaused,
  onToggleMediaPanel,
}) {
  const modeMeta = getActiveModeMeta(voicePaused, textPaused, textFeedHidden, isLightTheme);
  const canTransport = isSpeaking || isSynthesizingVoice || audioPlaybackPaused;

  return (
    <div
      className={`shrink-0 px-3 py-1.5 border-b flex items-center justify-between gap-1.5 flex-wrap ${
        isLightTheme ? 'border-slate-200 bg-slate-100/95' : 'border-white/10 bg-[#080f22]'
      }`}
    >
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={onToggleVoicePaused}
          title={
            voicePaused
              ? 'Unpause Audio (Enable Gemini Neural Voice)'
              : 'Pause Audio (Text-Only Mode, 0 Voice Credits)'
          }
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-mono cursor-pointer transition ${
            voicePaused
              ? isLightTheme
                ? 'bg-amber-100 border-amber-500/70 text-amber-950 hover:bg-amber-200/80'
                : 'bg-amber-500/20 border-amber-400/45 text-amber-200 hover:bg-amber-500/30'
              : isLightTheme
              ? 'bg-sky-100 border-sky-400/60 text-sky-900 hover:bg-sky-200/80'
              : 'bg-cyan-500/15 border-cyan-400/35 text-cyan-200 hover:bg-cyan-500/25'
          }`}
        >
          {voicePaused ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
          <span>Audio: {voicePaused ? 'PAUSED' : 'ON'}</span>
        </button>

        {canTransport && (
          <div
            className={`inline-flex items-center gap-1 border rounded-full px-1.5 py-0.5 ${
              isLightTheme ? 'bg-white border-slate-300 text-slate-800' : 'bg-white/5 border-white/10'
            }`}
          >
            {isSpeaking && (
              <button
                type="button"
                onClick={audioPlaybackPaused ? onResumePlayback : onPausePlayback}
                title={audioPlaybackPaused ? 'Resume Audio Playback' : 'Pause Audio Playback Mid-Speech'}
                className={`cursor-pointer ${
                  isLightTheme ? 'text-slate-800 hover:text-indigo-700' : 'text-cyan-200 hover:text-white'
                }`}
              >
                {audioPlaybackPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              </button>
            )}
            <button
              type="button"
              onClick={onStopAudioNow}
              title="Stop & Cancel Audio"
              className={`cursor-pointer ${
                isLightTheme ? 'text-rose-700 hover:text-rose-900' : 'text-rose-300 hover:text-rose-200'
              }`}
            >
              <Square className="w-2.5 h-2.5" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleTextPaused}
          title={
            textPaused
              ? 'Unpause Text AI Generation'
              : 'Pause Text AI (0 LLM Compute — Queue Drafts Locally)'
          }
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-mono cursor-pointer transition ${
            textPaused
              ? isLightTheme
                ? 'bg-rose-100 border-rose-500/50 text-rose-900 hover:bg-rose-200/80'
                : 'bg-rose-500/20 border-rose-400/45 text-rose-200 hover:bg-rose-500/30'
              : isLightTheme
              ? 'bg-emerald-100 border-emerald-500/50 text-emerald-900 hover:bg-emerald-200/80'
              : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/25'
          }`}
        >
          {textPaused ? <MessageSquareOff className="w-3 h-3" /> : <MessageSquare className="w-3 h-3" />}
          <span>Text: {textPaused ? 'PAUSED' : 'ON'}</span>
        </button>

        {onToggleLipSync && (
          <button
            type="button"
            data-testid="maya-lipsync-toggle"
            aria-pressed={lipSyncEnabled}
            onClick={onToggleLipSync}
            title={
              lipSyncEnabled
                ? 'Turn off avatar mouth lip-sync (voice keeps playing)'
                : 'Turn on avatar mouth lip-sync'
            }
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-mono cursor-pointer transition ${
              lipSyncEnabled
                ? isLightTheme
                  ? 'bg-sky-100 border-sky-400/60 text-sky-900 hover:bg-sky-200/80'
                  : 'bg-cyan-500/15 border-cyan-400/35 text-cyan-200 hover:bg-cyan-500/25'
                : isLightTheme
                ? 'bg-amber-100 border-amber-500/70 text-amber-950 hover:bg-amber-200/80'
                : 'bg-slate-800/80 border-amber-400/40 text-amber-200 hover:bg-slate-700/80'
            }`}
          >
            <Smile className="w-3 h-3" />
            <span>Lip Sync: {lipSyncEnabled ? 'ON' : 'OFF'}</span>
          </button>
        )}

        {onToggleLipSync && lipSyncEnabled && onChangeLipSyncIntensity && (() => {
          const nextIntensity =
            lipSyncIntensity === 'subtle'
              ? 'balanced'
              : lipSyncIntensity === 'balanced'
              ? 'expressive'
              : 'subtle';
          const intensityLabel =
            lipSyncIntensity === 'subtle'
              ? 'Subtle'
              : lipSyncIntensity === 'expressive'
              ? 'Expressive'
              : 'Balanced';
          return (
            <button
              type="button"
              data-testid="maya-lipsync-intensity"
              onClick={() => onChangeLipSyncIntensity(nextIntensity)}
              title={`Lip-sync mouth motion intensity: ${intensityLabel} (click to cycle Subtle / Balanced / Expressive)`}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-mono cursor-pointer transition ${
                isLightTheme
                  ? 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                  : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
              }`}
            >
              <span>{intensityLabel}</span>
            </button>
          );
        })()}
      </div>

      <button
        type="button"
        onClick={onToggleMediaPanel}
        title="Open Audio, Text & AI Compute Controls"
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-mono cursor-pointer transition ${
          isPanelOpen
            ? 'bg-indigo-600 text-white border-indigo-600'
            : `${modeMeta.cls} ${isLightTheme ? 'hover:brightness-95' : 'hover:brightness-125'}`
        }`}
      >
        <SlidersHorizontal className="w-2.5 h-2.5" />
        <span>{modeMeta.label}</span>
      </button>
    </div>
  );
}

export function MayaMediaControlsDrawer({
  voicePaused,
  textPaused,
  textFeedHidden,
  textScrollPaused,
  autoPauseOnHidden,
  lipSyncEnabled = true,
  lipSyncIntensity = 'balanced',
  audioPlaybackPaused,
  isSpeaking,
  isSynthesizingVoice,
  ttsCallsSaved,
  queuedCount,
  hasLastMayaReply,
  singleColumn = false,
  onApplyModePreset,
  onToggleVoicePaused,
  onToggleLipSync,
  onChangeLipSyncIntensity,
  onPausePlayback,
  onResumePlayback,
  onStopAudioNow,
  onSpeakLastReply,
  onToggleTextPaused,
  onUpdateModality,
  onResumeAndFlushQueue,
  onClearQueue,
  onClose,
}) {
  const activeMode = getActiveModeMeta(voicePaused, textPaused, textFeedHidden).id;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 border-b border-white/10 bg-[#0b1328] space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[10px] font-mono uppercase text-cyan-300 inline-flex items-center gap-1.5">
          <ZapOff className="w-3 h-3" /> Audio, Text & Compute Controls
        </span>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200">
            {ttsCallsSaved} TTS call{ttsCallsSaved === 1 ? '' : 's'} saved
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-semibold cursor-pointer"
            >
              <Check className="w-3 h-3" /> Done
            </button>
          )}
        </div>
      </div>

      {/* Quick Mode Presets */}
      <div className={`grid ${singleColumn ? 'grid-cols-1' : 'grid-cols-2'} gap-1.5`}>
        {MODE_PRESETS.map((preset) => {
          const isActive = activeMode === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyModePreset(preset.id)}
              className={`text-left px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
                isActive
                  ? 'bg-indigo-500/25 border-indigo-400 text-white'
                  : 'bg-black/35 border-white/10 text-slate-300 hover:bg-white/5'
              }`}
            >
              <div className="text-[11px] font-semibold leading-tight">{preset.label}</div>
              <div className="text-[9px] text-slate-400 leading-tight mt-0.5">{preset.hint}</div>
            </button>
          );
        })}
      </div>

      {/* Audio & Voice Section */}
      <div className="p-2.5 rounded-xl bg-black/35 border border-white/10 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold text-white">Voice Synthesis (Gemini TTS)</div>
            <div className="text-[10px] text-slate-400">
              {voicePaused ? 'Paused — 0 voice credits used (Text-Only).' : 'Active — speaking responses aloud.'}
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleVoicePaused}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer shrink-0 ${
              voicePaused
                ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                : 'bg-amber-500/20 border border-amber-400/40 text-amber-200 hover:bg-amber-500/30'
            }`}
          >
            {voicePaused ? 'Unpause Voice' : 'Pause Voice'}
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            disabled={!isSpeaking}
            onClick={audioPlaybackPaused ? onResumePlayback : onPausePlayback}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-40 text-[10px] text-slate-100 cursor-pointer"
          >
            {audioPlaybackPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            <span>{audioPlaybackPaused ? 'Resume Playback' : 'Pause Playback'}</span>
          </button>
          <button
            type="button"
            disabled={!isSpeaking && !isSynthesizingVoice && !audioPlaybackPaused}
            onClick={onStopAudioNow}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-rose-500/25 disabled:opacity-40 text-[10px] text-rose-200 cursor-pointer"
          >
            <Square className="w-2.5 h-2.5" />
            <span>Stop Audio</span>
          </button>
          <button
            type="button"
            disabled={!hasLastMayaReply}
            onClick={onSpeakLastReply}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/35 disabled:opacity-40 text-[10px] text-indigo-200 cursor-pointer"
          >
            <Volume2 className="w-3 h-3" />
            <span>Speak Last Reply</span>
          </button>
        </div>

        <label className="flex items-center gap-2 text-[10px] text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={autoPauseOnHidden}
            onChange={(e) => onUpdateModality({ autoPauseOnHidden: e.target.checked })}
            className="rounded border-white/25 bg-black/50 accent-indigo-500 cursor-pointer"
          />
          <span>Auto-pause audio when browser tab is hidden</span>
        </label>

        <label className="flex items-center gap-2 text-[10px] text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={lipSyncEnabled}
            onChange={(e) => {
              if (onToggleLipSync && e.target.checked !== lipSyncEnabled) {
                onToggleLipSync();
              } else {
                onUpdateModality({ lipSyncEnabled: e.target.checked });
              }
            }}
            className="rounded border-white/25 bg-black/50 accent-cyan-400 cursor-pointer"
          />
          <span>Avatar mouth lip-sync while speaking (turn off to keep mouth still during speech)</span>
        </label>

        <div className={`flex items-center justify-between gap-2 pt-1 ${!lipSyncEnabled ? 'opacity-45 pointer-events-none' : ''}`}>
          <span className="text-[10px] text-slate-400">Mouth motion intensity</span>
          <div className="inline-flex items-center gap-1">
            {[
              { id: 'subtle', label: 'Subtle' },
              { id: 'balanced', label: 'Balanced' },
              { id: 'expressive', label: 'Expressive' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={!lipSyncEnabled}
                onClick={() =>
                  onChangeLipSyncIntensity
                    ? onChangeLipSyncIntensity(opt.id)
                    : onUpdateModality({ lipSyncIntensity: opt.id })
                }
                className={`px-2 py-0.5 rounded border text-[10px] font-mono cursor-pointer transition ${
                  lipSyncIntensity === opt.id
                    ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-100 font-bold'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Text & Chat Section */}
      <div className="p-2.5 rounded-xl bg-black/35 border border-white/10 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold text-white">Text AI & Transcript</div>
            <div className="text-[10px] text-slate-400">
              {textPaused ? 'Paused — 0 LLM calls; drafts queue locally.' : 'Active — Gemini text responses enabled.'}
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTextPaused}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer shrink-0 ${
              textPaused
                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                : 'bg-rose-500/20 border border-rose-400/40 text-rose-200 hover:bg-rose-500/30'
            }`}
          >
            {textPaused ? 'Unpause Text AI' : 'Pause Text AI'}
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onUpdateModality({ textFeedHidden: !textFeedHidden })}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] cursor-pointer ${
              textFeedHidden
                ? 'bg-indigo-500/25 border-indigo-400/45 text-indigo-200'
                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
            }`}
          >
            {textFeedHidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            <span>{textFeedHidden ? 'Show Text Feed' : 'Hide / Pause Text Feed'}</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateModality({ textScrollPaused: !textScrollPaused })}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] cursor-pointer ${
              textScrollPaused
                ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Pause className="w-2.5 h-2.5" />
            <span>{textScrollPaused ? 'Auto-Scroll Frozen' : 'Freeze Auto-Scroll'}</span>
          </button>
        </div>

        {queuedCount > 0 && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/30 text-[10px]">
            <span className="text-amber-200 font-medium">
              {queuedCount} queued draft{queuedCount === 1 ? '' : 's'} (0 AI compute used)
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onResumeAndFlushQueue}
                className="px-2 py-0.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
              >
                Resume & Send
              </button>
              <button
                type="button"
                onClick={onClearQueue}
                title="Discard Queued Drafts"
                className="p-0.5 text-slate-300 hover:text-rose-300 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
