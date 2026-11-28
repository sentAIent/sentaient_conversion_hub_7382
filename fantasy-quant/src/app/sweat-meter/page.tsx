'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Flame, Bell, Activity, Sparkles, AlertCircle, ArrowRight, Zap, RefreshCw } from 'lucide-react';
import { LeagueSweatMatchup } from '@/app/api/sweat-meter/route';

export default function SweatMeterPage() {
  const [matchups, setMatchups] = useState<LeagueSweatMatchup[]>([]);
  const [loading, setLoading] = useState(true);
  const [simulatedPlayFired, setSimulatedPlayFired] = useState(false);

  useEffect(() => {
    fetch('/api/sweat-meter')
      .then(res => res.json())
      .then(d => {
        if (d.matchups) setMatchups(d.matchups);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const triggerPlayShock = () => {
    setSimulatedPlayFired(prev => !prev);
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-500/10 text-orange-400 border border-orange-500/20 font-mono flex items-center gap-1">
              <Flame size={12} className="animate-bounce" /> Second-Screen Sunday Sweat Companion
            </span>
            <span className="text-xs text-slate-500 font-mono">Live High-Leverage Alerts</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Second-Screen "Sweat Meter" & Live Tilt Tracker
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Live Sunday afternoon companion that ranks every matchup in your league by current tilt intensity. Tracks red-zone leverage spikes and sends instantaneous play-swing calculations right when the game is on the line.
          </p>
        </div>

        {/* Live Shock Simulation Button */}
        <div className="flex items-center justify-between flex-wrap gap-4 bg-slate-900/60 border border-slate-800/80 rounded-xl p-4">
          <div className="text-xs font-mono text-slate-400">
            Current Window: <strong className="text-white">Late 4:00 PM Red Zone Drives</strong>
          </div>
          <button
            onClick={triggerPlayShock}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-600 to-rose-600 hover:from-orange-500 hover:to-rose-500 text-white rounded-xl text-xs font-mono font-bold transition-all shadow-lg shadow-orange-500/20"
          >
            <Zap size={14} />
            <span>{simulatedPlayFired ? 'Reset Live Play' : 'Simulate 3rd & Goal Touchdown Swing'}</span>
          </button>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Connecting to Live Sunday Red Zone Possessions...
          </div>
        ) : (
          <div className="space-y-6">
            {matchups.map(item => {
              const adjustedWinProbA = item.id === 'sweat-1' && simulatedPlayFired ? 32.0 : item.winProbA;
              const adjustedWinProbB = item.id === 'sweat-1' && simulatedPlayFired ? 68.0 : item.winProbB;
              const isHighSweat = item.sweatIndex >= 85;

              return (
                <div 
                  key={item.id}
                  className={`bg-slate-900/90 border rounded-2xl p-6 shadow-xl space-y-5 transition-all ${
                    isHighSweat
                      ? 'border-orange-500/40 shadow-orange-950/20'
                      : 'border-slate-800'
                  }`}
                >
                  {/* Matchup Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="text-xl font-black text-white">{item.teamA} vs {item.teamB}</div>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                        {item.activePlayersLeft} Players In Play
                      </span>
                    </div>

                    <div className={`px-3 py-1 rounded-full text-xs font-mono font-bold flex items-center gap-1.5 ${
                      isHighSweat
                        ? 'bg-orange-500/10 text-orange-400 border border-orange-500/30'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}>
                      <Flame size={13} className={isHighSweat ? 'animate-pulse text-orange-400' : ''} />
                      Sweat Index: {item.sweatIndex} / 100 {isHighSweat && '(NAILBITER)'}
                    </div>
                  </div>

                  {/* Score & Live Probability Bar */}
                  <div className="space-y-3 font-mono text-xs">
                    <div className="flex justify-between items-center text-sm">
                      <div className="space-x-2">
                        <strong className="text-white">{item.teamA}:</strong>
                        <span className="text-slate-300 font-bold">{item.scoreA.toFixed(1)}</span>
                        <span className="text-cyan-400">({adjustedWinProbA.toFixed(1)}%)</span>
                      </div>
                      <div className="space-x-2 text-right">
                        <span className="text-rose-400">({adjustedWinProbB.toFixed(1)}%)</span>
                        <span className="text-slate-300 font-bold">{item.scoreB.toFixed(1)}</span>
                        <strong className="text-white">:{item.teamB}</strong>
                      </div>
                    </div>

                    {/* Win Prob Bar */}
                    <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden flex border border-white/5">
                      <div 
                        className="h-full bg-gradient-to-r from-cyan-500 to-indigo-500 transition-all duration-700"
                        style={{ width: `${adjustedWinProbA}%` }}
                      />
                      <div 
                        className="h-full bg-gradient-to-r from-rose-500 to-orange-500 transition-all duration-700"
                        style={{ width: `${adjustedWinProbB}%` }}
                      />
                    </div>
                  </div>

                  {/* Red Zone Threat Callout */}
                  <div className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-1 font-mono text-xs">
                    <div className="text-orange-400 font-bold flex items-center gap-1.5">
                      <Activity size={13} /> Live Drive Situation:
                    </div>
                    <div className="text-slate-300">{item.currentRedZoneThreat}</div>
                  </div>

                  {/* Tilt Leverage Directive */}
                  <div className="p-3.5 bg-orange-950/20 border border-orange-500/20 rounded-xl space-y-1 font-mono text-xs">
                    <div className="text-orange-400 font-bold flex items-center gap-1.5">
                      <Bell size={13} /> High-Leverage Micro-Alert:
                    </div>
                    <div className="text-slate-300 leading-relaxed">
                      {simulatedPlayFired && item.id === 'sweat-1' 
                        ? '🚨 TOUCHDOWN SCORED: Win Probability violently pivoted -22.2%! Opponent now 68% favored to close out the win.'
                        : item.highLeverageAlert}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
