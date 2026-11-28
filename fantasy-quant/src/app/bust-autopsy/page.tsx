'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Microscope, CheckCircle2, AlertTriangle, ArrowUpRight, ArrowDownRight, Filter, ShieldCheck, HeartPulse } from 'lucide-react';
import { BustAutopsyCase } from '@/app/api/bust-autopsy/route';

export default function BustAutopsyPage() {
  const [cases, setCases] = useState<BustAutopsyCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterVerdict, setFilterVerdict] = useState<'ALL' | 'BAD LUCK' | 'STRUCTURAL COLLAPSE'>('ALL');

  useEffect(() => {
    fetch('/api/bust-autopsy')
      .then(res => res.json())
      .then(d => {
        if (d.autopsies) setCases(d.autopsies);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = cases.filter(c => {
    if (filterVerdict === 'ALL') return true;
    if (filterVerdict === 'BAD LUCK') return c.forensicVerdict.includes('BAD LUCK');
    if (filterVerdict === 'STRUCTURAL COLLAPSE') return c.forensicVerdict.includes('STRUCTURAL');
    return true;
  });

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 font-mono flex items-center gap-1">
              <Microscope size={12} /> Post-Game Forensic Investigation
            </span>
            <span className="text-xs text-slate-500 font-mono">Tuesday Morning Anti-Tilt Audit</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Tuesday Morning "Bust Autopsy"
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Never make an emotional rage-drop or panic trade after a bad box score. Our forensic model audits snap counts, route shares, inaccurate QB passes, and penalty-nullified touchdowns to separate rotten luck from real role demotions.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex items-center justify-between flex-wrap gap-4 bg-slate-900/60 border border-slate-800/80 rounded-xl p-4">
          <div className="flex items-center gap-2">
            <Filter size={14} className="text-slate-400" />
            <span className="text-xs font-mono font-bold text-slate-400 uppercase">Audit Diagnosis:</span>
            <div className="flex gap-1.5 ml-2">
              {(['ALL', 'BAD LUCK', 'STRUCTURAL COLLAPSE'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFilterVerdict(f)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                    filterVerdict === f
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'bg-black/40 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div className="text-xs font-mono text-rose-400 font-bold bg-rose-500/10 border border-rose-500/20 px-3 py-1 rounded-full">
            {filtered.length} Forensic Autopsies
          </div>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Reviewing All-22 Game Tape & Nullified Penalty Sequences...
          </div>
        ) : (
          <div className="space-y-6">
            {filtered.map(item => (
              <div 
                key={item.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-rose-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-white">{item.playerName}</span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {item.position} - {item.team}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-400 mt-0.5">
                      Output: <strong className="text-rose-400">{item.fantasyOutputRecorded} Pts</strong> (Expected: {item.projectedBaseline} Pts)
                    </div>
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-mono font-bold flex items-center gap-1.5 ${
                    item.forensicVerdict.includes('BAD LUCK')
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                  }`}>
                    {item.forensicVerdict.includes('BAD LUCK') ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                    {item.forensicVerdict}
                  </span>
                </div>

                {/* Process vs Luck Scores */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-xs">
                  <div className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-2">
                    <div className="flex justify-between text-slate-400">
                      <span>Process Score (Opportunity Health):</span>
                      <strong className={`text-sm ${item.processScore > 75 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {item.processScore} / 100
                      </strong>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div 
                        className={`h-full ${item.processScore > 75 ? 'bg-emerald-400' : 'bg-rose-500'}`}
                        style={{ width: `${item.processScore}%` }}
                      />
                    </div>
                  </div>

                  <div className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-2">
                    <div className="flex justify-between text-slate-400">
                      <span>Bad Luck Factor (Variance Deficit):</span>
                      <strong className={`text-sm ${item.luckScore > 75 ? 'text-cyan-400' : 'text-slate-400'}`}>
                        {item.luckScore} / 100
                      </strong>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div 
                        className="h-full bg-cyan-400"
                        style={{ width: `${item.luckScore}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Tape Findings & Lost Touchdowns */}
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2 font-mono text-xs">
                  <div className="text-slate-400 font-bold uppercase text-[11px]">Tape Findings & Erased Production:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-300">
                    <div>• Snap Share: <strong className="text-white">{item.autopsyFindings.snapShareRecordedPct}%</strong></div>
                    <div>• Route Share: <strong className="text-white">{item.autopsyFindings.routeParticipationPct}%</strong></div>
                  </div>
                  <div className="pt-2 border-t border-slate-800 space-y-1">
                    <div className="text-rose-400 font-bold text-[11px]">Points Left on Field via Penalties/Whistles:</div>
                    {item.autopsyFindings.lostTouchdownsCasualties.map((cas, i) => (
                      <div key={i} className="text-slate-400 text-[11px]">• {cas}</div>
                    ))}
                  </div>
                </div>

                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-rose-950/10 border border-rose-500/20 p-3 rounded-lg">
                  <strong className="text-rose-400">Forensic Pathology Summary: </strong>
                  {item.forensicPathologySummary}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
