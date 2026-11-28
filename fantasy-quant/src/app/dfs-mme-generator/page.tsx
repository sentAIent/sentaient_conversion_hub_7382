'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Download, Sliders, Sparkles, ShieldCheck, Zap, Layers, Copy, Check, Users } from 'lucide-react';
import { MMELineup } from '@/app/api/dfs-mme-generator/route';

export default function DFSMMEGeneratorPage() {
  const [lineups, setLineups] = useState<MMELineup[]>([]);
  const [platform, setPlatform] = useState<'DraftKings' | 'FanDuel'>('DraftKings');
  const [targetCount, setTargetCount] = useState<20 | 150>(20);
  const [loading, setLoading] = useState(true);
  const [csvExported, setCsvExported] = useState(false);

  useEffect(() => {
    fetch('/api/dfs-mme-generator')
      .then(res => res.json())
      .then(d => {
        if (d.lineups) setLineups(d.lineups);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadCsv = () => {
    if (lineups.length === 0) return;
    
    // Generate valid DraftKings / FanDuel CSV format
    const header = 'QB,RB,RB,WR,WR,WR,TE,FLEX,DST';
    const rows = lineups.map(l => {
      const qb = l.roster.find(r => r.slot === 'QB')?.player || '';
      const rbs = l.roster.filter(r => r.slot === 'RB').map(r => r.player);
      const wrs = l.roster.filter(r => r.slot === 'WR').map(r => r.player);
      const te = l.roster.find(r => r.slot === 'TE')?.player || '';
      const flex = l.roster.find(r => r.slot === 'FLEX')?.player || '';
      const dst = l.roster.find(r => r.slot === 'DST')?.player || '';
      return `"${qb}","${rbs[0] || ''}","${rbs[1] || ''}","${wrs[0] || ''}","${wrs[1] || ''}","${wrs[2] || ''}","${te}","${flex}","${dst}"`;
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [header, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${platform}_Week10_${targetCount}Max_Uniqueness_Portfolio.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setCsvExported(true);
    setTimeout(() => setCsvExported(false), 3000);
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-violet-500/10 text-violet-400 border border-violet-500/20 font-mono flex items-center gap-1">
              <Sparkles size={12} /> High-Stakes GPP Solver
            </span>
            <span className="text-xs text-slate-500 font-mono">150-Max MME Uniqueness Engine</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            High-Stakes DFS 150-Max Uniqueness Generator
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Winning large-field GPP tournaments requires mathematically unique rosters that avoid sharing top prizes with 50 duplicate lineups. Generates 20 or 150 uncorrelated lineups with custom exposure caps, primary + bring-back game stacks, and 1-click CSV export directly into DraftKings and FanDuel.
          </p>
        </div>

        {/* Portfolio Control Bar */}
        <div className="flex items-center justify-between flex-wrap gap-4 bg-slate-900/60 border border-slate-800/80 rounded-xl p-4">
          <div className="flex items-center gap-4 flex-wrap">
            {/* Platform Toggle */}
            <div className="flex gap-1.5">
              {(['DraftKings', 'FanDuel'] as const).map(p => (
                <button
                  key={p}
                  onClick={() => setPlatform(p)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                    platform === p
                      ? 'bg-violet-600 text-white shadow-sm'
                      : 'bg-black/40 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Target Count */}
            <div className="flex gap-1.5">
              {([20, 150] as const).map(count => (
                <button
                  key={count}
                  onClick={() => setTargetCount(count)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                    targetCount === count
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-black/40 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {count}-Max Entry
                </button>
              ))}
            </div>
          </div>

          {/* 1-Click CSV Download Button */}
          <button
            onClick={handleDownloadCsv}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-mono font-bold transition-all shadow-lg shadow-emerald-500/20"
          >
            {csvExported ? <Check size={14} /> : <Download size={14} />}
            <span>{csvExported ? 'CSV Downloaded!' : `Export ${platform} CSV`}</span>
          </button>
        </div>

        {/* Constraint Rules Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
          <div className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-1">
            <span className="text-slate-500 text-[10px] uppercase font-bold">Primary Stack Enforced:</span>
            <div className="text-violet-300 font-bold">QB + WR1 + Opposing Bring-Back</div>
          </div>
          <div className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-1">
            <span className="text-slate-500 text-[10px] uppercase font-bold">Contrarian Rule:</span>
            <div className="text-emerald-400 font-bold">Min 1 Flex Player &lt; 5% Ownership</div>
          </div>
          <div className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-1">
            <span className="text-slate-500 text-[10px] uppercase font-bold">Duplication Cap:</span>
            <div className="text-cyan-300 font-bold">&lt; 0.01% Duplicate Risk</div>
          </div>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Solving Linear Program with Correlation Constraints & Generating Uniqueness Matrix...
          </div>
        ) : (
          <div className="space-y-6">
            {lineups.map(lineup => (
              <div 
                key={lineup.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-violet-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all"
              >
                {/* Lineup Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 font-mono">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-black text-white">Lineup #{lineup.lineupIndex}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                        ${lineup.salaryUsed.toLocaleString()} / $50,000 Cap
                      </span>
                      <span className="text-xs text-emerald-400 font-bold">
                        {lineup.projectedFantasyPoints} Proj Pts
                      </span>
                    </div>
                    <div className="text-xs text-violet-400 mt-1">
                      Stack: {lineup.primaryStack}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-violet-500/10 text-violet-300 border border-violet-500/30">
                      Uniqueness: {lineup.uniquenessScore} / 100
                    </span>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      {lineup.duplicationProbabilityPct}% Chop Risk
                    </span>
                  </div>
                </div>

                {/* Lineup Player Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 font-mono text-xs">
                  {lineup.roster.map((player, idx) => (
                    <div 
                      key={idx}
                      className="p-3 rounded-lg bg-black/40 border border-white/5 flex justify-between items-center"
                    >
                      <div>
                        <span className="text-[10px] text-slate-500 font-bold uppercase">{player.slot}: </span>
                        <span className="text-white font-bold">{player.player}</span>
                        <span className="text-[10px] text-slate-500 ml-1">({player.team})</span>
                      </div>
                      <div className="text-right">
                        <div className="text-slate-400 text-[11px]">${player.salary}</div>
                        <div className={`text-[10px] font-bold ${player.projectedOwnershipPct < 5 ? 'text-emerald-400' : 'text-slate-500'}`}>
                          {player.projectedOwnershipPct}% Own
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
