'use client';

import React, { useState } from 'react';
import { Smartphone, Download, Film, Sparkles, X, Play, Music, Video, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  createViralReelProject,
  type ViralReelScript,
} from '@/lib/viral-reel-generator';

interface ViralReelModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultText?: string;
  canUseClipStudio?: boolean;
  userTier?: string;
  onOpenUpgrade?: () => void;
}

export default function ViralReelModal({
  isOpen,
  onClose,
  defaultText = 'The greatest competitive advantage in the AI era is not speed—it is relentless, compounding focus.',
  canUseClipStudio = false,
  userTier = 'free',
  onOpenUpgrade,
}: ViralReelModalProps) {
  const [reelText, setReelText] = useState(defaultText);
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '1:1' | '16:9'>('9:16');
  const [isExporting, setIsExporting] = useState(false);
  const [activeWordIdx, setActiveWordIdx] = useState(0);

  const project: ViralReelScript = createViralReelProject(reelText, 'Maya Wisdom Reel', aspectRatio);

  if (!isOpen) return null;

  if (!canUseClipStudio) {
    return (
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xl animate-in fade-in duration-200"
      >
        <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-amber-400/40 shadow-2xl p-6 text-white space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h2 className="text-base font-bold tracking-tight">Clip &amp; Reel Export Locked</h2>
                <p className="text-[11px] font-mono uppercase text-amber-300/90">
                  Current Tier: {String(userTier || 'free')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Viral Reel Modal"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Clip &amp; Reel creation and exports are available exclusively to <strong className="text-amber-300">Maya Premium, Enterprise, and sentAIent Admin</strong> subscribers.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {onOpenUpgrade && (
              <button
                type="button"
                onClick={onOpenUpgrade}
                className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-cyan-400 hover:brightness-110 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Upgrade Plan
              </button>
            )}
            <a
              href="/pricing"
              className="flex-1 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-xs text-center"
            >
              View Plans
            </a>
          </div>
        </div>
      </div>
    );
  }

  const handleExportReel = () => {
    if (!canUseClipStudio) return;
    setIsExporting(true);
    setTimeout(() => {
      const dataStr = JSON.stringify(project, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Maya_Viral_Reel_${aspectRatio.replace(':', '_')}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setIsExporting(false);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-pink-500/30 rounded-2xl shadow-2xl flex flex-col md:flex-row overflow-hidden max-h-[90vh]">
        {/* Left: Phone Preview Viewport */}
        <div className="md:w-1/2 p-6 flex flex-col items-center justify-center bg-slate-950/90 border-b md:border-b-0 md:border-r border-slate-800">
          <div
            className={cn(
              'relative rounded-3xl border-4 border-slate-700/80 bg-gradient-to-b from-indigo-950/80 via-slate-950 to-purple-950/90 shadow-2xl flex flex-col items-center justify-between p-4 overflow-hidden transition-all duration-300',
              aspectRatio === '9:16' && 'w-56 h-[380px]',
              aspectRatio === '1:1' && 'w-64 h-64',
              aspectRatio === '16:9' && 'w-72 h-44'
            )}
          >
            {/* Top Reel Badge */}
            <div className="w-full flex items-center justify-between text-[9px] font-mono text-pink-400">
              <span className="flex items-center gap-1 font-bold">
                <Sparkles className="w-3 h-3 text-pink-400" />
                MAYA REEL
              </span>
              <span>{project.durationSec}s</span>
            </div>

            {/* Center Animated Kinetic Karaoke Captions */}
            <div className="text-center px-2 py-4 space-y-1">
              <p className="text-sm font-black leading-tight text-white tracking-wide">
                {project.wordCues.map((c, i) => (
                  <span
                    key={i}
                    onClick={() => setActiveWordIdx(i)}
                    className={cn(
                      'inline-block mx-0.5 px-0.5 transition-all duration-150 cursor-pointer rounded',
                      c.isPunchline
                        ? 'text-yellow-300 font-extrabold uppercase scale-105 drop-shadow-[0_0_8px_rgba(253,224,71,0.6)]'
                        : 'text-slate-100',
                      activeWordIdx === i && 'bg-pink-600/50 text-white underline underline-offset-4'
                    )}
                  >
                    {c.word}
                  </span>
                ))}
              </p>
            </div>

            {/* Bottom Audio Pill */}
            <div className="w-full flex items-center justify-between text-[9px] font-mono text-slate-400">
              <span className="flex items-center gap-1">
                <Music className="w-3 h-3 text-pink-400" />
                Cyber Ambient Lofi
              </span>
              <span>@maya_ai</span>
            </div>
          </div>
        </div>

        {/* Right: Controls & Text Input */}
        <div className="md:w-1/2 p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Film className="w-4 h-4 text-pink-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-white font-mono">
                  1-Click Reel & TikTok Generator
                </h3>
              </div>
              <button
                onClick={onClose}
                className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-mono text-slate-400 uppercase">
                Reel Script / Hook:
              </label>
              <textarea
                value={reelText}
                onChange={(e) => setReelText(e.target.value)}
                rows={4}
                className="w-full text-xs bg-slate-950/80 border border-slate-700/80 rounded-xl p-2.5 text-white focus:outline-none focus:border-pink-500"
              />
            </div>

            {/* Aspect Ratio Picker */}
            <div className="space-y-1">
              <label className="text-[10px] font-mono text-slate-400 uppercase">Format:</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['9:16', '1:1', '16:9'] as const).map((ratio) => (
                  <button
                    key={ratio}
                    onClick={() => setAspectRatio(ratio)}
                    className={cn(
                      'py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors',
                      aspectRatio === ratio
                        ? 'bg-pink-600 text-white border-pink-400 shadow-md shadow-pink-600/30'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:bg-slate-800'
                    )}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={handleExportReel}
            disabled={isExporting}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white text-xs font-bold transition-all shadow-lg shadow-pink-600/30 flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            {isExporting ? 'Generating Reel Assets...' : 'Download Social Reel Project'}
          </button>
        </div>
      </div>
    </div>
  );
}
