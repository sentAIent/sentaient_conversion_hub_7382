'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { RefreshCw, Play, ArrowRight, Zap, CheckCircle2, AlertTriangle, Layers } from 'lucide-react';
import { HalftimeCoachingProfile } from '@/app/api/halftime-adjustments/route';

export default function HalftimeAdjustmentsPage() {
  const [coaches, setCoaches] = useState<HalftimeCoachingProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/halftime-adjustments')
      .then(res => res.json())
      .then(d => {
        if (d.coaches) setCoaches(d.coaches);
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono flex items-center gap-1">
              <RefreshCw size={12} /> Second-Half Coaching Adjustments
            </span>
            <span className="text-xs text-slate-500 font-mono">3Q Opening Drive Scripts</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Second-Half Coaching Adjustments & Tendencies Index
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Locker room adjustments decide close games. We track 3-year historical coaching data on 3rd-quarter opening drive touchdown rates, scripted EPA surges coming out of the half, and deficit panic ratios when trailing by 7+ points.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Ingesting 3-Year Halftime Locker Room Historical Play-Calling Splits...
          </div>
        ) : (
          <div className="space-y-6">
            {coaches.map(item => (
              <div 
                key={item.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-blue-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 font-mono">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-white">{item.headCoach}</span>
                      <span className="text-xs px-2.5 py-0.5 rounded bg-slate-800 text-blue-400 font-bold">
                        {item.team}
                      </span>
                    </div>
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    item.halftimeAdjustmentRating.includes('MASTER')
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : item.halftimeAdjustmentRating.includes('FAVORABLE')
                      ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                      : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                  }`}>
                    {item.halftimeAdjustmentRating}
                  </span>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-black/40 rounded-xl border border-white/5 font-mono text-xs text-center">
                  <div>
                    <span className="text-slate-500 uppercase text-[10px]">3Q Opening Drive TD Rate:</span>
                    <div className="text-base font-black text-emerald-400 mt-0.5">{item.thirdQuarterOpeningDriveTdRatePct}%</div>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase text-[10px]">3Q EPA per Play:</span>
                    <div className={`text-base font-black mt-0.5 ${item.thirdQuarterEpaPerPlay > 0 ? 'text-blue-300' : 'text-rose-400'}`}>
                      {item.thirdQuarterEpaPerPlay > 0 ? `+${item.thirdQuarterEpaPerPlay}` : item.thirdQuarterEpaPerPlay} EPA
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase text-[10px]">Deficit Panic Pass Rate:</span>
                    <div className="text-base font-black text-amber-400 mt-0.5">{item.halftimeDeficitPanicPassRatioPct}%</div>
                  </div>
                </div>

                {/* Abandonment Rule */}
                <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1 font-mono text-xs">
                  <div className="text-slate-400 text-[11px] font-bold">Run Game Abandonment Threshold:</div>
                  <p className="text-slate-300 text-[11px]">{item.secondHalfRunAbandonmentThreshold}</p>
                </div>

                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-blue-950/10 border border-blue-500/20 p-3 rounded-lg">
                  <strong className="text-blue-400">Live 2nd-Half Directive: </strong>
                  {item.liveSecondHalfDirective}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
