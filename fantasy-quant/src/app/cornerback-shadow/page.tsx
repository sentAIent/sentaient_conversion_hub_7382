'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { UserCheck, Shield, AlertTriangle, ArrowRight, Zap, Target, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { CornerbackShadowMatchup } from '@/app/api/cornerback-shadow/route';

export default function CornerbackShadowPage() {
  const [matchups, setMatchups] = useState<CornerbackShadowMatchup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/cornerback-shadow')
      .then(res => res.json())
      .then(d => {
        if (d.matchups) setMatchups(d.matchups);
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono flex items-center gap-1">
              <UserCheck size={12} /> Lockdown Shadow Tracking
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 1-on-1 Island Matchups</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Cornerback Shadow & Slot-Escape Isolation Matrix
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Never bench a star WR1 blindly against a shutdown cornerback. We track shadow travel percentages, slot-escape rates (scheming receivers into the slot to avoid perimeter shadows for +34% target spikes), and funnel targets to secondary receivers.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Tracking Island Coverage Formations & Slot Travel Frequencies...
          </div>
        ) : (
          <div className="space-y-6">
            {matchups.map(item => (
              <div 
                key={item.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 font-mono">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-white">{item.cornerbackName}</span>
                      <span className="text-xs px-2.5 py-0.5 rounded bg-slate-800 text-cyan-400 font-bold">
                        {item.cornerbackTeam}
                      </span>
                      <span className="text-xs text-slate-400">shadowing</span>
                      <span className="text-lg font-bold text-white">{item.primaryTargetWR1}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                        {item.offensiveTeam}
                      </span>
                    </div>
                  </div>

                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                    {item.shadowTravelProbabilityPct}% Shadow Travel Rate
                  </span>
                </div>

                {/* Lockdown Stats */}
                <div className="grid grid-cols-2 gap-3 p-3.5 bg-black/40 rounded-xl border border-white/5 font-mono text-xs">
                  <div>
                    <span className="text-slate-500">Catch Rate Allowed:</span>
                    <div className="text-base font-bold text-emerald-400 mt-0.5">
                      {item.catchRateAllowedPct}% (Lockdown Island)
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Yards / Target Allowed:</span>
                    <div className="text-base font-bold text-cyan-300 mt-0.5">
                      {item.yardsPerTargetAllowed} Yds
                    </div>
                  </div>
                </div>

                {/* Slot-Escape Feasibility */}
                <div className="p-4 rounded-xl bg-cyan-950/20 border border-cyan-500/20 space-y-2 font-mono text-xs">
                  <div className="text-cyan-400 font-bold flex items-center justify-between">
                    <span className="flex items-center gap-1.5"><Zap size={14} /> Slot-Escape Blueprint:</span>
                    <span className="text-emerald-400 font-bold">{item.slotEscapeFeasibility.slotTargetMultiplier}</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed text-[11px] pt-1">
                    {item.slotEscapeFeasibility.slotCornerVulnerability}
                  </p>
                </div>

                {/* Funnel Beneficiaries */}
                <div className="space-y-2 font-mono text-xs">
                  <span className="text-slate-400 font-bold uppercase text-[11px]">Funnel Target Beneficiaries (Shadow Isolation):</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {item.funnelBeneficiaryReceivers.map((rec, i) => (
                      <div key={i} className="p-3 bg-black/40 rounded-xl border border-white/5 space-y-1">
                        <div className="flex justify-between items-center">
                          <strong className="text-white">{rec.receiverName}</strong>
                          <span className="text-emerald-400 font-bold">{rec.projectedTargetBoostPct}</span>
                        </div>
                        <div className="text-slate-500 text-[11px]">{rec.role}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">
                  <strong className="text-cyan-400">Matchup Verdict: </strong>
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
