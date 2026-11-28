'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Shield, Zap, AlertTriangle, ArrowRight, Gauge, CheckCircle2, TrendingDown, Layers } from 'lucide-react';
import { TrenchMatchup } from '@/app/api/trench-warfare/route';

export default function TrenchWarfarePage() {
  const [matchups, setMatchups] = useState<TrenchMatchup[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'ELITE' | 'SEVERE MISMATCH'>('ALL');

  useEffect(() => {
    fetch('/api/trench-warfare')
      .then(res => res.json())
      .then(d => {
        if (d.matchups) setMatchups(d.matchups);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = matchups.filter(m => {
    if (filter === 'ALL') return true;
    return m.runBlockingGrade === filter;
  });

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header Banner */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono flex items-center gap-1">
              <Shield size={12} /> OL/DL Trench Alpha
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Pass/Run Blocking Micro-Splits</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Trench Warfare & Pressure Mismatch Matrix
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Individual tackle vs edge rusher win rates, interior run push (Adjusted Line Yards), and quick-pressure rates (&lt;2.5s). Predicts quarterback collapse under heat and game scripts where checkdown tight ends and running backs feast.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center justify-between flex-wrap gap-4 bg-slate-900/60 border border-slate-800/80 rounded-xl p-4">
          <div className="flex items-center gap-2">
            <Layers size={14} className="text-slate-400" />
            <span className="text-xs font-mono font-bold text-slate-400 uppercase">Filter Trench Grade:</span>
            <div className="flex gap-1.5 ml-2">
              {(['ALL', 'ELITE', 'SEVERE MISMATCH'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                    filter === f
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'bg-black/40 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div className="text-xs font-mono text-amber-400 font-bold bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full">
            {filtered.length} Trench Battles Monitored
          </div>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Computing Pass-Rush Win Rates & Adjusted Line Yards...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map(item => (
              <div 
                key={item.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xl font-black text-white">{item.matchup}</span>
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          Offense: {item.teamOffense}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-0.5">
                        QB: {item.qbName} | Backfield: {item.rbName}
                      </div>
                    </div>

                    <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold ${
                      item.runBlockingGrade === 'ELITE'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : item.runBlockingGrade === 'FAVORABLE'
                        ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                    }`}>
                      {item.runBlockingGrade}
                    </span>
                  </div>

                  {/* Pass Protection vs Pressure Metrics */}
                  <div className="p-4 bg-black/40 rounded-xl border border-white/5 space-y-3 font-mono text-xs">
                    <div className="flex justify-between items-center text-slate-400">
                      <span>Pass-Block Win Rate (PBWR)</span>
                      <span className="text-white font-bold">{item.passBlockWinRate}%</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div 
                        className="h-full bg-amber-400"
                        style={{ width: `${item.passBlockWinRate}%` }}
                      />
                    </div>

                    <div className="flex justify-between items-center text-slate-400">
                      <span>Quick-Pressure Rate (&lt;2.5s)</span>
                      <span className={`font-bold ${item.quickPressureRate > 30 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {item.quickPressureRate}%
                      </span>
                    </div>

                    <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-slate-500">EPA Under Heat:</span>
                        <div className="text-rose-400 font-bold">{item.qbPressureImpact.epaDropUnderPressure} / play</div>
                      </div>
                      <div>
                        <span className="text-slate-500">Checkdown Spike:</span>
                        <div className="text-emerald-400 font-bold">+{item.qbPressureImpact.checkdownTargetSpikePct}%</div>
                      </div>
                    </div>
                  </div>

                  {/* Run Push / Line Yards */}
                  <div className="grid grid-cols-3 gap-2 text-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 font-mono text-xs">
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Adj Line Yds</div>
                      <div className="text-sm font-bold text-amber-300 mt-0.5">{item.adjustedLineYards}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">YBC Avg</div>
                      <div className="text-sm font-bold text-white mt-0.5">{item.yardsBeforeContact} yds</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Stuffed %</div>
                      <div className="text-sm font-bold text-rose-400 mt-0.5">{item.stuffedRunRate}%</div>
                    </div>
                  </div>

                  {/* Beneficiary & Tactical Callout */}
                  <div className="p-3 bg-amber-950/20 border border-amber-500/20 rounded-xl space-y-1 text-xs">
                    <div className="font-mono text-amber-400 font-bold flex items-center gap-1.5">
                      <Zap size={13} /> Beneficiary Target:
                    </div>
                    <div className="text-slate-300 font-mono">{item.qbPressureImpact.beneficiaryPlayer}</div>
                  </div>

                  <p className="text-xs text-slate-400 font-mono leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">
                    <strong className="text-slate-300">Quant Verdict: </strong>
                    {item.tacticalVerdict}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
