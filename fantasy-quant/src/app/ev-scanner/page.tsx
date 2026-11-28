'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import ComplianceDisclaimer from '@/components/ComplianceDisclaimer';
import { Target, TrendingUp, ArrowUpRight, ArrowDownRight, Percent, Filter, ShieldCheck, Sparkles, Scale } from 'lucide-react';
import { EVPropItem } from '@/app/api/ev-scanner/route';

export default function EVScannerPage() {
  const [props, setProps] = useState<EVPropItem[]>([]);
  const [totalScanned, setTotalScanned] = useState(240);
  const [loading, setLoading] = useState(true);
  const [filterPick, setFilterPick] = useState<'ALL' | 'OVER' | 'UNDER'>('ALL');

  useEffect(() => {
    fetch('/api/ev-scanner')
      .then(res => res.json())
      .then(res => {
        if (res.props) setProps(res.props);
        if (res.totalScannedMarkets) setTotalScanned(res.totalScannedMarkets);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = props.filter(p => {
    if (filterPick === 'ALL') return true;
    return p.recommendedPick === filterPick;
  });

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono flex items-center gap-1">
              <TrendingUp size={12} /> Real-Time Line Discrepancy Engine
            </span>
            <span className="text-xs text-slate-500 font-mono">
              {totalScanned} Markets Analyzed across Consensus Books
            </span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Vegas Drift & +EV Prop Scanner
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Identifies pricing lag where sportsbooks have not updated player prop totals to reflect shifts in scheme, target share, defensive blitz rates, or injuries. Calculates model edge and Kelly Criterion bankroll sizing.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex items-center justify-between flex-wrap gap-4 bg-slate-900/60 border border-slate-800/80 rounded-xl p-4">
          <div className="flex items-center gap-2">
            <Filter size={14} className="text-slate-400" />
            <span className="text-xs font-mono font-bold text-slate-400 uppercase">Filter Strategy:</span>
            <div className="flex gap-1.5 ml-2">
              {(['ALL', 'OVER', 'UNDER'] as const).map(type => (
                <button
                  key={type}
                  onClick={() => setFilterPick(type)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                    filterPick === type
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-black/40 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs font-mono text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
            {filtered.length} Discrepancies Identified
          </div>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Scanning 240+ Sportsbook Prop Lines against Quant Simulation Engine...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map(item => (
              <div
                key={item.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-6 shadow-xl space-y-4 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-white">{item.player}</span>
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                          {item.team}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-0.5">{item.market}</div>
                    </div>

                    <div className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1 ${
                      item.recommendedPick === 'OVER'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                    }`}>
                      {item.recommendedPick === 'OVER' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                      {item.recommendedPick}
                    </div>
                  </div>

                  {/* Lines Comparison */}
                  <div className="grid grid-cols-2 gap-3 p-3 bg-black/40 rounded-xl border border-white/5 font-mono text-xs">
                    <div>
                      <div className="text-slate-500">Book Line</div>
                      <div className="text-base font-bold text-slate-300 mt-0.5">{item.sportsbookLine}</div>
                    </div>
                    <div>
                      <div className="text-emerald-400 font-bold">Model Proj</div>
                      <div className="text-base font-black text-emerald-400 mt-0.5">{item.modelProjectedLine}</div>
                    </div>
                  </div>

                  {/* Quantitative Edge & Kelly */}
                  <div className="flex items-center justify-between text-xs font-mono pt-1">
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <Percent size={12} /> +{item.edgePct}% Model Edge
                    </span>
                    <span className="text-indigo-400 flex items-center gap-1">
                      <Scale size={12} /> Kelly: {item.kellyFraction}
                    </span>
                  </div>

                  {/* Vegas Drift Rationale */}
                  <div className="text-xs text-slate-400 font-mono leading-relaxed bg-slate-950/60 p-3 rounded-lg border border-slate-800/80">
                    <strong className="text-slate-300">Vegas Drift: </strong>
                    {item.vegasDriftNote}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono text-slate-500">
                  <span>Confidence:</span>
                  <span className="font-bold text-white">{item.confidenceScore} / 100</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Compliance Footer */}
        <ComplianceDisclaimer />
      </main>
    </div>
  );
}
