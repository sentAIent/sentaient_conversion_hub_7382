'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import ComplianceDisclaimer from '@/components/ComplianceDisclaimer';
import { DollarSign, Scale, ArrowRight, ShieldCheck, CheckCircle2, AlertTriangle, TrendingUp, Sparkles, Percent } from 'lucide-react';
import { CashOutAnalysis } from '@/app/api/cashout-ev/route';

export default function CashOutEVPage() {
  const [scenarios, setScenarios] = useState<CashOutAnalysis[]>([]);
  const [loading, setLoading] = useState(true);

  // Interactive Live Calculator State
  const [customStake, setCustomStake] = useState<number>(50);
  const [customPayout, setCustomPayout] = useState<number>(350);
  const [customCashOut, setCustomCashOut] = useState<number>(180);
  const [customWinProb, setCustomWinProb] = useState<number>(65);

  useEffect(() => {
    fetch('/api/cashout-ev')
      .then(res => res.json())
      .then(d => {
        if (d.scenarios) setScenarios(d.scenarios);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  // Compute live custom EV
  const fairValue = (customPayout * customWinProb) / 100;
  const evDelta = customCashOut - fairValue;
  const houseCut = fairValue > 0 ? ((fairValue - customCashOut) / fairValue) * 100 : 0;
  const isSmashCashOut = evDelta > 0;

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono flex items-center gap-1">
              <Scale size={12} /> Real-Time Arbitrage Engine
            </span>
            <span className="text-xs text-slate-500 font-mono">In-Game Cash-Out EV Forecaster</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            In-Game Prop Cash-Out EV Calculator
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Sportsbooks intentionally shortchange users on in-game "Cash Out" buttons with a 15%–25% house cut. We compute the exact true mathematical win probability and fair expected value to tell you whether to smash the cash out or let it ride.
          </p>
        </div>

        {/* Interactive Custom Live Calculator */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950/30 to-slate-900 border border-indigo-500/30 rounded-2xl p-6 shadow-xl space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-indigo-500/20">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-indigo-400" />
              <h2 className="text-lg font-bold text-white">Interactive Live Bet Cash-Out Solver</h2>
            </div>
            <span className="text-xs font-mono text-indigo-300">Test Any Active Bet in Real-Time</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono text-xs">
            <div className="space-y-1.5">
              <label className="text-slate-400 uppercase font-bold text-[10px]">Your Original Stake ($):</label>
              <input 
                type="number"
                value={customStake}
                onChange={e => setCustomStake(parseFloat(e.target.value) || 0)}
                className="w-full bg-black/60 border border-slate-700 rounded-xl p-3 text-white font-bold text-base focus:border-indigo-500 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-400 uppercase font-bold text-[10px]">Total Potential Payout ($):</label>
              <input 
                type="number"
                value={customPayout}
                onChange={e => setCustomPayout(parseFloat(e.target.value) || 0)}
                className="w-full bg-black/60 border border-slate-700 rounded-xl p-3 text-white font-bold text-base focus:border-indigo-500 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-400 uppercase font-bold text-[10px]">Sportsbook Cash-Out Offer ($):</label>
              <input 
                type="number"
                value={customCashOut}
                onChange={e => setCustomCashOut(parseFloat(e.target.value) || 0)}
                className="w-full bg-black/60 border border-slate-700 rounded-xl p-3 text-emerald-400 font-bold text-base focus:border-emerald-500 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-400 uppercase font-bold text-[10px]">Model Win Probability (%): {customWinProb}%</label>
              <input 
                type="range"
                min="1"
                max="99"
                value={customWinProb}
                onChange={e => setCustomWinProb(parseFloat(e.target.value) || 50)}
                className="w-full accent-indigo-500 cursor-pointer mt-3"
              />
            </div>
          </div>

          {/* Results Summary Box */}
          <div className="p-4 rounded-xl bg-black/40 border border-white/5 grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs items-center">
            <div>
              <span className="text-slate-500">True Fair Value:</span>
              <div className="text-xl font-black text-white mt-0.5">${fairValue.toFixed(2)}</div>
            </div>

            <div>
              <span className="text-slate-500">Expected Value Delta:</span>
              <div className={`text-xl font-black mt-0.5 ${evDelta > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {evDelta > 0 ? `+$${evDelta.toFixed(2)}` : `-$${Math.abs(evDelta).toFixed(2)}`}
              </div>
            </div>

            <div className="text-right">
              <span className={`px-3 py-1.5 rounded-xl font-bold inline-flex items-center gap-1.5 text-xs ${
                isSmashCashOut 
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' 
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
              }`}>
                {isSmashCashOut ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                {isSmashCashOut ? 'SMASH CASH OUT (BOOK OVERPAYING)' : 'HOLD / LET IT RIDE (+EV)'}
              </span>
            </div>
          </div>
        </div>

        {/* Live Scenarios Grid */}
        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Connecting to Live Prop Pacing Models & Sportsbook Cash-Out Feeds...
          </div>
        ) : (
          <div className="space-y-6">
            <h3 className="text-sm font-mono uppercase font-bold text-slate-400">
              Active Sunday Live Wager Evaluations:
            </h3>

            {scenarios.map(scen => (
              <div 
                key={scen.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-indigo-500/40 rounded-2xl p-6 shadow-xl space-y-4 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 font-mono">
                  <div className="text-base font-bold text-white max-w-2xl leading-snug">
                    {scen.wagerTitle}
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${
                    scen.recommendedAction.includes('SMASH')
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                  }`}>
                    {scen.recommendedAction}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-black/40 rounded-xl border border-white/5 font-mono text-xs">
                  <div>
                    <span className="text-slate-500">Live Win Prob:</span>
                    <div className="text-base font-bold text-cyan-300 mt-0.5">{scen.liveWinProbabilityPct}%</div>
                  </div>
                  <div>
                    <span className="text-slate-500">Book Cash-Out:</span>
                    <div className="text-base font-bold text-emerald-400 mt-0.5">${scen.sportsbookCurrentCashOutOfferUsd}</div>
                  </div>
                  <div>
                    <span className="text-slate-500">True Fair Value:</span>
                    <div className="text-base font-bold text-white mt-0.5">${scen.trueFairValueUsd.toFixed(2)}</div>
                  </div>
                  <div>
                    <span className="text-slate-500">House Vig Penalty:</span>
                    <div className={`text-base font-bold mt-0.5 ${scen.houseVigCutPct > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {scen.houseVigCutPct > 0 ? `-${scen.houseVigCutPct}%` : 'Zero Vig'}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">
                  <strong className="text-indigo-400">Quantitative Rationale: </strong>
                  {scen.quantRationale}
                </p>
              </div>
            ))}
          </div>
        )}

        <ComplianceDisclaimer />
      </main>
    </div>
  );
}
