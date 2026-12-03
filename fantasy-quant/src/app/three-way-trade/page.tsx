'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import ComplianceDisclaimer from '@/components/ComplianceDisclaimer';
import { QuantLoadingSkeleton, QuantErrorBanner } from '@/components/common/QuantFetchState';
import { ArrowRight, Copy, Check, Sparkles, Scale, RefreshCw, MessageSquare } from 'lucide-react';

interface ThreeWayTradeScenario {
  id: string;
  title: string;
  teamA: {
    name: string;
    needs: string;
    sendsToTeamB: string;
    receivesFromTeamC: string;
    netPpgGain: number;
    rosterVerdict: string;
  };
  teamB: {
    name: string;
    needs: string;
    sendsToTeamC: string;
    receivesFromTeamA: string;
    netPpgGain: number;
    rosterVerdict: string;
  };
  teamC: {
    name: string;
    needs: string;
    sendsToTeamA: string;
    receivesFromTeamB: string;
    netPpgGain: number;
    rosterVerdict: string;
  };
  paretoOptimalityScore: number;
  leagueChatPitch: string;
}

export default function ThreeWayTradePage() {
  const [trades, setTrades] = useState<ThreeWayTradeScenario[]>([]);
  const [selectedTrade, setSelectedTrade] = useState<ThreeWayTradeScenario | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadTrades = () => {
    setLoading(true);
    setFetchError(null);
    fetch('/api/three-way-trade')
      .then((res) => {
        if (!res.ok) throw new Error(`Three-way trade error (${res.status})`);
        return res.json();
      })
      .then((json) => {
        if (json.tradeScenarios) {
          setTrades(json.tradeScenarios);
          setSelectedTrade(json.tradeScenarios[0]);
        }
        setLoading(false);
      })
      .catch((err: any) => {
        setFetchError(err.message || 'Unable to compute Pareto trade scenarios.');
        setLoading(false);
      });
  };

  useEffect(() => {
    loadTrades();
  }, []);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <GlobalNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-teal-500/10 text-teal-400 border border-teal-500/20 rounded-full text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Scale size={12} className="animate-pulse" /> 3-Way Pareto Arbitrage
              </span>
              <span className="text-xs text-slate-500 font-mono">Game-Theoretic Multi-Party Solver</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight mt-2">
              Circular 3-Way Trade Arbitrator & Win-Win Finder
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Break trade deadlocks. When two teams have mismatched needs, Team C provides the bridge where all 3 rosters gain positive net PPG.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl text-right font-mono text-xs">
            <span className="text-slate-400 block">Pareto Optimality</span>
            <span className="text-base font-bold text-teal-400">98 / 100 (Zero Deadweight Loss)</span>
          </div>
        </div>

        {/* Trade Scenarios Selector */}
        {loading && <QuantLoadingSkeleton rows={2} />}
        {fetchError && <QuantErrorBanner message={fetchError} onRetry={loadTrades} />}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {trades.map((t) => {
            const isSelected = selectedTrade?.id === t.id;
            return (
              <div
                key={t.id}
                onClick={() => setSelectedTrade(t)}
                className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-slate-900 border-teal-500 shadow-xl shadow-teal-950/30'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-mono text-teal-400 uppercase tracking-widest font-bold">
                    3-Way Geometry #{t.id}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    Pareto Score: {t.paretoOptimalityScore}/100
                  </span>
                </div>
                <h3 className="font-bold text-white text-base leading-tight mb-3">{t.title}</h3>
                <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                  <span className="text-emerald-400 font-bold">You: +{t.teamA.netPpgGain} PPG</span>
                  <span>·</span>
                  <span>Team B: +{t.teamB.netPpgGain} PPG</span>
                  <span>·</span>
                  <span>Team C: +{t.teamC.netPpgGain} PPG</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected 3-Way Deal Visualizer */}
        {selectedTrade && (
          <div className="space-y-8 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Team A Card */}
              <div className="p-6 rounded-2xl bg-slate-900/80 border border-teal-500/40 space-y-4 shadow-lg shadow-teal-950/20">
                <div className="flex justify-between items-start">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-teal-950 text-teal-400 border border-teal-800/40 font-bold">
                    {selectedTrade.teamA.name}
                  </span>
                  <span className="text-xs font-mono font-bold text-emerald-400">
                    +{selectedTrade.teamA.netPpgGain} PPG
                  </span>
                </div>
                <div className="text-xs font-mono space-y-2">
                  <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl">
                    <span className="text-slate-500 block text-[10px]">Sends to Team B:</span>
                    <span className="text-red-400 font-semibold">{selectedTrade.teamA.sendsToTeamB}</span>
                  </div>
                  <div className="p-3 bg-teal-950/30 border border-teal-800/40 rounded-xl">
                    <span className="text-teal-400 block text-[10px]">Receives from Team C:</span>
                    <span className="text-white font-bold">{selectedTrade.teamA.receivesFromTeamC}</span>
                  </div>
                </div>
                <p className="text-xs text-slate-400 font-sans leading-relaxed">
                  {selectedTrade.teamA.rosterVerdict}
                </p>
              </div>

              {/* Team B Card */}
              <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
                <div className="flex justify-between items-start">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                    {selectedTrade.teamB.name}
                  </span>
                  <span className="text-xs font-mono font-bold text-emerald-400">
                    +{selectedTrade.teamB.netPpgGain} PPG
                  </span>
                </div>
                <div className="text-xs font-mono space-y-2">
                  <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl">
                    <span className="text-slate-500 block text-[10px]">Sends to Team C:</span>
                    <span className="text-red-400 font-semibold">{selectedTrade.teamB.sendsToTeamC}</span>
                  </div>
                  <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl">
                    <span className="text-teal-400 block text-[10px]">Receives from Team A:</span>
                    <span className="text-white font-bold">{selectedTrade.teamB.receivesFromTeamA}</span>
                  </div>
                </div>
                <p className="text-xs text-slate-400 font-sans leading-relaxed">
                  {selectedTrade.teamB.rosterVerdict}
                </p>
              </div>

              {/* Team C Card */}
              <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
                <div className="flex justify-between items-start">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                    {selectedTrade.teamC.name}
                  </span>
                  <span className="text-xs font-mono font-bold text-emerald-400">
                    +{selectedTrade.teamC.netPpgGain} PPG
                  </span>
                </div>
                <div className="text-xs font-mono space-y-2">
                  <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl">
                    <span className="text-slate-500 block text-[10px]">Sends to Team A:</span>
                    <span className="text-red-400 font-semibold">{selectedTrade.teamC.sendsToTeamA}</span>
                  </div>
                  <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl">
                    <span className="text-teal-400 block text-[10px]">Receives from Team B:</span>
                    <span className="text-white font-bold">{selectedTrade.teamC.receivesFromTeamB}</span>
                  </div>
                </div>
                <p className="text-xs text-slate-400 font-sans leading-relaxed">
                  {selectedTrade.teamC.rosterVerdict}
                </p>
              </div>
            </div>

            {/* League Chat Ready Copy Box */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <MessageSquare size={16} className="text-teal-400" />
                  1-Click League Chat Pitch Generator
                </h3>
                <button
                  onClick={() => copyToClipboard(selectedTrade.leagueChatPitch)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-600/20 hover:bg-teal-600/30 text-teal-300 border border-teal-500/30 rounded-lg text-xs font-semibold transition-all"
                >
                  {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                  <span>{copied ? 'Copied to Clipboard!' : 'Copy Pitch'}</span>
                </button>
              </div>
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-300 leading-relaxed">
                "{selectedTrade.leagueChatPitch}"
              </div>
            </div>
          </div>
        )}

        <ComplianceDisclaimer />
      </main>
    </div>
  );
}
