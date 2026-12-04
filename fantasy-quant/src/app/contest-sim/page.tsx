'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import ComplianceDisclaimer from '@/components/ComplianceDisclaimer';
import { QuantLoadingSkeleton, QuantErrorBanner } from '@/components/common/QuantFetchState';
import { Trophy, Award, TrendingUp, Layers, Download, Check, Sparkles, AlertCircle, ArrowUpRight } from 'lucide-react';

interface SimulatedContestLineup {
  id: string;
  lineupIndex: number;
  primaryStack: string;
  projectedPoints: number;
  cumulativeOwnershipPct: number;
  simulatedRoiPct: number;
  cashRatePct: number;
  topOnePercentFinishPct: number;
  firstPlaceEquityUsd: number;
  duplicationRiskPct: number;
  rosterOverview: string;
}

export default function ContestSimPage() {
  const [lineups, setLineups] = useState<SimulatedContestLineup[]>([]);
  const [exported, setExported] = useState(false);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadSim = () => {
    setLoading(true);
    setFetchError(null);
    fetch('/api/contest-sim')
      .then((res) => {
        if (!res.ok) throw new Error(`Contest sim error (${res.status})`);
        return res.json();
      })
      .then((json) => {
        if (json.simulatedLineups) {
          setLineups(json.simulatedLineups);
        }
        setLoading(false);
      })
      .catch((err: any) => {
        setFetchError(err.message || 'Unable to load GPP contest simulations.');
        setLoading(false);
      });
  };

  useEffect(() => {
    loadSim();
  }, []);

  const handleExportCSV = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['Lineup,Primary Stack,Projected Pts,Ownership %,Simulated ROI %,Top 1% Rate,1st Place Equity,Roster']
        .concat(
          lineups.map(
            (l) =>
              `"${l.lineupIndex}","${l.primaryStack}","${l.projectedPoints}","${l.cumulativeOwnershipPct}%","${l.simulatedRoiPct}%","${l.topOnePercentFinishPct}%","$${l.firstPlaceEquityUsd}","${l.rosterOverview}"`
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'FantasyQuant_100k_GPP_Sim_Portfolio.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setExported(true);
    setTimeout(() => setExported(false), 2500);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <GlobalNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 rounded-full text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Trophy size={12} className="animate-pulse" /> 100,000-Entry Field Simulator
              </span>
              <span className="text-xs text-slate-500 font-mono">DraftKings Milly Maker Engine</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight mt-2">
              GPP Tournament Simulation & Portfolio Equity Solver
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Simulates a 100,000-lineup contest field to model correlation covariance, calculate true ROI %, avoid chopped chop-risk duplication, and maximize 1st-place equity.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-2 px-4 py-2 bg-yellow-600 hover:bg-yellow-500 text-slate-950 rounded-xl text-xs font-extrabold transition-all shadow-lg shadow-yellow-950/40"
            >
              {exported ? <Check size={14} /> : <Download size={14} />}
              <span>{exported ? 'CSV Exported!' : 'Export Lineups (CSV)'}</span>
            </button>
          </div>
        </div>

        {loading && <QuantLoadingSkeleton rows={3} />}
        {fetchError && <QuantErrorBanner message={fetchError} onRetry={loadSim} />}

        {/* Portfolio ROI Highlights Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 font-mono">
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1">Simulated Portfolio ROI</span>
            <span className="text-3xl font-black text-emerald-400">+35.1%</span>
            <span className="text-[11px] text-slate-500 block mt-1">Across 100,000 Field Iterations</span>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1">Top 1% Finish Probability</span>
            <span className="text-3xl font-black text-yellow-400">3.6%</span>
            <span className="text-[11px] text-slate-500 block mt-1">3.6x Better than Random Field Rate</span>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1">Duplication / Chop Risk</span>
            <span className="text-3xl font-black text-cyan-400">0.003%</span>
            <span className="text-[11px] text-slate-500 block mt-1">Virtually Impossible to Split 1st Prize</span>
          </div>
        </div>

        {/* Lineups Simulation Table */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 mb-8">
          <h2 className="text-xl font-extrabold text-white mb-4">
            Simulated Portfolio Lineups Ranked by 1st-Place Equity
          </h2>

          <div className="space-y-4">
            {lineups.map((l) => (
              <div key={l.id} className="p-5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-3">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div>
                    <span className="text-xs font-mono text-yellow-400 font-bold mr-2">
                      Lineup #{l.lineupIndex}
                    </span>
                    <span className="text-base font-bold text-white font-sans">{l.primaryStack}</span>
                  </div>

                  <div className="flex items-center gap-3 font-mono text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-950 text-emerald-400 font-bold border border-emerald-800/30">
                      ROI: {l.simulatedRoiPct > 0 ? `+${l.simulatedRoiPct}` : l.simulatedRoiPct}%
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-yellow-950 text-yellow-400 font-bold border border-yellow-800/30">
                      Equity: ${l.firstPlaceEquityUsd.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono text-slate-400 pt-2 border-t border-slate-800/60">
                  <div>Projected Pts: <strong className="text-white">{l.projectedPoints}</strong></div>
                  <div>Field Ownership: <strong className="text-slate-300">{l.cumulativeOwnershipPct}%</strong></div>
                  <div>Cash Rate (Top 20%): <strong className="text-emerald-400">{l.cashRatePct}%</strong></div>
                  <div>Top 1% Rate: <strong className="text-yellow-400">{l.topOnePercentFinishPct}%</strong></div>
                </div>

                <div className="text-xs font-mono text-slate-500 truncate">
                  Roster: <span className="text-slate-400">{l.rosterOverview}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <ComplianceDisclaimer />
      </main>
    </div>
  );
}
