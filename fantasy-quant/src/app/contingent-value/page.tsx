'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { ShieldAlert, HeartCrack, TrendingUp, Sparkles, Filter, ArrowUpRight, CheckCircle2, UserCheck } from 'lucide-react';
import { ContingentValueAsset } from '@/app/api/contingent-value/route';

export default function ContingentValuePage() {
  const [stashes, setStashes] = useState<ContingentValueAsset[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/contingent-value')
      .then(res => res.json())
      .then(d => {
        if (d.stashes) setStashes(d.stashes);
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
              <TrendingUp size={12} /> Actuarial Handcuff Modeling
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Contingent Value Radar</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Contingent Value Index (CVI) & Handcuff Mortality
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Never draft or stash backups blindly. We cross-reference starter injury fragility, scheme workhorse inheritance rates, and offensive line blocking to quantify the exact PPG surge if a starter misses time. Turn cheap bench spots into league-winning assets.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Calculating Actuarial Fragility Curves & Scheme Inheritance Probability...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {stashes.map(item => (
              <div 
                key={item.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-2xl font-black text-white">{item.backupPlayer}</span>
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          RB - {item.team}
                        </span>
                        <span className="text-xs font-mono text-slate-500">
                          {item.rosterPct}% Rostered
                        </span>
                      </div>
                      <div className="text-xs font-mono text-rose-400 mt-0.5">
                        Behind: {item.starterPlayer}
                      </div>
                    </div>

                    <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1 ${
                      item.cviTierRating.includes('ELITE')
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/30'
                    }`}>
                      <Sparkles size={12} />
                      {item.cviTierRating}
                    </span>
                  </div>

                  {/* PPG Leap Display */}
                  <div className="grid grid-cols-3 gap-2 text-center p-3.5 bg-black/40 rounded-xl border border-white/5 font-mono text-xs">
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Current Role</div>
                      <div className="text-sm font-bold text-slate-300 mt-0.5">{item.standalonePPG} PPG</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-emerald-400 uppercase font-bold">Contingent PPG</div>
                      <div className="text-xl font-black text-emerald-400 mt-0.5">{item.contingentPPG} PPG</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Immediate Delta</div>
                      <div className="text-sm font-black text-cyan-300 mt-0.5">+{item.contingentUpsideDeltaPPG} PPG</div>
                    </div>
                  </div>

                  {/* Actuarial Scores */}
                  <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800 font-mono text-xs">
                    <div>
                      <span className="text-slate-500">Starter Fragility Score:</span>
                      <div className={`text-base font-bold mt-0.5 ${item.starterFragilityScore > 75 ? 'text-rose-400' : 'text-slate-300'}`}>
                        {item.starterFragilityScore} / 100 {item.starterFragilityScore > 75 ? '(High Risk)' : ''}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">Bellcow Inheritance %:</span>
                      <div className="text-base font-bold text-emerald-400 mt-0.5">
                        {item.workhorseInheritancePct}% (No Committee)
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 font-mono leading-relaxed bg-emerald-950/10 border border-emerald-500/20 p-3 rounded-lg">
                    <strong className="text-emerald-400">Contingent Analysis: </strong>
                    {item.contingentAnalysis}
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
