'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Play, Zap, ArrowRight, Activity, Clock, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { ScrambleProfile } from '@/app/api/scramble-forecaster/route';

export default function ScrambleForecasterPage() {
  const [profiles, setProfiles] = useState<ScrambleProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/scramble-forecaster')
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono flex items-center gap-1">
              <Zap size={12} /> Second-Reaction Broken Play Engine
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Off-Script Geometry</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            "Scramble-Drill" & Off-Script Target Tree Forecaster
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            When standard play designs break down (&gt;3.0s time to throw), elite fantasy production happens in scramble drill. We map out which pass-catchers mirror their scrambling QBs to create massive off-script separation and predict QB rushing floor spikes against Man coverage.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Ingesting All-22 Broken Play Coordinates & Tracking Scramble Mirrors...
          </div>
        ) : (
          <div className="space-y-6">
            {profiles.map(item => (
              <div 
                key={item.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 font-mono">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-white">{item.qbName}</span>
                      <span className="text-xs px-2.5 py-0.5 rounded bg-slate-800 text-amber-400 font-bold">
                        {item.team}
                      </span>
                      <span className="text-xs text-slate-400">
                        Avg Time to Throw: <strong className="text-white">{item.timeToThrowSeconds}s</strong>
                      </span>
                    </div>
                  </div>

                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                    {item.offScriptScrambleRatePct}% Off-Script Dropback Rate
                  </span>
                </div>

                {/* Scramble Running Spikes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-black/40 rounded-xl border border-white/5 font-mono text-xs">
                  <div>
                    <span className="text-slate-500">Projected Scramble Rushing:</span>
                    <div className="text-base font-bold text-white mt-0.5">{item.scrambleRushingYpg} Yds / game</div>
                  </div>
                  <div>
                    <span className="text-slate-500">Man vs Zone Scramble Boost:</span>
                    <div className="text-base font-bold text-emerald-400 mt-0.5">
                      {item.manVsZoneRunningBoostPct > 0 ? `+${item.manVsZoneRunningBoostPct}%` : `${item.manVsZoneRunningBoostPct}%`} rushing floor vs Man
                    </div>
                  </div>
                </div>

                {/* Scramble Target Hierarchy */}
                <div className="space-y-2 font-mono text-xs">
                  <span className="text-slate-400 font-bold uppercase text-[11px]">Designated Broken-Play Target Hierarchy:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {item.scrambleDrillTargetTree.map((target, idx) => (
                      <div key={idx} className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                        <div className="flex justify-between items-center">
                          <strong className="text-white">{target.receiverName} ({target.position})</strong>
                          <span className="text-amber-400 font-bold">{target.scrambleTargetSharePct}% Share</span>
                        </div>
                        <div className="text-[10px] text-emerald-400 font-bold">+{target.scrambleSeparationDeltaYds} Yds Broken Separation</div>
                        <div className="text-slate-500 text-[10px] pt-1 border-t border-slate-800/80">{target.scrambleArchetypeRole}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">
                  <strong className="text-amber-400">Scramble Tactics: </strong>
                  {item.tacticalVerdict}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
