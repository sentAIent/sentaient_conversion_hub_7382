'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Zap, 
  Wind, 
  ShieldAlert, 
  TrendingUp, 
  Info, 
  Search, 
  Filter, 
  Layers,
  ArrowRight,
  Compass,
  Gauge
} from 'lucide-react';
import { MotionTelemetryResponse, MotionPlayerTelemetry } from '../api/motion-telemetry/route';

export default function MotionTelemetryPage() {
  const [data, setData] = useState<MotionTelemetryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [posFilter, setPosFilter] = useState<'ALL' | 'WR' | 'RB' | 'TE'>('ALL');
  const [selectedPlayer, setSelectedPlayer] = useState<MotionPlayerTelemetry | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/motion-telemetry');
        const json = await res.json();
        setData(json);
        if (json.topMotionSeparators?.length > 0) {
          setSelectedPlayer(json.topMotionSeparators[0]);
        }
      } catch (err) {
        console.error('Failed to load motion telemetry', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const filteredPlayers = data?.topMotionSeparators.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || 
                          p.team.toLowerCase().includes(search.toLowerCase());
    const matchesPos = posFilter === 'ALL' || p.position === posFilter;
    return matchesSearch && matchesPos;
  }) || [];

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 p-4 sm:p-8">
      {/* Header */}
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                <Wind className="w-6 h-6 animate-pulse" />
              </span>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
                  Motion-At-Snap & Tell Telemetry
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-semibold uppercase">
                    Week 10 Live
                  </span>
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Quantifying Pre-Snap Cheat Motion, Free-Release Line Acceleration, and Defensive Coverage Tells
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/route-separation"
              className="text-xs px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition"
            >
              Route Geometry
            </Link>
            <Link
              href="/defensive-disguise"
              className="text-xs px-3.5 py-2 rounded-lg bg-cyan-600/20 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-600/30 transition flex items-center gap-1.5"
            >
              <span>Pre-Snap Disguises</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Executive Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>NFL Avg Motion Rate</span>
              <Gauge className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-white">
              {data?.slateAverageMotionRate || 46.8}%
            </div>
            <div className="text-[11px] text-cyan-400 mt-1">
              +14.2% since 2022 Shanahan/McDaniel revolution
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Peak LOS Snap Velocity</span>
              <Wind className="w-4 h-4 text-amber-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-white">
              14.1 <span className="text-sm font-medium text-slate-400">mph</span>
            </div>
            <div className="text-[11px] text-amber-400 mt-1">
              Tyreek Hill (MIA) Cheat Motion Running Start
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Highest Motion Advantage (MAM)</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-emerald-400">
              1.89x <span className="text-sm font-medium text-slate-400">(Jayden Reed)</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              +1.54 YPRR boost when sent in motion vs static
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Top Motion Liability Defense</span>
              <ShieldAlert className="w-4 h-4 text-rose-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-rose-400">
              Tampa Bay <span className="text-sm font-medium text-slate-400">(8.8 YPA)</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              14.6% blown coverage rate vs pre-snap shifts
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Player Leaderboard */}
          <div className="lg:col-span-2 space-y-4">
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search player or team..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="flex items-center gap-1.5 self-start sm:self-auto">
                  {(['ALL', 'WR', 'RB', 'TE'] as const).map((pos) => (
                    <button
                      key={pos}
                      onClick={() => setPosFilter(pos)}
                      className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                        posFilter === pos
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                          : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/80 text-slate-400 font-semibold border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Player / Matchup</th>
                      <th className="py-2.5 px-3">Archetype</th>
                      <th className="py-2.5 px-3 text-right">Motion Rate</th>
                      <th className="py-2.5 px-3 text-right">YPRR (Mot/Stat)</th>
                      <th className="py-2.5 px-3 text-right">MAM</th>
                      <th className="py-2.5 px-3 text-right">LOS Burst</th>
                      <th className="py-2.5 px-3 text-right">Tell Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {filteredPlayers.map((player) => {
                      const isSelected = selectedPlayer?.id === player.id;
                      return (
                        <tr
                          key={player.id}
                          onClick={() => setSelectedPlayer(player)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-cyan-950/40 text-white'
                              : 'hover:bg-slate-800/40 text-slate-300'
                          }`}
                        >
                          <td className="py-3 px-3">
                            <div className="font-bold flex items-center gap-1.5">
                              {player.name}
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                                {player.position} - {player.team}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-500">
                              vs {player.opponent}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                                player.roleArchetype === 'Cheat Motion Weapon'
                                  ? 'bg-purple-500/10 text-purple-300 border border-purple-500/20'
                                  : player.roleArchetype === 'Jet/Orbit Threat'
                                  ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                                  : player.roleArchetype === 'Dual Separator'
                                  ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {player.roleArchetype}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-semibold text-white">
                            {player.motionRate}%
                          </td>
                          <td className="py-3 px-3 text-right font-mono">
                            <span className="text-emerald-400 font-bold">{player.yprrMotion}</span>
                            <span className="text-slate-500 mx-1">/</span>
                            <span className="text-slate-400">{player.yprrStatic}</span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-cyan-400">
                            {player.mamScore}x
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-slate-300">
                            {player.losBurstMph} mph
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-indigo-400 font-semibold">
                            {player.manZoneTellRate}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Team Scheme Motion Table */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
              <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                Team Playcaller Motion Rates & EPA Impact
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data?.teamMotionRankings.map((tm) => (
                  <div
                    key={tm.team}
                    className="p-3 rounded-lg bg-slate-950 border border-slate-800/80 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-white flex items-center gap-2">
                        <span>{tm.team}</span>
                        <span className="text-[10px] text-slate-400 font-normal">
                          ({tm.playcaller})
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {tm.motionTendency}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-cyan-400">
                        {tm.motionSnapRate}% Motion
                      </div>
                      <div className="text-[11px] font-mono text-emerald-400">
                        {tm.epaPerPlayMotion > 0 ? `+${tm.epaPerPlayMotion}` : tm.epaPerPlayMotion} EPA/ply
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Selected Player Detailed Inspector */}
          <div className="space-y-4">
            {selectedPlayer ? (
              <div className="p-5 rounded-xl bg-slate-900/80 border border-cyan-500/30 shadow-xl space-y-4">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                      {selectedPlayer.roleArchetype}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      Snap Count: {selectedPlayer.snapCount}
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-white mt-2">
                    {selectedPlayer.name}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {selectedPlayer.team} vs {selectedPlayer.opponent} • Week 10
                  </p>
                </div>

                {/* Micro Metric Gauges */}
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>Motion Advantage Multiplier (MAM)</span>
                      <span className="font-mono font-bold text-cyan-400">{selectedPlayer.mamScore}x</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div
                        className="bg-cyan-500 h-2 rounded-full"
                        style={{ width: `${Math.min(selectedPlayer.mamScore * 50, 100)}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>Coverage Tell Rate (Man vs Zone)</span>
                      <span className="font-mono font-bold text-indigo-400">{selectedPlayer.manZoneTellRate}%</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div
                        className="bg-indigo-500 h-2 rounded-full"
                        style={{ width: `${selectedPlayer.manZoneTellRate}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>Opponent Motion Defense Vulnerability</span>
                      <span className="font-mono font-bold text-rose-400">{selectedPlayer.oppDefMotionVulnerability}/100</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div
                        className="bg-rose-500 h-2 rounded-full"
                        style={{ width: `${selectedPlayer.oppDefMotionVulnerability}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Key Deep Stats Grid */}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">LOS Running Start</div>
                    <div className="text-base font-black text-amber-400 font-mono mt-0.5">
                      {selectedPlayer.losBurstMph} mph
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Cushion Gain</div>
                    <div className="text-base font-black text-emerald-400 font-mono mt-0.5">
                      +{selectedPlayer.cushionGainYds} yds
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Motion Target Share</div>
                    <div className="text-base font-black text-cyan-400 font-mono mt-0.5">
                      {selectedPlayer.keyStats.targetShareInMotion}%
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">EPA / Motion Target</div>
                    <div className="text-base font-black text-indigo-400 font-mono mt-0.5">
                      +{selectedPlayer.keyStats.epaPerTargetInMotion}
                    </div>
                  </div>
                </div>

                {/* Quant Tactical Verdict Box */}
                <div className="p-3 rounded-lg bg-cyan-950/30 border border-cyan-500/30 text-xs">
                  <div className="font-bold text-cyan-300 flex items-center gap-1.5 mb-1">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Quant Tactical Verdict</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {selectedPlayer.verdict}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-8 rounded-xl bg-slate-900/60 border border-slate-800 text-center text-slate-500 text-sm">
                Select a player from the leaderboard to inspect motion telemetry.
              </div>
            )}

            {/* Defensive Vulnerability Guide */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
              <h3 className="text-xs font-bold text-white flex items-center gap-2 uppercase tracking-wider">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                Defensive Motion Exploit Alert
              </h3>
              <div className="space-y-2">
                {data?.defensiveDisciplineRankings.slice(0, 4).map((def) => (
                  <div
                    key={def.team}
                    className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-white">{def.team} Defense</span>
                      <div className="text-[10px] text-rose-400">
                        {def.blownCoverageRateOnMotion}% Blown Coverage Rate
                      </div>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/10 text-rose-300 border border-rose-500/20 font-semibold">
                      {def.vulnerabilityGrade}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
