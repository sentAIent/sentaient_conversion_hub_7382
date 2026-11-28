'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Calendar, Shield, Sparkles, AlertTriangle, ArrowRight, Sun, ThermometerSnowflake, CheckCircle2 } from 'lucide-react';
import { PlayoffDefensePair, ChampionshipDomeStack, ScheduleCliffWarning } from '@/app/api/playoff-stash/route';

export default function PlayoffStashPage() {
  const [pairs, setPairs] = useState<PlayoffDefensePair[]>([]);
  const [domeStacks, setDomeStacks] = useState<ChampionshipDomeStack[]>([]);
  const [cliffs, setCliffs] = useState<ScheduleCliffWarning[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/playoff-stash')
      .then(res => res.json())
      .then(d => {
        if (d.defensePairs) setPairs(d.defensePairs);
        if (d.championshipDomeStacks) setDomeStacks(d.championshipDomeStacks);
        if (d.scheduleCliffs) setCliffs(d.scheduleCliffs);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono flex items-center gap-1">
              <Calendar size={12} /> Weeks 15–17 Championship Alpha
            </span>
            <span className="text-xs text-slate-500 font-mono">Playoff Schedule Stacking</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            "Lookahead" Playoff Stash & Week 15–17 Stacking
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Championships are won in late December. We evaluate schedule paths specifically for Weeks 15 through 17: pairing complementary D/ST streaming defenses, identifying zero-weather dome shootouts in Week 17, and warning against brutal schedule cliffs before the trade deadline passes.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Evaluating Weeks 15-17 Matchups & Dome Pacing Trees...
          </div>
        ) : (
          <div className="space-y-6">
            {/* Playoff Defense Streaming Pairs */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Shield size={18} className="text-cyan-400" />
                  <h2 className="text-lg font-bold text-white">Algorithmically Paired Playoff D/ST Stashes</h2>
                </div>
                <span className="text-xs font-mono text-slate-400">Guaranteed Top-4 Matchups W15-W17</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pairs.map(pair => (
                  <div 
                    key={pair.id}
                    className="p-5 rounded-xl bg-black/40 border border-slate-800 hover:border-cyan-500/30 transition-all space-y-4 font-mono text-xs"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-bold text-white">{pair.defenseA} + {pair.defenseB}</span>
                      <span className="text-cyan-400 font-bold">{pair.combinedPlayoffProjectedPPG} Proj PPG</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 p-3 bg-slate-900 rounded-lg border border-slate-800 text-center">
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase">Week 15 (Qtrs)</div>
                        <div className="text-slate-300 mt-0.5">{pair.week15Matchup.team} ({pair.week15Matchup.matchupGrade})</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase">Week 16 (Semis)</div>
                        <div className="text-slate-300 mt-0.5">{pair.week16Matchup.team} ({pair.week16Matchup.matchupGrade})</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-cyan-400 uppercase font-bold">Week 17 (Title)</div>
                        <div className="text-emerald-400 font-bold mt-0.5">{pair.week17Matchup.team} ({pair.week17Matchup.matchupGrade})</div>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {pair.pairRationale}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Week 17 Championship Dome Stacking */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
                <Sun size={18} className="text-amber-400" />
                <h2 className="text-lg font-bold text-white">Week 17 Championship Dome Shootout Stacks</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {domeStacks.map(dome => (
                  <div 
                    key={dome.id}
                    className="p-5 rounded-xl bg-black/40 border border-slate-800 hover:border-amber-500/30 transition-all space-y-3 font-mono text-xs"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-bold text-white">{dome.game}</span>
                      <span className="text-amber-400 font-bold">O/U: {dome.projectedTotalOverUnder}</span>
                    </div>

                    <div className="text-slate-400 text-[11px]">{dome.venue}</div>

                    <div className="p-3 bg-amber-950/20 border border-amber-500/20 rounded-lg space-y-1">
                      <div className="text-[10px] text-amber-300 uppercase font-bold">Primary Title Game Assets:</div>
                      <div className="text-slate-200">{dome.keyChampionshipAssets.join(' • ')}</div>
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {dome.championshipAdvantageNote}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Schedule Cliff Warnings */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
                <AlertTriangle size={18} className="text-rose-400" />
                <h2 className="text-lg font-bold text-white">Playoff Schedule Cliff Radar (Sell-High Alerts)</h2>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {cliffs.map((cliff, idx) => (
                  <div 
                    key={idx}
                    className="p-5 rounded-xl bg-black/40 border border-rose-500/20 hover:border-rose-500/40 transition-all space-y-3 font-mono text-xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-white">{cliff.playerName}</span>
                        <span className="text-slate-500">({cliff.position} - {cliff.team})</span>
                        <span className="text-amber-400 font-bold">Current: {cliff.currentTradeValue}</span>
                      </div>

                      <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30">
                        {cliff.cliffSeverity}
                      </span>
                    </div>

                    <div className="p-2.5 rounded bg-slate-900 border border-slate-800 text-rose-300">
                      <strong>Upcoming Gauntlet: </strong>{cliff.playoffGauntletWeeks15to17}
                    </div>

                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      <strong className="text-rose-400">Tactical Directive: </strong>{cliff.quantDirective}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
