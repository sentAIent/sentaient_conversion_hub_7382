'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Volume2, Play, Square, ArrowRight, RefreshCw, Radio, Clock } from 'lucide-react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { QuantLoadingSkeleton, QuantErrorBanner } from '@/components/common/QuantFetchState';

interface BriefingChapter {
  id: string;
  timestamp: string;
  title: string;
  urgency: 'HIGH' | 'MEDIUM' | 'INFO';
  actionLabel: string;
  actionHref: string;
  script: string;
}

export default function AudioBriefingPage() {
  const [chapters, setChapters] = useState<BriefingChapter[]>([]);
  const [fullTranscript, setFullTranscript] = useState('');
  const [slateTitle, setSlateTitle] = useState('Week 11 Sunday 11:35 AM Executive Brief');
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.1);
  const [activeChapterIdx, setActiveChapterIdx] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadBriefing = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await fetch('/api/audio-briefing');
      if (!res.ok) throw new Error(`Audio briefing error (${res.status})`);
      const data = await res.json();
      setChapters(data.chapters || []);
      setFullTranscript(data.fullTranscript || '');
      if (data.slate) setSlateTitle(data.slate);
    } catch (err: any) {
      setFetchError(err.message || 'Unable to load Sunday audio briefing.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBriefing();
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakChapter = (idx: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (idx >= chapters.length) {
      setIsPlaying(false);
      setActiveChapterIdx(null);
      return;
    }
    setIsPlaying(true);
    setActiveChapterIdx(idx);
    const ch = chapters[idx];
    const utter = new SpeechSynthesisUtterance(`${ch.title}. ${ch.script}`);
    utter.rate = playbackRate;
    utter.onend = () => speakChapter(idx + 1);
    utter.onerror = () => {
      setIsPlaying(false);
      setActiveChapterIdx(null);
    };
    window.speechSynthesis.speak(utter);
  };

  const handleStop = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setActiveChapterIdx(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-5xl mx-auto p-6 lg:p-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 flex items-center gap-1.5">
                <Radio className="w-3 h-3 animate-pulse" />
                SUNDAY 11:35 AM VOICE DISPATCH
              </span>
              <span className="text-xs text-slate-500 font-mono">Web Speech Synthesis</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Personalized Sunday Audio Briefing
            </h1>
            <p className="text-sm text-slate-400 mt-1">{slateTitle}</p>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={playbackRate}
              onChange={(e) => setPlaybackRate(Number(e.target.value))}
              className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-200"
            >
              <option value={1.0}>1.0x Speed</option>
              <option value={1.1}>1.1x Speed</option>
              <option value={1.25}>1.25x Speed</option>
              <option value={1.5}>1.5x Speed</option>
            </select>

            {isPlaying ? (
              <button
                type="button"
                onClick={handleStop}
                className="py-2.5 px-5 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-lg"
              >
                <Square className="w-4 h-4 fill-white" /> Stop Audio
              </button>
            ) : (
              <button
                type="button"
                onClick={() => speakChapter(0)}
                disabled={chapters.length === 0}
                className="py-2.5 px-5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-2 shadow-lg shadow-cyan-500/20"
              >
                <Play className="w-4 h-4 fill-slate-950" /> Play Full 78s Briefing
              </button>
            )}
          </div>
        </div>

        {loading && <QuantLoadingSkeleton rows={2} />}
        {fetchError && <QuantErrorBanner message={fetchError} onRetry={loadBriefing} />}

        <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-r from-cyan-950/40 to-indigo-950/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase text-cyan-300">
              Upgrade Your Briefing · SentAIent Maya Connected
            </div>
            <div className="text-sm font-bold text-white mt-0.5">
              Launch the 12-Analyst Maya Sports Broadcast Network
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Former All-Pro players, data quants, play-by-play announcers & sideline reporters
              debating across Podcasts, Panels, Booths & Publications.
            </p>
          </div>
          <Link
            href="/maya-network"
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 shrink-0"
          >
            Open Broadcast Studio <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Chapters */}
        <div className="space-y-4">
          {chapters.map((ch, idx) => {
            const active = activeChapterIdx === idx;
            return (
              <div
                key={ch.id}
                className={`rounded-2xl p-6 border transition-all ${
                  active
                    ? 'bg-cyan-950/30 border-cyan-400 shadow-lg shadow-cyan-500/10'
                    : 'bg-slate-900 border-slate-800'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-cyan-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {ch.timestamp}
                    </span>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded font-mono ${
                        ch.urgency === 'HIGH'
                          ? 'bg-red-600 text-white'
                          : ch.urgency === 'MEDIUM'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {ch.urgency}
                    </span>
                    <h2 className="text-lg font-bold text-white">{ch.title}</h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => speakChapter(idx)}
                    className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5"
                  >
                    <Volume2 className="w-4 h-4" /> Play Chapter
                  </button>
                </div>

                <p className="text-sm text-slate-300 leading-relaxed mb-4">{ch.script}</p>

                <Link
                  href={ch.actionHref}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300"
                >
                  {ch.actionLabel} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            );
          })}
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 flex items-center justify-between text-xs text-slate-400">
          <span>Transcript Sync: {fullTranscript.split(' ').length} words</span>
          <button
            type="button"
            onClick={loadBriefing}
            className="flex items-center gap-1.5 text-cyan-400 hover:text-white font-mono"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Live Feed
          </button>
        </div>
      </div>
    </div>
  );
}
