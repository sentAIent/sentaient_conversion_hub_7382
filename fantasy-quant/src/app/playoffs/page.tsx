'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Trophy, Dna, Calculator, Sparkles, CheckCircle2, AlertTriangle, GitBranch, ArrowUpRight } from 'lucide-react';
import { PlayoffScenarioData } from '@/app/api/playoff-scenarios/route';

export default function PlayoffScenariosPage() {
  const [data, setData] = useState<PlayoffScenarioData | null>(null);
  const [simulations, setSimulations] = useState<number>(20000);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/playoff-scenarios')
      .then(res => res.json())
      .then(res => {
        if (res.scenarios) {
          setData(res.scenarios);
          if (res.totalSimulations) setSimulations(res.totalSimulations);
        }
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20 font-mono flex items-center gap-1">
              <Calculator size={12} /> {simulations.toLocaleString()} Iteration Monte Carlo Engine
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Playoff Math</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Playoff Clencher & Scenario Matrix
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Simulates the remaining regular season schedule across all combinations of wins, losses, and point tiebreakers to reveal your true mathematical path to the playoffs, first-round bye, and championship trophy.
          </p>
        </div>

        {loading || !data ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Running 20,000 Monte Carlo Schedule Simulations...
          </div>
        ) : (
          <div className="space-y-6">
            {/* Top Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-2">
                <div className="text-xs font-mono uppercase text-slate-400 font-semibold flex items-center justify-between">
                  <span>Playoff Odds</span>
                  <Trophy size={14} className="text-emerald-400" />
                </div>
                <div className="text-3xl font-black font-mono text-emerald-400">{data.playoffProbability}%</div>
                <div className="text-xs text-slate-500 font-mono">Current Seed: #{data.currentSeed} ({data.currentRecord})</div>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-2">
                <div className="text-xs font-mono uppercase text-slate-400 font-semibold flex items-center justify-between">
                  <span>First-Round Bye</span>
                  <Sparkles size={14} className="text-indigo-400" />
                </div>
                <div className="text-3xl font-black font-mono text-indigo-400">{data.firstRoundByeProbability}%</div>
                <div className="text-xs text-slate-500 font-mono">Top-2 Seeds in League</div>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-2">
                <div className="text-xs font-mono uppercase text-slate-400 font-semibold flex items-center justify-between">
                  <span>Title Probability</span>
                  <Trophy size={14} className="text-amber-400" />
                </div>
                <div className="text-3xl font-black font-mono text-amber-400">{data.championshipWinProbability}%</div>
                <div className="text-xs text-slate-500 font-mono">Roster Strength Weighted</div>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-2">
                <div className="text-xs font-mono uppercase text-slate-400 font-semibold flex items-center justify-between">
                  <span>Clinch Magic Number</span>
                  <CheckCircle2 size={14} className="text-cyan-400" />
                </div>
                <div className="text-3xl font-black font-mono text-cyan-400">{data.magicNumberToClinch}</div>
                <div className="text-xs text-slate-500 font-mono">Wins + 7th Seed Losses Needed</div>
              </div>
            </div>

            {/* Strength of Schedule Banner */}
            <div className="bg-gradient-to-r from-emerald-950/40 via-slate-900 to-indigo-950/40 border border-emerald-500/30 rounded-2xl p-6 shadow-xl space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded text-xs font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  REMAINING RUNWAY
                </span>
                <span className="text-sm font-bold text-white">Strength of Schedule Edge</span>
              </div>
              <p className="text-sm text-slate-300 font-mono leading-relaxed">
                {data.remainingScheduleDifficulty}
              </p>
            </div>

            {/* What-If Branching Scenarios */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <GitBranch size={18} className="text-purple-400" />
                  <h2 className="text-lg font-bold text-white">Week 10 What-If Branching Decision Matrix</h2>
                </div>
                <span className="text-xs font-mono text-slate-400">Monte Carlo Outcome Trees</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.whatIfScenarios.map((scen, idx) => (
                  <div 
                    key={idx}
                    className="p-5 rounded-xl bg-black/40 border border-slate-800 hover:border-purple-500/40 transition-all space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="text-base font-bold text-white font-mono flex items-center gap-2">
                        {scen.week10Outcome.includes('WIN') ? (
                          <span className="text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 size={16} /> {scen.week10Outcome}
                          </span>
                        ) : (
                          <span className="text-rose-400 flex items-center gap-1">
                            <AlertTriangle size={16} /> {scen.week10Outcome}
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        {scen.resultingPlayoffProb}% Playoff Prob
                      </div>
                    </div>

                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden border border-white/5">
                      <div 
                        className={`h-full ${scen.week10Outcome.includes('WIN') ? 'bg-emerald-400' : 'bg-rose-400'}`}
                        style={{ width: `${scen.resultingPlayoffProb}%` }}
                      />
                    </div>

                    <p className="text-xs text-slate-400 font-mono leading-relaxed pt-1">
                      {scen.scenarioNote}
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
