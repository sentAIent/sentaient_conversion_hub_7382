'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Shield, EyeOff, Eye, ArrowRight, Zap, RefreshCw, AlertTriangle, Layers } from 'lucide-react';
import { DefensiveDisguiseProfile } from '@/app/api/defensive-disguise/route';

export default function DefensiveDisguisePage() {
  const [profiles, setProfiles] = useState<DefensiveDisguiseProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/defensive-disguise')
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono flex items-center gap-1">
              <EyeOff size={12} /> Defensive Disguise & Pre-Snap Motion
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Scheme Recognition</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Defensive Disguise & Pre-Snap Motion Decoder
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Modern defensive coordinators show two-high safeties pre-snap, then violently rotate into single-high or inverted Cover-6 at the snap. We quantify post-snap rotation rates, QB confusion EPA drop-offs, and offensive pre-snap motion separation gains.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Analyzing All-22 Defensive Safety Rotations & Pre-Snap Shifts...
          </div>
        ) : (
          <div className="space-y-6">
            {profiles.map(profile => (
              <div 
                key={profile.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-indigo-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-white">{profile.defenseTeam} Defense</span>
                      <span className="text-xs font-mono text-slate-400">vs QB {profile.opponentQB} ({profile.opponentTeam})</span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        DC: {profile.defensiveCoordinator}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-indigo-400 mt-1">
                      {profile.primaryDisguiseLook}
                    </div>
                  </div>

                  <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 shrink-0">
                    {profile.postSnapRotationRatePct}% Post-Snap Rotation Rate
                  </span>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-black/40 rounded-xl border border-white/5 font-mono text-xs">
                  <div>
                    <span className="text-slate-500">QB EPA Drop vs Rotated Shell:</span>
                    <div className="text-base font-bold text-rose-400 mt-0.5">
                      {profile.qbEpaDropVsDisguise} EPA / play
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Turnover-Worthy Play Rate:</span>
                    <div className="text-base font-bold text-amber-400 mt-0.5">
                      {profile.qbTurnoverWorthyPlayRateVsDisguisePct}% under disguise
                    </div>
                  </div>
                </div>

                {/* Pre-Snap Motion Response */}
                <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-500/20 space-y-2 font-mono text-xs">
                  <div className="text-indigo-400 font-bold flex items-center justify-between">
                    <span className="flex items-center gap-1.5"><Zap size={14} /> Pre-Snap Motion Exploitation:</span>
                    <span className="text-emerald-400 font-bold">+{profile.preSnapMotionResponse.motionSeparationBoostYds} Yds Release Cushion</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-slate-300">
                    <div>• Offense Motion Rate: <strong className="text-white">{profile.preSnapMotionResponse.offenseMotionRatePct}%</strong></div>
                    <div>• Defense Coverage Unmasked: <strong className="text-white">{profile.preSnapMotionResponse.defenseExposesSchemePct}%</strong></div>
                  </div>
                  <div className="pt-2 border-t border-indigo-500/20 text-slate-300">
                    <span className="text-indigo-300 font-bold">Primary Beneficiary: </span>
                    {profile.preSnapMotionResponse.primaryMotionBeneficiary}
                  </div>
                </div>

                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">
                  <strong className="text-indigo-400">Tactical Verdict: </strong>
                  {profile.tacticalVerdict}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
