'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  TrendingUp, 
  TrendingDown, 
  Zap, 
  Crosshair, 
  AlertCircle, 
  Search, 
  ArrowRight, 
  ShieldAlert, 
  BarChart3,
  Flame,
  Award
} from 'lucide-react';
import { AirYardsRegressionResponse, AirYardsPlayerRecord } from '../api/air-yards-regression/route';

export default function AirYardsRegressionPage() {
  const [data, setData] = useState<AirYardsRegressionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<AirYardsPlayerRecord | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/air-yards-regression');
        const json = await res.json();
        setData(json);
        if (json.players?.length > 0) {
          setSelectedPlayer(json.players[0]);
        }
      } catch (err) {
        console.error('Failed to load air yards data', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const filteredPlayers = data?.players.filter((p) => {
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
              <span className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                <Crosshair className="w-6 h-6 animate-pulse" />
              </span>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
                  Air Yards & Deep Target Regression
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-semibold uppercase">
                    True RACR Terminal
                  </span>
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Filtering Uncatchable Deep Prayers, Reclaiming Phantom DPI Fantasy Points, and Projecting Mean Reversion
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/route-separation"
              className="text-xs px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition"
            >
              Route Separation
            </Link>
            <Link
              href="/bust-autopsy"
              className="text-xs px-3.5 py-2 rounded-lg bg-cyan-600/20 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-600/30 transition flex items-center gap-1.5"
            >
              <span>Bust Autopsy</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Macro Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>League Avg RACR</span>
              <BarChart3 className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-white font-mono">
              {data?.leagueAverageRacr || 0.72}x
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Historical baseline: 0.72 rec yards per air yard
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Catchable Air Yard Rate</span>
              <Crosshair className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-indigo-400 font-mono">
              {data?.leagueAverageCatchableAirYardsRate || 64.5}%
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              35.5% of deep balls are uncatchable prayers
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Total Phantom DPI Slate</span>
              <Flame className="w-4 h-4 text-amber-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-amber-400 font-mono">
              {data?.totalPhantomDpiYardsSlate || 482} yds
            </div>
            <div className="text-[11px] text-amber-400 mt-1">
              Uncredited hidden fantasy scoring potential
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Top Buy-Low Positive Delta</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-emerald-400 font-mono">
              +8.4 pts
            </div>
            <div className="text-[11px] text-emerald-400 mt-1">
              Marvin Harrison Jr. (ARI vs NYJ)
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
                    className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/80 text-slate-400 font-semibold border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Player / Matchup</th>
                      <th className="py-2.5 px-3 text-right">Air Yds (Share)</th>
                      <th className="py-2.5 px-3 text-right">WOPR</th>
                      <th className="py-2.5 px-3 text-right">RACR</th>
                      <th className="py-2.5 px-3 text-right">True RACR</th>
                      <th className="py-2.5 px-3 text-right">DPI Yds</th>
                      <th className="py-2.5 px-3 text-right">PPR Delta</th>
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
                          <td className="py-3 px-3 text-right font-mono font-semibold text-white">
                            {player.airYards} <span className="text-[10px] text-slate-500">({player.airYardsShare}%)</span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-cyan-400 font-bold">
                            {player.wopr}
                          </td>
                          <td className={`py-3 px-3 text-right font-mono font-bold ${player.racr < 0.5 ? 'text-rose-400' : 'text-emerald-400'}`}>
                            {player.racr}x
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-indigo-400">
                            {player.tracr}x
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-amber-400">
                            +{player.drawnDpiYards}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-black">
                            <span className={player.pprDelta > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                              {player.pprDelta > 0 ? `+${player.pprDelta}` : player.pprDelta}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column: Selected Player Detailed Inspector */}
          <div className="space-y-4">
            {selectedPlayer ? (
              <div className="p-5 rounded-xl bg-slate-900/80 border border-cyan-500/30 shadow-xl space-y-4">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase ${
                      selectedPlayer.regressionSignal.includes('Positive')
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : selectedPlayer.regressionSignal.includes('Overperforming')
                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        : 'bg-slate-800 text-slate-300'
                    }`}>
                      {selectedPlayer.regressionSignal}
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-white mt-2">
                    {selectedPlayer.name}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {selectedPlayer.team} vs {selectedPlayer.opponent} • Target Share: {selectedPlayer.targetShare}%
                  </p>
                </div>

                {/* Progress Indicators */}
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>Catchable Air Yards Rate</span>
                      <span className="font-mono font-bold text-cyan-400">{selectedPlayer.catchableAirYardsRate}%</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div
                        className="bg-cyan-500 h-2 rounded-full"
                        style={{ width: `${selectedPlayer.catchableAirYardsRate}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>WOPR (Weighted Opportunity Rating)</span>
                      <span className="font-mono font-bold text-indigo-400">{selectedPlayer.wopr}</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div
                        className="bg-indigo-500 h-2 rounded-full"
                        style={{ width: `${selectedPlayer.wopr * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Unrealized Air Yds</div>
                    <div className="text-base font-black text-rose-400 font-mono mt-0.5">
                      {selectedPlayer.unrealizedAirYards} yds
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Phantom DPI Boost</div>
                    <div className="text-base font-black text-amber-400 font-mono mt-0.5">
                      {selectedPlayer.phantomDpiFantasyPoints} pts
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Actual Points</div>
                    <div className="text-base font-black text-slate-300 font-mono mt-0.5">
                      {selectedPlayer.actualFantasyPoints} PPR
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Expected Base</div>
                    <div className="text-base font-black text-emerald-400 font-mono mt-0.5">
                      {selectedPlayer.expectedPprPerGame} PPR
                    </div>
                  </div>
                </div>

                {/* Tactical Analysis Note */}
                <div className="p-3 rounded-lg bg-cyan-950/30 border border-cyan-500/30 text-xs">
                  <div className="font-bold text-cyan-300 flex items-center gap-1.5 mb-1">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Quant Regression Verdict</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {selectedPlayer.tacticalVerdict}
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
