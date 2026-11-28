'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  PieChart, 
  BarChart3, 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  ShieldAlert, 
  ArrowRight, 
  Target, 
  Sliders, 
  Zap, 
  CheckCircle2, 
  Layers,
  Sparkles
} from 'lucide-react';
import { SalaryTopologyResponse, SalaryTierEfficiency } from '../api/salary-topology/route';

export default function SalaryTopologyPage() {
  const [data, setData] = useState<SalaryTopologyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [platform, setPlatform] = useState<'DraftKings' | 'FanDuel'>('DraftKings');

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const res = await fetch(`/api/salary-topology?platform=${platform}`);
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error('Failed to load salary topology', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [platform]);

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
                <PieChart className="w-6 h-6 animate-pulse" />
              </span>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
                  DFS Salary Topology & Convex Frontier
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 font-semibold uppercase">
                    GPP Roster Theory
                  </span>
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Optimizing Salary Tier Efficiency Curves and Pareto-Optimal Positional Spending Distributions
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Platform Toggle */}
            <div className="flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800">
              <button
                onClick={() => setPlatform('DraftKings')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                  platform === 'DraftKings'
                    ? 'bg-purple-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                DraftKings ($50k)
              </button>
              <button
                onClick={() => setPlatform('FanDuel')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                  platform === 'FanDuel'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                FanDuel ($60k)
              </button>
            </div>

            <Link
              href="/dfs-pivot-leverage"
              className="text-xs px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition"
            >
              Chalk Pivots
            </Link>
            <Link
              href="/dfs-mme-generator"
              className="text-xs px-3.5 py-2 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/30 transition flex items-center gap-1.5"
            >
              <span>150-Max MME</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Winning Archetype</span>
              <Sparkles className="w-4 h-4 text-purple-400" />
            </div>
            <div className="mt-2 text-lg font-black text-white truncate">
              {data?.optimalTopology.archetypeName}
            </div>
            <div className="text-[11px] text-purple-400 mt-1">
              +{data?.optimalTopology.winProbabilityBoostPct}% GPP Win Equity
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Peak Marginal Efficiency</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-emerald-400 font-mono">
              3.52 <span className="text-sm font-medium text-slate-400">pts / $1k</span>
            </div>
            <div className="text-[11px] text-emerald-400 mt-1">
              Sweet Spot: {platform === 'DraftKings' ? '$5.5k - $6.9k' : '$6.2k - $7.7k'}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Recommended RB Allocation</span>
              <DollarSign className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-cyan-400 font-mono">
              {data?.optimalTopology.recommendedSalaryAllocations.rbPct}%
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Lock in guaranteed 20+ touch bellcow volume
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-lg">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Fatal Dead Zone</span>
              <ShieldAlert className="w-4 h-4 text-rose-400" />
            </div>
            <div className="mt-2 text-xl font-black text-rose-400 truncate">
              {platform === 'DraftKings' ? '$7.0k - $8.4k WRs' : '$7.8k - $8.9k WRs'}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Sub-2.4 pts/$1k efficiency with volatile bust rates
            </div>
          </div>
        </div>

        {/* Salary Tier Efficiency Table */}
        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-purple-400" />
                Salary Tier Marginal Points & Convexity Curve ({platform})
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Marginal points generated per $1,000 invested across discrete pricing tiers
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 text-slate-400 font-semibold border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Tier Name & Range</th>
                  <th className="py-2.5 px-3 text-right">Player Count</th>
                  <th className="py-2.5 px-3 text-right">Avg Proj Pts</th>
                  <th className="py-2.5 px-3 text-right">Marginal Pts / $1k</th>
                  <th className="py-2.5 px-3 text-right">Ceiling Volatility</th>
                  <th className="py-2.5 px-3 text-right">Public Field Share</th>
                  <th className="py-2.5 px-3">Quant Recommendation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {data?.tierEfficiencies.map((tier) => (
                  <tr key={tier.tierName} className="hover:bg-slate-800/40 text-slate-300">
                    <td className="py-3 px-3 font-bold text-white">
                      {tier.tierName}
                      <div className="text-[10px] text-slate-500 font-normal font-mono">
                        {tier.salaryRange}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-400">
                      {tier.sampleCount}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold text-slate-200">
                      {tier.avgProjectedPoints}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-emerald-400">
                      {tier.marginalPointsPer1k}x
                    </td>
                    <td className="py-3 px-3 text-right font-mono">
                      <span className="text-cyan-400 font-bold">{tier.ceilingVolatilityIndex}</span>
                      <span className="text-slate-600">/100</span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-amber-400">
                      {tier.retailOwnershipDensity}%
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase ${
                          tier.quantRecommendation.includes('High Efficiency')
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : tier.quantRecommendation.includes('Convex Ceiling')
                            ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                            : tier.quantRecommendation.includes('Punt')
                            ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}
                      >
                        {tier.quantRecommendation}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Blueprint & Positional Salary Allocation Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Optimal Allocation Gauges */}
          <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              Optimal Positional Cap Allocation
            </h3>
            
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Wide Receivers (WR)</span>
                  <span className="font-mono font-bold text-purple-400">
                    {data?.optimalTopology.recommendedSalaryAllocations.wrPct}%
                  </span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2">
                  <div
                    className="bg-purple-500 h-2 rounded-full"
                    style={{ width: `${(data?.optimalTopology.recommendedSalaryAllocations.wrPct || 36) * 2}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Running Backs (RB)</span>
                  <span className="font-mono font-bold text-emerald-400">
                    {data?.optimalTopology.recommendedSalaryAllocations.rbPct}%
                  </span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2">
                  <div
                    className="bg-emerald-500 h-2 rounded-full"
                    style={{ width: `${(data?.optimalTopology.recommendedSalaryAllocations.rbPct || 34) * 2}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Quarterback (QB)</span>
                  <span className="font-mono font-bold text-cyan-400">
                    {data?.optimalTopology.recommendedSalaryAllocations.qbPct}%
                  </span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2">
                  <div
                    className="bg-cyan-500 h-2 rounded-full"
                    style={{ width: `${(data?.optimalTopology.recommendedSalaryAllocations.qbPct || 14) * 3}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Tight End (TE)</span>
                  <span className="font-mono font-bold text-amber-400">
                    {data?.optimalTopology.recommendedSalaryAllocations.tePct}%
                  </span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2">
                  <div
                    className="bg-amber-500 h-2 rounded-full"
                    style={{ width: `${(data?.optimalTopology.recommendedSalaryAllocations.tePct || 10) * 4}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Defense / Special Teams (DST)</span>
                  <span className="font-mono font-bold text-rose-400">
                    {data?.optimalTopology.recommendedSalaryAllocations.dstPct}%
                  </span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2">
                  <div
                    className="bg-rose-500 h-2 rounded-full"
                    style={{ width: `${(data?.optimalTopology.recommendedSalaryAllocations.dstPct || 6) * 5}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Tactical Leverage Thesis */}
            <div className="p-3.5 rounded-lg bg-purple-950/30 border border-purple-500/30 text-xs">
              <div className="font-bold text-purple-300 flex items-center gap-1.5 mb-1">
                <Zap className="w-3.5 h-3.5" />
                <span>Convex Leverage Thesis</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                {data?.optimalTopology.leverageExploitThesis}
              </p>
            </div>
          </div>

          {/* Right 2 Columns: Construction Blueprint */}
          <div className="lg:col-span-2 space-y-4">
            <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Target className="w-4 h-4 text-emerald-400" />
                Optimal Slate Construction Blueprint ({platform})
              </h3>

              <div className="space-y-2">
                {data?.optimalTopology.sampleConstructionBlueprint.map((slot) => (
                  <div
                    key={slot.slot}
                    className="p-3 rounded-lg bg-slate-950 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-12 text-center py-1 rounded bg-slate-800 text-slate-200 font-bold font-mono text-[11px]">
                        {slot.slot}
                      </span>
                      <div>
                        <div className="font-bold text-white flex items-center gap-2">
                          <span>{slot.representativePlayer}</span>
                          <span className="text-[10px] text-purple-400 font-mono">
                            {slot.targetTier}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {slot.rationale}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Retail Traps Panel */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" />
                Common Retail Traps on this Slate
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data?.retailTraps.map((trap) => (
                  <div
                    key={trap.bracket}
                    className="p-3 rounded-lg bg-slate-950 border border-rose-500/20 text-xs space-y-1.5"
                  >
                    <div className="font-bold text-rose-300">
                      Trap: {trap.bracket}
                    </div>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      {trap.whyAvoid}
                    </p>
                    <div className="text-emerald-400 font-medium text-[11px] pt-1">
                      Pivot: {trap.pivotAlternative}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
