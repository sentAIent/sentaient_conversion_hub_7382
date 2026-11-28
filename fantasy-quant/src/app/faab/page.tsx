'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { DollarSign, Target, Sparkles, ShieldCheck, ArrowRight, UserCheck, CheckCircle2, GitFork, AlertCircle } from 'lucide-react';
import { FAABRecommendation } from '@/app/api/faab-bidder/route';

export default function FAABBidderPage() {
  const [data, setData] = useState<FAABRecommendation[]>([]);
  const [userFaab, setUserFaab] = useState<number>(74);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/faab-bidder')
      .then(res => res.json())
      .then(d => {
        if (d.recommendations) setData(d.recommendations);
        if (d.userRemainingFaab) setUserFaab(d.userRemainingFaab);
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono flex items-center gap-1">
              <DollarSign size={12} /> Nash Equilibrium Pricing
            </span>
            <span className="text-xs text-slate-500 font-mono">Your FAAB: ${userFaab} / $100 Remaining</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            FAAB Game Theory & Predictive Bidder
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Simulates the bid distributions of all 11 league rivals by cross-referencing their remaining budgets, injury deficits, and historical aggressiveness. Calculates the mathematical sweet spot to win waiver claims by exactly $1 without burning playoff capital.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Evaluating Rival Budgets & Solving Nash Equilibrium...
          </div>
        ) : (
          <div className="space-y-6">
            {data.map(item => (
              <div 
                key={item.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-6 shadow-xl space-y-6 transition-all"
              >
                {/* Player Profile & Role */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-white">{item.playerName}</span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {item.position} - {item.team}
                      </span>
                      <span className="text-xs font-mono text-emerald-400 font-bold">
                        {item.rosterPct}% Rostered
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 font-mono mt-1">{item.projectedRole}</div>
                  </div>

                  <span className="text-xs font-mono px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
                    Week 10 Priority Target
                  </span>
                </div>

                {/* Rival Intel & Expected Bids */}
                <div className="space-y-2">
                  <div className="text-xs font-mono uppercase font-bold text-slate-400 flex items-center gap-1.5">
                    <UserCheck size={14} className="text-indigo-400" /> Rival Competition Matrix
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {item.primaryCompetingRivals.map((rival, idx) => (
                      <div key={idx} className="p-3 bg-black/40 rounded-xl border border-white/5 space-y-1 font-mono text-xs">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-white">{rival.managerName}</span>
                          <span className="text-slate-500">${rival.remainingFaab} FAAB</span>
                        </div>
                        <div className="text-slate-400 text-[11px]">{rival.urgencyReason}</div>
                        <div className="text-indigo-400 text-[11px] font-bold">Expected Bid: {rival.estimatedBidRange}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recommended Three-Tier Bids */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Surgical Bid */}
                  <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 space-y-2">
                    <div className="text-xs font-mono uppercase font-bold text-emerald-400">
                      Surgical Bid (Recommended)
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-black font-mono text-white">${item.recommendedBids.surgicalBid}</span>
                      <span className="text-xs font-mono text-emerald-300 font-bold">
                        {item.recommendedBids.surgicalWinProb}% Win Prob
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono">
                      Beats estimated 2nd-place bid by exactly $1. Maximum capital efficiency.
                    </p>
                  </div>

                  {/* Lock Bid */}
                  <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-500/30 space-y-2">
                    <div className="text-xs font-mono uppercase font-bold text-indigo-400">
                      Lock / Must-Win Bid
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-black font-mono text-white">${item.recommendedBids.lockBid}</span>
                      <span className="text-xs font-mono text-indigo-300 font-bold">
                        {item.recommendedBids.lockWinProb}% Win Prob
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono">
                      Aggressive 95th percentile ceiling if this player is your missing championship piece.
                    </p>
                  </div>

                  {/* Value Pivot */}
                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                    <div className="text-xs font-mono uppercase font-bold text-amber-400">
                      Low-Cost Pivot (${item.recommendedBids.valuePivot.suggestedBid})
                    </div>
                    <div className="text-base font-bold text-white font-mono">
                      {item.recommendedBids.valuePivot.alternativePlayer}
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono">
                      {item.recommendedBids.valuePivot.rationale}
                    </p>
                  </div>
                </div>

                {/* Conditional Drop Automation Tree */}
                <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-2">
                  <div className="text-xs font-mono uppercase font-bold text-slate-400 flex items-center gap-1.5">
                    <GitFork size={14} className="text-cyan-400" /> Automated Conditional Drop Sequence
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                    <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                      <span className="text-slate-500">Primary Drop Target:</span>
                      <div className="text-rose-400 font-bold mt-0.5">{item.conditionalDropLogic.primaryDrop}</div>
                    </div>
                    <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                      <span className="text-slate-500">Fallback Drop (If Outbid on Priority 1):</span>
                      <div className="text-slate-300 font-bold mt-0.5">{item.conditionalDropLogic.fallbackDropIfClaimed}</div>
                    </div>
                  </div>
                </div>

                {/* Expert Rationale */}
                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-emerald-950/10 border border-emerald-500/20 p-3 rounded-lg">
                  <strong className="text-emerald-400">Game-Theory Rationale: </strong>
                  {item.expertRationale}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
