'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Calendar, TrendingUp, Sparkles, ArrowRight, ArrowLeftRight, Layers, DollarSign, CheckCircle2 } from 'lucide-react';
import { DynastyPickAsset, PickForPlayerProposal } from '@/app/api/pick-arbitrage/route';

export default function PickArbitragePage() {
  const [picks, setPicks] = useState<DynastyPickAsset[]>([]);
  const [proposals, setProposals] = useState<PickForPlayerProposal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/pick-arbitrage')
      .then(res => res.json())
      .then(d => {
        if (d.picks) setPicks(d.picks);
        if (d.proposals) setProposals(d.proposals);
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/20 font-mono flex items-center gap-1">
              <TrendingUp size={12} /> Dynasty Capital Appreciation Engine
            </span>
            <span className="text-xs text-slate-500 font-mono">Offseason Liquidity Curve</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Dynasty Pick Liquidity & Draft Capital Arbitrage
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Future rookie draft picks are volatile financial assets that predictably appreciate +20% to +38% between November and April draft night. We quantify exact liquidity curves and evaluate pick-for-player arbitrage deals so you never sell picks at a discount.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Calculating Actuarial Rookie Hit Rates & Depreciation Curves...
          </div>
        ) : (
          <div className="space-y-6">
            {/* Pick Appreciation Curve Table */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Calendar size={18} className="text-fuchsia-400" />
                  <h2 className="text-lg font-bold text-white">November to April Draft Night Appreciation Curve</h2>
                </div>
                <span className="text-xs font-mono text-slate-400">Actuarial Valuation Index</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {picks.map((pick, idx) => (
                  <div 
                    key={idx}
                    className="p-5 rounded-xl bg-black/40 border border-slate-800 hover:border-fuchsia-500/40 transition-all space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-white text-base">{pick.pickSlot}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/20 font-mono">
                          +{pick.projectedAppreciationPct}%
                        </span>
                      </div>

                      <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 font-mono text-xs space-y-1">
                        <div className="flex justify-between text-slate-400">
                          <span>Nov Market Value:</span>
                          <strong className="text-white">{pick.novemberCurrentValueIndex} pts</strong>
                        </div>
                        <div className="flex justify-between text-fuchsia-400 font-bold">
                          <span>April Draft Peak:</span>
                          <strong>{pick.aprilDraftNightProjectedValue} pts</strong>
                        </div>
                        <div className="pt-1 flex justify-between text-slate-500 text-[10px]">
                          <span>Historical Star Hit Rate:</span>
                          <strong className="text-emerald-400">{pick.historicalStarHitRatePct}%</strong>
                        </div>
                      </div>

                      <div className="text-[11px] font-mono text-slate-300">
                        <span className="text-slate-500">Current Player Equivalent: </span>
                        <strong>{pick.comparablePlayerValueNow}</strong>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400 font-mono leading-relaxed bg-black/20 p-2.5 rounded border border-white/5">
                      {pick.arbitrageStrategyNote}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Pick For Player Evaluator */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
                <ArrowLeftRight size={18} className="text-emerald-400" />
                <h2 className="text-lg font-bold text-white">Curated Pick-For-Player Arbitrage Packages</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {proposals.map(prop => (
                  <div 
                    key={prop.id}
                    className="p-5 rounded-xl bg-black/40 border border-slate-800 hover:border-emerald-500/30 transition-all space-y-4 font-mono text-xs"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-bold text-white">{prop.proposalTitle}</span>
                      <span className="text-emerald-400 font-bold">{prop.valueDifferentialPct}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                      <div>
                        <div className="text-[10px] text-fuchsia-400 uppercase font-bold">Draft Picks Package:</div>
                        {prop.packageA_Picks.map((p, i) => (
                          <div key={i} className="text-slate-200 mt-1">• {p}</div>
                        ))}
                      </div>
                      <div>
                        <div className="text-[10px] text-cyan-400 uppercase font-bold">Veteran Players Package:</div>
                        {prop.packageB_Players.map((p, i) => (
                          <div key={i} className="text-slate-200 mt-1">• {p}</div>
                        ))}
                      </div>
                    </div>

                    <div className="p-2.5 rounded bg-emerald-950/20 border border-emerald-500/20 text-emerald-300 text-xs font-bold">
                      Verdict: {prop.netValueVerdict}
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {prop.rationale}
                    </p>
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
