'use client';

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Flame, 
  TrendingUp, 
  CheckCircle2, 
  Copy, 
  ArrowRight, 
  ShieldCheck, 
  DollarSign, 
  Layers, 
  RefreshCw 
} from 'lucide-react';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import GlobalNavbar from '@/components/GlobalNavbar';

interface PickemLeg {
  id: string;
  player: string;
  team: string;
  opponent: string;
  statCategory: string;
  targetLine: number;
  pickType: 'HIGHER' | 'LOWER';
  trueProbability: number;
  correlatedPartnerId?: string;
  correlationBoostPct?: number;
}

interface PickemSlip {
  slipId: string;
  platform: 'underdog' | 'prizepicks' | 'sleeper';
  slipType: 'power' | 'flex';
  legsCount: number;
  payoutMultiplier: number;
  unadjustedWinProb: number;
  correlatedWinProb: number;
  expectedValuePct: number;
  kellyFractionPct: number;
  legs: PickemLeg[];
}

export default function PickemOptimizerPage() {
  const [platform, setPlatform] = useState<'underdog' | 'prizepicks' | 'sleeper'>('underdog');
  const [legsCount, setLegsCount] = useState<number>(3);
  const [slip, setSlip] = useState<PickemSlip | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  const fetchSlip = async (plat: string, legs: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/pickem-optimizer?platform=${plat}&legs=${legs}`);
      if (res.ok) {
        const json = await res.json();
        setSlip(json.slip);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSlip(platform, legsCount);
  }, [platform, legsCount]);

  const handleCopySlip = () => {
    if (!slip) return;
    const text = slip.legs
      .map(l => `${l.player} (${l.team}) - ${l.pickType} ${l.targetLine} ${l.statCategory}`)
      .join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                PROPRIETARY COPULA MULTIPLIER
              </span>
              <span className="text-xs text-slate-500 font-mono">Underdog · PrizePicks · Sleeper</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              Pick&apos;em Higher/Lower Slip Optimizer
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Exploit non-linear correlation synergies in 2-pick to 6-pick power and flex slips where sportsbooks pay fixed multipliers on positively correlated legs.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-emerald-400 font-mono bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
              Positive EV Engine Active
            </span>
          </div>
        </div>

        {/* Platform & Leg Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
          {/* Platform Toggle */}
          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
              Select Pick&apos;em Platform
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setPlatform('underdog')}
                className={`py-2.5 px-3 rounded-xl font-bold text-xs border transition-all ${
                  platform === 'underdog'
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                }`}
              >
                Underdog Fantasy
              </button>
              <button
                type="button"
                onClick={() => setPlatform('prizepicks')}
                className={`py-2.5 px-3 rounded-xl font-bold text-xs border transition-all ${
                  platform === 'prizepicks'
                    ? 'bg-purple-600 text-white border-purple-400 shadow-md'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                }`}
              >
                PrizePicks
              </button>
              <button
                type="button"
                onClick={() => setPlatform('sleeper')}
                className={`py-2.5 px-3 rounded-xl font-bold text-xs border transition-all ${
                  platform === 'sleeper'
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                }`}
              >
                Sleeper Picks
              </button>
            </div>
          </div>

          {/* Leg Size Selector */}
          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
              Number of Legs (Slip Multiplier)
            </label>
            <div className="grid grid-cols-5 gap-2">
              {[2, 3, 4, 5, 6].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setLegsCount(count)}
                  className={`py-2.5 px-2 rounded-xl font-bold text-xs border transition-all ${
                    legsCount === count
                      ? 'bg-slate-800 text-white border-slate-600 shadow'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {count}-Pick
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Slip Display Card */}
        {slip && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 lg:p-8 shadow-2xl relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-xs font-black uppercase font-mono">
                    {slip.payoutMultiplier}x Payout Multiplier
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    {slip.slipType.toUpperCase()} PLAY
                  </span>
                </div>
                <h2 className="text-2xl font-black text-white capitalize">
                  Optimal {slip.platform} {slip.legsCount}-Pick Slip
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopySlip}
                  className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all border border-slate-700 active:scale-95"
                >
                  {copied ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      Slip Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Slip
                    </>
                  )}
                </button>

                <div className="bg-slate-950 border border-slate-800 px-4 py-2 rounded-xl font-mono text-right">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Expected Value</div>
                  <div className="text-lg font-black text-emerald-400">
                    +{slip.expectedValuePct.toFixed(1)}% EV
                  </div>
                </div>
              </div>
            </div>

            {/* Legs List */}
            <div className="mt-6 space-y-3">
              {slip.legs.map((leg, index) => (
                <div
                  key={leg.id}
                  className="p-4 bg-slate-950/80 border border-slate-800/80 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-slate-700 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-slate-800 text-slate-300 font-mono text-xs flex items-center justify-center font-bold">
                      {index + 1}
                    </span>
                    <div>
                      <div className="font-extrabold text-white text-base flex items-center gap-2">
                        {leg.player}
                        <span className="text-xs font-normal text-slate-400 font-mono">
                          {leg.team} vs {leg.opponent}
                        </span>
                        {leg.correlationBoostPct && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-sans font-bold flex items-center gap-1">
                            <Layers className="w-3 h-3" />
                            +{leg.correlationBoostPct}% Copula Stack
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 capitalize">
                        Stat: <span className="font-mono text-slate-200">{leg.statCategory.replace('_', ' ')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-xs text-slate-400">Model Win Prob</div>
                      <div className="text-sm font-bold text-cyan-400 font-mono">
                        {(leg.trueProbability * 100).toFixed(1)}%
                      </div>
                    </div>

                    <div className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 font-mono font-black text-sm flex items-center gap-1.5">
                      <span>{leg.pickType}</span>
                      <span className="text-white">{leg.targetLine}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Math Breakdown Footer */}
            <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
              <div className="p-3 bg-slate-950/50 rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Correlated Win Prob</span>
                <span className="text-sm font-bold text-white">{(slip.correlatedWinProb * 100).toFixed(2)}%</span>
                <span className="text-slate-500 block text-[10px] mt-0.5">vs {(slip.unadjustedWinProb * 100).toFixed(2)}% naive</span>
              </div>

              <div className="p-3 bg-slate-950/50 rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Suggested Kelly Stake</span>
                <span className="text-sm font-bold text-emerald-400">{slip.kellyFractionPct}% Bankroll</span>
                <span className="text-slate-500 block text-[10px] mt-0.5">Quarter-Kelly (c = 0.25)</span>
              </div>

              <div className="p-3 bg-slate-950/50 rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Correlation Engine</span>
                <span className="text-sm font-bold text-cyan-400">Student-t Fat-Tail (ν = 4)</span>
                <span className="text-slate-500 block text-[10px] mt-0.5">Joint Upper Tail Dependent</span>
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
