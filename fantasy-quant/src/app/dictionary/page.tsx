'use client';

import React, { useState } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import ComplianceDisclaimer from '@/components/ComplianceDisclaimer';
import { QUANT_DICTIONARY, TerminologyEntry } from '@/data/quantDictionary';
import { BookOpen, Search, Sparkles, Filter, Copy, Check, TrendingUp, ShieldCheck } from 'lucide-react';

export default function DictionaryPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories = [
    'ALL',
    'Volume & Opportunity',
    'Efficiency & Metric',
    'Kinematics',
    'Predictive Modeling',
    'Betting & Markets',
    'Trenches & Scheme'
  ];

  const entries = Object.values(QUANT_DICTIONARY).filter((entry) => {
    const matchesCategory = selectedCategory === 'ALL' || entry.category === selectedCategory;
    const matchesSearch =
      entry.term.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.acronym.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.beginnerExplanation.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleCopyLink = (id: string) => {
    const url = `${window.location.origin}/dictionary#${id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <GlobalNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 rounded-full text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen size={12} className="animate-pulse" /> Comprehensive Knowledge Base
              </span>
              <span className="text-xs text-slate-500 font-mono">30+ Institutional Term Definitions</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight mt-2">
              Quant & Analytics Terminology Encyclopedia
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              From beginner intuition to advanced mathematical proofs. Understand every metric used in FantasyQuant to evaluate rosters, draft picks, and betting markets.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl text-right font-mono text-xs">
            <span className="text-slate-400 block">Interactive UI Tooltips</span>
            <span className="text-sm font-bold text-emerald-400">Active Across Entire App</span>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-8">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search by term, acronym (e.g. WOPR, aDOT, Copula), or concept..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all font-mono"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-medium whitespace-nowrap transition-all ${
                  selectedCategory === cat
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-950/40'
                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Entries Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {entries.map((entry) => (
            <div
              key={entry.id}
              id={entry.id}
              className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800/90 hover:border-slate-700 transition-all space-y-4 relative group"
            >
              {/* Card Header */}
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 px-2 py-0.5 rounded bg-cyan-950/50 border border-cyan-800/30">
                    {entry.category}
                  </span>
                  <h2 className="text-xl font-bold text-white mt-1.5 flex items-center gap-2">
                    <span>{entry.term}</span>
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {entry.acronym}
                    </span>
                  </h2>
                </div>

                <button
                  onClick={() => handleCopyLink(entry.id)}
                  title="Copy anchor link"
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
                >
                  {copiedId === entry.id ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                </button>
              </div>

              {/* Plain English Beginner Explanation */}
              <div>
                <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block mb-1">
                  💡 Beginner Intuition
                </span>
                <p className="text-sm text-slate-200 leading-relaxed font-sans">
                  {entry.beginnerExplanation}
                </p>
              </div>

              {/* Advanced Math Formula */}
              <div>
                <span className="text-[11px] font-mono text-cyan-400 uppercase tracking-wider block mb-1">
                  📐 Statistical & Mathematical Definition
                </span>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-cyan-300 overflow-x-auto select-all">
                  {entry.advancedFormula}
                </div>
              </div>

              {/* Dual Usefulness Boxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/60 text-xs">
                <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-800/40 space-y-1">
                  <span className="font-bold text-emerald-400 font-mono text-[11px] block">
                    🏆 Fantasy Football Edge
                  </span>
                  <p className="text-slate-300 text-[11px] font-sans leading-relaxed">
                    {entry.fantasyUsefulness}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-blue-950/30 border border-blue-800/40 space-y-1">
                  <span className="font-bold text-blue-400 font-mono text-[11px] block">
                    ⚡ Sports Betting & Odds Edge
                  </span>
                  <p className="text-slate-300 text-[11px] font-sans leading-relaxed">
                    {entry.bettingUsefulness}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <ComplianceDisclaimer />
      </main>
    </div>
  );
}
