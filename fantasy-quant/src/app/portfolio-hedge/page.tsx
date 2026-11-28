'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Briefcase, ArrowLeftRight, ShieldCheck, AlertCircle, Percent, DollarSign, Layers, CheckCircle2 } from 'lucide-react';
import { PortfolioPlayerExposure, CrossPlatformConflict } from '@/app/api/portfolio-hedge/route';

export default function PortfolioHedgePage() {
  const [exposures, setExposures] = useState<PortfolioPlayerExposure[]>([]);
  const [conflicts, setConflicts] = useState<CrossPlatformConflict[]>([]);
  const [syncStatus, setSyncStatus] = useState<any>(null);
  const [totalCapital, setTotalCapital] = useState<number>(3850);
  const [sharpe, setSharpe] = useState<number>(2.14);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/portfolio-hedge')
      .then(res => res.json())
      .then(d => {
        if (d.exposures) setExposures(d.exposures);
        if (d.conflicts) setConflicts(d.conflicts);
        if (d.platformsSyncStatus) setSyncStatus(d.platformsSyncStatus);
        if (d.totalPortfolioCapitalAtRiskUsd) setTotalCapital(d.totalPortfolioCapitalAtRiskUsd);
        if (d.portfolioSharpeRatio) setSharpe(d.portfolioSharpeRatio);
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono flex items-center gap-1">
              <Briefcase size={12} /> Master Portfolio & Cross-Platform Hedge
            </span>
            <span className="text-xs text-slate-500 font-mono">Season-Long + DraftKings + FanDuel</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Multi-League & DFS Master Portfolio
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Unifies all synced season-long leagues (Sleeper, ESPN, Yahoo) and DFS tournament/cash entries (DraftKings & FanDuel) into a single institutional-grade risk dashboard. Tracks systemic injury risk, leverage vs field ownership, and cross-platform hedging.
          </p>
        </div>

        {/* Portfolio Stats Top Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
            <div className="text-xs font-mono uppercase text-slate-400 font-bold">Total Capital Under Management</div>
            <div className="text-3xl font-black font-mono text-emerald-400">${totalCapital.toLocaleString()} USD</div>
            <div className="text-xs text-slate-500 font-mono">Across 8 Season Leagues & 42 DFS Lineups</div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
            <div className="text-xs font-mono uppercase text-slate-400 font-bold">Portfolio Sharpe Ratio</div>
            <div className="text-3xl font-black font-mono text-indigo-400">{sharpe}</div>
            <div className="text-xs text-slate-500 font-mono">High Risk-Adjusted Expected Return</div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
            <div className="text-xs font-mono uppercase text-slate-400 font-bold">Connected Platforms</div>
            <div className="text-sm font-bold text-white font-mono space-y-0.5">
              <div className="text-emerald-400">• Season-Long: Sleeper, ESPN, Yahoo</div>
              <div className="text-cyan-400">• DFS: DraftKings (24) & FanDuel (18)</div>
            </div>
          </div>
        </div>

        {/* Cross-Platform Conflicts & Hedges */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <ArrowLeftRight size={18} className="text-cyan-400" />
            <h2 className="text-lg font-bold text-white">Cross-Platform Matchup Conflicts & Natural Hedges</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {conflicts.map(conf => (
              <div 
                key={conf.id}
                className="p-5 rounded-xl bg-black/40 border border-slate-800 hover:border-cyan-500/40 transition-all space-y-3 font-mono text-xs"
              >
                <div className="flex justify-between items-start">
                  <span className="font-bold text-white text-sm">{conf.playerInConflict}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                    {conf.conflictType}
                  </span>
                </div>

                <p className="text-slate-300 leading-relaxed">
                  {conf.scenarioDescription}
                </p>

                <div className="p-2.5 rounded bg-slate-900 border border-slate-800 text-emerald-400 font-bold">
                  {conf.netFinancialSwing}
                </div>

                <div className="p-2.5 rounded bg-cyan-950/20 border border-cyan-500/20 text-cyan-300 text-[11px] leading-relaxed">
                  <strong>Directive: </strong>{conf.optimalHedgeAction}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Master Player Exposure Matrix */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Layers size={18} className="text-emerald-400" />
              <h2 className="text-lg font-bold text-white">Consolidated Player Exposure & DFS Field Leverage</h2>
            </div>
            <span className="text-xs font-mono text-slate-400">Total Portfolio Weighting</span>
          </div>

          <div className="space-y-4">
            {exposures.map((player, idx) => (
              <div 
                key={idx}
                className="p-5 rounded-xl bg-black/40 border border-white/5 hover:border-emerald-500/30 transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xl font-bold text-white">{player.playerName}</span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                        {player.position} - {player.team}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-500 mt-0.5">
                      ${player.financialExposureUsd} USD At Risk Across Portfolio
                    </div>
                  </div>

                  <span className={`px-2.5 py-1 rounded text-xs font-mono font-bold ${
                    player.systemicRiskFactor === 'HIGH RISK'
                      ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                      : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                  }`}>
                    {player.systemicRiskFactor}
                  </span>
                </div>

                {/* Exposure Bars: Season-Long vs DK vs FD */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
                  <div className="p-3 bg-slate-900/80 rounded-lg border border-slate-800 space-y-1">
                    <div className="text-slate-400 flex justify-between">
                      <span>Season-Long:</span>
                      <strong className="text-white">{player.seasonLongExposurePct}%</strong>
                    </div>
                    <div className="text-[10px] text-slate-500">{player.leaguesCount}</div>
                  </div>

                  <div className="p-3 bg-slate-900/80 rounded-lg border border-slate-800 space-y-1">
                    <div className="text-slate-400 flex justify-between">
                      <span>DraftKings GPP:</span>
                      <strong className="text-cyan-300">{player.draftKingsExposurePct}%</strong>
                    </div>
                    <div className="text-[10px] text-emerald-400 font-bold">
                      +{player.leverageDeltaPct}% vs Field ({player.fieldProjectedOwnershipPct}%)
                    </div>
                  </div>

                  <div className="p-3 bg-slate-900/80 rounded-lg border border-slate-800 space-y-1">
                    <div className="text-slate-400 flex justify-between">
                      <span>FanDuel Milly:</span>
                      <strong className="text-indigo-300">{player.fanDuelExposurePct}%</strong>
                    </div>
                    <div className="text-[10px] text-indigo-400 font-bold">
                      Positive Tournament Leverage
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
