'use client';

import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, Square, Sparkles } from 'lucide-react';
import type { MayaAvatarProfile } from '@/lib/quant/mayaQuantBrain';

interface MayaQuantAvatarStageProps {
  avatar: MayaAvatarProfile;
  isSpeaking: boolean;
  voiceMuted: boolean;
  onToggleMute: () => void;
  onStopSpeaking: () => void;
  onReplayLast?: () => void;
  hasReplayableText: boolean;
}

export function MayaQuantAvatarStage({
  avatar,
  isSpeaking,
  voiceMuted,
  onToggleMute,
  onStopSpeaking,
  onReplayLast,
  hasReplayableText,
}: MayaQuantAvatarStageProps) {
  const [mouthOpen, setMouthOpen] = useState(0.15);
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    if (!isSpeaking) {
      setMouthOpen(0.12);
      return;
    }
    const id = window.setInterval(() => {
      setMouthOpen(0.25 + Math.random() * 0.72);
    }, 115);
    return () => window.clearInterval(id);
  }, [isSpeaking]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setBlinking(true);
      window.setTimeout(() => setBlinking(false), 140);
    }, 4200);
    return () => window.clearInterval(id);
  }, []);

  const eyeScaleY = blinking ? 0.15 : 1;
  const mouthHeight = Math.round(2 + mouthOpen * 8);

  return (
    <div
      className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2.5"
      style={{
        boxShadow: isSpeaking
          ? `0 0 24px ${avatar.accentColor}30`
          : `0 0 12px ${avatar.accentColor}12`,
      }}
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Animated Holographic 2.5D Avatar Portrait */}
        <div
          className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border bg-slate-950 flex items-center justify-center"
          style={{ borderColor: `${avatar.accentColor}66` }}
        >
          <div
            className={`absolute inset-0 opacity-25 ${isSpeaking ? 'animate-pulse' : ''}`}
            style={{
              background: `radial-gradient(circle at 50% 35%, ${avatar.accentColor}, transparent 70%)`,
            }}
          />
          <svg
            viewBox="0 0 64 64"
            className="relative z-10 h-12 w-12"
            aria-label={`${avatar.name} avatar stage`}
          >
            {/* Shoulders */}
            <path
              d="M12 60 C14 47, 50 47, 52 60"
              fill={avatar.accentColor}
              fillOpacity="0.28"
              stroke={avatar.accentColor}
              strokeWidth="1.5"
            />
            {/* Head */}
            <circle
              cx="32"
              cy="28"
              r="14"
              fill="#0f172a"
              stroke={avatar.accentColor}
              strokeWidth="1.8"
            />
            {/* Eyes */}
            <ellipse
              cx="26.5"
              cy="26"
              rx="2.2"
              ry={2.2 * eyeScaleY}
              fill={avatar.accentColor}
            />
            <ellipse
              cx="37.5"
              cy="26"
              rx="2.2"
              ry={2.2 * eyeScaleY}
              fill={avatar.accentColor}
            />
            {/* Mouth (Lip-Sync Animated) */}
            <rect
              x="27"
              y={34 - mouthHeight / 2}
              width="10"
              height={mouthHeight}
              rx="3"
              fill={isSpeaking ? avatar.accentColor : '#64748b'}
            />
            {/* Neural Halo Arc */}
            <path
              d="M16 21 A17 17 0 0 1 48 21"
              fill="none"
              stroke={avatar.accentColor}
              strokeOpacity="0.55"
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />
          </svg>

          {/* Status Pulse Dot */}
          <span
            className={`absolute bottom-1 right-1 h-2.5 w-2.5 rounded-full border border-slate-950 ${
              isSpeaking ? 'bg-amber-400 animate-ping' : 'bg-emerald-400'
            }`}
          />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-bold text-white truncate">{avatar.name}</span>
            <span
              className="rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase"
              style={{
                backgroundColor: `${avatar.accentColor}22`,
                color: avatar.accentColor,
              }}
            >
              {avatar.badgeText}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 truncate">{avatar.title}</div>
          <div className="mt-0.5 text-[10px] font-mono text-slate-500 truncate">
            {isSpeaking
              ? `Speaking (${avatar.voiceName} Neural Sync)`
              : voiceMuted
                ? 'Voice Muted · Text & Visuals'
                : avatar.specialty}
          </div>
        </div>
      </div>

      {/* Audio & Modality Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        {isSpeaking ? (
          <button
            type="button"
            onClick={onStopSpeaking}
            title="Stop speaking"
            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-mono font-semibold text-rose-300 hover:bg-rose-500/25"
          >
            <Square size={11} /> Stop
          </button>
        ) : (
          hasReplayableText &&
          onReplayLast && (
            <button
              type="button"
              onClick={onReplayLast}
              title="Read brief aloud"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] font-mono text-slate-200 hover:bg-slate-800"
            >
              <Sparkles size={11} className="text-cyan-400" /> Brief
            </button>
          )
        )}

        <button
          type="button"
          onClick={onToggleMute}
          title={voiceMuted ? 'Unmute Voice' : 'Mute Voice (Text Only)'}
          aria-label={voiceMuted ? 'Unmute Maya Voice' : 'Mute Maya Voice'}
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-mono transition-colors ${
            voiceMuted
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
              : 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
          }`}
        >
          {voiceMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
          <span className="hidden sm:inline">{voiceMuted ? 'Muted' : 'Voice'}</span>
        </button>
      </div>
    </div>
  );
}
