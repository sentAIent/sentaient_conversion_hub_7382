'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Zap, 
  Flame, 
  ShieldAlert, 
  Clock, 
  Target, 
  TrendingUp, 
  Search, 
  ArrowRight,
  Gauge,
  Activity
} from 'lucide-react';
import { ThirdDownBailoutResponse, BailoutTargetRecord } from '../api/third-down-bailout/route';

export default function ThirdDownBailoutPage() {
  const [data, setData] = useState<ThirdDownBailoutResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [posFilter, setPosFilter] = useState<'ALL' | 'WR' | 'RB' | 'TE'>('ALL');
  const [selectedRecord, setSelectedRecord] = useState<BailoutTargetRecord | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/third-down-bailout');
        const json = await res.json();
        setData(json);
        if (json.bailoutLeaders?.length > 0) {
          setSelectedRecord(json.bailoutLeaders[0]);
        }
      } catch (err) {
        console.error('Failed to load bailout data', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const filteredLeaders = data?.bailoutLeaders.filter((record) => {
    const matchesSearch = record.bailoutReceiver.toLowerCase().includes(search.toLowerCase()) ||
                          record.quarterback.toLowerCase().includes(search.toLowerCase()) ||
                          record.team.toLowerCase().includes(search.toLowerCase());
    const matchesPos = posFilter === 'ALL' || record.receiverPosition === posFilter;
    return matchesSearch && matchesPos;
  }) || [];

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
                <Flame className="w-6 h-6 animate-pulse" />
              </span>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
                  3rd-Down & Blitz Bailout Valves
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 font-semibold uppercase">
                    Week 10 Pressures
                  </span>
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Isolating Emergency Hot-Read Concentration When Quarterbacks Face 5+ Rushers Under 2.0 Seconds
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/trench-warfare"
              className="text-xs px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition"
            >
              OL vs DL Trenches
            </Link>
            <Link
              href="/scramble-forecaster"
              className="text-xs px-3.5 py-2 rounded-lg bg-rose-600/20 border border-rose-500/30 text-rose-300 hover:bg-rose-600/30 transition flex items-center gap-1.5"
            >
              <span>Scramble Drill</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Macro KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Average Blitz Time to Throw</span>
              <Clock className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-white font-mono">
              1.97 <span className="text-sm font-medium text-slate-400">sec</span>
            </div>
            <div className="text-[11px] text-cyan-400 mt-1">
              Down from 2.78s base pocket dropbacks
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Peak Bailout Target Share</span>
              <Target className="w-4 h-4 text-rose-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-rose-400 font-mono">
              41.2% <span className="text-sm font-medium text-slate-400">(Amon-Ra)</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Goff directs 4 in 10 blitz throws to St. Brown
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Highest Blitz Defense</span>
              <ShieldAlert className="w-4 h-4 text-amber-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-amber-400">
              MIN Flores <span className="text-sm font-medium text-slate-400">(54.2%)</span>
            </div>
            <div className="text-[11px] text-amber-400 mt-1">
              Brings heat on over half of 3rd down snaps
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Top Bailout Conversion Rate</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-emerald-400 font-mono">
              71.0% <span className="text-sm font-medium text-slate-400">(K. Shakir)</span>
            </div>
            <div className="text-[11px] text-emerald-400 mt-1">
              Buffalo short-area separation efficiency
            </div>
          </div>
        </div>

        {/* Main Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Leaderboard Table */}
          <div className="lg:col-span-2 space-y-4">
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search receiver, QB, team..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div className="flex items-center gap-1.5 self-start sm:self-auto">
                  {(['ALL', 'WR', 'RB', 'TE'] as const).map((pos) => (
                    <button
                      key={pos}
                      onClick={() => setPosFilter(pos)}
                      className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                        posFilter === pos
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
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
                      <th className="py-2.5 px-3">Bailout Target / QB</th>
                      <th className="py-2.5 px-3">Archetype</th>
                      <th className="py-2.5 px-3 text-right">Blitz Target%</th>
                      <th className="py-2.5 px-3 text-right">TTT</th>
                      <th className="py-2.5 px-3 text-right">EPA / Tgt</th>
                      <th className="py-2.5 px-3 text-right">1st Down%</th>
                      <th className="py-2.5 px-3 text-right">Proj Tgt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {filteredLeaders.map((rec) => {
                      const isSelected = selectedRecord?.id === rec.id;
                      return (
                        <tr
                          key={rec.id}
                          onClick={() => setSelectedRecord(rec)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-rose-950/40 text-white'
                              : 'hover:bg-slate-800/40 text-slate-300'
                          }`}
                        >
                          <td className="py-3 px-3">
                            <div className="font-bold flex items-center gap-1.5">
                              {rec.bailoutReceiver}
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                                {rec.receiverPosition} - {rec.team}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-500">
                              QB: {rec.quarterback} (vs {rec.opponent})
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                              {rec.receiverArchetype}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-rose-400">
                            {rec.thirdDownBlitzTargetShare}%
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-cyan-400">
                            {rec.blitzTimeToThrowSec}s
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-semibold text-emerald-400">
                            +{rec.pressureAdjustedEpa}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-semibold text-slate-200">
                            {rec.firstDownConversionRate}%
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-amber-400">
                            ~{rec.projectedBailoutTargetsWeek10}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Defensive Blitz Tendency Panel */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
              <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                Defensive Coordinators 3rd-Down Blitz Funnel Rates
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data?.highestBlitzDefenses.map((def) => (
                  <div
                    key={def.team}
                    className="p-3 rounded-lg bg-slate-950 border border-slate-800/80 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-white flex items-center gap-1.5">
                        <span>{def.team}</span>
                        <span className="text-slate-400 font-normal">({def.coordinator})</span>
                      </div>
                      <div className="text-[10px] text-rose-400 mt-0.5">
                        Funnels volume to: {def.funnelTargetType}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-rose-400">
                        {def.blitzRate3rdDown}% Blitz
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {def.sackPressureRate}% Pressure
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Selected Target Deep Dive */}
          <div className="space-y-4">
            {selectedRecord ? (
              <div className="p-5 rounded-xl bg-slate-900/80 border border-rose-500/30 shadow-xl space-y-4">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/20">
                      {selectedRecord.dfsLeverageGrade}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      TTT: {selectedRecord.blitzTimeToThrowSec}s
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-white mt-2">
                    {selectedRecord.bailoutReceiver}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {selectedRecord.receiverPosition} • {selectedRecord.team} (QB: {selectedRecord.quarterback})
                  </p>
                </div>

                {/* Progress Indicators */}
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>3rd-Down Blitz Target Share</span>
                      <span className="font-mono font-bold text-rose-400">
                        {selectedRecord.thirdDownBlitzTargetShare}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div
                        className="bg-rose-500 h-2 rounded-full"
                        style={{ width: `${selectedRecord.thirdDownBlitzTargetShare * 2}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>1st-Down Conversion Efficiency</span>
                      <span className="font-mono font-bold text-emerald-400">
                        {selectedRecord.firstDownConversionRate}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div
                        className="bg-emerald-500 h-2 rounded-full"
                        style={{ width: `${selectedRecord.firstDownConversionRate}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Time to Release</div>
                    <div className="text-base font-black text-cyan-400 font-mono mt-0.5">
                      {selectedRecord.blitzTimeToThrowSec} sec
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">EPA per Blitz Tgt</div>
                    <div className="text-base font-black text-emerald-400 font-mono mt-0.5">
                      +{selectedRecord.pressureAdjustedEpa}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Opp DC Blitz%</div>
                    <div className="text-base font-black text-amber-400 font-mono mt-0.5">
                      {selectedRecord.oppDef3rdDownBlitzRate}%
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Week 10 Proj Tgts</div>
                    <div className="text-base font-black text-rose-400 font-mono mt-0.5">
                      ~{selectedRecord.projectedBailoutTargetsWeek10}
                    </div>
                  </div>
                </div>

                {/* Tactical Analysis Note */}
                <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-500/30 text-xs">
                  <div className="font-bold text-rose-300 flex items-center gap-1.5 mb-1">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Tactical Hot-Read Breakdown</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {selectedRecord.analysis}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-8 rounded-xl bg-slate-900/60 border border-slate-800 text-center text-slate-500 text-sm">
                Select a receiver to view blitz bailout mechanics.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
