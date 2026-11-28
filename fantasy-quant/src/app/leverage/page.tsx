'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Activity, Zap, TrendingUp, AlertCircle, ShieldAlert, ArrowRight, Gauge, CheckCircle2 } from 'lucide-react';
import { MatchupLeverageData } from '@/app/api/leverage/route';

export default function LeveragePage() {
  const [data, setData] = useState<MatchupLeverageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [simulatedSpread, setSimulatedSpread] = useState(0);

  useEffect(() => {
    fetch('/api/leverage')
      .then(res => res.json())
      .then(res => {
        if (res.matchup) setData(res.matchup);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const winProb = data ? Math.min(99.9, Math.max(0.1, data.liveWinProbability + simulatedSpread)) : 50;

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono flex items-center gap-1">
              <Activity size={12} className="animate-pulse" /> Live In-Game Quant Engine
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Matchup Tracker</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Live Win Probability & Leverage Index
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Calculates second-by-second win probability shifts based on live pacing, remaining possessions, and variance models. Recommends tactical 4:00 PM, Sunday Night, and Monday Night start/sit pivots based on whether you need ceiling or floor.
          </p>
        </div>

        {loading || !data ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Connecting to Live Pacing Model & Score Feed...
          </div>
        ) : (
          <div className="space-y-6">
            {/* Live Score & Win Prob Hero */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* User Team */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-3">
                <div className="text-xs font-mono uppercase font-bold text-cyan-400 tracking-wider">Your Squad</div>
                <div className="text-2xl font-black text-white">{data.userTeam}</div>
                <div className="flex items-baseline gap-3">
                  <span className="text-4xl font-extrabold text-white font-mono">{data.userLiveScore.toFixed(1)}</span>
                  <span className="text-xs text-slate-400 font-mono">Proj: {data.projectedFinalUserScore.toFixed(1)}</span>
                </div>
                <div className="text-xs text-cyan-300 font-mono bg-cyan-950/30 border border-cyan-500/20 px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5">
                  <Zap size={12} /> {data.userRemainingPlayers} Players In Action / Late Window
                </div>
              </div>

              {/* Win Probability Centerpiece */}
              <div className="bg-gradient-to-b from-slate-900 to-indigo-950/50 border border-indigo-500/30 rounded-2xl p-6 shadow-xl flex flex-col justify-between items-center text-center">
                <div className="text-xs font-mono uppercase font-bold text-slate-400 flex items-center gap-1.5">
                  <Gauge size={14} className="text-indigo-400" /> Win Probability
                </div>
                
                <div className="my-2">
                  <div className="text-5xl font-black font-mono tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-cyan-300 to-indigo-400">
                    {winProb.toFixed(1)}%
                  </div>
                  <div className="text-xs text-slate-400 font-mono mt-1">
                    {winProb >= 65 ? 'Heavy Favorite (Defend Floor)' : winProb <= 35 ? 'Underdog (Chase Ceiling)' : 'Toss-Up Leverage Window'}
                  </div>
                </div>

                {/* Probability Bar */}
                <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden border border-white/5">
                  <div 
                    className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-500"
                    style={{ width: `${winProb}%` }}
                  />
                </div>
              </div>

              {/* Opponent Team */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-3">
                <div className="text-xs font-mono uppercase font-bold text-rose-400 tracking-wider">Opponent</div>
                <div className="text-2xl font-black text-white">{data.opponentTeam}</div>
                <div className="flex items-baseline gap-3">
                  <span className="text-4xl font-extrabold text-white font-mono">{data.opponentLiveScore.toFixed(1)}</span>
                  <span className="text-xs text-slate-400 font-mono">Proj: {data.projectedFinalOpponentScore.toFixed(1)}</span>
                </div>
                <div className="text-xs text-rose-300 font-mono bg-rose-950/30 border border-rose-500/20 px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5">
                  <Activity size={12} /> {data.opponentRemainingPlayers} Players In Action / Late Window
                </div>
              </div>
            </div>

            {/* Tactical Leverage Decisions */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <TrendingUp size={18} className="text-emerald-400" />
                  <h2 className="text-lg font-bold text-white">Late-Game Pivot & Leverage Recommendations</h2>
                </div>
                <span className="text-xs font-mono text-slate-400">Pacing-Driven Start/Sit Switcher</span>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {data.leverageRecommendations.map((rec, idx) => (
                  <div 
                    key={idx}
                    className="bg-black/40 border border-indigo-500/20 rounded-xl p-5 space-y-4 hover:border-indigo-500/40 transition-all"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          {rec.slot}
                        </span>
                        <span className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                          <CheckCircle2 size={12} /> {rec.action}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-emerald-400 font-bold">
                        {rec.expectedWinProbShift}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm font-mono">
                      <div className="p-3 bg-slate-900/80 rounded-lg border border-emerald-500/20">
                        <div className="text-xs text-slate-400 uppercase">Recommended Starter:</div>
                        <div className="text-base font-bold text-emerald-300 mt-0.5">{rec.player}</div>
                      </div>
                      <div className="p-3 bg-slate-900/80 rounded-lg border border-slate-800">
                        <div className="text-xs text-slate-400 uppercase">Sub-Optimal Pivot:</div>
                        <div className="text-base font-bold text-slate-400 mt-0.5">{rec.alternativePlayer}</div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed bg-indigo-950/20 border border-indigo-500/10 p-3 rounded-lg">
                      <strong className="text-indigo-300">Quant Rationale: </strong>
                      {rec.rationale}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive What-If Leverage Slider */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <h3 className="text-sm font-mono uppercase font-bold text-indigo-400 flex items-center gap-2">
                <Zap size={14} /> Interactive Leverage Shock Simulator
              </h3>
              <p className="text-xs text-slate-400">
                Adjust the live points swing slider to simulate a 4:00 PM touchdown or turnover and see how your optimal strategy flips between Safe Floor and Maximum Variance.
              </p>
              
              <div className="space-y-2 pt-2">
                <div className="flex justify-between text-xs font-mono text-slate-400">
                  <span>Opponent Strikes +14 Pts</span>
                  <span className="text-indigo-400 font-bold">{simulatedSpread > 0 ? `+${simulatedSpread}` : simulatedSpread} Win Prob Drift</span>
                  <span>Your Team Scores +14 Pts</span>
                </div>
                <input 
                  type="range" 
                  min="-25" 
                  max="25" 
                  value={simulatedSpread} 
                  onChange={(e) => setSimulatedSpread(parseFloat(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
