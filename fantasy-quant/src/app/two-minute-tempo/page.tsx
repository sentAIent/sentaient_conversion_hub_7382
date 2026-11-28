'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Clock, 
  Flame, 
  TrendingUp, 
  Zap, 
  ShieldAlert, 
  ArrowRight, 
  Search, 
  Crosshair, 
  Timer,
  Award
} from 'lucide-react';
import { TwoMinuteTempoResponse, TwoMinutePlayerSpike } from '../api/two-minute-tempo/route';

export default function TwoMinuteTempoPage() {
  const [data, setData] = useState<TwoMinuteTempoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<TwoMinutePlayerSpike | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/two-minute-tempo');
        const json = await res.json();
        setData(json);
        if (json.twoMinuteSpikeLeaders?.length > 0) {
          setSelectedPlayer(json.twoMinuteSpikeLeaders[0]);
        }
      } catch (err) {
        console.error('Failed to load 2-minute tempo data', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const filteredPlayers = data?.twoMinuteSpikeLeaders.filter((p) => {
    return p.name.toLowerCase().includes(search.toLowerCase()) || 
           p.team.toLowerCase().includes(search.toLowerCase());
  }) || [];

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
                <Timer className="w-6 h-6 animate-pulse" />
              </span>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
                  Two-Minute Drill & Hurry-Up Tempo Exploiter
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 font-semibold uppercase">
                    Late-Half Leverage
                  </span>
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Modeling 2-Minute Target Surges, No-Huddle Snap Pace, and Prevent-Defense Cushion Exploitation
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/pace-forecaster"
              className="text-xs px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition"
            >
              Pace Forecaster
            </Link>
            <Link
              href="/third-down-bailout"
              className="text-xs px-3.5 py-2 rounded-lg bg-rose-600/20 border border-rose-500/30 text-rose-300 hover:bg-rose-600/30 transition flex items-center gap-1.5"
            >
              <span>3rd-Down Bailouts</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Peak 2-Minute Target Spike</span>
              <Flame className="w-4 h-4 text-rose-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-rose-400 font-mono">
              +17.5% <span className="text-sm font-medium text-slate-400">(A. Kamara)</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Jumps from 21.0% to 38.5% target share in 2-minute drill
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Fastest 2-Minute Offense</span>
              <Timer className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-cyan-400 font-mono">
              16.8 <span className="text-sm font-medium text-slate-400">sec/snap (MIA)</span>
            </div>
            <div className="text-[11px] text-cyan-400 mt-1">
              McDaniel no-huddle lightning tempo
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Top 2-Minute Catch Rate</span>
              <Award className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-emerald-400 font-mono">
              92.0% <span className="text-sm font-medium text-slate-400">(K. Shakir)</span>
            </div>
            <div className="text-[11px] text-emerald-400 mt-1">
              PPR vacuum against soft quarters zone
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Prevent Cushion Bleed</span>
              <ShieldAlert className="w-4 h-4 text-amber-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-amber-400 font-mono">
              8.8 <span className="text-sm font-medium text-slate-400">yds cushion</span>
            </div>
            <div className="text-[11px] text-amber-400 mt-1">
              Rams prevent shell leaves underneath open
            </div>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Player Table */}
          <div className="lg:col-span-2 space-y-4">
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search player or team..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/80 text-slate-400 font-semibold border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Player / Matchup</th>
                      <th className="py-2.5 px-3">Role</th>
                      <th className="py-2.5 px-3 text-right">Base Share</th>
                      <th className="py-2.5 px-3 text-right">2-Min Share</th>
                      <th className="py-2.5 px-3 text-right">Delta</th>
                      <th className="py-2.5 px-3 text-right">Pace</th>
                      <th className="py-2.5 px-3 text-right">Proj 2M Tgts</th>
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
                              ? 'bg-rose-950/40 text-white'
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
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                              {player.tacticalRole}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-slate-400">
                            {player.baseDownTargetShare}%
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-white">
                            {player.twoMinuteTargetShare}%
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-black text-rose-400">
                            +{player.targetShareDelta}%
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-cyan-400">
                            {player.twoMinutePaceSecondsPerSnap}s
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-amber-400">
                            ~{player.projectedTwoMinuteTargets}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Fastest Two-Minute Offenses */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
              <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                <Timer className="w-4 h-4 text-cyan-400" />
                NFL Fastest Two-Minute Drill Offenses (Pace & Efficiency)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {data?.fastestTwoMinuteOffenses.map((tm) => (
                  <div
                    key={tm.team}
                    className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">{tm.team} Offense</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Pass Rate: <span className="text-white font-mono">{tm.passRateIn2Min}%</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-cyan-400">
                        {tm.secondsPerPlayIn2Min}s/ply
                      </div>
                      <div className="text-[10px] font-mono text-emerald-400">
                        {tm.pointsPerTwoMinuteDrive} pts/drv
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Selected Player Inspector */}
          <div className="space-y-4">
            {selectedPlayer ? (
              <div className="p-5 rounded-xl bg-slate-900/80 border border-rose-500/30 shadow-xl space-y-4">
                <div className="border-b border-slate-800 pb-3">
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full uppercase bg-rose-500/10 text-rose-300 border border-rose-500/20">
                    {selectedPlayer.tacticalRole}
                  </span>
                  <h3 className="text-xl font-black text-white mt-2">
                    {selectedPlayer.name}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {selectedPlayer.position} • {selectedPlayer.team} vs {selectedPlayer.opponent}
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>2-Minute Target Concentration</span>
                      <span className="font-mono font-bold text-rose-400">
                        {selectedPlayer.twoMinuteTargetShare}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div
                        className="bg-rose-500 h-2 rounded-full"
                        style={{ width: `${selectedPlayer.twoMinuteTargetShare * 2}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>Trailing Game Script Likelihood</span>
                      <span className="font-mono font-bold text-amber-400">
                        {selectedPlayer.trailingGameScriptProbability}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div
                        className="bg-amber-500 h-2 rounded-full"
                        style={{ width: `${selectedPlayer.trailingGameScriptProbability}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Catch Rate in 2M</div>
                    <div className="text-base font-black text-emerald-400 font-mono mt-0.5">
                      {selectedPlayer.catchRateIn2Minute}%
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Prevent Cushion</div>
                    <div className="text-base font-black text-indigo-400 font-mono mt-0.5">
                      {selectedPlayer.preventShellCushionYardsAllowed} yds
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-rose-950/30 border border-rose-500/30 text-xs">
                  <div className="font-bold text-rose-300 flex items-center gap-1.5 mb-1">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Late-Half Leverage Thesis</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {selectedPlayer.verdict}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
