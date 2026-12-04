'use client';

import React, { useState, useEffect } from 'react';
import { Cpu, RefreshCw, Flame, DollarSign, TrendingUp, CheckCircle2 } from 'lucide-react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import { QuantLoadingSkeleton, QuantErrorBanner } from '@/components/common/QuantFetchState';

interface DraftPlayer {
  id: string;
  name: string;
  position: string;
  team: string;
  adp: number;
  projectedPoints: number;
  vorp: number;
  scarcityAdjustedVorp: number;
  auctionFairValue: number;
  inflationAdjustedMaxBid: number;
  probAvailableNextTurnPct: number;
}

interface PositionalRun {
  position: string;
  expectedTakenNextTurn: number;
  runRiskPct: number;
}

export default function DraftCopilotPage() {
  const [mode, setMode] = useState<'snake' | 'auction'>('snake');
  const [picksUntilTurn, setPicksUntilTurn] = useState(6);
  const [remainingBudget, setRemainingBudget] = useState(1640);
  const [draftedIds, setDraftedIds] = useState<string[]>([]);
  const [players, setPlayers] = useState<DraftPlayer[]>([]);
  const [runs, setRuns] = useState<PositionalRun[]>([]);
  const [inflationMult, setInflationMult] = useState(1.0);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadBoard = async (drafted: string[], picks: number, budget: number) => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await fetch(
        `/api/draft-copilot?drafted=${drafted.join(',')}&picksUntilTurn=${picks}&remainingBudget=${budget}`
      );
      if (!res.ok) throw new Error(`Draft copilot error (${res.status})`);
      const json = await res.json();
      setPlayers(json.availablePlayers || []);
      setRuns(json.positionalRunForecast || []);
      setInflationMult(json.inflationMultiplier || 1.0);
    } catch (err: any) {
      setFetchError(err.message || 'Unable to load draft copilot board.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBoard(draftedIds, picksUntilTurn, remainingBudget);
  }, [draftedIds, picksUntilTurn, remainingBudget]);

  const handleMarkDrafted = (id: string) => {
    setDraftedIds((prev) => [...prev, id]);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                MARKOV DRAFT ROOM COPILOT
              </span>
              <span className="text-xs text-slate-500 font-mono">Snake &amp; Auction VORP Engine</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Live Snake &amp; Auction Draft Room Copilot
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Real-time positional run Markov forecasting, scarcity-adjusted <QuantTooltip term="VORP" />, and dynamic auction dollar inflation.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 p-1.5 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('snake')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                mode === 'snake' ? 'bg-indigo-600 text-white' : 'text-slate-400'
              }`}
            >
              Snake Draft
            </button>
            <button
              type="button"
              onClick={() => setMode('auction')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                mode === 'auction' ? 'bg-indigo-600 text-white' : 'text-slate-400'
              }`}
            >
              Auction Draft
            </button>
            <button
              type="button"
              onClick={() => setDraftedIds([])}
              className="px-3 py-1.5 rounded-lg text-xs font-mono text-cyan-400 hover:bg-slate-800 flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" /> Reset
            </button>
          </div>
        </div>

        {/* Controls + Markov Run Forecast */}
        {loading && <QuantLoadingSkeleton rows={3} />}
        {fetchError && (
          <QuantErrorBanner message={fetchError} onRetry={() => loadBoard(draftedIds, picksUntilTurn, remainingBudget)} />
        )}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Draft Room State</h2>
            <div>
              <label className="text-xs text-slate-400 block mb-1">
                Picks Until Your Next Turn: <span className="text-cyan-400 font-mono font-bold">{picksUntilTurn}</span>
              </label>
              <input
                type="range"
                min={1}
                max={20}
                value={picksUntilTurn}
                onChange={(e) => setPicksUntilTurn(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">
                Remaining League Auction Pool: <span className="text-emerald-400 font-mono font-bold">${remainingBudget}</span>
              </label>
              <input
                type="range"
                min={200}
                max={2400}
                step={20}
                value={remainingBudget}
                onChange={(e) => setRemainingBudget(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono flex justify-between">
              <span className="text-slate-400">Inflation Multiplier:</span>
              <span className="text-amber-400 font-bold">{inflationMult.toFixed(2)}x</span>
            </div>
          </div>

          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-400" />
              Markov Positional Run Probability (Next {picksUntilTurn} Picks)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {runs.map((r) => (
                <div key={r.position} className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-black text-white text-lg">{r.position}</span>
                    <span className="text-xs font-mono text-amber-400 font-bold">{r.runRiskPct}% Risk</span>
                  </div>
                  <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-500" style={{ width: `${r.runRiskPct}%` }} />
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    Exp. Drafted: {r.expectedTakenNextTurn}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Draft Board */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-sans uppercase text-[11px]">
                <th className="py-3 px-4">Player</th>
                <th className="py-3 px-3">ADP</th>
                <th className="py-3 px-3">Proj Pts</th>
                <th className="py-3 px-3">Scarcity VORP</th>
                <th className="py-3 px-3">{mode === 'snake' ? 'Avail Next Turn' : 'Inflation Max Bid'}</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {players.map((p) => (
                <tr key={p.id} className="hover:bg-slate-800/30">
                  <td className="py-3 px-4 font-sans">
                    <div className="font-bold text-white text-sm">{p.name}</div>
                    <div className="text-slate-400 text-xs font-mono">{p.team} · {p.position}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-300">{p.adp}</td>
                  <td className="py-3 px-3 text-cyan-400 font-bold">{p.projectedPoints}</td>
                  <td className="py-3 px-3 text-emerald-400 font-bold">+{p.scarcityAdjustedVorp}</td>
                  <td className="py-3 px-3">
                    {mode === 'snake' ? (
                      <span className={`font-bold ${p.probAvailableNextTurnPct < 25 ? 'text-red-400' : 'text-emerald-400'}`}>
                        {p.probAvailableNextTurnPct}%
                      </span>
                    ) : (
                      <span className="text-amber-400 font-bold">${p.inflationAdjustedMaxBid} (Fair ${p.auctionFairValue})</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right font-sans">
                    <button
                      type="button"
                      onClick={() => handleMarkDrafted(p.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 text-white font-bold text-xs transition-colors"
                    >
                      Mark Taken
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
