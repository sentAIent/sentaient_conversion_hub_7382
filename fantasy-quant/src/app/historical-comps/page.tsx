'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Users, 
  GitBranch, 
  Target, 
  ShieldAlert, 
  Activity, 
  TrendingUp, 
  ArrowRight,
  Crosshair,
  Zap,
  Sparkles,
  BarChart2
} from 'lucide-react';
import { HistoricalCompsResponse, PlayerHistoricalCompRecord } from '../api/historical-comps/route';

export default function HistoricalCompsPage() {
  const [data, setData] = useState<HistoricalCompsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>('wr-lamb');

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/historical-comps');
        const json = await res.json();
        setData(json);
        if (json.activePlayers?.length > 0) {
          setSelectedPlayerId(json.activePlayers[0].id);
        }
      } catch (err) {
        console.error('Failed to load historical comps data', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const activeRecord = data?.activePlayers.find((p) => p.id === selectedPlayerId) || data?.activePlayers[0];

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                <GitBranch className="w-6 h-6 animate-pulse" />
              </span>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
                  KNN Historical Matchup Comps
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-semibold uppercase">
                    Tactical Twins
                  </span>
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Matching Multi-Dimensional Physical Profiles Against Defensive Scheme History to Project Empirical Outcome Cones
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/prospects"
              className="text-xs px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition"
            >
              Prospect DNA
            </Link>
            <Link
              href="/cornerback-shadow"
              className="text-xs px-3.5 py-2 rounded-lg bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-600/30 transition flex items-center gap-1.5"
            >
              <span>CB Shadows</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Player Selector Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {data?.activePlayers.map((player) => (
            <button
              key={player.id}
              onClick={() => setSelectedPlayerId(player.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
                activeRecord?.id === player.id
                  ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 shadow-md'
                  : 'bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <span>{player.name}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-normal">
                {player.position} vs {player.opponent} ({player.oppDefensiveCoordinator})
              </span>
            </button>
          ))}
        </div>

        {/* Active Player Dashboard */}
        {activeRecord && (
          <div className="space-y-6">
            {/* Top Overview Banner */}
            <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-bold uppercase">
                      {activeRecord.coverageArchetype}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      DC: {activeRecord.oppDefensiveCoordinator} ({activeRecord.opponent})
                    </span>
                  </div>
                  <h2 className="text-2xl font-black text-white mt-1.5">
                    {activeRecord.name} ({activeRecord.team})
                  </h2>
                </div>

                {/* Physical Profile Strip */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center text-xs">
                  <div className="p-2 rounded bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-500">Height</div>
                    <div className="font-mono font-bold text-white">{activeRecord.physicalProfile.height}</div>
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-500">Weight</div>
                    <div className="font-mono font-bold text-white">{activeRecord.physicalProfile.weightLbs} lbs</div>
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-500">40 Time</div>
                    <div className="font-mono font-bold text-amber-400">{activeRecord.physicalProfile.fortyYardDashSec}s</div>
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-500">Target %</div>
                    <div className="font-mono font-bold text-cyan-400">{activeRecord.physicalProfile.targetShare}%</div>
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-500">aDOT</div>
                    <div className="font-mono font-bold text-indigo-400">{activeRecord.physicalProfile.adot} yds</div>
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-500">Slot %</div>
                    <div className="font-mono font-bold text-purple-400">{activeRecord.physicalProfile.slotRate}%</div>
                  </div>
                </div>
              </div>

              {/* Empirical Outcome Density Cone */}
              <div className="space-y-2 pt-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-300 flex items-center gap-1.5">
                    <BarChart2 className="w-3.5 h-3.5 text-indigo-400" />
                    Empirical Simulation Cone (Historical DC Scheme Matches)
                  </span>
                  <span className="font-mono text-slate-400">
                    Median: <strong className="text-white">{activeRecord.empiricalDistribution.p50Median} PPR</strong> • Boom (p95): <strong className="text-emerald-400">{activeRecord.empiricalDistribution.p95Boom} PPR</strong>
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-500 uppercase">p10 Floor</div>
                    <div className="text-lg font-black font-mono text-rose-400 mt-1">
                      {activeRecord.empiricalDistribution.p10Floor} pts
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-950 border border-indigo-500/20">
                    <div className="text-[10px] text-slate-500 uppercase">p50 Median</div>
                    <div className="text-lg font-black font-mono text-indigo-400 mt-1">
                      {activeRecord.empiricalDistribution.p50Median} pts
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-950 border border-cyan-500/20">
                    <div className="text-[10px] text-slate-500 uppercase">p80 Ceiling</div>
                    <div className="text-lg font-black font-mono text-cyan-400 mt-1">
                      {activeRecord.empiricalDistribution.p80Ceiling} pts
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-950 border border-emerald-500/20">
                    <div className="text-[10px] text-slate-500 uppercase">p95 Boom</div>
                    <div className="text-lg font-black font-mono text-emerald-400 mt-1">
                      {activeRecord.empiricalDistribution.p95Boom} pts
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Historical Twin Comp Cards */}
            <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-400" />
                Closest Historical Tactical Comps Against {activeRecord.oppDefensiveCoordinator}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeRecord.topHistoricalComps.map((comp) => (
                  <div
                    key={`${comp.historicalPlayer}-${comp.season}`}
                    className="p-4 rounded-xl bg-slate-950 border border-slate-800/90 shadow-md space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-bold text-base text-white flex items-center gap-2">
                          {comp.historicalPlayer}
                          <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-normal">
                            {comp.season} Wk {comp.week} vs {comp.opponent}
                          </span>
                        </div>
                      </div>

                      <span className="text-xs px-2.5 py-1 rounded-full font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-mono">
                        {comp.similarityScorePct}% Match
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between border-y border-slate-800/60 py-2 text-xs">
                      <span className="text-slate-400">Box Score:</span>
                      <span className="font-mono font-bold text-emerald-400 text-sm">
                        {comp.statLine} ({comp.actualPprPoints} PPR)
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed">
                      {comp.sharedTacticalTrait}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Scheme Vulnerability Insight */}
            <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-500/30 text-xs">
              <div className="font-bold text-indigo-300 flex items-center gap-1.5 mb-1">
                <Zap className="w-3.5 h-3.5" />
                <span>Tactical Scheme Vulnerability Verdict</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                {activeRecord.tacticalSchemeVulnerability}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
