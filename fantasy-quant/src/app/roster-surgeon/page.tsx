'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Scissors, AlertTriangle, ArrowRight, ShieldCheck, Trash2, Sparkles, CheckCircle2, DollarSign } from 'lucide-react';
import { DeadweightRosterItem } from '@/app/api/roster-surgeon/route';

export default function RosterSurgeonPage() {
  const [items, setItems] = useState<DeadweightRosterItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/roster-surgeon')
      .then(res => res.json())
      .then(d => {
        if (d.rosterItems) setItems(d.rosterItems);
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 font-mono flex items-center gap-1">
              <Scissors size={12} /> Autonomous Bench Pruning
            </span>
            <span className="text-xs text-slate-500 font-mono">Tuesday Roster Surgery</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Autonomous "Roster Surgeon" (Endowment Bias Audit)
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Breaks the psychological "endowment effect" that tricks managers into holding drafted bench players whose roles have evaporated. Quantifies opportunity cost burned in waiver equity and prescribes ruthless, mathematically verified drops paired with top free agent upgrades.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Auditing Bench Route Shares & Calculating Deadweight Opportunity Cost...
          </div>
        ) : (
          <div className="space-y-6">
            {items.map(item => (
              <div 
                key={item.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-rose-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 font-mono">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-white">{item.playerName}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {item.position} - {item.team}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">
                        {item.draftRoundDrafted}
                      </span>
                    </div>
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                    item.recommendedAction === 'CUT IMMEDIATELY'
                      ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                      : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                  }`}>
                    {item.recommendedAction === 'CUT IMMEDIATELY' && <Trash2 size={13} />}
                    {item.recommendedAction === 'FIRM STASH' && <CheckCircle2 size={13} />}
                    {item.recommendedAction}
                  </span>
                </div>

                {/* Deadweight & Opportunity Cost Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-black/40 rounded-xl border border-white/5 font-mono text-xs">
                  <div>
                    <span className="text-slate-500">Deadweight Score:</span>
                    <div className={`text-xl font-black mt-0.5 ${item.deadweightScore > 75 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {item.deadweightScore} / 100
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Route Participation:</span>
                    <div className="text-base font-bold text-slate-300 mt-0.5">
                      {item.collapsingRouteSharePct}% (Sub-threshold)
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Bench Slot Opportunity Cost:</span>
                    <div className="text-base font-bold text-amber-400 mt-0.5">
                      ${item.benchSlotOpportunityCostUsd.toFixed(2)} Burned Equity
                    </div>
                  </div>
                </div>

                {/* Psychology Alert */}
                <div className="p-3.5 bg-rose-950/20 border border-rose-500/20 rounded-xl space-y-1 font-mono text-xs">
                  <div className="text-rose-400 font-bold flex items-center gap-1.5">
                    <AlertTriangle size={13} /> Endowment Bias Trap:
                  </div>
                  <p className="text-slate-300 leading-relaxed text-[11px]">
                    {item.endowmentBiasPsychologyAlert}
                  </p>
                </div>

                {/* Free Agent Upgrade */}
                <div className="p-4 bg-emerald-950/20 border border-emerald-500/20 rounded-xl space-y-2 font-mono text-xs">
                  <div className="text-emerald-400 font-bold flex items-center justify-between">
                    <span className="flex items-center gap-1.5"><Sparkles size={14} /> Prescribed Waiver Replacement:</span>
                    <span className="text-white font-bold">{item.topWaiverSurgeonUpgrade.freeAgentTarget} ({item.topWaiverSurgeonUpgrade.targetTeam})</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed text-[11px] pt-1">
                    {item.topWaiverSurgeonUpgrade.contingentUpsideSurge}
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
