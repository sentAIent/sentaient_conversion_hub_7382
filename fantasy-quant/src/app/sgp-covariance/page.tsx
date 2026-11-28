'use client';

import React, { useState, useEffect } from 'react';
import { Layers, CheckCircle2 } from 'lucide-react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { QuantTooltip } from '@/components/common/QuantTooltip';

interface PropNode {
  id: string;
  label: string;
  fairProb: number;
  retailAmerican: number;
}

export default function SgpCovariancePricerPage() {
  const [propsList, setPropsList] = useState<PropNode[]>([]);
  const [matrix, setMatrix] = useState<Record<string, Record<string, number>>>({});
  const [selected, setSelected] = useState<string[]>(['dak_pass', 'pickens_rec', 'opp_wr']);
  const [pricing, setPricing] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/sgp-covariance?legs=${selected.join(',')}`)
      .then((r) => r.json())
      .then((json) => {
        setPropsList(json.props || []);
        setMatrix(json.covarianceMatrix || {});
        setPricing(json.pricing || null);
      });
  }, [selected]);

  const toggleLeg = (id: string) => {
    setSelected((prev) =>
      prev.includes(id)
        ? prev.length > 2
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        <div className="border-b border-slate-800 pb-6">
          <span className="px-2 py-0.5 text-xs font-semibold rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
            PAIRWISE COVARIANCE MATRIX &amp; TRUE-ODDS SGP PRICER
          </span>
          <h1 className="text-3xl font-extrabold text-white tracking-tight mt-2">
            Player Prop Covariance Matrix &amp; Same-Game Parlay Pricer
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Select 2–5 same-game prop legs to price true <QuantTooltip term="Copula" /> joint fair odds against sportsbook SGP offers.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Leg Selector */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" /> Same-Game Prop Pool (DAL @ WAS)
            </h2>
            {propsList.map((p) => {
              const active = selected.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggleLeg(p.id)}
                  className={`w-full text-left p-3.5 rounded-xl border text-xs transition-all flex items-center justify-between ${
                    active
                      ? 'bg-cyan-950/40 border-cyan-400 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <span className="font-bold">{p.label}</span>
                  <span className="font-mono text-cyan-400">{Math.round(p.fairProb * 100)}%</span>
                </button>
              );
            })}
          </div>

          {/* True-Odds Pricer + N x N Matrix */}
          <div className="lg:col-span-2 space-y-6">
            {pricing && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] text-slate-400 uppercase font-sans">Naive Prob</div>
                  <div className="text-xl font-black text-slate-300 mt-1">{pricing.independentProbPct}%</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] text-slate-400 uppercase font-sans">True Copula Prob</div>
                  <div className="text-xl font-black text-cyan-400 mt-1">{pricing.trueJointProbPct}%</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] text-slate-400 uppercase font-sans">True Fair Odds</div>
                  <div className="text-xl font-black text-white mt-1">
                    {pricing.trueFairAmerican > 0 ? `+${pricing.trueFairAmerican}` : pricing.trueFairAmerican}
                  </div>
                </div>
                <div className="bg-slate-900 border border-emerald-500/40 rounded-xl p-4">
                  <div className="text-[10px] text-emerald-400 uppercase font-sans font-bold">SGP Edge (+EV)</div>
                  <div className={`text-xl font-black mt-1 ${pricing.expectedValuePct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {pricing.expectedValuePct >= 0 ? `+${pricing.expectedValuePct}%` : `${pricing.expectedValuePct}%`}
                  </div>
                </div>
              </div>
            )}

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 overflow-x-auto">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-3">
                5 × 5 Player Prop Correlation / Covariance Matrix (ρ)
              </h3>
              <table className="w-full text-xs font-mono text-center">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 px-2 text-left">Leg</th>
                    {propsList.map((p) => (
                      <th key={p.id} className="py-2 px-2">{p.id.replace('_', ' ')}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {propsList.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2 px-2 text-left font-bold text-slate-200">{row.id.replace('_', ' ')}</td>
                      {propsList.map((col) => {
                        const val = matrix[row.id]?.[col.id] ?? 0;
                        return (
                          <td
                            key={col.id}
                            className={`py-2 px-2 font-bold ${
                              val >= 0.5
                                ? 'text-emerald-400'
                                : val > 0
                                ? 'text-cyan-400'
                                : 'text-red-400'
                            }`}
                          >
                            {val.toFixed(2)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
