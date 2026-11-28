'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { ArrowLeftRight, Sparkles, Check, Copy, MessageSquare, TrendingUp, ShieldCheck } from 'lucide-react';

export default function TradeFinderPage() {
  const [trades, setTrades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/trade-finder')
      .then(res => res.json())
      .then(d => {
        if (d.trades) setTrades(d.trades);
      })
      .catch(e => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const handleCopyPitch = (id: string, pitch: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(pitch);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono flex items-center gap-1">
              <Sparkles size={12} /> Synced League Scanner
            </span>
            <span className="text-xs text-slate-500 font-mono">11 League Teams Scanned</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Automated Win-Win Trade Finder
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Our algorithm detects positional surpluses and deficits across all 11 opponents in your league, formulating mathematically fair trades that increase your playoff win probability.
          </p>
        </div>

        {loading ? (
          <div className="py-20 text-center text-slate-500 font-mono text-xs">
            Scanning Opponent Rosters for Positional Deficits...
          </div>
        ) : (
          <div className="space-y-6">
            {trades.map(trade => (
              <div 
                key={trade.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-indigo-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <ArrowLeftRight size={18} className="text-indigo-400" />
                      Target: {trade.targetManager}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">{trade.rationale}</p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                    {trade.winWinScore}% Win-Win Score
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-2">
                    <div className="text-xs font-mono text-slate-400 uppercase font-bold">You Give:</div>
                    {trade.userGives.map((p: any, i: number) => (
                      <div key={i} className="flex justify-between text-xs font-mono text-white">
                        <span>{p.player} ({p.pos})</span>
                        <span className="text-slate-500">{p.ppg} PPG</span>
                      </div>
                    ))}
                    <div className="pt-2 text-xs text-indigo-400 font-mono">{trade.userNetWeeklyImpact}</div>
                  </div>

                  <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-2">
                    <div className="text-xs font-mono text-slate-400 uppercase font-bold">You Receive:</div>
                    {trade.userReceives.map((p: any, i: number) => (
                      <div key={i} className="flex justify-between text-xs font-mono text-white">
                        <span>{p.player} ({p.pos})</span>
                        <span className="text-emerald-400 font-bold">{p.ppg} PPG</span>
                      </div>
                    ))}
                    <div className="pt-2 text-xs text-emerald-400 font-mono">{trade.targetNetWeeklyImpact}</div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-500/20 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-indigo-300 font-mono flex items-center gap-1.5">
                      <MessageSquare size={14} /> 1-Click Message to Copy to League Chat
                    </span>
                    <button
                      onClick={() => handleCopyPitch(trade.id, trade.pitchToManager)}
                      className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-mono text-xs flex items-center gap-1 font-semibold"
                    >
                      {copiedId === trade.id ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedId === trade.id ? 'Copied!' : 'Copy Pitch'}</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-300 italic leading-relaxed">
                    "{trade.pitchToManager}"
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
