'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { DollarSign, Award, Target, ArrowRight, Zap, CheckCircle2, TrendingUp, Sparkles } from 'lucide-react';
import { ContractIncentiveTarget } from '@/app/api/contract-incentives/route';

export default function ContractIncentivesPage() {
  const [incentives, setIncentives] = useState<ContractIncentiveTarget[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/contract-incentives')
      .then(res => res.json())
      .then(d => {
        if (d.incentives) setIncentives(d.incentives);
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
              <DollarSign size={12} /> Real-World Financial Motivations
            </span>
            <span className="text-xs text-slate-500 font-mono">Weeks 10–18 Incentive Tracking</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Contract Year & Financial Incentive Chase Radar
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            In the second half of the NFL season, contractual bonuses and pending free agency dramatically dictate offensive play-calling. We track which players are closing in on $250k–$1.0M escalators that coaching staffs will deliberately script touches to unlock.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Ingesting Contract Escalator Clauses & Calculating Projected Chase Trajectories...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {incentives.map(item => (
              <div 
                key={item.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xl font-black text-white">{item.playerName}</span>
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {item.position} - {item.team}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-emerald-400 mt-0.5 font-bold">
                        ${(item.financialMilestoneBonusUsd / 1000).toLocaleString()}k Bonus on the Line
                      </div>
                    </div>

                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      {item.contractStatus}
                    </span>
                  </div>

                  {/* Progress Bar towards Milestone */}
                  <div className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-2 font-mono text-xs">
                    <div className="flex justify-between text-slate-400 text-[11px]">
                      <span>{item.milestoneTrigger}</span>
                      <strong className="text-white">{item.currentProgressUnits} / {item.requiredGoalUnits}</strong>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div 
                        className="h-full bg-emerald-400"
                        style={{ width: `${Math.min(100, (item.currentProgressUnits / item.requiredGoalUnits) * 100)}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-slate-500 flex justify-between">
                      <span>{item.projectedGamesRemaining} Games Remaining</span>
                      <span className="text-emerald-400 font-bold">High Scripting Priority</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 font-mono leading-relaxed bg-emerald-950/10 border border-emerald-500/20 p-3 rounded-lg">
                    <strong className="text-emerald-400">Tactical Verdict: </strong>
                    {item.quantIncentiveVerdict}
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
