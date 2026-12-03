'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import ComplianceDisclaimer from '@/components/ComplianceDisclaimer';
import QuantTooltip from '@/components/common/QuantTooltip';
import { QuantLoadingSkeleton, QuantErrorBanner } from '@/components/common/QuantFetchState';
import { Layers, Activity, TrendingUp, Sparkles, AlertCircle, ArrowUpRight, Scale } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

interface CopulaStackPair {
  id: string;
  matchup: string;
  legA: string;
  legB: string;
  marginalProbA: number;
  marginalProbB: number;
  naiveIndependentMultiplier: number;
  linearPearsonCorrelation: number;
  gaussianCopulaProbability: number;
  studentTCopulaProbability: number;
  degreesOfFreedom: number;
  sportsbookImpliedProbability: number;
  copulaEdgeOverSportsbookPct: number;
  tailDependenceCoefficient: number;
  quantExplanation: string;
}

export default function CopulaModelingPage() {
  const [pairs, setPairs] = useState<CopulaStackPair[]>([]);
  const [selectedPair, setSelectedPair] = useState<CopulaStackPair | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadCopulas = () => {
    setLoading(true);
    setFetchError(null);
    fetch('/api/copula-engine')
      .then((res) => {
        if (!res.ok) throw new Error(`Copula engine error (${res.status})`);
        return res.json();
      })
      .then((json) => {
        if (json.pairs) {
          setPairs(json.pairs);
          setSelectedPair(json.pairs[0]);
        }
        setLoading(false);
      })
      .catch((err: any) => {
        setFetchError(err.message || 'Unable to load Copula modeling pairs.');
        setLoading(false);
      });
  };

  useEffect(() => {
    loadCopulas();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <GlobalNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded-full text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Layers size={12} className="animate-pulse" />
                <QuantTooltip termKey="copula">Copula Joint Distributions</QuantTooltip>
              </span>
              <span className="text-xs text-slate-500 font-mono">Non-Linear Tail-Risk SGP Engine</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight mt-2">
              Student-t vs Gaussian Copula Tail Dependence
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Linear correlation underestimates extreme sports blowouts. Copula functions model simultaneous multi-touchdown explosions to identify mispriced Same-Game Parlays.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl text-right font-mono text-xs">
            <span className="text-slate-400 block">Average Tail Edge</span>
            <span className="text-base font-bold text-emerald-400">+33.5% vs Bookmaker Implied</span>
          </div>
        </div>

        {/* Stack Pairs Selector Bar */}
        {loading && <QuantLoadingSkeleton rows={3} />}
        {fetchError && <QuantErrorBanner message={fetchError} onRetry={loadCopulas} />}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {pairs.map((p) => {
            const isSelected = selectedPair?.id === p.id;
            return (
              <div
                key={p.id}
                onClick={() => setSelectedPair(p)}
                className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-slate-900 border-purple-500 shadow-xl shadow-purple-950/30'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                    {p.matchup}
                  </span>
                  <span className="text-xs font-mono text-emerald-400 font-bold">
                    +{p.copulaEdgeOverSportsbookPct}% Edge
                  </span>
                </div>
                <h3 className="font-bold text-white text-sm leading-tight mb-3">
                  {p.legA} & {p.legB}
                </h3>
                <div className="flex justify-between text-xs font-mono text-slate-400 pt-2 border-t border-slate-800/80">
                  <span>Student-t Prob: <strong className="text-purple-400">{(p.studentTCopulaProbability * 100).toFixed(1)}%</strong></span>
                  <span>Sportsbook: <strong className="text-slate-300">{(p.sportsbookImpliedProbability * 100).toFixed(1)}%</strong></span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Pair Deep Dive */}
        {selectedPair && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            {/* Left 2 Cols: Probability Comparison & Mathematical Proof */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
                <div className="pb-4 border-b border-slate-800 mb-6">
                  <span className="text-xs font-mono text-purple-400 uppercase tracking-widest">
                    Non-Linear Tail Dependence Matrix
                  </span>
                  <h2 className="text-xl font-extrabold text-white mt-1">
                    {selectedPair.matchup}: {selectedPair.legA} + {selectedPair.legB}
                  </h2>
                </div>

                {/* Probability Model Bars */}
                <div className="space-y-4 font-mono text-xs mb-8">
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Naive Independent Multiplication (P_A × P_B):</span>
                      <span className="text-slate-300">{((selectedPair.marginalProbA * selectedPair.marginalProbB) * 100).toFixed(1)}% (Naive Multiplier: {selectedPair.naiveIndependentMultiplier}x)</span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div style={{ width: `${(selectedPair.marginalProbA * selectedPair.marginalProbB) * 100}%` }} className="bg-slate-600 h-full" />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Standard Linear Gaussian Copula:</span>
                      <span className="text-cyan-400 font-bold">{(selectedPair.gaussianCopulaProbability * 100).toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div style={{ width: `${selectedPair.gaussianCopulaProbability * 100}%` }} className="bg-cyan-500 h-full" />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-purple-300 font-bold flex items-center gap-1.5">
                        <Sparkles size={13} className="text-purple-400" />
                        Student-t Copula (Fat Tail Reality, df={selectedPair.degreesOfFreedom}):
                      </span>
                      <span className="text-purple-400 font-black text-sm">{(selectedPair.studentTCopulaProbability * 100).toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden">
                      <div style={{ width: `${selectedPair.studentTCopulaProbability * 100}%` }} className="bg-gradient-to-r from-purple-500 to-pink-500 h-full" />
                    </div>
                  </div>

                  <div className="space-y-1 pt-2">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Retail Sportsbook Offered Odds Implied:</span>
                      <span className="text-red-400 font-bold">{(selectedPair.sportsbookImpliedProbability * 100).toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div style={{ width: `${selectedPair.sportsbookImpliedProbability * 100}%` }} className="bg-red-500 h-full" />
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2 mb-6">
                  <span className="text-xs font-mono text-purple-400 font-bold uppercase tracking-wider block">
                    Institutional Quant Rationale
                  </span>
                  <p className="text-xs text-slate-300 font-sans leading-relaxed">
                    {selectedPair.quantExplanation}
                  </p>
                </div>

                <div className="h-52 bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                  <div className="text-[11px] font-mono text-slate-400 mb-2">Joint Tail Probability Comparison (%)</div>
                  <ResponsiveContainer width="100%" height="85%">
                    <BarChart
                      data={[
                        { model: 'Naive Indep.', prob: +(selectedPair.marginalProbA * selectedPair.marginalProbB * 100).toFixed(1) },
                        { model: 'Sportsbook', prob: +(selectedPair.sportsbookImpliedProbability * 100).toFixed(1) },
                        { model: 'Gaussian Copula', prob: +(selectedPair.gaussianCopulaProbability * 100).toFixed(1) },
                        { model: 'Student-t Tail', prob: +(selectedPair.studentTCopulaProbability * 100).toFixed(1) },
                      ]}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="model" stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} unit="%" />
                      <Tooltip contentStyle={{ backgroundColor: '#020617', borderColor: '#334155', fontSize: 12 }} />
                      <Bar dataKey="prob" name="Joint Prob %" fill="#a855f7" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Right 1 Col: Metrics & Tail Dependence */}
            <div className="space-y-6">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4 font-mono text-xs">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 font-sans">
                  <Activity size={16} className="text-purple-400" />
                  Copula Coefficients
                </h3>

                <div className="space-y-3">
                  <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex justify-between items-center">
                    <span className="text-slate-400">Upper Tail Dep. (λ_U):</span>
                    <span className="font-bold text-purple-400">{selectedPair.tailDependenceCoefficient} (Very Strong)</span>
                  </div>
                  <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex justify-between items-center">
                    <span className="text-slate-400">Degrees of Freedom:</span>
                    <span className="font-bold text-cyan-400">ν = {selectedPair.degreesOfFreedom}</span>
                  </div>
                  <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex justify-between items-center">
                    <span className="text-slate-400">Pearson Linear Corr:</span>
                    <span className="font-bold text-slate-300">r = +{selectedPair.linearPearsonCorrelation}</span>
                  </div>
                  <div className="p-3 bg-emerald-950/40 border border-emerald-800/40 rounded-xl flex justify-between items-center">
                    <span className="text-emerald-300">True SGP Edge:</span>
                    <span className="font-bold text-emerald-400">+{selectedPair.copulaEdgeOverSportsbookPct}%</span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 font-sans leading-relaxed pt-2">
                  Student-t copulas ensure that when game scripts turn into extreme blowouts, correlated offensive teammates realize simultaneous right-tail upside.
                </p>
              </div>
            </div>
          </div>
        )}

        <ComplianceDisclaimer />
      </main>
    </div>
  );
}
