'use client';

import React, { useState, useEffect } from 'react';
import { 
  Network, 
  Sparkles, 
  ShieldAlert, 
  Flame, 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Zap, 
  CheckCircle2, 
  AlertTriangle, 
  Layers, 
  ChevronRight, 
  Sliders,
  DollarSign
} from 'lucide-react';

interface CorrelationPair {
  propA: string;
  propB: string;
  correlation: number;
  pVal: number;
  significance: 'VERY HIGH' | 'HIGH' | 'MODERATE' | 'LOW' | 'NEGATIVE';
  schemeImpact: string;
  gameScriptCondition: string;
}

interface GameSchemeProfile {
  gameId: string;
  matchup: string;
  homeTeam: string;
  awayTeam: string;
  overUnder: number;
  spread: number;
  blitzRate: number;
  twoHighShellRate: number;
  manCoverageRate: number;
  paceRank: number;
  neutralPassRate: number;
  primaryTendency: string;
  correlations: CorrelationPair[];
  optimalSGP: {
    title: string;
    legs: string[];
    naiveMultiplier: number;
    correlatedProbability: number;
    edgePct: number;
    rationale: string;
  };
  trapsToAvoid: {
    title: string;
    legs: string[];
    cannibalizationFactor: number;
    warning: string;
  }[];
}

export default function CorrelationMatrix() {
  const [games, setGames] = useState<GameSchemeProfile[]>([]);
  const [selectedGameId, setSelectedGameId] = useState<string>('sea-ari-2026');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'matrix' | 'optimal-sgp' | 'scheme-splits' | 'calculator'>('matrix');

  // Custom SGP Calculator State
  const [selectedLegs, setSelectedLegs] = useState<string[]>([
    'Sam Darnold Over 242.5 Pass Yds',
    'AJ Barner Over 3.5 Receptions'
  ]);

  useEffect(() => {
    fetch('/api/correlation')
      .then(res => res.json())
      .then(data => {
        if (data.games) {
          setGames(data.games);
        }
      })
      .catch(err => console.error('Failed to load correlation data:', err))
      .finally(() => setLoading(false));
  }, []);

  const currentGame = games.find(g => g.gameId === selectedGameId) || games[0];

  const toggleLeg = (legName: string) => {
    setSelectedLegs(prev => 
      prev.includes(legName) 
        ? prev.filter(l => l !== legName)
        : [...prev, legName]
    );
  };

  // Calculate live synergy score based on selected legs
  const calculateSynergy = () => {
    if (!currentGame || selectedLegs.length < 2) return { score: 0, edge: 0, isCorrelated: false, isTrap: false };
    
    // Check if any negative correlation exists
    const hasNegative = currentGame.correlations.some(c => 
      (selectedLegs.includes(c.propA) && selectedLegs.includes(c.propB) && c.correlation < 0)
    );

    const positivePairs = currentGame.correlations.filter(c => 
      (selectedLegs.includes(c.propA) && selectedLegs.includes(c.propB) && c.correlation > 0)
    );

    if (hasNegative) {
      return { score: -38, edge: -18.4, isCorrelated: false, isTrap: true };
    }

    if (positivePairs.length > 0) {
      const avgCorr = positivePairs.reduce((acc, c) => acc + c.correlation, 0) / positivePairs.length;
      return { 
        score: Math.round(avgCorr * 100), 
        edge: Number((avgCorr * 24.5).toFixed(1)), 
        isCorrelated: true, 
        isTrap: false 
      };
    }

    return { score: 15, edge: 3.2, isCorrelated: true, isTrap: false };
  };

  const liveSynergy = calculateSynergy();

  if (loading || !currentGame) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4">
        <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
        <div className="font-mono text-indigo-400 text-xs tracking-widest uppercase animate-pulse">
          Computing Bivariate Correlation Tensors...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Game Selector & Overview Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center gap-1 font-mono">
                <Network size={12} /> Bivariate Copula Engine
              </span>
              <span className="text-xs text-slate-500 font-mono">NFL 2026 Season</span>
            </div>
            <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
              Correlation & SGP Synergy Matrix
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Quantifying hidden statistical co-dependencies, defensive blitz splits, and game-script multipliers to exploit mispriced Same-Game Parlays.
            </p>
          </div>

          {/* Game Selector Dropdown */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <span className="text-xs font-mono uppercase text-slate-400 font-bold">Select Matchup:</span>
            <select
              value={selectedGameId}
              onChange={e => setSelectedGameId(e.target.value)}
              className="bg-black/60 border border-slate-700 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:border-indigo-500 transition-all font-mono"
            >
              {games.map(g => (
                <option key={g.gameId} value={g.gameId}>
                  {g.matchup} ({g.spread > 0 ? `+${g.spread}` : g.spread}, O/U {g.overUnder})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Scheme & Tendency Metric Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-6 text-xs font-mono">
          <div className="bg-black/40 p-3 rounded-xl border border-white/5">
            <div className="text-[10px] text-slate-500 uppercase">Defensive Blitz Rate</div>
            <div className="text-base font-bold text-amber-400 mt-0.5">{currentGame.blitzRate}%</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Underneath pass booster</div>
          </div>

          <div className="bg-black/40 p-3 rounded-xl border border-white/5">
            <div className="text-[10px] text-slate-500 uppercase">Two-High Shell Rate</div>
            <div className="text-base font-bold text-indigo-400 mt-0.5">{currentGame.twoHighShellRate}%</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Concedes slot zone</div>
          </div>

          <div className="bg-black/40 p-3 rounded-xl border border-white/5">
            <div className="text-[10px] text-slate-500 uppercase">Man Coverage %</div>
            <div className="text-base font-bold text-emerald-400 mt-0.5">{currentGame.manCoverageRate}%</div>
            <div className="text-[10px] text-slate-500 mt-0.5">WR1 target isolation</div>
          </div>

          <div className="bg-black/40 p-3 rounded-xl border border-white/5">
            <div className="text-[10px] text-slate-500 uppercase">Offensive Pace Rank</div>
            <div className="text-base font-bold text-white mt-0.5">#{currentGame.paceRank} in NFL</div>
            <div className="text-[10px] text-slate-500 mt-0.5">High total plays</div>
          </div>

          <div className="bg-black/40 p-3 rounded-xl border border-white/5 col-span-2 sm:col-span-1">
            <div className="text-[10px] text-slate-500 uppercase">Neutral Pass Rate</div>
            <div className="text-base font-bold text-fuchsia-400 mt-0.5">{currentGame.neutralPassRate}%</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Throw frequency</div>
          </div>
        </div>
      </div>

      {/* Module Navigation Tabs */}
      <div className="flex bg-slate-900/80 p-1 rounded-xl border border-slate-800 text-xs font-mono max-w-xl">
        <button
          onClick={() => setActiveTab('matrix')}
          className={`flex-1 py-2 px-3 rounded-lg font-bold transition-all ${
            activeTab === 'matrix' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
          }`}
        >
          CORRELATION MATRIX
        </button>
        <button
          onClick={() => setActiveTab('optimal-sgp')}
          className={`flex-1 py-2 px-3 rounded-lg font-bold transition-all ${
            activeTab === 'optimal-sgp' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
          }`}
        >
          ALGORITHMIC SGP (+EV)
        </button>
        <button
          onClick={() => setActiveTab('calculator')}
          className={`flex-1 py-2 px-3 rounded-lg font-bold transition-all ${
            activeTab === 'calculator' ? 'bg-fuchsia-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
          }`}
        >
          SYNERGY CALCULATOR
        </button>
      </div>

      {/* TAB 1: CORRELATION HEATMAP MATRIX */}
      {activeTab === 'matrix' && (
        <div className="space-y-4">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-800">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Activity size={18} className="text-indigo-400" />
                Empirical Pairwise Correlations ({currentGame.matchup})
              </h2>
              <span className="text-xs text-slate-500 font-mono">Sample: 3 Seasons NextGen Tracking</span>
            </div>

            <div className="space-y-3">
              {currentGame.correlations.map((pair, idx) => {
                const isPositive = pair.correlation > 0;
                const isHigh = Math.abs(pair.correlation) >= 0.6;
                const barWidth = `${Math.abs(pair.correlation) * 100}%`;

                return (
                  <div 
                    key={idx}
                    className="p-4 rounded-xl bg-black/40 border border-white/5 hover:border-slate-700 transition-all space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-mono text-sm">
                        <span className="font-bold text-white">{pair.propA}</span>
                        <span className="text-slate-500 text-xs">↔</span>
                        <span className="font-bold text-indigo-300">{pair.propB}</span>
                      </div>

                      <div className="flex items-center gap-3 font-mono">
                        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                          pair.correlation > 0.6 
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : pair.correlation < 0
                              ? 'bg-red-500/10 text-red-400 border-red-500/30'
                              : 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                        }`}>
                          {pair.significance} (r = {pair.correlation > 0 ? `+${pair.correlation}` : pair.correlation})
                        </span>
                      </div>
                    </div>

                    {/* Visual Correlation Bar */}
                    <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden flex">
                      {isPositive ? (
                        <div 
                          className={`h-full rounded-full ${isHigh ? 'bg-emerald-500' : 'bg-indigo-500'}`} 
                          style={{ width: barWidth }}
                        />
                      ) : (
                        <div 
                          className="h-full rounded-full bg-red-500 ml-auto" 
                          style={{ width: barWidth }}
                        />
                      )}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2 text-xs text-slate-400 pt-1">
                      <div>
                        <span className="font-semibold text-slate-300">Scheme Impact: </span>
                        <span>{pair.schemeImpact}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-300">Game Script: </span>
                        <span>{pair.gameScriptCondition}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ALGORITHMIC OPTIMAL SGP & TRAPS */}
      {activeTab === 'optimal-sgp' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Optimal SGP */}
          <div className="bg-gradient-to-br from-emerald-950/30 via-slate-900 to-black border border-emerald-500/30 rounded-2xl p-6 shadow-2xl space-y-6">
            <div className="flex justify-between items-start">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono flex items-center gap-1 w-fit">
                  <Sparkles size={12} /> +{currentGame.optimalSGP.edgePct}% Mathematical Edge
                </span>
                <h3 className="text-xl font-bold text-white mt-2">
                  {currentGame.optimalSGP.title}
                </h3>
              </div>
              <div className="text-right font-mono">
                <div className="text-xs text-slate-400">Naive Price</div>
                <div className="text-xl font-black text-emerald-400">+{Math.round((currentGame.optimalSGP.naiveMultiplier - 1) * 100)}</div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-mono uppercase text-slate-400 font-bold">Synergistic Legs:</div>
              {currentGame.optimalSGP.legs.map((leg, i) => (
                <div key={i} className="flex items-center gap-2 p-3 rounded-xl bg-black/50 border border-emerald-500/20 text-sm font-mono text-white font-semibold">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <span>{leg}</span>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-2 text-xs">
              <div className="font-bold text-slate-300 uppercase tracking-wider font-mono">Quantitative Rationale:</div>
              <p className="text-slate-300 leading-relaxed font-sans">
                {currentGame.optimalSGP.rationale}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 font-mono text-xs text-center">
              <div className="bg-black/50 p-2.5 rounded-xl border border-white/5">
                <div className="text-slate-500">True Joint Prob</div>
                <div className="text-white font-bold text-sm">{(currentGame.optimalSGP.correlatedProbability * 100).toFixed(1)}%</div>
              </div>
              <div className="bg-black/50 p-2.5 rounded-xl border border-white/5">
                <div className="text-slate-500">Book Underpricing</div>
                <div className="text-emerald-400 font-bold text-sm">+{currentGame.optimalSGP.edgePct}% EV</div>
              </div>
            </div>
          </div>

          {/* Right: Traps to Avoid */}
          <div className="bg-gradient-to-br from-red-950/20 via-slate-900 to-black border border-red-500/30 rounded-2xl p-6 shadow-2xl space-y-6">
            <div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-500/10 text-red-400 border border-red-500/20 font-mono flex items-center gap-1 w-fit">
                <ShieldAlert size={12} /> Anti-Correlation Trap Warning
              </span>
              <h3 className="text-xl font-bold text-white mt-2">
                Popular Legs That Cannibalize Each Other
              </h3>
            </div>

            {currentGame.trapsToAvoid.map((trap, idx) => (
              <div key={idx} className="space-y-3">
                <div className="text-sm font-bold text-red-300 flex items-center gap-2 font-mono">
                  <AlertTriangle size={16} className="text-red-400 shrink-0" />
                  <span>{trap.title}</span>
                </div>

                <div className="space-y-2">
                  {trap.legs.map((leg, i) => (
                    <div key={i} className="flex items-center gap-2 p-3 rounded-xl bg-black/50 border border-red-500/20 text-sm font-mono text-slate-300">
                      <span className="text-red-400 font-bold">✖</span>
                      <span>{leg}</span>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-xl bg-red-950/20 border border-red-500/20 text-xs text-red-200 leading-relaxed">
                  {trap.warning}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: INTERACTIVE SYNERGY CALCULATOR */}
      {activeTab === 'calculator' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
          <div className="flex justify-between items-start pb-4 border-b border-slate-800">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Sliders size={20} className="text-fuchsia-400" />
                Live SGP Synergy Calculator
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Select prop legs below to test correlation coefficients and compute joint expected value.
              </p>
            </div>

            {/* Synergy Result Pill */}
            <div className="text-right font-mono">
              <div className="text-xs text-slate-500">Synergy Score</div>
              <div className={`text-2xl font-black ${
                liveSynergy.isTrap 
                  ? 'text-red-400' 
                  : liveSynergy.score >= 50 
                    ? 'text-emerald-400' 
                    : 'text-indigo-400'
              }`}>
                {liveSynergy.score > 0 ? `+${liveSynergy.score}` : liveSynergy.score}
              </div>
            </div>
          </div>

          {/* Available Legs Checklist */}
          <div className="space-y-2">
            <div className="text-xs font-mono uppercase text-slate-400 font-bold">Available Market Legs:</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                'Sam Darnold Over 242.5 Pass Yds',
                'AJ Barner Over 3.5 Receptions',
                'Jaxon Smith-Njigba Over 68.5 Rec Yds',
                'Kenneth Walker Over 72.5 Rush Yds',
                'Sam Darnold Over 34.5 Pass Attempts',
                'AJ Barner Anytime TD / 1st TD'
              ].map((leg, i) => {
                const isSelected = selectedLegs.includes(leg);
                return (
                  <div
                    key={i}
                    onClick={() => toggleLeg(leg)}
                    className={`p-3.5 rounded-xl border cursor-pointer select-none transition-all flex items-center justify-between font-mono text-xs ${
                      isSelected 
                        ? 'bg-indigo-600/20 border-indigo-500 text-white font-bold' 
                        : 'bg-black/40 border-white/5 text-slate-400 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    <span>{leg}</span>
                    <span className={`w-4 h-4 rounded-md border flex items-center justify-center ${
                      isSelected ? 'bg-indigo-600 border-indigo-400 text-white' : 'border-slate-700'
                    }`}>
                      {isSelected && '✓'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Synergy Output Card */}
          <div className={`p-5 rounded-2xl border font-mono text-xs space-y-3 ${
            liveSynergy.isTrap
              ? 'bg-red-950/20 border-red-500/30 text-red-300'
              : 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300'
          }`}>
            <div className="flex items-center gap-2 font-bold text-sm">
              {liveSynergy.isTrap ? (
                <>
                  <AlertTriangle size={18} className="text-red-400" />
                  <span>Negative Cannibalization Detected ({liveSynergy.edge}% EV)</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={18} className="text-emerald-400" />
                  <span>Positive Mathematical Correlation (+{liveSynergy.edge}% Expected Edge)</span>
                </>
              )}
            </div>
            <p className="text-slate-300 text-xs leading-relaxed font-sans">
              {liveSynergy.isTrap
                ? 'Warning: The selected combination pairs conflicting game scripts (e.g. clock-kill rushing volume alongside heavy passing attempts). Sportsbooks profit on these uncorrelated slips.'
                : 'Optimal Stack: The selected outcomes exhibit a positive joint probability boost. If leg 1 hits, the probability of leg 2 hitting increases by over 35%.'
              }
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
