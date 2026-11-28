'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Compass, Shield, ArrowRight, Sparkles, TrendingUp, Zap, CheckCircle2 } from 'lucide-react';
import { SpecialTeamsProfile } from '@/app/api/special-teams-synergy/route';

export default function SpecialTeamsSynergyPage() {
  const [profiles, setProfiles] = useState<SpecialTeamsProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/special-teams-synergy')
      .then(res => res.json())
      .then(d => {
        if (d.profiles) setProfiles(d.profiles);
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20 font-mono flex items-center gap-1">
              <Compass size={12} /> Hidden Yardage & Field Position
            </span>
            <span className="text-xs text-slate-500 font-mono">Special Teams Micro-Splits</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Special Teams "Hidden Yardage" & Field Position Synergy
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Starting a drive at the 35-yard line yields a 44% higher touchdown rate than starting backed up at the 16. We model punter pinned-inside-the-20 efficiency and return specialist burst to quantify defensive strip-sack surges and short-field red zone scoring.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Calculating Net Punting Averages & Starting Field Position Differentials...
          </div>
        ) : (
          <div className="space-y-6">
            {profiles.map(item => (
              <div 
                key={item.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-teal-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 font-mono">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-white">{item.team} Special Teams</span>
                      <span className="text-xs text-slate-400">vs {item.opponent}</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      Punter: <strong className="text-white">{item.punterName}</strong> | Returner: <strong className="text-teal-400">{item.returnSpecialistName}</strong>
                    </div>
                  </div>

                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-teal-500/10 text-teal-300 border border-teal-500/30">
                    +{item.fieldPositionAdvantageYards} Yds Net Field Position Delta
                  </span>
                </div>

                {/* Starting Field Position Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-black/40 rounded-xl border border-white/5 font-mono text-xs text-center">
                  <div>
                    <span className="text-slate-500 uppercase text-[10px]">Projected Start Line:</span>
                    <div className="text-base font-black text-emerald-400 mt-0.5">Own {item.projectedStartingFieldPositionYardLine} Yd Line</div>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase text-[10px]">Opponent Start Line:</span>
                    <div className="text-base font-black text-rose-400 mt-0.5">Own {item.opponentStartingFieldPositionYardLine} Yd Line</div>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase text-[10px]">Pinned Inside 20 Rate:</span>
                    <div className="text-base font-black text-teal-300 mt-0.5">{item.pinnedInside20RatePct}%</div>
                  </div>
                </div>

                {/* Pinned Deep Defensive Spike */}
                <div className="p-3.5 bg-teal-950/20 border border-teal-500/20 rounded-xl space-y-1 font-mono text-xs">
                  <div className="text-teal-300 font-bold flex items-center gap-1.5">
                    <Shield size={13} /> Pinned-Deep Defensive Synergy:
                  </div>
                  <p className="text-slate-300 leading-relaxed text-[11px]">
                    {item.pinnedDeepDefensiveTouchdownMultiplier}
                  </p>
                </div>

                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">
                  <strong className="text-teal-400">Synergy Verdict: </strong>
                  {item.fantasySynergyVerdict}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
