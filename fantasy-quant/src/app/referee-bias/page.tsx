'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Flag, AlertTriangle, ShieldAlert, ArrowRight, TrendingDown, Scale, CheckCircle2 } from 'lucide-react';
import { RefereeCrewProfile } from '@/app/api/referee-bias/route';

export default function RefereeBiasPage() {
  const [crews, setCrews] = useState<RefereeCrewProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/referee-bias')
      .then(res => res.json())
      .then(d => {
        if (d.crews) setCrews(d.crews);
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono flex items-center gap-1">
              <Scale size={12} /> Officiating Tendencies & Penalty Bias
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Referee Crew Assignments</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Officiating Crew Tendencies & Penalty Bias Engine
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Referee crews have huge, statistically verifiable biases. We track 5-year crew tendencies: offensive holding flag rates that stall drives, downfield pass interference calls that erase fantasy air yards, home-field whistle swings, and game total under/over correlation.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Cross-Referencing Thursday Officiating Crew Assignments with 5-Year Penalty Database...
          </div>
        ) : (
          <div className="space-y-6">
            {crews.map(crew => (
              <div 
                key={crew.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 font-mono">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-white">{crew.assignedGame}</span>
                      <span className="text-xs px-2.5 py-0.5 rounded bg-slate-800 text-amber-400 font-bold">
                        Lead Referee: {crew.headReferee}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      Crew Profile: <strong className="text-white">{crew.crewOffensiveHoldingRateRank}</strong>
                    </div>
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    crew.holdingRateDeltaVsAveragePct > 0
                      ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                      : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                  }`}>
                    {crew.holdingRateDeltaVsAveragePct > 0 ? `+${crew.holdingRateDeltaVsAveragePct}%` : `${crew.holdingRateDeltaVsAveragePct}%`} Holding Rate vs League Avg
                  </span>
                </div>

                {/* Metrics Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-black/40 rounded-xl border border-white/5 font-mono text-xs">
                  <div>
                    <span className="text-slate-500">Defensive Pass Interference:</span>
                    <div className="text-base font-bold text-white mt-0.5">
                      {crew.defensivePassInterferenceFlagsPerGame} DPI flags / game
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Home Whistle Swing:</span>
                    <div className="text-base font-bold text-amber-300 mt-0.5">
                      {crew.homeTeamPointDifferentialSwing > 0 ? `+${crew.homeTeamPointDifferentialSwing}` : crew.homeTeamPointDifferentialSwing} pts home advantage
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Game Total Under Rate:</span>
                    <div className={`text-base font-bold mt-0.5 ${crew.gameTotalUnderRatePct > 55 ? 'text-cyan-400' : 'text-slate-300'}`}>
                      {crew.gameTotalUnderRatePct}% Under Hit Rate
                    </div>
                  </div>
                </div>

                {/* Directives Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                    <span className="text-rose-400 font-bold text-[11px] uppercase">Rushing Attack Impact:</span>
                    <p className="text-slate-300 leading-relaxed text-[11px]">{crew.quantFantasyDirectives.runningGameImpact}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                    <span className="text-cyan-400 font-bold text-[11px] uppercase">Passing Game Impact:</span>
                    <p className="text-slate-300 leading-relaxed text-[11px]">{crew.quantFantasyDirectives.passingAirYardsImpact}</p>
                  </div>
                </div>

                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-amber-950/10 border border-amber-500/20 p-3 rounded-lg">
                  <strong className="text-amber-400">Officiating Betting & Total Verdict: </strong>
                  {crew.quantFantasyDirectives.bettingVerdict}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
