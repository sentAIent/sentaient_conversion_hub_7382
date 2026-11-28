'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Shield, Target, ArrowRight, Zap, Filter, ArrowUpRight, ArrowDownRight, Layers } from 'lucide-react';
import { DefenseFunnel } from '@/app/api/funnel-defense/route';

export default function FunnelDefensePage() {
  const [funnels, setFunnels] = useState<DefenseFunnel[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'ALL' | 'PASS FUNNEL' | 'RUN FUNNEL'>('ALL');

  useEffect(() => {
    fetch('/api/funnel-defense')
      .then(res => res.json())
      .then(d => {
        if (d.funnels) setFunnels(d.funnels);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = funnels.filter(f => {
    if (filterType === 'ALL') return true;
    if (filterType === 'PASS FUNNEL') return f.funnelType.includes('PASS');
    if (filterType === 'RUN FUNNEL') return f.funnelType.includes('RUN');
    return true;
  });

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono flex items-center gap-1">
              <Shield size={12} /> Defensive Scheme Vulnerabilities
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Archetype Funnel Radar</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Funnel Defense & Archetype Exploit Matrix
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Generic "points allowed vs WRs" stats are misleading. We deconstruct NFL defenses by structural weaknesses—identifying true pass funnels (elite run walls that force 40+ passes) and pinpointing which exact receiver archetype (Boundary X, Slot, Deep Burner, or Satellite RB) will smash.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex items-center justify-between flex-wrap gap-4 bg-slate-900/60 border border-slate-800/80 rounded-xl p-4">
          <div className="flex items-center gap-2">
            <Layers size={14} className="text-slate-400" />
            <span className="text-xs font-mono font-bold text-slate-400 uppercase">Funnel Tendency:</span>
            <div className="flex gap-1.5 ml-2">
              {(['ALL', 'PASS FUNNEL', 'RUN FUNNEL'] as const).map(type => (
                <button
                  key={type}
                  onClick={() => setFilterType(type)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                    filterType === type
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-black/40 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
          <div className="text-xs font-mono text-blue-400 font-bold bg-blue-500/10 border border-blue-500/20 px-3 py-1 rounded-full">
            {filtered.length} Funnel Matchups Identified
          </div>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Calculating Defensive EPA Splits & Archetype Target Distributions...
          </div>
        ) : (
          <div className="space-y-6">
            {filtered.map(funnel => (
              <div 
                key={funnel.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-blue-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-white">{funnel.defenseTeam} Defense</span>
                      <span className="text-xs font-mono text-slate-400">vs {funnel.opponentTeam} Offense</span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        DC: {funnel.defensiveCoordinator}
                      </span>
                    </div>
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-mono font-bold ${
                    funnel.funnelType.includes('PASS')
                      ? 'bg-blue-500/10 text-blue-300 border border-blue-500/30'
                      : 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                  }`}>
                    {funnel.funnelType} ({funnel.funnelRatioScore}/100)
                  </span>
                </div>

                {/* EPA Split Metrics */}
                <div className="grid grid-cols-2 gap-3 p-3.5 bg-black/40 rounded-xl border border-white/5 font-mono text-xs">
                  <div>
                    <span className="text-slate-500">Run Defense EPA/play:</span>
                    <div className={`text-base font-bold mt-0.5 ${funnel.runDefenseEPA < 0 ? 'text-emerald-400' : 'text-slate-300'}`}>
                      {funnel.runDefenseEPA > 0 ? `+${funnel.runDefenseEPA}` : funnel.runDefenseEPA} {funnel.runDefenseEPA < -0.10 && '(Brick Wall)'}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Pass Defense EPA/play:</span>
                    <div className={`text-base font-bold mt-0.5 ${funnel.passDefenseEPA > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {funnel.passDefenseEPA > 0 ? `+${funnel.passDefenseEPA}` : funnel.passDefenseEPA} {funnel.passDefenseEPA > 0.05 && '(Secondary Leaks)'}
                    </div>
                  </div>
                </div>

                {/* Archetype Breakdown */}
                <div className="space-y-3">
                  <div className="text-xs font-mono uppercase font-bold text-slate-400">
                    Positional Archetype Exploit Ratings:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {funnel.archetypeMatchupGrades.map((arch, idx) => (
                      <div 
                        key={idx}
                        className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2 font-mono text-xs"
                      >
                        <div className="flex justify-between items-start">
                          <span className="font-bold text-white text-xs">{arch.archetype}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            arch.matchupGrade.includes('SMASH')
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                              : arch.matchupGrade.includes('FAVORABLE')
                              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                          }`}>
                            {arch.matchupGrade}
                          </span>
                        </div>
                        <div className="text-emerald-400 text-[11px] font-bold">{arch.projectedTargetMultiplier}</div>
                        <p className="text-[11px] text-slate-400 leading-relaxed pt-1 border-t border-slate-800/80">
                          {arch.targetPlayer}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-blue-950/10 border border-blue-500/20 p-3 rounded-lg">
                  <strong className="text-blue-400">Coordinator Scheme Rationale: </strong>
                  {funnel.schemeExploitNote}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
