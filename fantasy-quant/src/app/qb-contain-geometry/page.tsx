'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Zap, 
  Flame, 
  ShieldAlert, 
  Crosshair, 
  ArrowRight, 
  TrendingUp, 
  TrendingDown, 
  Compass, 
  MapPin, 
  Target,
  Award
} from 'lucide-react';
import { QbContainResponse, QbContainRecord } from '../api/qb-contain-geometry/route';

export default function QbContainGeometryPage() {
  const [data, setData] = useState<QbContainResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedQbId, setSelectedQbId] = useState<string>('qb-daniels');

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/qb-contain-geometry');
        const json = await res.json();
        setData(json);
        if (json.highestScrambleCeilingQBs?.length > 0) {
          setSelectedQbId(json.highestScrambleCeilingQBs[0].id);
        }
      } catch (err) {
        console.error('Failed to load QB contain data', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const activeQb = data?.highestScrambleCeilingQBs.find((q) => q.id === selectedQbId) || data?.highestScrambleCeilingQBs[0];

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                <Compass className="w-6 h-6 animate-pulse" />
              </span>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
                  Dual-Threat QB Scramble & Contain Geometry
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold uppercase">
                    Week 10 Telemetry
                  </span>
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Modeling Wide-9 Rush Vacancies, Mush-Rush Discipline, and Linebacker Spy Pursuit Angles
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/scramble-forecaster"
              className="text-xs px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition"
            >
              Scramble Drill Targets
            </Link>
            <Link
              href="/ev-scanner"
              className="text-xs px-3.5 py-2 rounded-lg bg-amber-600/20 border border-amber-500/30 text-amber-300 hover:bg-amber-600/30 transition flex items-center gap-1.5"
            >
              <span>+EV Props Scanner</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Macro KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Peak Scramble Expectancy</span>
              <Flame className="w-4 h-4 text-amber-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-amber-400 font-mono">
              18.5% <span className="text-sm font-medium text-slate-400">(J. Daniels)</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Escapes pocket on nearly 1 in 5 dropbacks
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Highest Projected Rushing Yds</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-emerald-400 font-mono">
              62.0 <span className="text-sm font-medium text-slate-400">yds (Lamar)</span>
            </div>
            <div className="text-[11px] text-emerald-400 mt-1">
              Cincinnati light box vulnerability
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Top Anytime TD Equity</span>
              <Award className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-cyan-400 font-mono">
              64.0% <span className="text-sm font-medium text-slate-400">(J. Hurts)</span>
            </div>
            <div className="text-[11px] text-cyan-400 mt-1">
              Guaranteed Tush Push & red-zone draw volume
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Worst Contain Bleed Defense</span>
              <ShieldAlert className="w-4 h-4 text-rose-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-rose-400">
              Dallas <span className="text-sm font-medium text-slate-400">(49.2 YPG allowed)</span>
            </div>
            <div className="text-[11px] text-rose-400 mt-1">
              Only 15% spy deployment frequency
            </div>
          </div>
        </div>

        {/* QB Selector Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {data?.highestScrambleCeilingQBs.map((qb) => (
            <button
              key={qb.id}
              onClick={() => setSelectedQbId(qb.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
                activeQb?.id === qb.id
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-md'
                  : 'bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <span>{qb.name}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-normal">
                {qb.team} vs {qb.opponent}
              </span>
            </button>
          ))}
        </div>

        {/* Active QB Deep Dive Dashboard */}
        {activeQb && (
          <div className="space-y-6">
            <div className="p-6 rounded-xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20 font-bold uppercase">
                      Opponent: {activeQb.opponent}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      Scheme: {activeQb.oppDefensiveScheme}
                    </span>
                  </div>
                  <h2 className="text-2xl font-black text-white mt-1.5">
                    {activeQb.name} Scramble Corridor Profile
                  </h2>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-emerald-500/30 text-right">
                    <div className="text-[10px] text-slate-400 font-semibold uppercase">Sportsbook Prop Line</div>
                    <div className="text-lg font-black text-white font-mono">
                      O/U {activeQb.propOverUnderRushingLine} yds
                    </div>
                    <div className={`text-[10px] font-bold ${activeQb.propEdgePct > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {activeQb.propEdgePct > 0 ? `+${activeQb.propEdgePct}% +EV Edge (OVER)` : `${activeQb.propEdgePct}% (UNDER)`}
                    </div>
                  </div>
                </div>
              </div>

              {/* Scramble Mechanics Gauges */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Wide-9 Lane Vacancy</span>
                    <span className="font-mono font-bold text-amber-400">{activeQb.wide9LaneVacancyFrequency}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2">
                    <div
                      className="bg-amber-500 h-2 rounded-full"
                      style={{ width: `${activeQb.wide9LaneVacancyFrequency}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Frequency of open B-gap / edge alleys when edge rushers over-penetrate
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Opponent Spy Rate</span>
                    <span className="font-mono font-bold text-indigo-400">{activeQb.spyPresenceRate}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2">
                    <div
                      className="bg-indigo-500 h-2 rounded-full"
                      style={{ width: `${activeQb.spyPresenceRate}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Frequency of opponent deploying a dedicated LB/safety spy
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Edge Contain Loss Rate</span>
                    <span className="font-mono font-bold text-rose-400">{activeQb.containBreakdown.edgeContainLossRate}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2">
                    <div
                      className="bg-rose-500 h-2 rounded-full"
                      style={{ width: `${activeQb.containBreakdown.edgeContainLossRate}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Rate at which opposing pass rushers lose outside perimeter leverage
                  </div>
                </div>
              </div>

              {/* Scramble Alley Verdict */}
              <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs">
                <div className="font-bold text-amber-300 flex items-center gap-1.5 mb-1">
                  <Zap className="w-3.5 h-3.5" />
                  <span>Geometry & Scramble Alley Verdict</span>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  {activeQb.scrambleAlleyVerdict}
                </p>
              </div>
            </div>

            {/* Defensive Mush-Rush Rankings */}
            <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-cyan-400" />
                Defensive Rush Contain & Spy Tendencies (Week 10)
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {data?.disciplinedMushRushDefenses.map((def) => (
                  <div
                    key={def.team}
                    className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">{def.team} Defense</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Allowed QB Rush: <span className="text-white font-mono">{def.allowedQbScrambleYardsPerGame} YPG</span>
                      </div>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                      def.containGrade === 'Elite Contain'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : def.containGrade === 'Disciplined'
                        ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                        : def.containGrade === 'Vulnerable'
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}>
                      {def.containGrade}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
