'use client';

import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  AlertTriangle, 
  TrendingUp, 
  DollarSign, 
  PieChart, 
  CheckCircle2, 
  BarChart3, 
  Layers, 
  RefreshCw 
} from 'lucide-react';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import GlobalNavbar from '@/components/GlobalNavbar';
import { QuantLoadingSkeleton, QuantErrorBanner } from '@/components/common/QuantFetchState';

interface PlayerExposure {
  name: string;
  team: string;
  position: string;
  draftkingsExposurePct: number;
  fanduelExposurePct: number;
  underdogExposurePct: number;
  aggregateExposurePct: number;
  totalDollarsCommitted: number;
  maxExposureCapPct: number;
  isOverExposed: boolean;
  correlationRiskScore: number;
}

interface PortfolioData {
  syndicateName: string;
  totalBankroll: number;
  totalActiveWagers: number;
  sharpeRatio: number;
  sortinoRatio: number;
  maxDrawdownPct: number;
  winRatePct: number;
  playerExposures: PlayerExposure[];
}

export default function SyndicatePortfolioPage() {
  const [data, setData] = useState<PortfolioData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [rebalanced, setRebalanced] = useState<boolean>(false);

  const loadPortfolio = () => {
    setLoading(true);
    setFetchError(null);
    fetch('/api/syndicate-portfolio')
      .then((res) => {
        if (!res.ok) throw new Error(`Portfolio exposure error (${res.status})`);
        return res.json();
      })
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err: any) => {
        setFetchError(err.message || 'Unable to load syndicate portfolio exposure.');
        setLoading(false);
      });
  };

  useEffect(() => {
    loadPortfolio();
  }, []);

  const handleRebalance = () => {
    if (!data) return;
    const rebalancedExposures = data.playerExposures.map(p => {
      if (p.isOverExposed) {
        return {
          ...p,
          aggregateExposurePct: p.maxExposureCapPct,
          isOverExposed: false,
          totalDollarsCommitted: (data.totalBankroll * p.maxExposureCapPct) / 100,
        };
      }
      return p;
    });

    setData({
      ...data,
      playerExposures: rebalancedExposures,
    });
    setRebalanced(true);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-purple-500/10 text-purple-400 border border-purple-500/30">
                MULTI-PLATFORM RISK CONTROLLER
              </span>
              <span className="text-xs text-slate-500 font-mono">DraftKings · FanDuel · Underdog</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              Syndicate Portfolio & Cross-Platform Exposure Hub
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Real-time portfolio variance decomposition, covariance risk guardrails, and Sharpe/Sortino tracking across $100k+ tournament and prop volume.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleRebalance}
              disabled={rebalanced}
              className={`py-2 px-3.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-md ${
                rebalanced
                  ? 'bg-emerald-600 text-white cursor-default'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950 active:scale-95'
              }`}
            >
              {rebalanced ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Portfolio Rebalanced
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Auto-Trim Over-Exposures
                </>
              )}
            </button>
          </div>
        </div>

        {/* Portfolio Health KPIs */}
        {loading && <QuantLoadingSkeleton rows={3} />}
        {fetchError && <QuantErrorBanner message={fetchError} onRetry={loadPortfolio} />}
        {data && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Bankroll</div>
              <div className="text-2xl font-black text-white font-mono mt-1">
                ${data.totalBankroll.toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">Multi-account syndicated pool</div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow">
              <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center gap-1">
                Sharpe Ratio
                <QuantTooltip term="Sharpe Ratio" showIcon={false} />
              </div>
              <div className="text-2xl font-black text-emerald-400 font-mono mt-1">
                {data.sharpeRatio.toFixed(2)}
              </div>
              <div className="text-[10px] text-emerald-500 mt-1">Top 1% institutional tier (&gt;2.0)</div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Sortino Ratio</div>
              <div className="text-2xl font-black text-cyan-400 font-mono mt-1">
                {data.sortinoRatio.toFixed(2)}
              </div>
              <div className="text-[10px] text-cyan-500 mt-1">Downside deviation penalizer</div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Max Drawdown</div>
              <div className="text-2xl font-black text-purple-400 font-mono mt-1">
                {data.maxDrawdownPct.toFixed(1)}%
              </div>
              <div className="text-[10px] text-slate-500 mt-1">Peak-to-trough historical drop</div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Win Rate (Props)</div>
              <div className="text-2xl font-black text-white font-mono mt-1">
                {data.winRatePct.toFixed(1)}%
              </div>
              <div className="text-[10px] text-emerald-400 mt-1">+10.4% above break-even</div>
            </div>

          </div>
        )}

        {/* Aggregated Player Exposure Matrix */}
        {data && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <PieChart className="w-5 h-5 text-purple-400" />
                  Cross-Platform Aggregate Exposure Matrix
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Combines tournament ownership across DraftKings, FanDuel, and Underdog to prevent ruinous black-swan injuries.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px] font-sans">
                    <th className="py-3 px-4">Player</th>
                    <th className="py-3 px-3">DraftKings</th>
                    <th className="py-3 px-3">FanDuel</th>
                    <th className="py-3 px-3">Underdog</th>
                    <th className="py-3 px-3">Combined Exp</th>
                    <th className="py-3 px-3">Max Cap</th>
                    <th className="py-3 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {data.playerExposures.map(player => (
                    <tr key={player.name} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-sans">
                        <div className="font-bold text-white text-sm">{player.name}</div>
                        <div className="text-slate-400 text-xs font-mono">{player.team} · {player.position}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-300">{player.draftkingsExposurePct}%</td>
                      <td className="py-3 px-3 text-slate-300">{player.fanduelExposurePct}%</td>
                      <td className="py-3 px-3 text-slate-300">{player.underdogExposurePct}%</td>
                      <td className="py-3 px-3">
                        <span className={`text-sm font-bold ${player.isOverExposed ? 'text-red-400' : 'text-emerald-400'}`}>
                          {player.aggregateExposurePct}%
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-400">{player.maxExposureCapPct}%</td>
                      <td className="py-3 px-3 font-sans">
                        {player.isOverExposed ? (
                          <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 font-bold text-[10px] border border-red-500/40 flex items-center gap-1 w-fit">
                            <AlertTriangle className="w-3 h-3 text-red-400" />
                            OVER CAP (Trim Suggested)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold text-[10px] border border-emerald-500/20 flex items-center gap-1 w-fit">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            WITHIN TOLERANCE
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
