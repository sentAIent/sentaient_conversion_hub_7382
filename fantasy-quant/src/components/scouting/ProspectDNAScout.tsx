'use client';

import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, 
  Sparkles, 
  Dna, 
  TrendingUp, 
  Zap, 
  Target, 
  Award, 
  CheckCircle2, 
  Layers,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface ProspectProfile {
  id: string;
  name: string;
  college: string;
  position: 'QB' | 'RB' | 'WR' | 'TE';
  height: string;
  weight: number;
  projectedRound: 'Top 5' | 'Round 1' | 'Day 2' | 'Day 3';
  speedScore: number;
  breakoutAge: number;
  collegeDominatorPct: number;
  athleticismPercentile: number;
  historicalNFLComps: {
    nflPlayer: string;
    similarityScore: number;
    outcomeType: 'Ceiling' | 'Median' | 'Floor';
  }[];
  scoutingReport: string;
  fantasyOutlook: string;
}

export default function ProspectDNAScout() {
  const [prospects, setProspects] = useState<ProspectProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPos, setSelectedPos] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>('pros-1');

  useEffect(() => {
    fetch('/api/prospects')
      .then(res => res.json())
      .then(data => {
        if (data.prospects) setProspects(data.prospects);
      })
      .catch(e => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const filtered = prospects.filter(p => selectedPos === 'ALL' || p.position === selectedPos);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-10 h-10 border-4 border-fuchsia-500/20 border-t-fuchsia-500 rounded-full animate-spin mb-3"></div>
        <p className="text-xs text-slate-400 font-mono">Running k-NN College-to-NFL Neural Matches...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/20 font-mono flex items-center gap-1">
                <Dna size={12} /> k-NN Neural Comps
              </span>
              <span className="text-xs text-slate-500 font-mono">Collegiate Prospect Scouting</span>
            </div>
            <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
              Prospect DNA: Rookie Translator
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Machine learning models projecting college production, breakout age, and speed score into historical NFL archetype comparisons.
            </p>
          </div>

          {/* Positional Filters */}
          <div className="flex bg-black/40 p-1 rounded-xl border border-slate-800 text-xs font-mono">
            {['ALL', 'WR', 'RB', 'TE', 'QB'].map(pos => (
              <button
                key={pos}
                onClick={() => setSelectedPos(pos)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  selectedPos === pos ? 'bg-fuchsia-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                {pos}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Prospect Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map(p => {
          const isExpanded = expandedId === p.id;

          return (
            <div 
              key={p.id}
              className="bg-slate-900/90 border border-slate-800 hover:border-fuchsia-500/40 rounded-2xl p-6 shadow-xl transition-all space-y-4"
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center font-mono font-bold text-lg text-white">
                    {p.position}
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-lg">{p.name}</h3>
                    <p className="text-xs text-slate-400 font-mono">{p.college} • {p.height}, {p.weight} lbs</p>
                  </div>
                </div>

                <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase">
                  Proj: {p.projectedRound}
                </span>
              </div>

              {/* Athletic & Dominator Metric Strip */}
              <div className="grid grid-cols-3 gap-2 bg-black/40 p-3 rounded-xl border border-white/5 font-mono text-center text-xs">
                <div>
                  <div className="text-[10px] text-slate-500">SPEED SCORE</div>
                  <div className="font-bold text-emerald-400 text-sm mt-0.5">{p.speedScore}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">BREAKOUT AGE</div>
                  <div className="font-bold text-white text-sm mt-0.5">{p.breakoutAge} yrs</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">DOMINATOR %</div>
                  <div className="font-bold text-fuchsia-400 text-sm mt-0.5">{p.collegeDominatorPct}%</div>
                </div>
              </div>

              {/* Historical NFL Comps Preview */}
              <div className="space-y-2 pt-1 font-mono text-xs">
                <div className="text-[10px] text-slate-500 uppercase font-bold flex items-center gap-1">
                  <Sparkles size={11} className="text-amber-400" /> Historical NFL Archetype Matches
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {p.historicalNFLComps.map((comp, i) => (
                    <div key={i} className="p-2 rounded-lg bg-black/50 border border-white/5 text-center">
                      <div className="text-[9px] text-slate-500 uppercase">{comp.outcomeType}</div>
                      <div className="font-bold text-white text-xs truncate mt-0.5">{comp.nflPlayer}</div>
                      <div className="text-[10px] text-emerald-400 font-semibold">{comp.similarityScore}% match</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Expandable Scouting & Dynasty Outlook */}
              <button
                onClick={() => setExpandedId(isExpanded ? null : p.id)}
                className="w-full pt-2 flex items-center justify-center gap-1 text-xs text-slate-500 hover:text-slate-300 transition-colors font-mono"
              >
                <span>{isExpanded ? 'Hide Deep Dive' : 'View Full Scouting Report & Fantasy Outlook'}</span>
                {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>

              {isExpanded && (
                <div className="pt-3 border-t border-slate-800 space-y-3 text-xs leading-relaxed">
                  <div className="p-3 bg-white/[0.02] rounded-xl border border-white/5">
                    <span className="font-bold text-slate-300 font-mono uppercase text-[10px] block mb-1">Scouting Intel:</span>
                    <p className="text-slate-300">{p.scoutingReport}</p>
                  </div>

                  <div className="p-3 bg-fuchsia-950/20 rounded-xl border border-fuchsia-500/20">
                    <span className="font-bold text-fuchsia-400 font-mono uppercase text-[10px] block mb-1">Dynasty Fantasy Impact:</span>
                    <p className="text-slate-200">{p.fantasyOutlook}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
