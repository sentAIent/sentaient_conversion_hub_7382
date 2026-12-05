'use client';

import React from 'react';
import { Mic, Activity, AlertTriangle, Zap, Check, Sparkles, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { VocalTelemetry } from '@/lib/vocal-coach';

interface VocalCoachHudProps {
  telemetry: VocalTelemetry | null;
  isActive: boolean;
  onToggle: () => void;
  onClose?: () => void;
}

export default function VocalCoachHud({
  telemetry,
  isActive,
  onToggle,
  onClose,
}: VocalCoachHudProps) {
  if (!isActive) return null;

  return (
    <div className="absolute top-16 right-4 z-40 w-72 bg-slate-950/90 backdrop-blur-xl border border-cyan-400/30 rounded-2xl p-3.5 shadow-2xl shadow-cyan-500/10 font-sans space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-cyan-400/20">
        <div className="flex items-center gap-1.5">
          <Activity className="w-4 h-4 text-cyan-400 animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-wider text-white font-mono">
            Vocal Coach HUD
          </span>
        </div>
        <button
          onClick={onToggle}
          className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {telemetry ? (
        <div className="space-y-3">
          {/* Main Gauges: WPM and Clarity */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
              <span className="text-[10px] font-mono text-slate-400 uppercase">Pacing (WPM)</span>
              <div className="text-xl font-bold font-mono text-white mt-0.5 flex items-center justify-center gap-1">
                {telemetry.wpm}
                <span
                  className={cn(
                    'text-[10px] px-1.5 py-0.2 rounded font-mono',
                    telemetry.paceStatus === 'ideal'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-amber-500/20 text-amber-400'
                  )}
                >
                  {telemetry.paceStatus}
                </span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
              <span className="text-[10px] font-mono text-slate-400 uppercase">Clarity Score</span>
              <div className="text-xl font-bold font-mono text-cyan-400 mt-0.5">
                {telemetry.overallClarityScore}
                <span className="text-xs text-slate-400 font-normal">/100</span>
              </div>
            </div>
          </div>

          {/* Filler Word Detection */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
              <span>FILLER WORDS DETECTED:</span>
              <span className={cn('font-bold', telemetry.fillerWordCount > 2 ? 'text-rose-400' : 'text-emerald-400')}>
                {telemetry.fillerWordCount} ({telemetry.fillerPercentage}%)
              </span>
            </div>
            {telemetry.topFillers.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {telemetry.topFillers.slice(0, 4).map((f, i) => (
                  <span
                    key={i}
                    className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/30 text-rose-300 flex items-center gap-1"
                  >
                    <span>"{f.word}"</span>
                    <span className="text-[9px] opacity-70">x{f.count}</span>
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-[10px] text-emerald-400/90 font-mono flex items-center gap-1">
                <Check className="w-3 h-3" />
                Zero filler words detected!
              </div>
            )}
          </div>

          {/* Real-Time Live Coaching Feedback */}
          <div className="p-2 rounded-xl bg-cyan-950/20 border border-cyan-400/20 text-[11px] text-cyan-200 leading-snug flex items-start gap-1.5">
            <Zap className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
            <span>{telemetry.coachingFeedback}</span>
          </div>
        </div>
      ) : (
        <div className="py-4 text-center text-xs text-slate-400 space-y-1">
          <Mic className="w-6 h-6 text-cyan-400/50 mx-auto animate-pulse" />
          <p>Speak into your microphone...</p>
          <p className="text-[10px] text-slate-500">Live vocal metrics will appear here.</p>
        </div>
      )}
    </div>
  );
}
