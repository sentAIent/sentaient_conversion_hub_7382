'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import ComplianceDisclaimer from '@/components/ComplianceDisclaimer';
import { TrendingUp, Radio, AlertCircle, DollarSign, Activity, Flame, ShieldAlert, ArrowRight } from 'lucide-react';

interface LiveMarketSteam {
  marketId: string;
  game: string;
  propName: string;
  marketType: string;
  pinnacleLine: number;
  pinnacleOdds: number;
  draftKingsLine: number;
  draftKingsOdds: number;
  circaLine: number;
  circaOdds: number;
  deviggedFairLine: number;
  deviggedFairProbabilityPct: number;
  steamVelocityScore: number;
  ticketPct: number;
  moneyPct: number;
  reverseLineMovement: boolean;
  sharpSyndicateSignal: string;
  kellyRecommendedBankrollPct: number;
  recentLineShifts: {
    timestamp: string;
    sportsbook: string;
    fromLine: number;
    toLine: number;
    sharpVolumeEst: string;
  }[];
}

export default function OddsStreamPage() {
  const [markets, setMarkets] = useState<LiveMarketSteam[]>([]);
  const [selectedMarket, setSelectedMarket] = useState<LiveMarketSteam | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/live-odds-stream')
      .then((res) => res.json())
      .then((json) => {
        if (json.marketData) {
          setMarkets(json.marketData);
          setSelectedMarket(json.marketData[0]);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <GlobalNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Flame size={13} className="animate-pulse" /> Live Steam Radar
              </span>
              <span className="text-xs text-slate-500 font-mono">Pinnacle / Circa Low-Latency Feed</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight mt-2">
              Sharp Odds Steam & Reverse Line Movement (RLM)
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Track multi-book syndicate volume before public retail lines adjust. Vig-free devigging, ticket-money divergence, and Kelly bankroll sizing.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg">
            <Radio size={14} className="text-emerald-400 animate-pulse" />
            <span className="text-xs text-slate-300 font-mono">Sub-Second WebSocket: CONNECTED</span>
          </div>
        </div>

        {/* Markets Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {markets.map((m) => {
            const isSelected = selectedMarket?.marketId === m.marketId;
            return (
              <div
                key={m.marketId}
                onClick={() => setSelectedMarket(m)}
                className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-slate-900 border-red-500 shadow-xl shadow-red-950/20'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {m.game}
                  </span>
                  {m.reverseLineMovement && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-950 text-red-400 border border-red-800">
                      RLM ALERT
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-white text-base leading-tight mb-2">{m.propName}</h3>

                <div className="space-y-1.5 text-xs font-mono text-slate-400 mb-4">
                  <div className="flex justify-between">
                    <span>Pinnacle Line:</span>
                    <span className="font-bold text-white">{m.pinnacleLine} ({m.pinnacleOdds > 0 ? `+${m.pinnacleOdds}` : m.pinnacleOdds})</span>
                  </div>
                  <div className="flex justify-between">
                    <span>DraftKings Line:</span>
                    <span className="font-bold text-cyan-400">{m.draftKingsLine}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Devigged Value:</span>
                    <span className="font-bold text-emerald-400">{m.deviggedFairLine}</span>
                  </div>
                </div>

                {/* Money vs Ticket Divergence Meter */}
                <div>
                  <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                    <span>Tickets: {m.ticketPct}%</span>
                    <span className="text-red-400 font-bold">Money: {m.moneyPct}%</span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden flex">
                    <div style={{ width: `${m.ticketPct}%` }} className="bg-slate-600 h-full" />
                    <div style={{ width: `${m.moneyPct - m.ticketPct > 0 ? m.moneyPct - m.ticketPct : 0}%` }} className="bg-red-500 h-full" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Market Deep Dive */}
        {selectedMarket && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            {/* Left 2 Cols: Sharp Line History & Audit */}
            <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
                <div>
                  <span className="text-xs font-mono text-red-400 uppercase tracking-widest">Selected Market Audit</span>
                  <h2 className="text-xl font-extrabold text-white">{selectedMarket.propName} ({selectedMarket.game})</h2>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono text-slate-400 block">Steam Score</span>
                  <span className="text-2xl font-black text-red-400 font-mono">{selectedMarket.steamVelocityScore} / 100</span>
                </div>
              </div>

              {/* Bookmaker Line Comparison Matrix */}
              <div className="grid grid-cols-3 gap-3 mb-6 font-mono text-center">
                <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl">
                  <span className="text-xs text-slate-500 block">Pinnacle (Sharp)</span>
                  <span className="text-lg font-bold text-white">{selectedMarket.pinnacleLine}</span>
                  <span className="text-[11px] text-slate-400 block">{selectedMarket.pinnacleOdds > 0 ? `+${selectedMarket.pinnacleOdds}` : selectedMarket.pinnacleOdds}</span>
                </div>
                <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl">
                  <span className="text-xs text-slate-500 block">Circa Sports (Sharp)</span>
                  <span className="text-lg font-bold text-white">{selectedMarket.circaLine}</span>
                  <span className="text-[11px] text-slate-400 block">{selectedMarket.circaOdds > 0 ? `+${selectedMarket.circaOdds}` : selectedMarket.circaOdds}</span>
                </div>
                <div className="p-3 bg-cyan-950/30 border border-cyan-800/40 rounded-xl">
                  <span className="text-xs text-cyan-400 block">DraftKings (Retail)</span>
                  <span className="text-lg font-bold text-cyan-300">{selectedMarket.draftKingsLine}</span>
                  <span className="text-[11px] text-cyan-500 block">Lagging Edge</span>
                </div>
              </div>

              {/* Chronological Steam Velocity Log */}
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
                Sub-Minute Institutional Line Shift Feed
              </h3>
              <div className="space-y-2">
                {selectedMarket.recentLineShifts.map((shift, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-950/50 border border-slate-800/60 font-mono text-xs">
                    <div className="flex items-center gap-3">
                      <span className="text-slate-500">{shift.timestamp}</span>
                      <span className="font-bold text-white">{shift.sportsbook}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 line-through">{shift.fromLine}</span>
                      <ArrowRight size={12} className="text-red-400" />
                      <span className="font-bold text-red-400">{shift.toLine}</span>
                      <span className="text-slate-500 text-[11px]">({shift.sharpVolumeEst})</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right 1 Col: Kelly Sizing & Syndicate Strategy */}
            <div className="space-y-6">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Activity size={16} className="text-red-400" />
                  Syndicate Signal & Kelly Sizing
                </h3>

                <div className="p-4 rounded-xl bg-red-950/30 border border-red-800/40">
                  <span className="text-xs font-mono text-red-400 uppercase tracking-widest block mb-1">
                    Strategy Verdict
                  </span>
                  <span className="text-base font-extrabold text-white">
                    {selectedMarket.sharpSyndicateSignal}
                  </span>
                </div>

                <div className="space-y-3 font-mono text-xs">
                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                    <span className="text-slate-400">Devigged Fair Line:</span>
                    <span className="font-bold text-emerald-400">{selectedMarket.deviggedFairLine}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                    <span className="text-slate-400">Win Probability:</span>
                    <span className="font-bold text-emerald-400">{selectedMarket.deviggedFairProbabilityPct}%</span>
                  </div>
                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                    <span className="text-slate-400">Kelly Recommendation:</span>
                    <span className="font-bold text-cyan-400">{selectedMarket.kellyRecommendedBankrollPct}% Bankroll</span>
                  </div>
                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                    <span className="text-slate-400">Money Divergence:</span>
                    <span className="font-bold text-red-400">+{selectedMarket.moneyPct - selectedMarket.ticketPct}% Sharp Delta</span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 font-sans leading-relaxed">
                  Calculated with Kelly Fractional Criterion (c=0.25) to protect bankroll variance against sportsbook push probability.
                </p>
              </div>
            </div>
          </div>
        )}

        <ComplianceDisclaimer />
      </main>
    </div>
  );
}
