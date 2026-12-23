'use client';

import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Search, Sparkles } from 'lucide-react';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import { LiveComparisonToolbar } from '@/components/common/LiveComparisonToolbar';
import { RankingsControlBar } from '@/components/common/RankingsControlBar';
import { ColumnRankToggle, RankBadge } from '@/components/common/RankBadge';
import {
  type LiveComparisonPrefsApi,
  useLiveComparisonPreferences,
} from '@/hooks/useLiveComparisonPreferences';
import { useDataPointRankings } from '@/hooks/useDataPointRankings';
import {
  computeDatasetRankingLookup,
  type MetricRankResult,
} from '@/lib/quant/dataPointRankingEngine';
import type { LiveModelComparisonPayload } from '@/lib/quant/liveModelComparisonEngine';
import { PACE_BADGE_STYLES } from '@/components/quant-ledger/LiveModelComparisonMatrix';
import type { FormulatedBetPrediction } from '@/lib/quant/nflSlateLedgerEngine';
import type { PredictionTargetType } from '@/lib/quant/predictionExplainabilityEngine';

interface PlayerPropsBoardProps {
  bets: FormulatedBetPrediction[];
  initialGameFilter?: string;
  livePayload?: LiveModelComparisonPayload | null;
  prefs?: LiveComparisonPrefsApi;
  syncingLive?: boolean;
  onSyncLive?: () => void;
  onExplainPrediction?: (targetId: string, targetType: PredictionTargetType) => void;
}

type SortKey = 'edgePct' | 'kellyUnits' | 'modelProb' | 'sportsbookLine' | 'modelProjection';

const TIER_BADGE: Record<FormulatedBetPrediction['confidenceTier'], string> = {
  ELITE: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  STRONG: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  LEAN: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  PASS: 'bg-slate-800 text-slate-400 border-slate-700',
};

export function PlayerPropsBoard({
  bets,
  initialGameFilter = 'ALL',
  livePayload,
  prefs,
  syncingLive,
  onSyncLive,
  onExplainPrediction,
}: PlayerPropsBoardProps) {
  const fallbackPrefs = useLiveComparisonPreferences();
  const activePrefs = prefs || fallbackPrefs;
  const showLiveColumns = activePrefs.viewMode !== 'model_only';
  const showCol = (id: string) => {
    if (!activePrefs.isColumnVisible('player_props', id)) return false;
    if (!showLiveColumns && (id.startsWith('live_') || id.startsWith('delta_'))) {
      return false;
    }
    return true;
  };
  const propBets = useMemo(
    () => bets.filter((b) => b.category === 'PLAYER_PROP'),
    [bets]
  );

  const [gameFilter, setGameFilter] = useState(initialGameFilter);
  const [marketFilter, setMarketFilter] = useState('ALL');
  const [posFilter, setPosFilter] = useState('ALL');
  const [minEdge, setMinEdge] = useState(0);
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('edgePct');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const rankings = useDataPointRankings();

  const displayedMetricIds = useMemo(() => {
    const ids: string[] = [];
    if (showCol('book_line')) ids.push('bet_bookLine');
    if (showCol('model_mean_std')) ids.push('bet_modelProj');
    if (showCol('win_prob')) ids.push('bet_winProb');
    if (showCol('ev_edge')) ids.push('bet_edgePct');
    if (showCol('kelly_units')) ids.push('bet_kellyUnits');
    return ids;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePrefs.visibleColumnsByDomain, showLiveColumns]);

  const rankByBetId = useMemo(() => {
    const raw = computeDatasetRankingLookup(propBets, [
      { metricId: 'bet_bookLine', accessor: (b) => b.sportsbookLine },
      { metricId: 'bet_modelProj', accessor: (b) => b.modelProjection },
      { metricId: 'bet_winProb', accessor: (b) => b.modelProb * 100 },
      { metricId: 'bet_edgePct', accessor: (b) => b.edgePct },
      { metricId: 'bet_kellyUnits', accessor: (b) => b.kellyUnits },
    ]);
    const map: Record<string, Record<string, MetricRankResult | null>> = {};
    propBets.forEach((bet, idx) => {
      const entry: Record<string, MetricRankResult | null> = {};
      for (const mId of Object.keys(raw)) {
        entry[mId] = raw[mId]?.[idx] ?? null;
      }
      map[bet.betId] = entry;
    });
    return map;
  }, [propBets]);

  const gamesList = useMemo(() => {
    const ids = Array.from(new Set(propBets.map((b) => b.gameId)));
    return ['ALL', ...ids];
  }, [propBets]);

  const marketsList = useMemo(() => {
    const mkts = Array.from(new Set(propBets.map((b) => b.market)));
    return ['ALL', ...mkts];
  }, [propBets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return propBets
      .filter((b) => {
        if (gameFilter !== 'ALL' && b.gameId !== gameFilter) return false;
        if (marketFilter !== 'ALL' && b.market !== marketFilter) return false;
        if (posFilter !== 'ALL' && b.position !== posFilter) return false;
        if (b.edgePct < minEdge) return false;
        if (
          q &&
          !(b.playerName || '').toLowerCase().includes(q) &&
          !b.team.toLowerCase().includes(q) &&
          !b.market.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = a[sortKey] - b[sortKey];
        return sortDir === 'asc' ? diff : -diff;
      });
  }, [propBets, gameFilter, marketFilter, posFilter, minEdge, search, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Game', 'Player', 'Pos', 'Team', 'Market', 'Pick', 'Book Line', 'Odds',
      'Model Mean', 'Model Std', 'Model Prob%', 'Implied Prob%', 'Edge%', 'Kelly Units', 'Tier', 'Status', 'Actual', 'Outcome',
    ];
    const rows = filtered.map((b) => [
      b.gameId, b.playerName || '', b.position || '', b.team, b.market, b.pick,
      b.sportsbookLine, b.oddsAmerican, b.modelProjection, b.modelStdDev,
      (b.modelProb * 100).toFixed(1), (b.impliedProb * 100).toFixed(1),
      b.edgePct, b.kellyUnits, b.confidenceTier, b.status, b.actualValue ?? '', b.outcome ?? '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fantasyquant-week14-player-props.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Filter Controls */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 min-w-[200px]">
            <Search size={13} className="text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search player, team, market..."
              className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-full"
            />
          </div>

          <select
            aria-label="Filter props by game"
            value={gameFilter}
            onChange={(e) => setGameFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200"
          >
            {gamesList.map((g) => (
              <option key={g} value={g}>
                {g === 'ALL' ? 'All 14 Games' : g.replace('2026_14_', '').replace('_', ' @ ')}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter props by market"
            value={marketFilter}
            onChange={(e) => setMarketFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200"
          >
            {marketsList.map((m) => (
              <option key={m} value={m}>
                {m === 'ALL' ? 'All Markets' : m}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter props by position"
            value={posFilter}
            onChange={(e) => setPosFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200"
          >
            {['ALL', 'QB', 'RB', 'WR', 'TE'].map((pos) => (
              <option key={pos} value={pos}>
                {pos === 'ALL' ? 'All Positions' : pos}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter props by minimum edge"
            value={minEdge}
            onChange={(e) => setMinEdge(Number(e.target.value))}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200"
          >
            <option value={0}>Any Edge (&gt;= 0%)</option>
            <option value={2}>+EV &gt;= 2%</option>
            <option value={4}>Strong &gt;= 4%</option>
            <option value={6.5}>Elite &gt;= 6.5%</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-mono font-bold transition-colors"
        >
          <Download size={13} /> Export Props ({filtered.length})
        </button>
      </div>

      <LiveComparisonToolbar
        domain="player_props"
        prefs={activePrefs}
        syncedAtIso={livePayload?.syncedAtIso}
        liveSourceSummary={livePayload?.liveSourceSummary}
        liveGamesCount={livePayload?.summaryStats.liveGamesCount ?? 0}
        finalGamesCount={livePayload?.summaryStats.finalGamesCount ?? 1}
        syncing={syncingLive}
        onSyncNow={onSyncLive}
        compact
      />

      <RankingsControlBar
        rankings={rankings}
        displayedMetricIds={displayedMetricIds}
        primaryCategories={['betting_props']}
        contextLabel="Player Props"
      />

      {/* Props Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 overflow-x-auto">
        <table className="w-full text-xs font-mono">
          <thead>
            <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
              <th className="pb-3 px-2 text-left">Player &amp; Matchup</th>
              <th className="pb-3 px-2 text-left">Market / Pick</th>
              {showCol('book_line') && (
                <th className="pb-3 px-2 text-right">
                  <span className="inline-flex items-center gap-0.5">
                    <button type="button" onClick={() => toggleSort('sportsbookLine')} className="inline-flex items-center gap-1 hover:text-white">
                      Book Line <ArrowUpDown size={10} />
                    </button>
                    <ColumnRankToggle metricId="bet_bookLine" mode={rankings.getMetricMode('bet_bookLine')} onCycle={rankings.cycleMetricMode} />
                  </span>
                </th>
              )}
              {showCol('model_mean_std') && (
                <th className="pb-3 px-2 text-right">
                  <span className="inline-flex items-center gap-0.5">
                    <button type="button" onClick={() => toggleSort('modelProjection')} className="inline-flex items-center gap-1 hover:text-white">
                      Model μ ± σ <ArrowUpDown size={10} />
                    </button>
                    <ColumnRankToggle metricId="bet_modelProj" mode={rankings.getMetricMode('bet_modelProj')} onCycle={rankings.cycleMetricMode} />
                  </span>
                </th>
              )}
              {showCol('live_actual') && <th className="pb-3 px-2 text-right text-emerald-300">Live Actual</th>}
              {showCol('live_pace') && <th className="pb-3 px-2 text-right text-purple-300">Live Pace</th>}
              {showCol('delta_vs_model') && <th className="pb-3 px-2 text-right">Δ vs Model</th>}
              {showCol('delta_vs_line') && <th className="pb-3 px-2 text-right">Δ vs Line</th>}
              {showCol('win_prob') && (
                <th className="pb-3 px-2 text-right">
                  <span className="inline-flex items-center gap-1">
                    <button type="button" onClick={() => toggleSort('modelProb')} className="inline-flex items-center gap-1 hover:text-white">
                      Win Prob <ArrowUpDown size={10} />
                    </button>
                    <ColumnRankToggle metricId="bet_winProb" mode={rankings.getMetricMode('bet_winProb')} onCycle={rankings.cycleMetricMode} />
                  </span>
                </th>
              )}
              {showCol('ev_edge') && (
                <th className="pb-3 px-2 text-right">
                  <span className="inline-flex items-center gap-1">
                    <button type="button" onClick={() => toggleSort('edgePct')} className="inline-flex items-center gap-1 hover:text-white">
                      +EV Edge <ArrowUpDown size={10} />
                    </button>
                    <QuantTooltip termKey="ev" />
                    <ColumnRankToggle metricId="bet_edgePct" mode={rankings.getMetricMode('bet_edgePct')} onCycle={rankings.cycleMetricMode} />
                  </span>
                </th>
              )}
              {showCol('kelly_units') && (
                <th className="pb-3 px-2 text-right">
                  <span className="inline-flex items-center gap-1">
                    <button type="button" onClick={() => toggleSort('kellyUnits')} className="inline-flex items-center gap-1 hover:text-white">
                      Kelly (u) <ArrowUpDown size={10} />
                    </button>
                    <QuantTooltip termKey="kelly_criterion" />
                    <ColumnRankToggle metricId="bet_kellyUnits" mode={rankings.getMetricMode('bet_kellyUnits')} onCycle={rankings.cycleMetricMode} />
                  </span>
                </th>
              )}
              {showCol('tier') && <th className="pb-3 px-2 text-center">Tier</th>}
              {showCol('live_status') && <th className="pb-3 px-2 text-right">Status / Result</th>}
              {onExplainPrediction && <th className="pb-3 px-2 text-right">Why</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.map((b) => {
              const comp = livePayload?.propComparisons?.[b.betId];
              return (
              <tr key={b.betId} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                <td className="py-3 px-2 text-left">
                  <div className="font-sans font-bold text-white">{b.playerName}</div>
                  <div className="text-[10px] text-slate-400">
                    {b.position} · {b.team} vs {b.opponent}
                  </div>
                </td>
                <td className="py-3 px-2 text-left">
                  <div className="text-slate-200 font-bold">{b.market}</div>
                  <div className="text-[11px] text-cyan-300 font-bold">
                    {b.pick} ({b.oddsAmerican > 0 ? `+${b.oddsAmerican}` : b.oddsAmerican})
                  </div>
                </td>
                {showCol('book_line') && (
                  <td className="py-3 px-2 text-right text-slate-300">
                    <div>{b.sportsbookLine}</div>
                    <RankBadge info={rankByBetId[b.betId]?.bet_bookLine} mode={rankings.getMetricMode('bet_bookLine')} compact />
                  </td>
                )}
                {showCol('model_mean_std') && (
                  <td className="py-3 px-2 text-right">
                    <div>
                      <span className="text-white font-bold">{b.modelProjection}</span>{' '}
                      <span className="text-slate-500">±{b.modelStdDev}</span>
                    </div>
                    <RankBadge info={rankByBetId[b.betId]?.bet_modelProj} mode={rankings.getMetricMode('bet_modelProj')} compact />
                  </td>
                )}
                {showCol('live_actual') && (
                  <td className="py-3 px-2 text-right text-white font-bold">
                    {comp && comp.clockState !== 'PRE_GAME' ? comp.liveActual : '—'}
                  </td>
                )}
                {showCol('live_pace') && (
                  <td className="py-3 px-2 text-right text-purple-300 font-bold">
                    {comp ? comp.livePace : b.modelProjection}
                  </td>
                )}
                {showCol('delta_vs_model') && (
                  <td
                    className={`py-3 px-2 text-right font-bold ${
                      !comp || comp.clockState === 'PRE_GAME'
                        ? 'text-slate-500'
                        : comp.deltaVsModel >= 0
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                    }`}
                  >
                    {comp && comp.clockState !== 'PRE_GAME'
                      ? `${comp.deltaVsModel >= 0 ? '+' : ''}${comp.deltaVsModel}`
                      : '—'}
                  </td>
                )}
                {showCol('delta_vs_line') && (
                  <td
                    className={`py-3 px-2 text-right font-bold ${
                      !comp || comp.clockState === 'PRE_GAME'
                        ? 'text-slate-500'
                        : comp.deltaVsLine >= 0
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                    }`}
                  >
                    {comp && comp.clockState !== 'PRE_GAME'
                      ? `${comp.deltaVsLine >= 0 ? '+' : ''}${comp.deltaVsLine}`
                      : '—'}
                  </td>
                )}
                {showCol('win_prob') && (
                  <td className="py-3 px-2 text-right text-slate-300">
                    <div>
                      {(b.modelProb * 100).toFixed(1)}%{' '}
                      <span className="text-slate-500 text-[10px]">vs {(b.impliedProb * 100).toFixed(1)}%</span>
                    </div>
                    <RankBadge info={rankByBetId[b.betId]?.bet_winProb} mode={rankings.getMetricMode('bet_winProb')} compact />
                  </td>
                )}
                {showCol('ev_edge') && (
                  <td className={`py-3 px-2 text-right font-black ${b.edgePct >= 4 ? 'text-emerald-400' : b.edgePct > 0 ? 'text-cyan-300' : 'text-slate-400'}`}>
                    <div>{b.edgePct > 0 ? '+' : ''}{b.edgePct.toFixed(1)}%</div>
                    <RankBadge info={rankByBetId[b.betId]?.bet_edgePct} mode={rankings.getMetricMode('bet_edgePct')} compact />
                  </td>
                )}
                {showCol('kelly_units') && (
                  <td className="py-3 px-2 text-right text-amber-300 font-bold">
                    <div>{b.kellyUnits.toFixed(2)}u</div>
                    <RankBadge info={rankByBetId[b.betId]?.bet_kellyUnits} mode={rankings.getMetricMode('bet_kellyUnits')} compact />
                  </td>
                )}
                {showCol('tier') && (
                  <td className="py-3 px-2 text-center">
                    <span className={`px-2 py-0.5 rounded border text-[9px] font-bold ${TIER_BADGE[b.confidenceTier]}`}>
                      {b.confidenceTier}
                    </span>
                  </td>
                )}
                {showCol('live_status') && (
                  <td className="py-3 px-2 text-right">
                    {b.status === 'GRADED' ? (
                      <span className={`font-bold ${b.outcome === 'WIN' ? 'text-emerald-400' : b.outcome === 'LOSS' ? 'text-rose-400' : 'text-slate-400'}`}>
                        {b.outcome} ({b.actualValue}) · {b.profitUnits && b.profitUnits >= 0 ? `+${b.profitUnits}` : b.profitUnits}u
                      </span>
                    ) : comp && comp.clockState !== 'PRE_GAME' ? (
                      <span className={`rounded border px-2 py-0.5 text-[9px] font-bold ${PACE_BADGE_STYLES[comp.liveStatus]}`}>
                        {comp.liveStatus} ({comp.clockLabel})
                      </span>
                    ) : (
                      <span className="text-slate-500">LOCKED PRE-KICK</span>
                    )}
                  </td>
                )}
                {onExplainPrediction && (
                  <td className="py-3 px-2 text-right">
                    <button
                      type="button"
                      onClick={() => onExplainPrediction(b.betId, 'PLAYER_PROP')}
                      className="inline-flex items-center gap-1 rounded-md border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1 text-[10px] font-semibold text-indigo-300 hover:bg-indigo-500/25"
                    >
                      <Sparkles size={10} /> Explain
                    </button>
                  </td>
                )}
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
