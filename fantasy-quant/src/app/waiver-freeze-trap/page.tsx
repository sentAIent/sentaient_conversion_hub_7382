'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Lock, Clock, ShieldAlert, Sparkles, Filter, CheckCircle2, UserX, AlertTriangle, ArrowRight } from 'lucide-react';
import { WaiverLockRuleStrategy, FAABBluffCandidate } from '@/app/api/waiver-freeze-trap/route';

export default function WaiverFreezeTrapPage() {
  const [schedules, setSchedules] = useState<WaiverLockRuleStrategy[]>([]);
  const [bluffs, setBluffs] = useState<FAABBluffCandidate[]>([]);
  const [selectedHours, setSelectedHours] = useState<24 | 48 | 72>(48);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/waiver-freeze-trap')
      .then(res => res.json())
      .then(d => {
        if (d.waiverLockSchedules) setSchedules(d.waiverLockSchedules);
        if (d.bluffCandidates) setBluffs(d.bluffCandidates);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const activeRule = schedules.find(s => s.waiverLockPeriodHours === selectedHours) || schedules[1];

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono flex items-center gap-1">
              <Lock size={12} /> Asset Denial & Strategic Timing
            </span>
            <span className="text-xs text-slate-500 font-mono">Multi-Day Waiver Period Engine</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Waiver "Asset Freeze" & FAAB Bluffing Matrix
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            In competitive leagues, timing your bench drops prevents opponents from claiming your dropped players to stream against you on Sunday. Adjust your league's exact waiver lock window (24h, 48h, or 72h) to compute the exact asset-denial drop deadline, and use psychological FAAB bluffing to trick rivals into burning their budgets.
          </p>
        </div>

        {/* League Rule Selector Tabs */}
        <div className="flex items-center justify-between flex-wrap gap-4 bg-slate-900/60 border border-slate-800/80 rounded-xl p-4 font-mono text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-slate-400 uppercase font-bold text-[10px]">Your League Waiver Lock Duration:</span>
            {([24, 48, 72] as const).map(hrs => (
              <button
                key={hrs}
                onClick={() => setSelectedHours(hrs)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  selectedHours === hrs
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'bg-black/40 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {hrs}-Hour Lock ({hrs === 24 ? '1-Day' : hrs === 48 ? '2-Day Default' : '3-Day'})
              </button>
            ))}
          </div>

          <span className="text-cyan-400 font-bold bg-cyan-500/10 border border-cyan-500/20 px-3 py-1 rounded-full">
            Configured for {selectedHours}h League Rules
          </span>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Calculating Multi-Day Waiver Clearing Dates & Strategic Freeze Deadlines...
          </div>
        ) : (
          <div className="space-y-6">
            {/* Active Asset Denial Schedule Card */}
            {activeRule && (
              <div className="bg-gradient-to-r from-slate-900 via-cyan-950/20 to-slate-900 border border-cyan-500/30 rounded-2xl p-6 shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-cyan-500/20 font-mono">
                  <div>
                    <div className="text-lg font-black text-white">{activeRule.waiverRuleDescription}</div>
                    <div className="text-xs text-slate-400 mt-0.5">Asset-Denial Freeze Strategy</div>
                  </div>

                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shrink-0">
                    {activeRule.sundayKickoffLockStatus}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-xs">
                  <div className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-1">
                    <span className="text-slate-500 text-[10px] uppercase font-bold">Exact Drop Deadline for Sunday Lock:</span>
                    <div className="text-xl font-black text-amber-400 mt-0.5">{activeRule.exactDropDeadlineForSundayLock}</div>
                  </div>
                  <div className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-1">
                    <span className="text-slate-500 text-[10px] uppercase font-bold">Waivers Clear After Kickoff:</span>
                    <div className="text-lg font-black text-white mt-0.5">{activeRule.clearingTimeTimestamp}</div>
                  </div>
                </div>

                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-cyan-950/20 border border-cyan-500/20 p-3 rounded-lg">
                  <strong className="text-cyan-400">Strategic Asset Denial: </strong>
                  {activeRule.strategicAdvantage}
                </p>
              </div>
            )}

            {/* FAAB Bluff & Decoy Game Theory */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
                <UserX size={18} className="text-rose-400" />
                <h2 className="text-lg font-bold text-white">Psychological FAAB Bluff & Bait Candidates</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {bluffs.map(b => (
                  <div 
                    key={b.id}
                    className="p-5 rounded-xl bg-black/40 border border-slate-800 hover:border-rose-500/30 transition-all space-y-3 font-mono text-xs"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-base font-bold text-white">{b.playerName} ({b.position} - {b.team})</span>
                      <span className="text-rose-400 font-bold">{b.projectedRivalPanicOverbid}</span>
                    </div>

                    <div className="text-slate-400 text-[11px]">
                      Target Rival: <strong className="text-white">{b.rivalManagerTarget}</strong> (${b.rivalRemainingFaab} FAAB Remaining)
                    </div>

                    <div className="p-2.5 rounded bg-slate-900 border border-slate-800 text-amber-300 font-bold">
                      Your Bluff Move: Submit public $ {b.bluffSuggestedBid} decoy bid
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {b.strategicObjective}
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
