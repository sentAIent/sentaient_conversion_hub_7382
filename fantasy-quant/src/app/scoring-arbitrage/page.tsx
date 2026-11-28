'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Sliders, ArrowUpRight, Sparkles, Filter, CheckCircle2, ShieldCheck, Zap } from 'lucide-react';
import { ScoringArbitragePlayer } from '@/app/api/scoring-arbitrage/route';

export default function ScoringArbitragePage() {
  const [players, setPlayers] = useState<ScoringArbitragePlayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFormat, setSelectedFormat] = useState<'ALL' | 'TE PREMIUM' | 'PPFD' | 'SUPERFLEX'>('ALL');

  useEffect(() => {
    fetch('/api/scoring-arbitrage')
      .then(res => res.json())
      .then(d => {
        if (d.players) setPlayers(d.players);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = players.filter(p => {
    if (selectedFormat === 'ALL') return true;
    if (selectedFormat === 'TE PREMIUM') return p.formatSpikeCategory.includes('TE PREMIUM');
    if (selectedFormat === 'PPFD') return p.formatSpikeCategory.includes('FIRST DOWN');
    if (selectedFormat === 'SUPERFLEX') return p.formatSpikeCategory.includes('SUPERFLEX');
    return true;
  });

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20 font-mono flex items-center gap-1">
              <Sliders size={12} /> Custom Format Arbitrage
            </span>
            <span className="text-xs text-slate-500 font-mono">VORP Rule Warper</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Custom Scoring & Format Rule Arbitrage Matrix
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Vanilla ESPN/Yahoo cheat sheets fail miserably when leagues use custom rules. We recalculate true Value Over Replacement Player (VORP) for Tight End Premium (1.5x/2.0x), Point Per First Down (PPFD), and Superflex to exploit massive draft and trade market inefficiencies.
          </p>
        </div>

        {/* Format Selector Bar */}
        <div className="flex items-center justify-between flex-wrap gap-4 bg-slate-900/60 border border-slate-800/80 rounded-xl p-4 font-mono text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-slate-400 uppercase font-bold text-[10px]">Scoring Format:</span>
            {(['ALL', 'TE PREMIUM', 'PPFD', 'SUPERFLEX'] as const).map(fmt => (
              <button
                key={fmt}
                onClick={() => setSelectedFormat(fmt)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  selectedFormat === fmt
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'bg-black/40 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {fmt === 'TE PREMIUM' ? 'TE Premium (2.0x)' : fmt === 'PPFD' ? 'Point Per 1st Down' : fmt === 'SUPERFLEX' ? 'Superflex (2QB)' : 'All Formats'}
              </button>
            ))}
          </div>

          <span className="text-teal-400 font-bold bg-teal-500/10 border border-teal-500/20 px-3 py-1 rounded-full">
            {filtered.length} Discrepancies Exploited
          </span>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Recalculating Replacement Baselines & Value Over Replacement Player (VORP)...
          </div>
        ) : (
          <div className="space-y-6">
            {filtered.map(item => (
              <div 
                key={item.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-teal-500/40 rounded-2xl p-6 shadow-xl space-y-4 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 font-mono">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-white">{item.playerName}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {item.position} - {item.team}
                      </span>
                    </div>
                  </div>

                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-teal-500/10 text-teal-300 border border-teal-500/30">
                    {item.formatSpikeCategory}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-black/40 rounded-xl border border-white/5 font-mono text-xs text-center">
                  <div>
                    <span className="text-slate-500 uppercase text-[10px]">Standard PPR Rank:</span>
                    <div className="text-base font-bold text-slate-400 mt-0.5">#{item.standardPPRRank} Overall</div>
                  </div>
                  <div>
                    <span className="text-teal-400 uppercase text-[10px] font-bold">Adjusted Rule Rank:</span>
                    <div className="text-xl font-black text-teal-400 mt-0.5">#{item.arbitrageAdjustedRank} Overall</div>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase text-[10px]">Arbitrage Rank Surge:</span>
                    <div className="text-xl font-black text-emerald-400 mt-0.5 flex items-center justify-center gap-1">
                      <ArrowUpRight size={16} /> +{item.rankDelta} Spots
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-teal-950/10 border border-teal-500/20 p-3 rounded-lg">
                  <strong className="text-teal-400">Rule Exploitation Edge: </strong>
                  {item.quantArbitrageReason}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
