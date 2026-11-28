'use client';

import React, { useState, useEffect } from 'react';
import { 
  Flame, 
  Copy, 
  Check, 
  Sparkles, 
  Trophy, 
  Share2, 
  MessageSquare,
  Crown,
  HeartCrack,
  Clover
} from 'lucide-react';

interface RoastAward {
  title: string;
  emoji: string;
  managerName: string;
  points: string;
  roastSummary: string;
}

interface WeeklyLeagueRoast {
  weekNumber: number;
  seasonYear: number;
  headline: string;
  editorialSummary: string;
  awards: RoastAward[];
  formattedChatExport: string;
}

export default function LeagueRoast() {
  const [roast, setRoast] = useState<WeeklyLeagueRoast | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/league-roast')
      .then(res => res.json())
      .then(data => {
        if (data.roast) setRoast(data.roast);
      })
      .catch(e => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const handleCopy = () => {
    if (!roast || !navigator.clipboard) return;
    navigator.clipboard.writeText(roast.formattedChatExport);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading || !roast) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-10 h-10 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin mb-3"></div>
        <p className="text-xs text-slate-400 font-mono">Generating Weekly League Roast...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono flex items-center gap-1">
                <Flame size={12} /> Week {roast.weekNumber} Roast Engine
              </span>
              <span className="text-xs text-slate-500 font-mono">Synced League Digest</span>
            </div>
            <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
              {roast.headline}
            </h1>
            <p className="text-sm text-slate-400 mt-2 max-w-2xl leading-relaxed">
              {roast.editorialSummary}
            </p>
          </div>

          {/* Action Button */}
          <button
            onClick={handleCopy}
            className="flex items-center justify-center gap-2 px-5 py-3 bg-amber-500 hover:bg-amber-400 text-black font-mono font-bold text-xs rounded-xl transition-all shadow-lg shadow-amber-500/20 shrink-0"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            <span>{copied ? 'Copied to Clipboard!' : 'Copy for League Group Chat'}</span>
          </button>
        </div>
      </div>

      {/* Awards Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {roast.awards.map((award, i) => (
          <div 
            key={i} 
            className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-amber-500/30 transition-all space-y-3 shadow-xl"
          >
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{award.emoji}</span>
                <div>
                  <h3 className="font-bold text-white text-base">{award.title}</h3>
                  <p className="text-xs font-mono text-amber-400 font-semibold">{award.managerName}</p>
                </div>
              </div>
              <span className="font-mono text-xs font-bold px-2 py-1 rounded bg-black/40 border border-white/5 text-slate-300">
                {award.points}
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-black/30 p-3 rounded-xl border border-white/5">
              {award.roastSummary}
            </p>
          </div>
        ))}
      </div>

      {/* Group Chat Text Preview Box */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-3 font-mono">
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
            <MessageSquare size={14} className="text-amber-400" /> Formatted Group Chat Export Preview
          </span>
          <span className="text-slate-500">iMessage • Discord • WhatsApp • Sleeper</span>
        </div>

        <pre className="p-4 bg-black/60 border border-white/5 rounded-xl text-xs text-slate-300 whitespace-pre-wrap leading-relaxed select-all">
          {roast.formattedChatExport}
        </pre>
      </div>
    </div>
  );
}
