'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Users, 
  AlertTriangle, 
  ArrowDownRight, 
  ArrowUpRight, 
  ShieldAlert, 
  Crosshair, 
  Activity, 
  TrendingDown, 
  TrendingUp, 
  ArrowRight,
  Flame,
  CheckCircle2
} from 'lucide-react';
import { BackupCascadeResponse, BackupCascadeScenario, AffectedSkillPlayer } from '../api/backup-cascade/route';

export default function BackupCascadePage() {
  const [data, setData] = useState<BackupCascadeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('ind-flacco');

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/backup-cascade');
        const json = await res.json();
        setData(json);
        if (json.activeScenarios?.length > 0) {
          setSelectedScenarioId(json.activeScenarios[0].id);
        }
      } catch (err) {
        console.error('Failed to load backup cascade data', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const activeScenario = data?.activeScenarios.find((s) => s.id === selectedScenarioId) || data?.activeScenarios[0];

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                <AlertTriangle className="w-6 h-6 animate-pulse" />
              </span>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
                  Backup QB Cascade & Shrinkage Matrix
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold uppercase">
                    Week 10 Cascades
                  </span>
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Modeling Target Funnel Redistribution, aDOT Contraction, and the "Safety Blanket" PPR Elevation
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/injury-calibrator"
              className="text-xs px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition"
            >
              Injury NLP Sentiment
            </Link>
            <Link
              href="/contingent-value"
              className="text-xs px-3.5 py-2 rounded-lg bg-amber-600/20 border border-amber-500/30 text-amber-300 hover:bg-amber-600/30 transition flex items-center gap-1.5"
            >
              <span>Handcuff CVI</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Macro Historical Benchmarks */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Avg Playbook aDOT Drop</span>
              <TrendingDown className="w-4 h-4 text-rose-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-rose-400">
              {data?.historicalBenchmark.avgAdotDropWithBackup}%
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Deep sideline throws outside numbers decline 60%+
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>RB Checkdown Spike</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-emerald-400">
              +{data?.historicalBenchmark.avgRbTargetSpike}%
            </div>
            <div className="text-[11px] text-emerald-400 mt-1">
              Dump-offs become primary escape valve
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>WR Deep Shots (20+ Air Yds)</span>
              <TrendingDown className="w-4 h-4 text-amber-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-amber-400">
              {data?.historicalBenchmark.avgWrDeepTargetPlummet}%
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              High-variance boom/bust WRs lose their ceiling
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>TE Red Zone Retention</span>
              <CheckCircle2 className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-cyan-400">
              {data?.historicalBenchmark.teRedZoneRetentionRate}%
            </div>
            <div className="text-[11px] text-cyan-400 mt-1">
              Big-bodied tight ends remain primary goal-line targets
            </div>
          </div>
        </div>

        {/* Scenario Selection Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {data?.activeScenarios.map((scen) => (
            <button
              key={scen.id}
              onClick={() => setSelectedScenarioId(scen.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
                activeScenario?.id === scen.id
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-md'
                  : 'bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <span>{scen.team}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-normal">
                {scen.backupQb} (in for {scen.starterQb})
              </span>
            </button>
          ))}
        </div>

        {/* Selected Scenario Dashboard */}
        {activeScenario && (
          <div className="space-y-6">
            {/* Top Overview Banner */}
            <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/20 font-bold uppercase">
                    {activeScenario.injuryStatus}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    Team: {activeScenario.team}
                  </span>
                </div>
                <h2 className="text-2xl font-black text-white mt-1.5">
                  {activeScenario.backupQb} taking over for {activeScenario.starterQb}
                </h2>
                <p className="text-xs text-amber-400 font-medium mt-1">
                  Takeaway: {activeScenario.fantasyTakeaway}
                </p>
              </div>

              {/* Shrinkage Metrics */}
              <div className="flex items-center gap-4 border-t md:border-t-0 md:border-l border-slate-800 pt-3 md:pt-0 md:pl-6">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                    Playbook Shrinkage
                  </div>
                  <div className="text-xl font-black text-rose-400 font-mono">
                    -{activeScenario.playbookShrinkagePct}%
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                    aDOT Contraction
                  </div>
                  <div className="text-xl font-black text-amber-400 font-mono">
                    {activeScenario.adotContractionPct}%
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                    Checkdown Spike
                  </div>
                  <div className="text-xl font-black text-emerald-400 font-mono">
                    +{activeScenario.screenAndCheckdownSpike}%
                  </div>
                </div>
              </div>
            </div>

            {/* Target Redistribution Flow */}
            <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Crosshair className="w-4 h-4 text-cyan-400" />
                Target Distribution Shift (Baseline QB1 vs Projected Backup)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* RBs */}
                <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800/80 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-300">Running Backs</span>
                    <span className="text-emerald-400 font-mono font-bold flex items-center">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      +{(activeScenario.targetDistributionFlow.runningBacks.projected - activeScenario.targetDistributionFlow.runningBacks.baseline).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black text-emerald-400 font-mono">
                      {activeScenario.targetDistributionFlow.runningBacks.projected}%
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      (was {activeScenario.targetDistributionFlow.runningBacks.baseline}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5">
                    <div 
                      className="bg-emerald-500 h-1.5 rounded-full"
                      style={{ width: `${activeScenario.targetDistributionFlow.runningBacks.projected * 2}%` }}
                    />
                  </div>
                </div>

                {/* TEs */}
                <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800/80 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-300">Tight Ends</span>
                    <span className="text-cyan-400 font-mono font-bold flex items-center">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      +{(activeScenario.targetDistributionFlow.tightEnds.projected - activeScenario.targetDistributionFlow.tightEnds.baseline).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black text-cyan-400 font-mono">
                      {activeScenario.targetDistributionFlow.tightEnds.projected}%
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      (was {activeScenario.targetDistributionFlow.tightEnds.baseline}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5">
                    <div 
                      className="bg-cyan-500 h-1.5 rounded-full"
                      style={{ width: `${activeScenario.targetDistributionFlow.tightEnds.projected * 2}%` }}
                    />
                  </div>
                </div>

                {/* Slot WRs */}
                <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800/80 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-300">Slot Receivers</span>
                    <span className="text-indigo-400 font-mono font-bold flex items-center">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      +{(activeScenario.targetDistributionFlow.slotReceivers.projected - activeScenario.targetDistributionFlow.slotReceivers.baseline).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black text-indigo-400 font-mono">
                      {activeScenario.targetDistributionFlow.slotReceivers.projected}%
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      (was {activeScenario.targetDistributionFlow.slotReceivers.baseline}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5">
                    <div 
                      className="bg-indigo-500 h-1.5 rounded-full"
                      style={{ width: `${activeScenario.targetDistributionFlow.slotReceivers.projected * 2}%` }}
                    />
                  </div>
                </div>

                {/* Perimeter WRs */}
                <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800/80 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-300">Perimeter Deep WRs</span>
                    <span className="text-rose-400 font-mono font-bold flex items-center">
                      <ArrowDownRight className="w-3.5 h-3.5" />
                      {(activeScenario.targetDistributionFlow.perimeterBoundaryWRs.projected - activeScenario.targetDistributionFlow.perimeterBoundaryWRs.baseline).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black text-rose-400 font-mono">
                      {activeScenario.targetDistributionFlow.perimeterBoundaryWRs.projected}%
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      (was {activeScenario.targetDistributionFlow.perimeterBoundaryWRs.baseline}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5">
                    <div 
                      className="bg-rose-500 h-1.5 rounded-full"
                      style={{ width: `${activeScenario.targetDistributionFlow.perimeterBoundaryWRs.projected * 2}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Affected Players Individual Breakdown */}
            <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-400" />
                Player-by-Player Cascade Impact
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeScenario.affectedPlayers.map((player) => (
                  <div
                    key={player.id}
                    className="p-4 rounded-xl bg-slate-950 border border-slate-800/90 shadow-md space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-bold text-base text-white flex items-center gap-2">
                          {player.name}
                          <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-normal">
                            {player.position}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] px-2.5 py-1 rounded-full font-bold uppercase ${
                          player.impactTier === 'Safety Blanket Upgrade'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : player.impactTier === 'PPR Floor Boost'
                            ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                            : player.impactTier === 'Neutral Anchor'
                            ? 'bg-slate-800 text-slate-400'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}
                      >
                        {player.impactTier}
                      </span>
                    </div>

                    {/* Stats strip */}
                    <div className="grid grid-cols-3 gap-2 text-center text-xs border-y border-slate-800/60 py-2.5">
                      <div>
                        <div className="text-[10px] text-slate-500">Target Share</div>
                        <div className="font-mono font-bold text-white mt-0.5">
                          {player.projectedTargetShareWithBackup}%
                          <span className="text-[10px] text-slate-500 ml-1">
                            ({player.baselineTargetShare}%)
                          </span>
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">aDOT Change</div>
                        <div className={`font-mono font-bold mt-0.5 ${player.adotChange < 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {player.adotChange > 0 ? `+${player.adotChange}` : player.adotChange}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Projected PPR</div>
                        <div className={`font-mono font-bold mt-0.5 ${player.projectedPprChange > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {player.projectedPprChange > 0 ? `+${player.projectedPprChange}` : player.projectedPprChange} pts
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed">
                      {player.rationale}
                    </p>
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
