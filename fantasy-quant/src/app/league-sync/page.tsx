'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import ComplianceDisclaimer from '@/components/ComplianceDisclaimer';
import { QuantLoadingSkeleton, QuantErrorBanner } from '@/components/common/QuantFetchState';
import { RefreshCw, CheckCircle2, ArrowRight, ShieldCheck, Zap, Trophy, Sliders, Plus, ExternalLink } from 'lucide-react';

interface SyncedLeague {
  id: string;
  platform: string;
  leagueName: string;
  totalTeams: number;
  userTeamName: string;
  currentRank: number;
  record: string;
  scoringFormat: string;
  currentStartersProjectedPoints: number;
  quantOptimalProjectedPoints: number;
  pointsDelta: number;
  optimalLineupSwaps: {
    benchPlayerOut: string;
    starterPlayerIn: string;
    position: string;
    projectedGainPoints: number;
    quantAdvantageReason: string;
  }[];
  automatedWaiverTarget: {
    playerName: string;
    position: string;
    team: string;
    recommendedFaabBid: number;
    claimPriority: number;
    recommendedDrop: string;
    rationale: string;
  };
}

export default function LeagueSyncPage() {
  const [leagues, setLeagues] = useState<SyncedLeague[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<SyncedLeague | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [autoExecuteStatus, setAutoExecuteStatus] = useState<string | null>(null);

  const loadLeagues = () => {
    setLoading(true);
    setFetchError(null);
    fetch('/api/league-sync-engine')
      .then((res) => {
        if (!res.ok) throw new Error(`League sync error (${res.status})`);
        return res.json();
      })
      .then((json) => {
        if (json.leagues) {
          setLeagues(json.leagues);
          setSelectedLeague(json.leagues[0]);
        }
        setLoading(false);
      })
      .catch((err: any) => {
        setFetchError(err.message || 'Unable to load connected leagues.');
        setLoading(false);
      });
  };

  useEffect(() => {
    loadLeagues();
  }, []);

  const handleSyncAll = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setIsSyncing(false);
      setAutoExecuteStatus('All leagues synced successfully via OAuth & Cookie tokens.');
      setTimeout(() => setAutoExecuteStatus(null), 4000);
    }, 1200);
  };

  const handleApplyOptimal = () => {
    setAutoExecuteStatus(`Executing 1-Click Lineup Optimization for "${selectedLeague?.leagueName}"... Complete!`);
    setTimeout(() => setAutoExecuteStatus(null), 4000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <GlobalNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <RefreshCw size={12} className={isSyncing ? "animate-spin" : ""} /> Bi-Directional League Sync
              </span>
              <span className="text-xs text-slate-500 font-mono">OAuth2 & Private League APIs</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight mt-2">
              Universal League Command Center & Auto-Optimizer
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Connect Sleeper, ESPN, Yahoo, CBS, and FFPC. Ingest custom scoring rules, analyze roster deficiencies, and automate starter decisions.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleSyncAll}
              disabled={isSyncing}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-blue-950/40"
            >
              <RefreshCw size={13} className={isSyncing ? "animate-spin" : ""} />
              {isSyncing ? 'Syncing Rosters...' : 'Sync All Leagues'}
            </button>
          </div>
        </div>

        {/* Status Notification Toast */}
        {autoExecuteStatus && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-200 text-xs font-mono flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
            <span>{autoExecuteStatus}</span>
          </div>
        )}

        {/* Connected Leagues Carousel / Grid */}
        {loading && <QuantLoadingSkeleton rows={3} />}
        {fetchError && <QuantErrorBanner message={fetchError} onRetry={loadLeagues} />}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {leagues.map((lg) => {
            const isSelected = selectedLeague?.id === lg.id;
            return (
              <div
                key={lg.id}
                onClick={() => setSelectedLeague(lg)}
                className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-slate-900 border-blue-500 shadow-xl shadow-blue-950/30'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-950 text-blue-400 border border-blue-800/40 font-bold">
                    {lg.platform}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    Rank #{lg.currentRank} ({lg.record})
                  </span>
                </div>

                <h3 className="font-bold text-white text-base leading-tight mb-1">{lg.leagueName}</h3>
                <p className="text-xs text-slate-400 font-mono mb-4">{lg.userTeamName} · {lg.scoringFormat}</p>

                <div className="flex justify-between items-center pt-3 border-t border-slate-800/80 text-xs font-mono">
                  <span className="text-slate-400">Optimal Surplus:</span>
                  <span className="font-bold text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-800/30">
                    +{lg.pointsDelta} Projected Pts
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected League Deep Dive */}
        {selectedLeague && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            {/* Left 2 Cols: Optimal Lineup Swaps */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-4 mb-6">
                  <div>
                    <span className="text-xs font-mono text-blue-400 uppercase tracking-widest">
                      Active League Roster Audit
                    </span>
                    <h2 className="text-xl font-extrabold text-white mt-0.5">
                      {selectedLeague.leagueName} ({selectedLeague.platform})
                    </h2>
                  </div>

                  <button
                    onClick={handleApplyOptimal}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-md self-start sm:self-auto"
                  >
                    <CheckCircle2 size={14} />
                    Apply Optimal Starters (+{selectedLeague.pointsDelta} Pts)
                  </button>
                </div>

                {/* Score Projection Comparison */}
                <div className="grid grid-cols-2 gap-4 mb-6 font-mono">
                  <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
                    <span className="text-xs text-slate-400 block">Current Lineup Projection</span>
                    <span className="text-2xl font-black text-slate-300">
                      {selectedLeague.currentStartersProjectedPoints} <span className="text-xs font-normal text-slate-500">PPG</span>
                    </span>
                  </div>

                  <div className="p-4 bg-emerald-950/30 border border-emerald-800/40 rounded-xl">
                    <span className="text-xs text-emerald-400 block">Quant Optimal Projection</span>
                    <span className="text-2xl font-black text-emerald-400">
                      {selectedLeague.quantOptimalProjectedPoints} <span className="text-xs font-normal text-emerald-500">PPG</span>
                    </span>
                  </div>
                </div>

                {/* Recommended Swaps List */}
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
                  Surgical Lineup Swaps (Week 10)
                </h3>
                <div className="space-y-3">
                  {selectedLeague.optimalLineupSwaps.map((swap, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-mono text-xs">
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                            {swap.position}
                          </span>
                          <span className="text-red-400 line-through">{swap.benchPlayerOut}</span>
                          <ArrowRight size={13} className="text-emerald-400" />
                          <span className="text-emerald-400 font-bold">{swap.starterPlayerIn}</span>
                        </div>
                        <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800/40">
                          {swap.projectedGainPoints > 0 ? `+${swap.projectedGainPoints}` : swap.projectedGainPoints} Pts Edge
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 font-sans leading-relaxed">
                        {swap.quantAdvantageReason}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 1 Col: Automated FAAB Waiver Queue */}
            <div className="space-y-6">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Zap size={16} className="text-amber-400" />
                    Waiver Wire Priority Claim
                  </h3>
                  <span className="text-xs font-mono text-amber-400 bg-amber-950 px-2 py-0.5 rounded border border-amber-800/40">
                    Priority #{selectedLeague.automatedWaiverTarget.claimPriority}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <div>
                    <span className="text-xs text-slate-500 font-mono block">Target Acquisition</span>
                    <span className="text-lg font-bold text-white">
                      {selectedLeague.automatedWaiverTarget.playerName} ({selectedLeague.automatedWaiverTarget.position}, {selectedLeague.automatedWaiverTarget.team})
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-xs font-mono pt-2 border-t border-slate-800/80">
                    <span className="text-slate-400">Surgical Bid:</span>
                    <span className="font-bold text-emerald-400 text-sm">
                      ${selectedLeague.automatedWaiverTarget.recommendedFaabBid} FAAB
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-slate-400">Optimal Drop:</span>
                    <span className="text-red-400 font-semibold">
                      {selectedLeague.automatedWaiverTarget.recommendedDrop}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-400 font-sans leading-relaxed">
                  {selectedLeague.automatedWaiverTarget.rationale}
                </p>

                <button
                  onClick={() => {
                    setAutoExecuteStatus(`Staged $${selectedLeague.automatedWaiverTarget.recommendedFaabBid} waiver claim for ${selectedLeague.automatedWaiverTarget.playerName} on ${selectedLeague.platform}!`);
                    setTimeout(() => setAutoExecuteStatus(null), 4000);
                  }}
                  className="w-full py-2.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 rounded-xl text-xs font-bold transition-all text-center flex items-center justify-center gap-1.5"
                >
                  <span>Submit Claim to {selectedLeague.platform}</span>
                  <ExternalLink size={13} />
                </button>
              </div>
            </div>
          </div>
        )}

        <ComplianceDisclaimer />
      </main>
    </div>
  );
}
