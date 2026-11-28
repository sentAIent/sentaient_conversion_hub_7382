'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Target, TrendingUp, TrendingDown, Sparkles, Filter, AlertCircle, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { XTDPlayer } from '@/app/api/xtd-screener/route';

export default function XTDScreenerPage() {
  const [players, setPlayers] = useState<XTDPlayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterVerdict, setFilterVerdict] = useState<'ALL' | 'BUY-LOW' | 'SELL-HIGH'>('ALL');

  useEffect(() => {
    fetch('/api/xtd-screener')
      .then(res => res.json())
      .then(d => {
        if (d.players) setPlayers(d.players);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = players.filter(p => {
    if (filterVerdict === 'ALL') return true;
    if (filterVerdict === 'BUY-LOW') return p.verdict.includes('BUY-LOW');
    if (filterVerdict === 'SELL-HIGH') return p.verdict.includes('SELL-HIGH');
    return true;
  });

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-pink-500/10 text-pink-400 border border-pink-500/20 font-mono flex items-center gap-1">
              <Target size={12} /> Expected Touchdown (xTD) Engine
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 High-Value Touch (HVT) Radar</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Expected Touchdowns (xTD) & Regression Screener
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Touchdowns are the most volatile stat in fantasy sports. By tracking carries inside the 5-yard line and end-zone target volume, our model pinpoints buy-low players due for huge scoring explosions and sell-high bubble players due to crash.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex items-center justify-between flex-wrap gap-4 bg-slate-900/60 border border-slate-800/80 rounded-xl p-4">
          <div className="flex items-center gap-2">
            <Filter size={14} className="text-slate-400" />
            <span className="text-xs font-mono font-bold text-slate-400 uppercase">Regression Signal:</span>
            <div className="flex gap-1.5 ml-2">
              {(['ALL', 'BUY-LOW', 'SELL-HIGH'] as const).map(type => (
                <button
                  key={type}
                  onClick={() => setFilterVerdict(type)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                    filterVerdict === type
                      ? 'bg-pink-600 text-white shadow-sm'
                      : 'bg-black/40 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
          <div className="text-xs font-mono text-pink-400 font-bold bg-pink-500/10 border border-pink-500/20 px-3 py-1 rounded-full">
            {filtered.length} Players Evaluated
          </div>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Ingesting Red-Zone Snaps & Calculating Expected Touchdown Deficits...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map(player => (
              <div 
                key={player.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-pink-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Top Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-2xl font-black text-white">{player.name}</span>
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {player.position} - {player.team}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-0.5">{player.gamesPlayed} Games Sample</div>
                    </div>

                    <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1 ${
                      player.verdict.includes('BUY-LOW')
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                    }`}>
                      {player.verdict.includes('BUY-LOW') ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                      {player.verdict.includes('BUY-LOW') ? 'BUY-LOW REGRESSION' : 'SELL-HIGH BUBBLE'}
                    </span>
                  </div>

                  {/* Touchdown Delta Grid */}
                  <div className="grid grid-cols-3 gap-2 text-center p-3.5 bg-black/40 rounded-xl border border-white/5 font-mono text-xs">
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Actual TDs</div>
                      <div className="text-xl font-bold text-white mt-0.5">{player.actualTouchdowns}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-pink-400 uppercase font-bold">Expected (xTD)</div>
                      <div className="text-xl font-black text-pink-400 mt-0.5">{player.expectedTouchdowns}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Regression Delta</div>
                      <div className={`text-xl font-black mt-0.5 ${player.tdRegressionDelta < 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {player.tdRegressionDelta > 0 ? `+${player.tdRegressionDelta}` : player.tdRegressionDelta}
                      </div>
                    </div>
                  </div>

                  {/* High Value Touch Breakdown */}
                  <div className="grid grid-cols-3 gap-2 text-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 font-mono text-xs">
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Inside 5 Carries</div>
                      <div className="text-sm font-bold text-white mt-0.5">{player.inside5Carries}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Red Zone Targets</div>
                      <div className="text-sm font-bold text-white mt-0.5">{player.redZoneTargets}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">EZ Target %</div>
                      <div className="text-sm font-bold text-cyan-400 mt-0.5">{player.endZoneTargetSharePct}%</div>
                    </div>
                  </div>

                  {/* Fantasy PPG vs Expected PPG */}
                  <div className="p-3 bg-black/40 rounded-xl border border-white/5 font-mono text-xs flex justify-between items-center">
                    <div>
                      <span className="text-slate-500 text-[11px]">Actual Output: </span>
                      <strong className="text-white">{player.actualFantasyPPG} PPG</strong>
                    </div>
                    <div>
                      <span className="text-pink-400 text-[11px] font-bold">True Model xFP: </span>
                      <strong className="text-pink-300 font-black">{player.expectedFantasyPPG} PPG</strong>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 font-mono leading-relaxed bg-pink-950/10 border border-pink-500/20 p-3 rounded-lg">
                    <strong className="text-pink-300">Regression Analysis: </strong>
                    {player.quantAnalysis}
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
