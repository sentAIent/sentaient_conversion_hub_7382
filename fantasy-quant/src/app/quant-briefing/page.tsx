'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Volume2, Play, Pause, RotateCcw, CheckSquare, Sparkles, Mic, Radio, CheckCircle2 } from 'lucide-react';
import { QuantDailyBriefing } from '@/app/api/quant-briefing/route';

export default function QuantBriefingPage() {
  const [briefing, setBriefing] = useState<QuantDailyBriefing | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeSection, setActiveSection] = useState<number>(0);

  useEffect(() => {
    fetch('/api/quant-briefing')
      .then(res => res.json())
      .then(d => {
        if (d.briefing) setBriefing(d.briefing);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  // Web Speech API Voice synthesis
  const toggleSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !briefing) return;

    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
    } else {
      window.speechSynthesis.cancel();
      const fullText = briefing.audioTranscriptSections.map(s => s.text).join(' ');
      const utterance = new SpeechSynthesisUtterance(fullText);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;

      utterance.onend = () => {
        setIsPlaying(false);
      };

      utterance.onerror = () => {
        setIsPlaying(false);
      };

      window.speechSynthesis.speak(utterance);
      setIsPlaying(true);
    }
  };

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono flex items-center gap-1">
              <Radio size={12} className="animate-pulse" /> Daily Voice-First Intelligence
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Audio Briefing</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Automated Daily "Quant Briefing" & Smart Audio
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            A broadcast-ready 2-minute executive audio briefing tailored specifically to your active rosters. Synthesizes weather wind vectors, coach-speak injury calibrations, offensive line trench mismatches, and 4:00 PM leverage pivots into a crisp morning audio feed.
          </p>
        </div>

        {loading || !briefing ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Synthesizing Daily Intelligence Feed & Generating Audio Transcript...
          </div>
        ) : (
          <div className="space-y-6">
            {/* Audio Player Controller Bar */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/30 rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-mono text-indigo-400 font-bold uppercase">{briefing.date}</span>
                <h3 className="text-xl font-black text-white mt-0.5">{briefing.headline}</h3>
                <div className="text-xs text-slate-400 font-mono mt-1 flex items-center gap-3">
                  <span>Runtime: {briefing.durationEstimate}</span>
                  <span>•</span>
                  <span>Interactive Audio Synthesis</span>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  onClick={toggleSpeech}
                  className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white rounded-xl text-sm font-mono font-bold transition-all shadow-lg shadow-indigo-500/20"
                >
                  {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                  <span>{isPlaying ? 'Pause Audio Brief' : 'Play Audio Briefing'}</span>
                </button>

                {isPlaying && (
                  <button
                    onClick={stopSpeech}
                    className="p-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-all"
                    title="Stop Audio"
                  >
                    <RotateCcw size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* Critical Action Checklist */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-3 font-mono text-xs">
              <div className="text-emerald-400 font-bold uppercase flex items-center gap-1.5 text-xs">
                <CheckSquare size={14} /> Today's Action Checklist:
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                {briefing.criticalActionChecklist.map((item, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-black/40 border border-white/5 text-slate-300 flex items-start gap-2">
                    <CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                    <span className="text-xs leading-relaxed">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Audio Transcript Sections */}
            <div className="space-y-4">
              <h3 className="text-sm font-mono uppercase font-bold text-slate-400 flex items-center gap-2">
                <Volume2 size={16} className="text-cyan-400" /> Full Audio Transcript & Breakdown
              </h3>

              <div className="grid grid-cols-1 gap-4">
                {briefing.audioTranscriptSections.map((sec, idx) => (
                  <div 
                    key={idx}
                    className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/30 transition-all space-y-3"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-white text-base font-mono">{sec.title}</span>
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                        {sec.speakerTag}
                      </span>
                    </div>

                    <p className="text-slate-300 text-sm leading-relaxed font-sans">
                      "{sec.text}"
                    </p>

                    <div className="p-2.5 rounded bg-black/40 border border-white/5 font-mono text-xs text-emerald-400 font-bold">
                      Key Takeaway: {sec.keyTakeaway}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
