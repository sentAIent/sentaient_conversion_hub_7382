'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Timer, Zap, AlertTriangle, ArrowRight, Gauge, Play, FastForward, CheckCircle2 } from 'lucide-react';
import { GamePaceForecast } from '@/app/api/pace-forecaster/route';

export default function PaceForecasterPage() {
  const [forecasts, setForecasts] = useState<GamePaceForecast[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/pace-forecaster')
      .then(res => res.json())
      .then(d => {
        if (d.forecasts) setForecasts(d.forecasts);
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 font-mono flex items-center gap-1">
              <Timer size={12} /> Play Volume & Pace Forecaster
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Snap Pacing</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Situation-Neutral Pace & 4Q Garbage-Time Forecaster
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            More plays equal more fantasy points. We model seconds-per-snap when games are within 7 points and simulate 4th-quarter blowout scenarios where trailing offenses abandon the run to trigger 35+ pass attempt surges.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Simulating Game Pace, No-Huddle Frequencies & Garbage-Time State Trees...
          </div>
        ) : (
          <div className="space-y-6">
            {forecasts.map(game => (
              <div 
                key={game.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-yellow-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all"
              >
                {/* Game Banner */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-white">{game.game}</span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        Spread: {game.pointSpread} | O/U: {game.overUnderTotal}
                      </span>
                    </div>
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-mono font-bold flex items-center gap-1.5 ${
                    game.garbageTimeRiskRating.includes('HIGH')
                      ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                      : game.garbageTimeRiskRating.includes('LOW')
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}>
                    {game.garbageTimeRiskRating}
                  </span>
                </div>

                {/* Pace & Play Count Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-black/40 rounded-xl border border-white/5 font-mono text-xs">
                  <div>
                    <span className="text-slate-500">Projected Combined Plays:</span>
                    <div className="text-xl font-black text-yellow-400 mt-0.5">
                      {game.projectedTotalPlays} Plays
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">{game.teamHome} Neutral Pace:</span>
                    <div className="text-base font-bold text-white mt-0.5">
                      {game.homeNeutralPaceSecPerSnap}s / snap ({game.homeNoHuddleRatePct}% No-Huddle)
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">{game.teamAway} Neutral Pace:</span>
                    <div className="text-base font-bold text-white mt-0.5">
                      {game.awayNeutralPaceSecPerSnap}s / snap ({game.awayNoHuddleRatePct}% No-Huddle)
                    </div>
                  </div>
                </div>

                {/* Garbage Time Surge Target Assets */}
                <div className="p-4 rounded-xl bg-yellow-950/20 border border-yellow-500/20 space-y-2 font-mono text-xs">
                  <div className="text-yellow-400 font-bold flex items-center gap-1.5">
                    <FastForward size={14} /> 4th-Quarter Volume Surge Beneficiaries:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1">
                    {game.beneficiaryGarbageAssets.map((asset, idx) => (
                      <div key={idx} className="p-2.5 rounded bg-black/40 border border-white/5 text-slate-300">
                        • {asset}
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">
                  <strong className="text-yellow-400">Pace Verdict: </strong>
                  {game.tacticalPaceVerdict}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
