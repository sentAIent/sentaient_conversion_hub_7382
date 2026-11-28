'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { ArrowLeftRight, TrendingUp, Sparkles, Filter, Zap, Target, CheckCircle2, ShieldCheck } from 'lucide-react';
import { DFSPivotMatchup } from '@/app/api/dfs-pivot-leverage/route';

export default function DFSPivotLeveragePage() {
  const [pivots, setPivots] = useState<DFSPivotMatchup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dfs-pivot-leverage')
      .then(res => res.json())
      .then(d => {
        if (d.pivots) setPivots(d.pivots);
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono flex items-center gap-1">
              <Zap size={12} /> Tournament Game Theory
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 GPP Chalk Fading</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            DFS Ownership Fading & Pivot Leverage Calculator
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            In massive GPP tournaments, starting 35% chalk severely caps your 1st-place equity. We calculate field elimination leverage (how much of the tournament is eliminated if the chalk posts a mediocre game) and identify 1-to-1 direct pivots in the same price tier with matching 85th-percentile ceiling at a fraction of ownership.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Calculating GPP Field Elimination Leverage & 85th-Percentile Ceiling Spreads...
          </div>
        ) : (
          <div className="space-y-6">
            {pivots.map(piv => (
              <div 
                key={piv.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-indigo-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 font-mono">
                  <div className="flex items-center gap-2">
                    <span className="text-rose-400 font-bold">Chalk: {piv.chalkPlayer} ({piv.chalkTeam})</span>
                    <ArrowLeftRight size={16} className="text-indigo-400" />
                    <span className="text-emerald-400 font-bold">Pivot: {piv.contrarianPivotPlayer} ({piv.pivotTeam})</span>
                  </div>

                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
                    Leverage Score: {piv.pivotLeverageScore} / 100
                  </span>
                </div>

                {/* Chalk vs Pivot Comparison */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
                  {/* Chalk Card */}
                  <div className="p-4 rounded-xl bg-black/40 border border-rose-500/20 space-y-2">
                    <div className="flex justify-between items-center text-rose-400 font-bold">
                      <span>THE OVEROWNED CHALK:</span>
                      <span>${piv.chalkSalary}</span>
                    </div>
                    <div className="text-xl font-black text-white">{piv.chalkPlayer}</div>
                    <div className="flex justify-between text-slate-400 pt-1">
                      <span>Projected Ownership:</span>
                      <strong className="text-rose-400">{piv.chalkProjectedOwnershipPct}%</strong>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Bust Probability: {piv.chalkBustProbabilityUnder14PtsPct}%
                    </div>
                    <div className="p-2 rounded bg-rose-950/20 text-rose-300 text-[11px] font-bold">
                      Fading knocks out {piv.fieldEliminationLeveragePct}% of tournament field on sub-14pt game.
                    </div>
                  </div>

                  {/* Contrarian Pivot Card */}
                  <div className="p-4 rounded-xl bg-black/40 border border-emerald-500/20 space-y-2">
                    <div className="flex justify-between items-center text-emerald-400 font-bold">
                      <span>THE CONTRARIAN PIVOT:</span>
                      <span>${piv.pivotSalary}</span>
                    </div>
                    <div className="text-xl font-black text-white">{piv.contrarianPivotPlayer}</div>
                    <div className="flex justify-between text-slate-400 pt-1">
                      <span>Projected Ownership:</span>
                      <strong className="text-emerald-400">{piv.pivotProjectedOwnershipPct}% (Ultra-Low)</strong>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      85th %ile Ceiling: <strong className="text-emerald-400">{piv.pivotEightyFifthPercentileCeiling} Pts</strong>
                    </div>
                    <div className="p-2 rounded bg-emerald-950/20 text-emerald-300 text-[11px] font-bold">
                      Saves ${piv.chalkSalary - piv.pivotSalary} salary with identical ceiling.
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">
                  <strong className="text-indigo-400">Tournament Strategy Verdict: </strong>
                  {piv.pivotStrategicRationale}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
