'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Skull, Shield, Award, CheckCircle2, AlertTriangle, ArrowRight, TrendingUp, Layers } from 'lucide-react';
import { GuillotinePlayerFloor, SurvivorFuturePick } from '@/app/api/guillotine-survivor/route';

export default function GuillotineSurvivorPage() {
  const [guillotine, setGuillotine] = useState<GuillotinePlayerFloor[]>([]);
  const [survivor, setSurvivor] = useState<SurvivorFuturePick[]>([]);
  const [mode, setMode] = useState<'GUILLOTINE' | 'SURVIVOR'>('GUILLOTINE');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/guillotine-survivor')
      .then(res => res.json())
      .then(d => {
        if (d.guillotineRoster) setGuillotine(d.guillotineRoster);
        if (d.survivorBoard) setSurvivor(d.survivorBoard);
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
              <Skull size={12} /> Survival Game Theory
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Floor & Future Value</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Guillotine & Survivor Quant Optimizer
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Survival games require completely different math than standard fantasy. In Guillotine leagues, ceiling does not matter—only bulletproof 10th-percentile floor to avoid finishing 12th. In Survivor pools, we optimize future schedule equity and exploit public pick distribution.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center justify-between flex-wrap gap-4 bg-slate-900/60 border border-slate-800/80 rounded-xl p-4 font-mono text-xs">
          <div className="flex gap-2">
            <button
              onClick={() => setMode('GUILLOTINE')}
              className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 ${
                mode === 'GUILLOTINE'
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/20'
                  : 'bg-black/40 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <Skull size={14} /> Guillotine Floor Maximizer
            </button>
            <button
              onClick={() => setMode('SURVIVOR')}
              className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 ${
                mode === 'SURVIVOR'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20'
                  : 'bg-black/40 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <Shield size={14} /> Survivor Future Value Matrix
            </button>
          </div>

          <span className="text-slate-400">
            {mode === 'GUILLOTINE' ? 'Minimizing 12th-Place Chop Probability' : 'Maximizing Contrarian Win Leverage'}
          </span>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Calculating 10th-Percentile Floors & Future Schedule Preservation Trees...
          </div>
        ) : mode === 'GUILLOTINE' ? (
          <div className="space-y-4">
            <h3 className="text-xs font-mono uppercase font-bold text-purple-400">
              Guillotine Survival Floor Roster (10th-Percentile Safety):
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {guillotine.map((player, idx) => (
                <div 
                  key={idx}
                  className="bg-slate-900/90 border border-slate-800 hover:border-purple-500/40 rounded-2xl p-6 shadow-xl space-y-4 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-xl font-bold text-white">{player.playerName}</div>
                        <div className="text-xs font-mono text-slate-400 mt-0.5">{player.position} - {player.team}</div>
                      </div>

                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                        player.chopRiskRating.includes('LOW')
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                      }`}>
                        {player.chopRiskRating.includes('LOW') ? 'BULLETPROOF' : 'HIGH CHOP RISK'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 p-3 bg-black/40 rounded-xl border border-white/5 font-mono text-xs text-center">
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase">10th %ile Floor</div>
                        <div className="text-base font-black text-emerald-400 mt-0.5">{player.tenthPercentileFloorScore} Pts</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase">Bust % (&lt;6 pts)</div>
                        <div className={`text-base font-black mt-0.5 ${player.bustProbabilityPct > 15 ? 'text-rose-400' : 'text-slate-300'}`}>
                          {player.bustProbabilityPct}%
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 font-mono leading-relaxed bg-purple-950/10 border border-purple-500/20 p-3 rounded-lg">
                      {player.guillotineRationale}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <h3 className="text-xs font-mono uppercase font-bold text-emerald-400">
              Survivor Optimal Path Matrix:
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {survivor.map((pick, idx) => (
                <div 
                  key={idx}
                  className="bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-6 shadow-xl space-y-4 transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-xl font-bold text-white">{pick.teamName}</div>
                      <div className="text-xs font-mono text-slate-400 mt-0.5">Week 10: {pick.week10Opponent}</div>
                    </div>

                    <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold ${
                      pick.survivorRecommendation.includes('SMASH')
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                    }`}>
                      {pick.survivorRecommendation}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 p-3 bg-black/40 rounded-xl border border-white/5 font-mono text-xs text-center">
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Win Prob</div>
                      <div className="text-sm font-bold text-emerald-400 mt-0.5">{pick.week10WinProbabilityPct}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Public Pick %</div>
                      <div className="text-sm font-bold text-slate-300 mt-0.5">{pick.publicPickPopularityPct}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Future Equity</div>
                      <div className="text-sm font-bold text-indigo-400 mt-0.5">{pick.futureValueRemainingIndex} / 100</div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 font-mono leading-relaxed bg-emerald-950/10 border border-emerald-500/20 p-3 rounded-lg">
                    {pick.futurePathAnalysis}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
