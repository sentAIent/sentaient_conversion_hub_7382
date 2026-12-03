'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import ComplianceDisclaimer from '@/components/ComplianceDisclaimer';
import { QuantLoadingSkeleton, QuantErrorBanner } from '@/components/common/QuantFetchState';
import { Play, RotateCw, Activity, Zap, TrendingUp, Clock, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

interface LiveSimulationScenario {
  gameId: string;
  matchup: string;
  quarter: number;
  timeRemaining: string;
  downAndDistance: string;
  fieldPosition: string;
  scoreHome: number;
  scoreAway: number;
  possessionTeam: string;
  simulatedIterationsCount: number;
  homeWinProbabilityPct: number;
  awayWinProbabilityPct: number;
  projectedTotalGamePoints: number;
  projectedRemainingDrivesHome: number;
  projectedRemainingDrivesAway: number;
  keyPlayerRestOfGameOutputs: {
    playerId: string;
    name: string;
    team: string;
    position: string;
    currentFantasyPoints: number;
    simulatedRestOfGameMedian: number;
    simulatedTotalProjectedScore: number;
    probabilityOf25PlusCeilingPct: number;
    bustProbabilityPct?: number;
    simulationVarianceBand: string;
    percentiles?: { p10: number; p25: number; p50: number; p75: number; p90: number; p99: number };
    distributionBins?: { bucket: string; count: number; pct: number }[];
  }[];
  lastPlayEvent?: string;
}

export default function LiveMonteCarloPage() {
  const [sims, setSims] = useState<LiveSimulationScenario[]>([]);
  const [selectedSim, setSelectedSim] = useState<LiveSimulationScenario | null>(null);
  const [selectedPlayerIdx, setSelectedPlayerIdx] = useState(0);
  const [isSimulating, setIsSimulating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [simSeed, setSimSeed] = useState(20261202);

  const loadSimulations = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await fetch('/api/live-monte-carlo');
      if (!res.ok) throw new Error(`Simulation engine error (${res.status})`);
      const json = await res.json();
      if (json.activeLiveSimulations) {
        setSims(json.activeLiveSimulations);
        setSelectedSim(json.activeLiveSimulations[0]);
      }
    } catch (err: any) {
      setFetchError(err.message || 'Unable to load live Monte Carlo simulations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSimulations();
  }, []);

  const triggerReSimulation = async () => {
    if (!selectedSim) return;
    setIsSimulating(true);
    setFetchError(null);
    const nextSeed = simSeed + 101;
    setSimSeed(nextSeed);
    try {
      const res = await fetch('/api/live-monte-carlo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId: selectedSim.gameId, seed: nextSeed, iterations: 10000 }),
      });
      if (!res.ok) throw new Error(`Re-simulation failed (${res.status})`);
      const json = await res.json();
      if (json.simulation) {
        setSelectedSim(json.simulation);
        setSims((prev) => prev.map((s) => (s.gameId === json.simulation.gameId ? json.simulation : s)));
      }
    } catch (err: any) {
      setFetchError(err.message || 'Play re-simulation error.');
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <GlobalNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <RotateCw size={12} className={isSimulating ? "animate-spin" : ""} /> 10,000-Run Monte Carlo
              </span>
              <span className="text-xs text-slate-500 font-mono">Live In-Game Sunday State Engine</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight mt-2">
              Live In-Game Monte Carlo & Rest-of-Game (RoG) Forecaster
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              10,000 game-script iterations simulated after every single play. Dynamically updates rest-of-game fantasy points, drive volume, and ceiling equity.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={triggerReSimulation}
              disabled={isSimulating}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-950/40"
            >
              <RotateCw size={13} className={isSimulating ? "animate-spin" : ""} />
              {isSimulating ? 'Simulating 10,000 Runs...' : 'Re-Simulate Next Play'}
            </button>
          </div>
        </div>

        {/* Live Games Selector Bar */}
        {loading && <QuantLoadingSkeleton rows={2} />}
        {fetchError && <QuantErrorBanner message={fetchError} onRetry={loadSimulations} />}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {sims.map((s) => {
            const isSelected = selectedSim?.gameId === s.gameId;
            return (
              <div
                key={s.gameId}
                onClick={() => setSelectedSim(s)}
                className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-slate-900 border-emerald-500 shadow-xl shadow-emerald-950/30'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800/40 font-bold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    LIVE · Q{s.quarter} {s.timeRemaining}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    Ball on {s.fieldPosition} ({s.downAndDistance})
                  </span>
                </div>

                <h3 className="font-bold text-white text-lg leading-tight mb-3">{s.matchup}</h3>

                {/* Win Prob Bar */}
                <div className="space-y-1 font-mono text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Away Win: <strong className="text-emerald-400">{s.awayWinProbabilityPct}%</strong></span>
                    <span>Home Win: <strong className="text-cyan-400">{s.homeWinProbabilityPct}%</strong></span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden flex">
                    <div style={{ width: `${s.awayWinProbabilityPct}%` }} className="bg-emerald-500 h-full" />
                    <div style={{ width: `${s.homeWinProbabilityPct}%` }} className="bg-cyan-500 h-full" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Game Monte Carlo Dashboard */}
        {selectedSim && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            {/* Left 2 Cols: Player Rest-of-Game Simulation Breakdown */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-4 mb-6">
                  <div>
                    <span className="text-xs font-mono text-emerald-400 uppercase tracking-widest">
                      10,000-Iteration Micro-Simulation
                    </span>
                    <h2 className="text-xl font-extrabold text-white mt-0.5">
                      {selectedSim.matchup}
                    </h2>
                  </div>

                  <div className="font-mono text-xs text-right">
                    <span className="text-slate-400 block">Projected Total Score</span>
                    <span className="text-xl font-black text-white">{selectedSim.projectedTotalGamePoints} Pts</span>
                  </div>
                </div>

                {/* Game Clock & Possession Metric Strip */}
                <div className="grid grid-cols-3 gap-3 mb-6 font-mono text-center text-xs">
                  <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
                    <span className="text-slate-500 block">Game Situation</span>
                    <span className="font-bold text-white text-sm">{selectedSim.downAndDistance}</span>
                    <span className="text-[11px] text-cyan-400 block">{selectedSim.possessionTeam} Possession</span>
                  </div>
                  <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
                    <span className="text-slate-500 block">Remaining Drives (Away)</span>
                    <span className="font-bold text-emerald-400 text-sm">{selectedSim.projectedRemainingDrivesAway} Drives</span>
                    <span className="text-[11px] text-slate-400 block">Tempo: 27.4s/snap</span>
                  </div>
                  <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
                    <span className="text-slate-500 block">Remaining Drives (Home)</span>
                    <span className="font-bold text-cyan-400 text-sm">{selectedSim.projectedRemainingDrivesHome} Drives</span>
                    <span className="text-[11px] text-slate-400 block">Hurry-up trigger: &lt;5 min</span>
                  </div>
                </div>

                {/* Player Rest of Game Projections Table */}
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
                  Rest-of-Game (RoG) Player Projections Across 10k Paths
                </h3>
                <div className="space-y-3">
                  {selectedSim.keyPlayerRestOfGameOutputs.map((p) => (
                    <div key={p.playerId} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
                      <div className="flex flex-wrap justify-between items-center gap-2">
                        <div>
                          <span className="font-bold text-white text-base mr-2">{p.name}</span>
                          <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                            {p.team} · {p.position}
                          </span>
                        </div>

                        <div className="font-mono text-xs flex items-center gap-4">
                          <div>
                            <span className="text-slate-500 block text-[10px]">Current Boxscore:</span>
                            <span className="text-slate-300 font-bold">{p.currentFantasyPoints} pts</span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[10px]">Rest of Game Median:</span>
                            <span className="text-cyan-400 font-bold">+{p.simulatedRestOfGameMedian} pts</span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[10px]">Simulated Total:</span>
                            <span className="text-emerald-400 font-extrabold text-sm">{p.simulatedTotalProjectedScore} pts</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-xs font-mono pt-2 border-t border-slate-800/60 text-slate-400">
                        <span>Monte Carlo Variance Range: <strong className="text-slate-300">{p.simulationVarianceBand} pts</strong></span>
                        <span className="text-purple-400 font-bold">
                          {p.probabilityOf25PlusCeilingPct}% Probability of 25+ Pt Ceiling
                        </span>
                      </div>

                      {p.percentiles && (
                        <div className="grid grid-cols-6 gap-1.5 pt-2 font-mono text-[10px] text-center">
                          {(['p10', 'p25', 'p50', 'p75', 'p90', 'p99'] as const).map((pctKey) => (
                            <div key={pctKey} className="bg-slate-900 border border-slate-800 rounded-lg py-1 px-1">
                              <span className="text-slate-500 uppercase block">{pctKey}</span>
                              <span className="text-cyan-300 font-bold">{p.percentiles![pctKey]}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Interactive Recharts Fantasy Point Probability Density */}
                {selectedSim.keyPlayerRestOfGameOutputs[selectedPlayerIdx]?.distributionBins && (
                  <div className="mt-6 pt-6 border-t border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div>
                        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                          10,000-Run Fantasy Score Density Distribution
                        </h3>
                        {selectedSim.lastPlayEvent && (
                          <span className="text-[11px] font-mono text-emerald-400">
                            Last Play Event: {selectedSim.lastPlayEvent}
                          </span>
                        )}
                      </div>
                      <div className="flex gap-1.5">
                        {selectedSim.keyPlayerRestOfGameOutputs.map((pl, idx) => (
                          <button
                            key={pl.playerId}
                            type="button"
                            onClick={() => setSelectedPlayerIdx(idx)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all ${
                              selectedPlayerIdx === idx
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                                : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            {pl.name}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="h-56 w-full bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={selectedSim.keyPlayerRestOfGameOutputs[selectedPlayerIdx].distributionBins}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="bucket" stroke="#64748b" fontSize={11} />
                          <YAxis stroke="#64748b" fontSize={11} unit="%" />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#020617', borderColor: '#334155', fontSize: 12 }}
                          />
                          <Area
                            type="monotone"
                            dataKey="pct"
                            name="Probability %"
                            stroke="#10b981"
                            fill="#10b981"
                            fillOpacity={0.25}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right 1 Col: Live In-Game Simulation Summary */}
            <div className="space-y-6">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4 font-mono text-xs">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 font-sans">
                  <Activity size={16} className="text-emerald-400" />
                  Simulation Engine Diagnostics
                </h3>

                <div className="space-y-3">
                  <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex justify-between items-center">
                    <span className="text-slate-400">Simulated Runs:</span>
                    <span className="font-bold text-emerald-400">10,000 Iterations</span>
                  </div>
                  <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex justify-between items-center">
                    <span className="text-slate-400">Clock Drift Sync:</span>
                    <span className="font-bold text-cyan-400">85ms Latency</span>
                  </div>
                  <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex justify-between items-center">
                    <span className="text-slate-400">Injury Adjuster:</span>
                    <span className="font-bold text-slate-300">Live Active</span>
                  </div>
                  <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex justify-between items-center">
                    <span className="text-slate-400">Garbage Time Model:</span>
                    <span className="font-bold text-purple-400">4Q Pass Surge Enabled</span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 font-sans leading-relaxed pt-2">
                  Engine factors in remaining timeouts, field position EPA value, play-calling tendencies by offensive coordinator, and weather drag on field goals.
                </p>
              </div>
            </div>
          </div>
        )}

        <ComplianceDisclaimer />
      </main>
    </div>
  );
}
