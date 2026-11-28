'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Target, ArrowRight, Gauge, Mountain, AlertTriangle, CheckCircle2, TrendingUp } from 'lucide-react';
import { KickerProfile } from '@/app/api/kicker-fgom/route';

export default function KickerFGOMPage() {
  const [kickers, setKickers] = useState<KickerProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/kicker-fgom')
      .then(res => res.json())
      .then(d => {
        if (d.kickers) setKickers(d.kickers);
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
              <Target size={12} /> Field Goal Opportunity Model (FGOM)
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Kicker Alpha</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Kicker Field Goal Opportunity & 4th-Down Aggressiveness
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Kickers decide 20% of weekly fantasy matchups. Instead of random guesswork, we calculate red-zone stall rates (drives stalling between the 20 and 38-yard line), head coach 4th-down conversion aggressiveness, and stadium elevation aerodynamic carry.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Ingesting 4th-Down Coaching Tendencies & Calculating Elevation Carry Distance...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {kickers.map(kicker => (
              <div 
                key={kicker.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xl font-black text-white">{kicker.kickerName}</span>
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {kicker.team} vs {kicker.opponent}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-0.5">
                        HC: {kicker.headCoach} | Elevation: {kicker.stadiumElevationFt.toLocaleString()} ft
                      </div>
                    </div>

                    <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold ${
                      kicker.fgomGrade.includes('SMASH')
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : kicker.fgomGrade.includes('FAVORABLE')
                        ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                    }`}>
                      {kicker.fgomGrade}
                    </span>
                  </div>

                  {/* Projected Points */}
                  <div className="grid grid-cols-3 gap-2 text-center p-3.5 bg-black/40 rounded-xl border border-white/5 font-mono text-xs">
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Proj FGA</div>
                      <div className="text-lg font-bold text-amber-400 mt-0.5">{kicker.projectedFieldGoalAttempts}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Proj XP</div>
                      <div className="text-lg font-bold text-slate-300 mt-0.5">{kicker.projectedExtraPoints}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-emerald-400 uppercase font-bold">Total PPG</div>
                      <div className="text-lg font-black text-emerald-400 mt-0.5">{kicker.projectedKickerPPG}</div>
                    </div>
                  </div>

                  {/* Coaching Metrics */}
                  <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1.5 font-mono text-xs">
                    <div className="flex justify-between items-center text-slate-400">
                      <span>Red Zone Stall Rate (20-38 yds):</span>
                      <strong className="text-white">{kicker.redZoneStallRatePct}%</strong>
                    </div>
                    <div className="flex justify-between items-center text-slate-400">
                      <span>Coach 4th-Down Go Rate:</span>
                      <strong className={`${kicker.coachFourthDownGoRatePct > 35 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {kicker.coachFourthDownGoRatePct}% {kicker.coachFourthDownGoRatePct > 35 ? '(Fades FGs)' : '(Kicks 3)'}
                      </strong>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 font-mono leading-relaxed bg-amber-950/10 border border-amber-500/20 p-3 rounded-lg">
                    <strong className="text-amber-400">FGOM Verdict: </strong>
                    {kicker.quantKickerVerdict}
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
