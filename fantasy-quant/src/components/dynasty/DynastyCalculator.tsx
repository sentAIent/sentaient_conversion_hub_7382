'use client';

import React, { useState, useEffect } from 'react';
import { 
  ArrowLeftRight, 
  Sparkles, 
  ShieldCheck, 
  Clock, 
  Plus, 
  X, 
  TrendingUp, 
  TrendingDown, 
  Flame, 
  Layers,
  Award,
  AlertCircle
} from 'lucide-react';

interface DynastyAsset {
  id: string;
  name: string;
  position: 'QB' | 'RB' | 'WR' | 'TE' | 'PICK';
  team: string;
  age: number;
  baseValue: number;
  contenderValue: number;
  rebuilderValue: number;
  threeYearTrajectory: number[];
  ageCurveNote: string;
}

export default function DynastyCalculator() {
  const [database, setDatabase] = useState<DynastyAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'contender' | 'rebuilder' | 'balanced'>('balanced');
  const [format, setFormat] = useState<'superflex' | '1qb'>('superflex');

  // Trade Sides
  const [sideA, setSideA] = useState<string[]>(['d-barner-aj', 'd-wilson-roman']);
  const [sideB, setSideB] = useState<string[]>(['d-pick-2027-1-mid', 'd-fant-noah']);

  useEffect(() => {
    fetch('/api/dynasty')
      .then(res => res.json())
      .then(data => {
        if (data.assets) setDatabase(data.assets);
      })
      .catch(e => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const getAsset = (id: string) => database.find(a => a.id === id);

  const getAssetValue = (asset: DynastyAsset) => {
    if (mode === 'contender') return asset.contenderValue;
    if (mode === 'rebuilder') return asset.rebuilderValue;
    return asset.baseValue;
  };

  const totalA = sideA.reduce((sum, id) => {
    const asset = getAsset(id);
    return sum + (asset ? getAssetValue(asset) : 0);
  }, 0);

  const totalB = sideB.reduce((sum, id) => {
    const asset = getAsset(id);
    return sum + (asset ? getAssetValue(asset) : 0);
  }, 0);

  const diff = totalA - totalB;
  const higherTotal = Math.max(totalA, totalB, 1);
  const diffPct = Math.round((Math.abs(diff) / higherTotal) * 100);

  const isFair = diffPct <= 10;
  const sideAWins = diff > 0 && !isFair;
  const sideBWins = diff < 0 && !isFair;

  const addToSide = (id: string, side: 'A' | 'B') => {
    if (side === 'A' && !sideA.includes(id)) setSideA([...sideA, id]);
    if (side === 'B' && !sideB.includes(id)) setSideB([...sideB, id]);
  };

  const removeFromSide = (id: string, side: 'A' | 'B') => {
    if (side === 'A') setSideA(sideA.filter(i => i !== id));
    if (side === 'B') setSideB(sideB.filter(i => i !== id));
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-10 h-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-3"></div>
        <p className="text-xs text-slate-400 font-mono">Loading Actuarial Age Decay Curves...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/20 font-mono flex items-center gap-1">
                <Clock size={12} /> Multi-Year Actuarial Models
              </span>
              <span className="text-xs text-slate-500 font-mono">Dynasty & Keeper Engine</span>
            </div>
            <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
              Dynasty Trade Calculator & Age Curves
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Model asset depreciation, rookie pick inflation, and 3-year value windows tailored to your team's competitive timeline.
            </p>
          </div>

          {/* Mode & Format Selectors */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-black/40 p-1 rounded-xl border border-slate-800 flex text-xs font-mono">
              {(['balanced', 'contender', 'rebuilder'] as const).map(m => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`px-3 py-1.5 rounded-lg uppercase font-bold transition-all ${
                    mode === m ? 'bg-fuchsia-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="bg-black/40 p-1 rounded-xl border border-slate-800 flex text-xs font-mono">
              {(['superflex', '1qb'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`px-3 py-1.5 rounded-lg uppercase font-bold transition-all ${
                    format === f ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Trade Fairness Verdict Bar */}
        <div className="pt-6">
          <div className={`p-4 rounded-xl border font-mono flex flex-col sm:flex-row items-center justify-between gap-4 ${
            isFair 
              ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300'
              : 'bg-indigo-950/20 border-indigo-500/30 text-indigo-300'
          }`}>
            <div className="flex items-center gap-3">
              <Award size={24} className={isFair ? 'text-emerald-400' : 'text-indigo-400'} />
              <div>
                <div className="text-xs uppercase font-bold tracking-wider">
                  {isFair ? 'FAIR & BALANCED PROPOSAL' : sideAWins ? 'SIDE A ADVANTAGE' : 'SIDE B ADVANTAGE'}
                </div>
                <div className="text-sm font-semibold text-white">
                  {isFair 
                    ? `Difference is within ${diffPct}% (${Math.abs(diff)} pts). Both teams receive fair market value.`
                    : `${sideAWins ? 'Side A' : 'Side B'} leads by +${Math.abs(diff)} pts (${diffPct}% surplus value).`
                  }
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <div>Side A: <span className="font-bold text-white text-sm">{totalA}</span></div>
              <div className="text-slate-500">vs</div>
              <div>Side B: <span className="font-bold text-white text-sm">{totalB}</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* Trade Sides Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* SIDE A */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-base">Side A Receives</h3>
              <p className="text-xs text-slate-500 font-mono">Total Value: {totalA} pts</p>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              {sideA.length} Assets
            </span>
          </div>

          <div className="space-y-2.5">
            {sideA.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
                No assets added to Side A yet. Select below.
              </div>
            ) : (
              sideA.map(id => {
                const asset = getAsset(id);
                if (!asset) return null;
                const val = getAssetValue(asset);

                return (
                  <div key={id} className="p-3.5 rounded-xl bg-black/40 border border-white/5 flex items-center justify-between text-xs font-mono">
                    <div>
                      <div className="font-bold text-white text-sm flex items-center gap-2">
                        <span>{asset.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">{asset.position}</span>
                        {asset.age > 0 && <span className="text-[10px] text-slate-500">Age {asset.age}</span>}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">{asset.ageCurveNote}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-indigo-400 text-sm">{val}</span>
                      <button onClick={() => removeFromSide(id, 'A')} className="p-1 rounded text-slate-500 hover:text-red-400">
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* SIDE B */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-base">Side B Receives</h3>
              <p className="text-xs text-slate-500 font-mono">Total Value: {totalB} pts</p>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              {sideB.length} Assets
            </span>
          </div>

          <div className="space-y-2.5">
            {sideB.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
                No assets added to Side B yet. Select below.
              </div>
            ) : (
              sideB.map(id => {
                const asset = getAsset(id);
                if (!asset) return null;
                const val = getAssetValue(asset);

                return (
                  <div key={id} className="p-3.5 rounded-xl bg-black/40 border border-white/5 flex items-center justify-between text-xs font-mono">
                    <div>
                      <div className="font-bold text-white text-sm flex items-center gap-2">
                        <span>{asset.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">{asset.position}</span>
                        {asset.age > 0 && <span className="text-[10px] text-slate-500">Age {asset.age}</span>}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">{asset.ageCurveNote}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-emerald-400 text-sm">{val}</span>
                      <button onClick={() => removeFromSide(id, 'B')} className="p-1 rounded text-slate-500 hover:text-red-400">
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Asset Drawer / Fast Selector */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <h3 className="font-bold text-white text-sm font-mono uppercase tracking-wider">
          Quick-Add Assets to Trade
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {database.map(asset => {
            const inA = sideA.includes(asset.id);
            const inB = sideB.includes(asset.id);
            const val = getAssetValue(asset);

            return (
              <div key={asset.id} className="p-3 bg-black/40 border border-white/5 rounded-xl flex items-center justify-between text-xs font-mono">
                <div>
                  <div className="font-bold text-white">{asset.name}</div>
                  <div className="text-[10px] text-slate-500">{asset.position} • {asset.team} • {val} pts</div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => inA ? removeFromSide(asset.id, 'A') : addToSide(asset.id, 'A')}
                    className={`px-2 py-1 rounded text-[11px] font-bold ${
                      inA ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {inA ? 'In A' : '+ A'}
                  </button>

                  <button
                    onClick={() => inB ? removeFromSide(asset.id, 'B') : addToSide(asset.id, 'B')}
                    className={`px-2 py-1 rounded text-[11px] font-bold ${
                      inB ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {inB ? 'In B' : '+ B'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
