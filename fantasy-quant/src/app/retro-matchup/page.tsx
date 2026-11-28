'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { History, Sparkles, Swords, Trophy, Share2, Play, RefreshCw, CheckCircle2 } from 'lucide-react';
import { HistoricRetroOpponent } from '@/app/api/retro-matchup/route';

export default function RetroMatchupPage() {
  const [opponents, setOpponents] = useState<HistoricRetroOpponent[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [simulatedBattleResult, setSimulatedBattleResult] = useState<{
    simulated: boolean;
    userFinalScore: number;
    historicFinalScore: number;
    userWon: boolean;
  } | null>(null);

  useEffect(() => {
    fetch('/api/retro-matchup')
      .then(res => res.json())
      .then(d => {
        if (d.opponents) setOpponents(d.opponents);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const activeOpponent = opponents[selectedIndex] || opponents[0];

  const runSimulation = () => {
    if (!activeOpponent) return;
    const userRandomVariance = (Math.random() * 30 - 15);
    const historicRandomVariance = (Math.random() * 30 - 15);
    const userFinal = parseFloat((activeOpponent.userMatchupOdds.projectedUserScore + userRandomVariance).toFixed(1));
    const historicFinal = parseFloat((activeOpponent.userMatchupOdds.projectedHistoricScore + historicRandomVariance).toFixed(1));

    setSimulatedBattleResult({
      simulated: true,
      userFinalScore: userFinal,
      historicFinalScore: historicFinal,
      userWon: userFinal > historicFinal
    });
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono flex items-center gap-1">
              <History size={12} /> Cross-Era Time Machine
            </span>
            <span className="text-xs text-slate-500 font-mono">PPR Normalized Simulation</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Interactive "Historic What-If" Retro Matchup Simulator
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Could your 2026 fantasy squad defeat the greatest juggernauts in NFL history? We normalize historical scoring into modern PPR rules and run head-to-head Monte Carlo simulations against legendary rosters like the 2007 undefeated Patriots and 2019 peak Christian McCaffrey.
          </p>
        </div>

        {/* Historic Opponent Selector */}
        {opponents.length > 0 && (
          <div className="flex items-center gap-3 overflow-x-auto pb-2">
            {opponents.map((opp, idx) => (
              <button
                key={opp.id}
                onClick={() => {
                  setSelectedIndex(idx);
                  setSimulatedBattleResult(null);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all shrink-0 flex items-center gap-2 ${
                  selectedIndex === idx
                    ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Swords size={14} />
                <span>{opp.opponentTitle}</span>
              </button>
            ))}
          </div>
        )}

        {loading || !activeOpponent ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Loading Historical All-Time Rosters & Normalizing Scoring Eras...
          </div>
        ) : (
          <div className="space-y-6">
            {/* Matchup Comparison Hero Card */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800 font-mono">
                <div>
                  <span className="text-xs text-amber-400 uppercase font-bold">Historic Challenge</span>
                  <h2 className="text-2xl font-black text-white">{activeOpponent.opponentTitle}</h2>
                  <div className="text-xs text-slate-400 mt-0.5">Headliner: {activeOpponent.historicHeadliner}</div>
                </div>

                <button
                  onClick={runSimulation}
                  className="px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black rounded-xl text-xs font-mono font-black transition-all shadow-lg shadow-amber-500/20 flex items-center gap-2 shrink-0"
                >
                  <Play size={14} />
                  <span>Simulate Head-to-Head Battle</span>
                </button>
              </div>

              {/* Simulation Result Overlay if triggered */}
              {simulatedBattleResult && (
                <div className={`p-5 rounded-2xl border font-mono text-center space-y-2 animate-in fade-in duration-300 ${
                  simulatedBattleResult.userWon
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                }`}>
                  <div className="text-xs uppercase font-bold tracking-widest">
                    {simulatedBattleResult.userWon ? '🏆 UPSET VICTORY! YOUR 2026 SQUAD WINS!' : '⚔️ HISTORIC LEGENDS HOLD OFF YOUR 2026 SQUAD'}
                  </div>
                  <div className="text-3xl font-black text-white">
                    Your Squad: {simulatedBattleResult.userFinalScore} pts  —  {activeOpponent.opponentTitle.split(' ')[0]}: {simulatedBattleResult.historicFinalScore} pts
                  </div>
                  <p className="text-xs text-slate-300 max-w-xl mx-auto pt-1">
                    {simulatedBattleResult.userWon 
                      ? 'Your modern running back efficiency and high-volume target tree edged out the historic squad in a high-scoring shootout.'
                      : 'The historic legends deep touchdowns and all-time MVP performance proved too formidable.'}
                  </p>
                </div>
              )}

              {/* Baseline Projected Odds Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs text-center">
                <div className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-1">
                  <span className="text-slate-500 uppercase text-[10px]">Your 2026 Proj Score:</span>
                  <div className="text-xl font-black text-cyan-300 mt-0.5">{activeOpponent.userMatchupOdds.projectedUserScore} Pts</div>
                </div>

                <div className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-1">
                  <span className="text-slate-500 uppercase text-[10px]">Your Win Probability:</span>
                  <div className="text-2xl font-black text-amber-400 mt-0.5">{activeOpponent.userMatchupOdds.userWinProbabilityPct}%</div>
                </div>

                <div className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-1">
                  <span className="text-slate-500 uppercase text-[10px]">Historic Team Normalized Proj:</span>
                  <div className="text-xl font-black text-white mt-0.5">{activeOpponent.userMatchupOdds.projectedHistoricScore} Pts</div>
                </div>
              </div>

              <div className="p-3.5 bg-amber-950/20 border border-amber-500/20 rounded-xl font-mono text-xs text-slate-300">
                <strong className="text-amber-400">Matchup Tactical Blueprint: </strong>
                {activeOpponent.userMatchupOdds.keyMatchupAdvantage}
              </div>
            </div>

            {/* Historic Opponent Roster Grid */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
                <Trophy size={18} className="text-amber-400" />
                <h3 className="text-lg font-bold text-white">{activeOpponent.opponentTitle} Normalized Roster</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 font-mono text-xs">
                {activeOpponent.roster.map((player, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-black/40 border border-white/5 space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-bold uppercase text-[10px]">{player.slot}:</span>
                      <span className="text-amber-400 font-bold">{player.normalizedHistoricPpg} PPG</span>
                    </div>
                    <div className="text-white font-bold text-sm">{player.player}</div>
                    <div className="text-slate-400 text-[10px] pt-1">{player.eraContext}</div>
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
