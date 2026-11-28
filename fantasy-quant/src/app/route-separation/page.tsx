'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Eye, Zap, AlertTriangle, Filter, Sparkles, ArrowUpRight, ArrowDownRight, Compass } from 'lucide-react';
import { SeparationMetric } from '@/app/api/route-separation/route';

export default function RouteSeparationPage() {
  const [receivers, setReceivers] = useState<SeparationMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTag, setFilterTag] = useState<'ALL' | 'OPEN BUT IGNORED' | 'CONTESTED FRAUD'>('ALL');

  useEffect(() => {
    fetch('/api/route-separation')
      .then(res => res.json())
      .then(d => {
        if (d.receivers) setReceivers(d.receivers);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = receivers.filter(r => {
    if (filterTag === 'ALL') return true;
    return r.archetypeTag.includes(filterTag);
  });

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20 font-mono flex items-center gap-1">
              <Eye size={12} /> NextGen Tracking Geometry
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Separation Radar</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Route Geometry & Target Separation Index
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Measures exact defender cushion and separation at the catch point using spatial tracking coordinates. Spots wide receivers who are wide open but ignored by inaccurate QBs before their breakout, and flags regression-prone receivers surviving purely on low-probability contested catches.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex items-center justify-between flex-wrap gap-4 bg-slate-900/60 border border-slate-800/80 rounded-xl p-4">
          <div className="flex items-center gap-2">
            <Filter size={14} className="text-slate-400" />
            <span className="text-xs font-mono font-bold text-slate-400 uppercase">Filter Signal:</span>
            <div className="flex gap-1.5 ml-2">
              {(['ALL', 'OPEN BUT IGNORED', 'CONTESTED FRAUD'] as const).map(tag => (
                <button
                  key={tag}
                  onClick={() => setFilterTag(tag)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                    filterTag === tag
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'bg-black/40 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
          <div className="text-xs font-mono text-teal-400 font-bold bg-teal-500/10 border border-teal-500/20 px-3 py-1 rounded-full">
            {filtered.length} Pass Catchers Filtered
          </div>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Ingesting NextGen Coordinate Feeds & Calculating Separation Geometry...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map(item => (
              <div 
                key={item.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-teal-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Top Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-2xl font-black text-white">{item.playerName}</span>
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {item.position} - {item.team}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-0.5">
                        First-Read Target Share: {item.firstReadTargetSharePct}%
                      </div>
                    </div>

                    <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1 ${
                      item.archetypeTag.includes('OPEN BUT IGNORED')
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : item.archetypeTag.includes('CONTESTED FRAUD')
                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                        : 'bg-teal-500/10 text-teal-400 border border-teal-500/30'
                    }`}>
                      {item.archetypeTag.includes('OPEN BUT IGNORED') && <ArrowUpRight size={13} />}
                      {item.archetypeTag.includes('CONTESTED FRAUD') && <AlertTriangle size={13} />}
                      {item.archetypeTag}
                    </span>
                  </div>

                  {/* Separation Metric Display */}
                  <div className="p-4 bg-black/40 rounded-xl border border-white/5 space-y-3 font-mono text-xs">
                    <div className="flex justify-between items-center text-slate-400">
                      <span>Avg Separation at Catch Point:</span>
                      <span className="text-lg font-black text-teal-300">{item.avgSeparationAtCatchPointYds} Yards</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div 
                        className="h-full bg-teal-400"
                        style={{ width: `${Math.min(100, (item.avgSeparationAtCatchPointYds / 5) * 100)}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-slate-500 flex justify-between">
                      <span>League Avg: 2.85 Yds</span>
                      <span>Elite: &gt;3.50 Yds</span>
                    </div>
                  </div>

                  {/* Micro Splits */}
                  <div className="grid grid-cols-3 gap-2 text-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 font-mono text-xs">
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Press-Man Win %</div>
                      <div className="text-sm font-bold text-white mt-0.5">{item.routeWinRatePressManPct}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Open Ignored %</div>
                      <div className={`text-sm font-bold mt-0.5 ${item.openTargetRateIgnoredPct > 25 ? 'text-emerald-400' : 'text-slate-400'}`}>
                        {item.openTargetRateIgnoredPct}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Contested Catch %</div>
                      <div className={`text-sm font-bold mt-0.5 ${item.contestedCatchRatePct > 30 ? 'text-rose-400' : 'text-slate-400'}`}>
                        {item.contestedCatchRatePct}%
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 font-mono leading-relaxed bg-teal-950/10 border border-teal-500/20 p-3 rounded-lg">
                    <strong className="text-teal-400">Computer-Vision Insight: </strong>
                    {item.trackingInsight}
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
