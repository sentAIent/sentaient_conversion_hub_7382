'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Clock, ShieldAlert, AlertTriangle, ArrowRight, TrendingDown, Hourglass, CheckCircle2 } from 'lucide-react';
import { ClockBleedGame } from '@/app/api/clock-bleed/route';

export default function ClockBleedPage() {
  const [games, setGames] = useState<ClockBleedGame[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/clock-bleed')
      .then(res => res.json())
      .then(d => {
        if (d.games) setGames(d.games);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 font-mono flex items-center gap-1">
              <Hourglass size={12} /> 4th-Quarter Clock Management Risk
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Bad Beat Shield</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Game-Closing Clock Bleed & Victory Formation Forecaster
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Protects fantasy managers and live prop bettors from devastating 4th-quarter bad beats. Foresees teams pulling star starters in blowouts, designated "closer" backfield shifts, and negative rushing yards on victory-formation kneel-downs.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Evaluating 4th-Quarter Clock Strategies & Victory Formation Runout Sequences...
          </div>
        ) : (
          <div className="space-y-6">
            {games.map(game => (
              <div 
                key={game.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-rose-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 font-mono">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-white">{game.game}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {game.favoredTeam}
                      </span>
                    </div>
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    game.blowoutBenchingRisk === 'HIGH'
                      ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                      : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                  }`}>
                    {game.blowoutBenchingRisk} BENCHING RISK
                  </span>
                </div>

                {/* Backfield & Closer Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-xs">
                  <div className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-1">
                    <span className="text-slate-500 text-[10px] uppercase font-bold">Designated 4Q Closer Back:</span>
                    <div className="text-white font-bold">{game.designatedCloserRB}</div>
                  </div>
                  <div className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-1">
                    <span className="text-slate-500 text-[10px] uppercase font-bold">Starters at Early Seat Risk:</span>
                    <div className="text-rose-400 font-bold">{game.starterAtRiskOfBenching}</div>
                  </div>
                </div>

                {/* Kneel Down Drain Alert */}
                <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-500/20 space-y-2 font-mono text-xs">
                  <div className="text-rose-400 font-bold flex items-center justify-between">
                    <span className="flex items-center gap-1.5"><TrendingDown size={14} /> Victory Formation Drain Alert:</span>
                    <span className="text-rose-300 font-bold">{game.victoryFormationKneelDownDrain.qbKneelDownExpectedYards} Yards Expected Drain</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed pt-1">
                    {game.victoryFormationKneelDownDrain.kneelDownBadBeatAlert}
                  </p>
                </div>

                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">
                  <strong className="text-rose-400">Prop Protection Directive: </strong>
                  {game.livePropProtectionDirective}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
