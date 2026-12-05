'use client';

import React, { useState } from 'react';
import {
  Radio,
  Play,
  Pause,
  Download,
  Calendar,
  Sparkles,
  Clock,
  ChevronRight,
  X,
  Volume2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  generateDailyMorningPodcast,
  type DailyPodcastBriefing,
  type PodcastSegment,
} from '@/lib/podcast-generator';

interface PodcastStudioProps {
  isOpen: boolean;
  onClose: () => void;
  onSpeakSegment?: (text: string) => Promise<void>;
  userName?: string;
  activeGoals?: string[];
  recentInsights?: string[];
}

export default function PodcastStudio({
  isOpen,
  onClose,
  onSpeakSegment,
  userName = 'Partner',
  activeGoals = [],
  recentInsights = [],
}: PodcastStudioProps) {
  const [briefing, setBriefing] = useState<DailyPodcastBriefing>(() =>
    generateDailyMorningPodcast(userName, activeGoals, recentInsights)
  );
  const [activeSegmentIndex, setActiveSegmentIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  if (!isOpen) return null;

  const handlePlaySegment = async (seg: PodcastSegment, idx: number) => {
    setActiveSegmentIndex(idx);
    setIsPlaying(true);
    if (onSpeakSegment) {
      await onSpeakSegment(seg.spokenScript);
    }
    setIsPlaying(false);
  };

  const handleExportText = () => {
    const textContent = briefing.segments
      .map((s) => `[${s.title} (${s.durationEstimateSec}s)]\n${s.spokenScript}\n`)
      .join('\n');
    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Maya_Morning_Podcast_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-amber-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-amber-500/20 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-400">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
                Personalized Morning Podcast Anchor
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
                  Daily Briefing
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                {briefing.episodeTitle} • ~{briefing.totalDurationEstimateSec}s broadcast
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content - Segments List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {briefing.segments.map((seg, idx) => {
            const isCurrent = activeSegmentIndex === idx;
            return (
              <div
                key={seg.id}
                className={cn(
                  'p-4 rounded-xl border transition-all duration-200 space-y-2',
                  isCurrent
                    ? 'bg-amber-950/30 border-amber-400 shadow-md shadow-amber-500/10'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-amber-400">
                      Segment {idx + 1}:
                    </span>
                    <h3 className="text-xs font-bold text-white">{seg.title}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      ~{seg.durationEstimateSec}s
                    </span>
                    <button
                      onClick={() => handlePlaySegment(seg, idx)}
                      className={cn(
                        'px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1',
                        isCurrent && isPlaying
                          ? 'bg-amber-500 text-slate-950 shadow-md'
                          : 'bg-slate-800 hover:bg-amber-500/20 text-amber-300 border border-amber-400/30'
                      )}
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Play
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed italic bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/80">
                  "{seg.spokenScript}"
                </p>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-slate-800 bg-slate-950/70">
          <button
            onClick={() => setBriefing(generateDailyMorningPodcast(userName, activeGoals, recentInsights))}
            className="text-xs text-slate-400 hover:text-amber-300 font-mono transition-colors"
          >
            Regenerate Today's Episode 🔄
          </button>
          <button
            onClick={handleExportText}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
          >
            <Download className="w-3.5 h-3.5" />
            Download Script
          </button>
        </div>
      </div>
    </div>
  );
}
