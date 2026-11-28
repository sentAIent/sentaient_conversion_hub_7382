'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Compass, 
  MapPin, 
  TrendingUp, 
  TrendingDown, 
  ShieldAlert, 
  ArrowRight, 
  Gauge, 
  Flag,
  Award,
  Zap,
  CheckCircle2
} from 'lucide-react';
import { DriveExpectancyResponse, DriveExpectancyMatchup } from '../api/drive-expectancy/route';

export default function DriveExpectancyPage() {
  const [data, setData] = useState<DriveExpectancyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMatchupId, setSelectedMatchupId] = useState<string>('phi-dal');

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/drive-expectancy');
        const json = await res.json();
        setData(json);
        if (json.matchups?.length > 0) {
          setSelectedMatchupId(json.matchups[0].id);
        }
      } catch (err) {
        console.error('Failed to load drive expectancy', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const activeMatchup = data?.matchups.find((m) => m.id === selectedMatchupId) || data?.matchups[0];

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <Compass className="w-6 h-6 animate-pulse" />
              </span>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
                  Drive Expectancy & Starting Field Position
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold uppercase">
                    Week 10 Telemetry
                  </span>
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Modeling Expected Drive Touchdown Rates, Special Teams Pin-Down Deltas, and Short-Field TD Equity
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/special-teams-synergy"
              className="text-xs px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition"
            >
              Special Teams Synergy
            </Link>
            <Link
              href="/xtd-screener"
              className="text-xs px-3.5 py-2 rounded-lg bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-600/30 transition flex items-center gap-1.5"
            >
              <span>xTD Screener</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Macro Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>NFL Average Starting LOS</span>
              <MapPin className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-white font-mono">
              {data?.macroFieldPositionAverages.nflAvgStartLOS || 'OWN 28.2'}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Yields 1.88 expected points per drive
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Points Delta per +10 Yds Starting Field</span>
              <TrendingUp className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-cyan-400 font-mono">
              +{data?.macroFieldPositionAverages.pointsDeltaPer10YardsLOS || 0.64} pts
            </div>
            <div className="text-[11px] text-cyan-400 mt-1">
              Short fields double red-zone touchdown conversion probability
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Highest Field Position Advantage</span>
              <Award className="w-4 h-4 text-amber-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-amber-400">
              PHI (+11.4 yds) <span className="text-sm font-medium text-slate-400">vs DAL</span>
            </div>
            <div className="text-[11px] text-amber-400 mt-1">
              Eagles special teams pinning Dallas inside their 22 on average
            </div>
          </div>
        </div>

        {/* Matchup Selection Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {data?.matchups.map((m) => (
            <button
              key={m.id}
              onClick={() => setSelectedMatchupId(m.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
                activeMatchup?.id === m.id
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-md'
                  : 'bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <span>{m.matchup}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-normal">
                Total: {m.gameTotal} (Spread: {m.spread})
              </span>
            </button>
          ))}
        </div>

        {/* Selected Matchup Field Position Comparison */}
        {activeMatchup && (
          <div className="space-y-6">
            {/* Visual Field Position Battlefield Card */}
            <div className="p-6 rounded-xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-xl font-black text-white">
                    {activeMatchup.matchup} Field Position Battlefield
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Net Starting Advantage: <span className="text-emerald-400 font-bold font-mono">+{activeMatchup.favoredStartingFieldPos.netYardAdvantage} yards</span> for {activeMatchup.favoredStartingFieldPos.team}
                  </p>
                </div>
                <div className="text-xs text-slate-400 font-mono">
                  Special Teams: {activeMatchup.specialTeamsCatalysts.specialTeamsDvoaRank}
                </div>
              </div>

              {/* Graphic Simulation of the Field */}
              <div className="space-y-4">
                {/* Favored Team */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <Flag className="w-3.5 h-3.5" />
                      {activeMatchup.favoredStartingFieldPos.team} Projected Starting LOS: {activeMatchup.favoredStartingFieldPos.avgStartLOS}
                    </span>
                    <span className="font-mono text-emerald-400 font-bold">
                      {activeMatchup.favoredStartingFieldPos.expectedPointsPerDrive} Exp Pts / Drive ({activeMatchup.favoredStartingFieldPos.touchdownExpectancyPct}% TD Rate)
                    </span>
                  </div>
                  {/* Football Field Visualizer Bar */}
                  <div className="relative w-full h-8 bg-slate-950 rounded-lg border border-emerald-500/30 overflow-hidden flex items-center px-3">
                    <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/40 via-emerald-900/20 to-transparent" />
                    {/* Markers */}
                    <div className="absolute left-[35%] top-0 bottom-0 w-0.5 bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] z-10" />
                    <span className="absolute left-[36%] text-[10px] font-mono font-bold text-emerald-300 z-10">
                      ▲ {activeMatchup.favoredStartingFieldPos.team} ({activeMatchup.favoredStartingFieldPos.avgStartLOS})
                    </span>
                    <div className="text-[10px] text-slate-600 font-mono w-full flex justify-between z-0">
                      <span>OWN 10</span>
                      <span>20</span>
                      <span>30</span>
                      <span>40</span>
                      <span>50</span>
                      <span>OPP 40</span>
                      <span>30</span>
                      <span>20</span>
                      <span>10</span>
                    </div>
                  </div>
                </div>

                {/* Underdog Team */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-rose-400 flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      {activeMatchup.underdogStartingFieldPos.team} Projected Starting LOS: {activeMatchup.underdogStartingFieldPos.avgStartLOS}
                    </span>
                    <span className="font-mono text-rose-400 font-bold">
                      {activeMatchup.underdogStartingFieldPos.expectedPointsPerDrive} Exp Pts / Drive ({activeMatchup.underdogStartingFieldPos.touchdownExpectancyPct}% TD Rate)
                    </span>
                  </div>
                  <div className="relative w-full h-8 bg-slate-950 rounded-lg border border-rose-500/30 overflow-hidden flex items-center px-3">
                    <div className="absolute inset-0 bg-gradient-to-r from-rose-950/40 via-rose-900/20 to-transparent" />
                    <div className="absolute left-[22%] top-0 bottom-0 w-0.5 bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)] z-10" />
                    <span className="absolute left-[23%] text-[10px] font-mono font-bold text-rose-300 z-10">
                      ▲ {activeMatchup.underdogStartingFieldPos.team} ({activeMatchup.underdogStartingFieldPos.avgStartLOS})
                    </span>
                    <div className="text-[10px] text-slate-600 font-mono w-full flex justify-between z-0">
                      <span>OWN 10</span>
                      <span>20</span>
                      <span>30</span>
                      <span>40</span>
                      <span>50</span>
                      <span>OPP 40</span>
                      <span>30</span>
                      <span>20</span>
                      <span>10</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Special Teams Catalysts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">
                    Pinning Unit
                  </span>
                  <div className="font-bold text-white mt-0.5">
                    {activeMatchup.specialTeamsCatalysts.elitePunterPinningUnit}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">
                    Dynamic Returner
                  </span>
                  <div className="font-bold text-white mt-0.5">
                    {activeMatchup.specialTeamsCatalysts.kickReturnPlaymaker}
                  </div>
                </div>
              </div>
            </div>

            {/* Fantasy Asset Impact Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Boosted Players */}
              <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-4">
                <h3 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Touchdown Equity Surge (Short Fields)
                </h3>
                <div className="space-y-3">
                  {activeMatchup.boostedOffensivePlayers.map((player) => (
                    <div
                      key={player.player}
                      className="p-3.5 rounded-lg bg-slate-950 border border-emerald-500/20 space-y-2"
                    >
                      <div className="flex justify-between items-center text-xs">
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <span>{player.player}</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                            {player.position} - {player.team}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-emerald-400">
                          {player.tdEquityBoostPct}% TD Equity
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {player.reason}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Suffocated Offenses Warning */}
              <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-4">
                <h3 className="text-sm font-bold text-rose-400 flex items-center gap-2">
                  <TrendingDown className="w-4 h-4" />
                  Long-Field Suffocation Trap
                </h3>
                <div className="space-y-3">
                  {activeMatchup.suffocationWarningOffenses.map((unit) => (
                    <div
                      key={unit.playerOrUnit}
                      className="p-3.5 rounded-lg bg-slate-950 border border-rose-500/20 space-y-2"
                    >
                      <div className="flex justify-between items-center text-xs">
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <span>{unit.playerOrUnit}</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                            {unit.team}
                          </span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 font-bold uppercase">
                          {unit.riskFactor}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {unit.takeaway}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
