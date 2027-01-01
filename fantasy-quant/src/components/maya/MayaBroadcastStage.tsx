'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
  Mic,
  Radio,
  Sparkles,
} from 'lucide-react';
import type {
  MayaBroadcastProduction,
  MayaSportsAnalyst,
} from '@/lib/maya/mayaSportsNetworkEngine';

interface MayaBroadcastStageProps {
  production: MayaBroadcastProduction;
  onInterject?: (prompt: string) => void;
}

function AnalystSeatPortrait({
  analyst,
  isActive,
  isSpeaking,
}: {
  analyst: MayaSportsAnalyst;
  isActive: boolean;
  isSpeaking: boolean;
}) {
  const [mouthOpen, setMouthOpen] = useState(0.14);

  useEffect(() => {
    if (!isActive || !isSpeaking) {
      setMouthOpen(0.14);
      return;
    }
    const id = window.setInterval(() => {
      setMouthOpen(0.25 + Math.random() * 0.72);
    }, 115);
    return () => window.clearInterval(id);
  }, [isActive, isSpeaking]);

  const mouthH = Math.round(2 + mouthOpen * 8);

  return (
    <div
      className={`relative rounded-xl border p-2.5 transition-all duration-300 ${
        isActive
          ? 'bg-slate-900 scale-[1.03]'
          : 'bg-slate-950/80 border-slate-800 opacity-80'
      }`}
      style={{
        borderColor: isActive ? analyst.accentColor : undefined,
        boxShadow: isActive ? `0 0 22px ${analyst.accentColor}40` : undefined,
      }}
    >
      <div className="flex flex-col items-center text-center gap-1.5">
        <div
          className="relative h-14 w-14 rounded-full border flex items-center justify-center bg-slate-950 overflow-hidden"
          style={{ borderColor: `${analyst.accentColor}88` }}
        >
          <div
            className={`absolute inset-0 opacity-25 ${isActive && isSpeaking ? 'animate-pulse' : ''}`}
            style={{
              background: `radial-gradient(circle at 50% 35%, ${analyst.accentColor}, transparent 70%)`,
            }}
          />
          <svg viewBox="0 0 64 64" className="relative z-10 h-12 w-12" aria-label={analyst.name}>
            <path
              d="M12 60 C14 47, 50 47, 52 60"
              fill={analyst.accentColor}
              fillOpacity="0.28"
              stroke={analyst.accentColor}
              strokeWidth="1.5"
            />
            <circle cx="32" cy="27" r="13.5" fill="#0f172a" stroke={analyst.accentColor} strokeWidth="1.8" />
            <ellipse cx="27" cy="25" rx="2.1" ry="2.1" fill={analyst.accentColor} />
            <ellipse cx="37" cy="25" rx="2.1" ry="2.1" fill={analyst.accentColor} />
            <rect
              x="27"
              y={33 - mouthH / 2}
              width="10"
              height={mouthH}
              rx="3"
              fill={isActive && isSpeaking ? analyst.accentColor : '#64748b'}
            />
          </svg>
          {isActive && (
            <span
              className="absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-slate-950 animate-pulse"
              style={{ backgroundColor: isSpeaking ? '#fbbf24' : '#10b981' }}
            />
          )}
        </div>
        <div className="w-full min-w-0">
          <div className="text-[11px] font-bold text-white truncate">{analyst.name}</div>
          <div
            className="text-[9px] font-mono font-semibold uppercase truncate"
            style={{ color: analyst.accentColor }}
          >
            {analyst.badgeText}
          </div>
          <div className="text-[9px] text-slate-500 truncate">{analyst.archetypeLabel}</div>
        </div>
      </div>
    </div>
  );
}

export function MayaBroadcastStage({ production, onInterject }: MayaBroadcastStageProps) {
  const [activeTurnIdx, setActiveTurnIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1.05);
  const [audioEngine, setAudioEngine] = useState<'sentaient_neural' | 'web_speech'>('web_speech');
  const [interjectText, setInterjectText] = useState('');

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const playingRef = useRef(false);

  const turns = production.turns;
  const currentTurn = turns[activeTurnIdx] || turns[0];

  const stopAllAudio = () => {
    playingRef.current = false;
    setIsPlaying(false);
    setIsSpeaking(false);
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  useEffect(() => {
    stopAllAudio();
    setActiveTurnIdx(0);
    return () => stopAllAudio();
  }, [production.productionId]);

  const speakTurn = async (idx: number, autoAdvance: boolean) => {
    if (idx >= turns.length) {
      stopAllAudio();
      return;
    }
    const turn = turns[idx];
    const speaker = production.cast.find((c) => c.id === turn.speakerId) || production.cast[0];
    setActiveTurnIdx(idx);
    if (muted) {
      setIsSpeaking(false);
      return;
    }

    playingRef.current = true;
    setIsPlaying(true);
    setIsSpeaking(true);

    // 1. Try SentAIent Maya Neural TTS bridge first
    try {
      const bridgeRes = await fetch('/api/maya/tts-bridge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: turn.voiceScript,
          voice: speaker.voiceProfile.mayaTtsVoice,
          speed,
        }),
      });
      const bridgeJson = (await bridgeRes.json().catch(() => null)) as {
        ok?: boolean;
        audioBase64?: string;
        mimeType?: string;
      } | null;

      if (bridgeJson?.ok && bridgeJson.audioBase64 && playingRef.current) {
        setAudioEngine('sentaient_neural');
        const audio = new Audio(
          `data:${bridgeJson.mimeType || 'audio/mpeg'};base64,${bridgeJson.audioBase64}`
        );
        audio.playbackRate = speed;
        audioElRef.current = audio;
        audio.onended = () => {
          if (autoAdvance && playingRef.current && idx + 1 < turns.length) {
            void speakTurn(idx + 1, true);
          } else {
            stopAllAudio();
          }
        };
        audio.onerror = () => stopAllAudio();
        await audio.play();
        return;
      }
    } catch {
      // Seamless Web Speech fallback below
    }

    // 2. Automatic multi-voice Web Speech Synthesis fallback
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && playingRef.current) {
      setAudioEngine('web_speech');
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(turn.voiceScript);
      utter.pitch = speaker.voiceProfile.webSpeechPitch;
      utter.rate = Math.max(0.85, Math.min(1.4, speaker.voiceProfile.webSpeechRate * speed));
      utter.onend = () => {
        if (autoAdvance && playingRef.current && idx + 1 < turns.length) {
          void speakTurn(idx + 1, true);
        } else {
          stopAllAudio();
        }
      };
      utter.onerror = () => stopAllAudio();
      window.speechSynthesis.speak(utter);
    } else {
      stopAllAudio();
    }
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4 shadow-2xl">
      {/* Stage Top Telemetry Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase"
              style={{
                backgroundColor: `${production.formatMeta.accentColor}22`,
                color: production.formatMeta.accentColor,
              }}
            >
              <Radio size={11} className={isPlaying ? 'animate-pulse' : ''} />
              {production.formatMeta.label}
            </span>
            <span className="rounded bg-slate-950 border border-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-400">
              {production.formatMeta.sceneSetting}
            </span>
            <span className="rounded bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 font-mono text-[10px] text-rose-300">
              Clash Meter {production.disagreementScore}/100
            </span>
          </div>
          <h3 className="mt-1.5 text-sm sm:text-base font-bold text-white">
            {production.title}
          </h3>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            aria-label="Broadcast playback speed"
            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono text-[11px] text-slate-200"
          >
            <option value={0.95}>0.95x</option>
            <option value={1.05}>1.05x</option>
            <option value={1.2}>1.2x</option>
            <option value={1.35}>1.35x</option>
          </select>

          <button
            type="button"
            onClick={() => {
              if (isPlaying) stopAllAudio();
              setMuted((m) => !m);
            }}
            className="rounded-lg border border-slate-700 bg-slate-950 p-1.5 text-slate-300 hover:text-white"
            title={muted ? 'Unmute voices' : 'Mute voices'}
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>

          {isPlaying ? (
            <button
              type="button"
              onClick={stopAllAudio}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
            >
              <Square size={12} className="fill-white" /> Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void speakTurn(activeTurnIdx, true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
            >
              <Play size={12} className="fill-slate-950" /> Play Show
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const next = (activeTurnIdx + 1) % turns.length;
              if (isPlaying) void speakTurn(next, true);
              else setActiveTurnIdx(next);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-200 hover:bg-slate-800"
            title="Next speaker turn"
          >
            <SkipForward size={12} /> Next
          </button>
        </div>
      </div>

      {/* Multi-Avatar Broadcast Stage Grid */}
      <div
        className={`grid gap-3 ${
          production.cast.length <= 2
            ? 'grid-cols-2'
            : production.cast.length === 3
              ? 'grid-cols-3'
              : production.cast.length === 4
                ? 'grid-cols-2 sm:grid-cols-4'
                : 'grid-cols-2 sm:grid-cols-5'
        }`}
      >
        {production.cast.map((analyst) => (
          <AnalystSeatPortrait
            key={analyst.id}
            analyst={analyst}
            isActive={currentTurn?.speakerId === analyst.id}
            isSpeaking={isSpeaking}
          />
        ))}
      </div>

      {/* Live Teleprompter Banner */}
      {currentTurn && (
        <div
          className="rounded-xl border bg-slate-950/90 p-4 space-y-1.5"
          style={{ borderColor: `${currentTurn.accentColor}55` }}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span
                className="rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase"
                style={{
                  backgroundColor: `${currentTurn.accentColor}25`,
                  color: currentTurn.accentColor,
                }}
              >
                {currentTurn.cueType}
              </span>
              <span className="text-xs font-bold text-white">
                {currentTurn.speakerName} ({currentTurn.nickname})
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                {currentTurn.timestampLabel}
              </span>
            </div>
            <span className="font-mono text-[10px] text-slate-500">
              Voice: {audioEngine === 'sentaient_neural' ? 'SentAIent Neural TTS' : 'Web Speech Multi-Voice'}
            </span>
          </div>
          <p className="text-[11px] italic text-slate-400">{currentTurn.stageDirection}</p>
          <p className="text-sm leading-relaxed text-slate-100">{currentTurn.text}</p>
          {currentTurn.highlightStat && (
            <div className="pt-1">
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 font-mono text-[11px] font-semibold text-cyan-300">
                <Sparkles size={11} /> LOWER-THIRD: {currentTurn.highlightStat}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Turn-by-Turn Interactive Script */}
      <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
        {turns.map((turn, idx) => {
          const active = idx === activeTurnIdx;
          return (
            <button
              key={turn.turnId}
              type="button"
              onClick={() => void speakTurn(idx, false)}
              className={`w-full text-left rounded-xl border px-3.5 py-2.5 transition ${
                active
                  ? 'bg-slate-800/80 border-cyan-500/50'
                  : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-bold" style={{ color: turn.accentColor }}>
                  {turn.speakerName} · <span className="font-mono text-[10px] text-slate-400">{turn.cueType}</span>
                </span>
                <span className="font-mono text-[10px] text-slate-500">{turn.timestampLabel}</span>
              </div>
              <p className="text-xs text-slate-200 line-clamp-2">{turn.text}</p>
            </button>
          );
        })}
      </div>

      {/* Jump on the Mic Interjection Bar */}
      {onInterject && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!interjectText.trim()) return;
            onInterject(interjectText.trim());
            setInterjectText('');
          }}
          className="flex items-center gap-2 pt-2 border-t border-slate-800"
        >
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-2 text-[11px] font-mono text-cyan-300 shrink-0">
            <Mic size={12} /> On Mic
          </span>
          <input
            type="text"
            value={interjectText}
            onChange={(e) => setInterjectText(e.target.value)}
            placeholder="Interrupt the panel with your own matchup or hot take..."
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-cyan-600 px-4 py-2 text-xs font-bold text-white hover:bg-cyan-500"
          >
            Cue Desk
          </button>
        </form>
      )}
    </div>
  );
}
