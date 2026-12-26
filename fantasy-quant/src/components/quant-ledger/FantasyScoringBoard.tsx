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
import type { MultiFormatFantasyProjection } from '@/lib/quant/nflSlateLedgerEngine';
import type { PredictionTargetType } from '@/lib/quant/predictionExplainabilityEngine';

interface FantasyScoringBoardProps {
  projections: MultiFormatFantasyProjection[];
  initialGameFilter?: string;
  livePayload?: LiveModelComparisonPayload | null;
  prefs?: LiveComparisonPrefsApi;
  syncingLive?: boolean;
  onSyncLive?: () => void;
  onExplainPrediction?: (targetId: string, targetType: PredictionTargetType) => void;
}

type ScoringFormatKey = 'pprProj' | 'halfPprProj' | 'stdProj' | 'tepProj' | 'pass6Proj' | 'ceilingP90' | 'dkValuePer1k';

export function FantasyScoringBoard({
  projections,
  initialGameFilter = 'ALL',
  livePayload,
  prefs,
  syncingLive,
  onSyncLive,
  onExplainPrediction,
}: FantasyScoringBoardProps) {
  const fallbackPrefs = useLiveComparisonPreferences();
  const activePrefs = prefs || fallbackPrefs;
  const showLiveColumns = activePrefs.viewMode !== 'model_only';
  const showCol = (id: string) => {
    if (!activePrefs.isColumnVisible('fantasy_projections', id)) return false;
    if (!showLiveColumns && (id.startsWith('live_') || id.startsWith('delta_'))) {
      return false;
    }
    return true;
  };
  const [posFilter, setPosFilter] = useState<'ALL' | 'QB' | 'RB' | 'WR' | 'TE'>('ALL');
  const [gameFilter, setGameFilter] = useState(initialGameFilter);
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<ScoringFormatKey>('pprProj');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const rankings = useDataPointRankings();

  const displayedMetricIds = useMemo(() => {
    const ids: string[] = [];
    if (showCol('ppr')) ids.push('fant_ppr');
    if (showCol('half_ppr')) ids.push('fant_halfPpr');
    if (showCol('std')) ids.push('fant_std');
    if (showCol('tep')) ids.push('fant_tep');
    if (showCol('pass6')) ids.push('fant_pass6');
    if (showCol('p10_p90')) ids.push('fant_floorP10', 'fant_ceilingP90');
    if (showCol('dfs_value')) ids.push('fant_dkValue', 'fant_fdValue');
    return ids;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePrefs.visibleColumnsByDomain, showLiveColumns]);

  const rankByProjId = useMemo(() => {
    const raw = computeDatasetRankingLookup(projections, [
      { metricId: 'fant_ppr', accessor: (r) => r.pprProj },
      { metricId: 'fant_halfPpr', accessor: (r) => r.halfPprProj },
      { metricId: 'fant_std', accessor: (r) => r.stdProj },
      { metricId: 'fant_tep', accessor: (r) => r.tepProj },
      { metricId: 'fant_pass6', accessor: (r) => r.pass6Proj },
      { metricId: 'fant_floorP10', accessor: (r) => r.floorP10 },
      { metricId: 'fant_ceilingP90', accessor: (r) => r.ceilingP90 },
      { metricId: 'fant_dkValue', accessor: (r) => r.dkValuePer1k },
      { metricId: 'fant_fdValue', accessor: (r) => r.fdValuePer1k },
    ]);
    const map: Record<string, Record<string, MetricRankResult | null>> = {};
    projections.forEach((proj, idx) => {
      const entry: Record<string, MetricRankResult | null> = {};
      for (const mId of Object.keys(raw)) {
        entry[mId] = raw[mId]?.[idx] ?? null;
      }
      map[proj.projId] = entry;
    });
    return map;
  }, [projections]);

  const gamesList = useMemo(
    () => ['ALL', ...Array.from(new Set(projections.map((p) => p.gameId)))],
    [projections]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projections
      .filter((p) => {
        if (posFilter !== 'ALL' && p.position !== posFilter) return false;
        if (gameFilter !== 'ALL' && p.gameId !== gameFilter) return false;
        if (q && !p.playerName.toLowerCase().includes(q) && !p.team.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = a[sortKey] - b[sortKey];
        return sortDir === 'asc' ? diff : -diff;
      });
  }, [projections, posFilter, gameFilter, search, sortKey, sortDir]);

  const toggleSort = (key: ScoringFormatKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Player', 'Pos', 'Team', 'Opp', 'PPR', 'Half-PPR', 'Standard', 'TE-Prem', '6pt-PassTD',
      'P10 Floor', 'P90 Ceiling', 'DK Salary', 'DK Val', 'FD Salary', 'FD Val', 'Actual PPR', 'MAE Error',
    ];
    const rows = filtered.map((p) => [
      p.playerName, p.position, p.team, p.opponent, p.pprProj, p.halfPprProj, p.stdProj,
      p.tepProj, p.pass6Proj, p.floorP10, p.ceilingP90, p.dkSalary, p.dkValuePer1k,
      p.fdSalary, p.fdValuePer1k, p.actualPpr ?? '', p.absErrorPpr ?? '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fantasyquant-week14-all-scoring-projections.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const fmtStats = (p: MultiFormatFantasyProjection) => {
    const s = p.statLine;
    if (p.position === 'QB') {
      return `${s.passYds} PaYds · ${s.passTds} TD · ${s.rushYds} RuYds`;
    }
    if (p.position === 'RB') {
      return `${s.rushYds} RuYds · ${s.rec} Rec · ${s.recYds} ReYds · ${(s.rushTds + s.recTds).toFixed(2)} TD`;
    }
    return `${s.targets} Tgt · ${s.rec} Rec · ${s.recYds} ReYds · ${s.recTds.toFixed(2)} TD`;
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 min-w-[200px]">
            <Search size={13} className="text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search player or team..."
              className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-full"
            />
          </div>

          <div className="flex gap-1">
            {(['ALL', 'QB', 'RB', 'WR', 'TE'] as const).map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => setPosFilter(pos)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono ${
                  posFilter === pos
                    ? 'bg-purple-600 text-white font-bold'
                    : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {pos}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter fantasy scoring by game"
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
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-mono font-bold transition-colors"
        >
          <Download size={13} /> Export Fantasy CSV ({filtered.length})
        </button>
      </div>

      <LiveComparisonToolbar
        domain="fantasy_projections"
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
        primaryCategories={['fantasy_scoring']}
        contextLabel="Fantasy Scoring"
      />

      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 overflow-x-auto">
        <table className="w-full text-xs font-mono">
          <thead>
            <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
              <th className="pb-3 px-2 text-left">Player &amp; Projected Stat Line</th>
              {showCol('ppr') && (
                <th className="pb-3 px-2 text-right">
                  <span className="inline-flex items-center gap-0.5">
                    <button type="button" onClick={() => toggleSort('pprProj')} className="inline-flex items-center gap-1 hover:text-white">
                      Full PPR <ArrowUpDown size={10} />
                    </button>
                    <ColumnRankToggle metricId="fant_ppr" mode={rankings.getMetricMode('fant_ppr')} onCycle={rankings.cycleMetricMode} />
                  </span>
                </th>
              )}
              {showCol('half_ppr') && (
                <th className="pb-3 px-2 text-right">
                  <span className="inline-flex items-center gap-0.5">
                    <button type="button" onClick={() => toggleSort('halfPprProj')} className="inline-flex items-center gap-1 hover:text-white">
                      Half-PPR <ArrowUpDown size={10} />
                    </button>
                    <ColumnRankToggle metricId="fant_halfPpr" mode={rankings.getMetricMode('fant_halfPpr')} onCycle={rankings.cycleMetricMode} />
                  </span>
                </th>
              )}
              {showCol('std') && (
                <th className="pb-3 px-2 text-right">
                  <span className="inline-flex items-center gap-0.5">
                    <button type="button" onClick={() => toggleSort('stdProj')} className="inline-flex items-center gap-1 hover:text-white">
                      Standard <ArrowUpDown size={10} />
                    </button>
                    <ColumnRankToggle metricId="fant_std" mode={rankings.getMetricMode('fant_std')} onCycle={rankings.cycleMetricMode} />
                  </span>
                </th>
              )}
              {showCol('tep') && (
                <th className="pb-3 px-2 text-right">
                  <span className="inline-flex items-center gap-1">
                    <button type="button" onClick={() => toggleSort('tepProj')} className="inline-flex items-center gap-1 hover:text-white">
                      TE-Prem <ArrowUpDown size={10} />
                    </button>
                    <QuantTooltip termKey="te_premium_scoring" />
                    <ColumnRankToggle metricId="fant_tep" mode={rankings.getMetricMode('fant_tep')} onCycle={rankings.cycleMetricMode} />
                  </span>
                </th>
              )}
              {showCol('pass6') && (
                <th className="pb-3 px-2 text-right">
                  <span className="inline-flex items-center gap-0.5">
                    <button type="button" onClick={() => toggleSort('pass6Proj')} className="inline-flex items-center gap-1 hover:text-white">
                      6pt PassTD <ArrowUpDown size={10} />
                    </button>
                    <ColumnRankToggle metricId="fant_pass6" mode={rankings.getMetricMode('fant_pass6')} onCycle={rankings.cycleMetricMode} />
                  </span>
                </th>
              )}
              {showCol('p10_p90') && (
                <th className="pb-3 px-2 text-right">
                  <span className="inline-flex items-center gap-0.5">
                    <button type="button" onClick={() => toggleSort('ceilingP90')} className="inline-flex items-center gap-1 hover:text-white">
                      P10 – P90 <ArrowUpDown size={10} />
                    </button>
                    <ColumnRankToggle metricId="fant_ceilingP90" mode={rankings.getMetricMode('fant_ceilingP90')} onCycle={rankings.cycleMetricMode} />
                  </span>
                </th>
              )}
              {showCol('dfs_value') && (
                <th className="pb-3 px-2 text-right">
                  <span className="inline-flex items-center gap-0.5">
                    <button type="button" onClick={() => toggleSort('dkValuePer1k')} className="inline-flex items-center gap-1 hover:text-white">
                      DK / FD Val <ArrowUpDown size={10} />
                    </button>
                    <ColumnRankToggle metricId="fant_dkValue" mode={rankings.getMetricMode('fant_dkValue')} onCycle={rankings.cycleMetricMode} />
                  </span>
                </th>
              )}
              {showCol('live_fantasy_pts') && <th className="pb-3 px-2 text-right text-emerald-300">Live PPR</th>}
              {showCol('live_fantasy_pace') && <th className="pb-3 px-2 text-right text-purple-300">Live Pace</th>}
              {showCol('live_stat_line') && <th className="pb-3 px-2 text-right">Live Box</th>}
              {showCol('delta_vs_model') && <th className="pb-3 px-2 text-right">Δ vs Model</th>}
              {showCol('live_clock_status') && <th className="pb-3 px-2 text-right">Actual / Status</th>}
              {onExplainPrediction && <th className="pb-3 px-2 text-right">Why</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => {
              const comp = livePayload?.fantasyComparisons?.[p.projId];
              const ls = comp?.liveStatLine;
              return (
              <tr key={p.projId} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                <td className="py-3 px-2 text-left">
                  <div className="font-sans font-bold text-white">
                    {p.playerName} <span className="text-[10px] font-mono text-cyan-300">({p.position} · {p.team})</span>
                  </div>
                  {showCol('model_stat_line') && <div className="text-[10px] text-slate-400">{fmtStats(p)}</div>}
                </td>
                {showCol('ppr') && (
                  <td className="py-3 px-2 text-right">
                    <div className="text-white font-black">{p.pprProj.toFixed(1)}</div>
                    <RankBadge info={rankByProjId[p.projId]?.fant_ppr} mode={rankings.getMetricMode('fant_ppr')} compact />
                  </td>
                )}
                {showCol('half_ppr') && (
                  <td className="py-3 px-2 text-right">
                    <div className="text-cyan-300 font-bold">{p.halfPprProj.toFixed(1)}</div>
                    <RankBadge info={rankByProjId[p.projId]?.fant_halfPpr} mode={rankings.getMetricMode('fant_halfPpr')} compact />
                  </td>
                )}
                {showCol('std') && (
                  <td className="py-3 px-2 text-right">
                    <div className="text-slate-300">{p.stdProj.toFixed(1)}</div>
                    <RankBadge info={rankByProjId[p.projId]?.fant_std} mode={rankings.getMetricMode('fant_std')} compact />
                  </td>
                )}
                {showCol('tep') && (
                  <td className="py-3 px-2 text-right">
                    <div className="text-purple-300 font-bold">{p.tepProj.toFixed(1)}</div>
                    <RankBadge info={rankByProjId[p.projId]?.fant_tep} mode={rankings.getMetricMode('fant_tep')} compact />
                  </td>
                )}
                {showCol('pass6') && (
                  <td className="py-3 px-2 text-right">
                    <div className="text-amber-300">{p.pass6Proj.toFixed(1)}</div>
                    <RankBadge info={rankByProjId[p.projId]?.fant_pass6} mode={rankings.getMetricMode('fant_pass6')} compact />
                  </td>
                )}
                {showCol('p10_p90') && (
                  <td className="py-3 px-2 text-right text-slate-300">
                    <div>
                      {p.floorP10.toFixed(1)} – <span className="text-emerald-400 font-bold">{p.ceilingP90.toFixed(1)}</span>
                    </div>
                    <div className="flex justify-end gap-1 mt-0.5">
                      <RankBadge info={rankByProjId[p.projId]?.fant_floorP10} mode={rankings.getMetricMode('fant_floorP10')} compact />
                      <RankBadge info={rankByProjId[p.projId]?.fant_ceilingP90} mode={rankings.getMetricMode('fant_ceilingP90')} compact />
                    </div>
                  </td>
                )}
                {showCol('dfs_value') && (
                  <td className="py-3 px-2 text-right text-[11px]">
                    <div className="text-slate-200 inline-flex items-center gap-1 justify-end">
                      <span>${p.dkSalary} ({p.dkValuePer1k}x)</span>
                      <RankBadge info={rankByProjId[p.projId]?.fant_dkValue} mode={rankings.getMetricMode('fant_dkValue')} compact />
                    </div>
                    <div className="text-slate-500 inline-flex items-center gap-1 justify-end">
                      <span>${p.fdSalary} ({p.fdValuePer1k}x)</span>
                      <RankBadge info={rankByProjId[p.projId]?.fant_fdValue} mode={rankings.getMetricMode('fant_fdValue')} compact />
                    </div>
                  </td>
                )}
                {showCol('live_fantasy_pts') && (
                  <td className="py-3 px-2 text-right text-emerald-300 font-bold">
                    {comp && comp.clockState !== 'PRE_GAME' ? comp.livePpr.toFixed(1) : '—'}
                  </td>
                )}
                {showCol('live_fantasy_pace') && (
                  <td className="py-3 px-2 text-right text-purple-300 font-bold">
                    {comp ? comp.pacePpr.toFixed(1) : p.pprProj.toFixed(1)}
                  </td>
                )}
                {showCol('live_stat_line') && (
                  <td className="py-3 px-2 text-right text-slate-300">
                    {ls ? `${ls.passYds > 0 ? `${ls.passYds}p ` : ''}${ls.rushYds > 0 ? `${ls.rushYds}ru ` : ''}${ls.rec > 0 ? `${ls.rec}r/${ls.recYds}y` : ''}` || '—' : '—'}
                  </td>
                )}
                {showCol('delta_vs_model') && (
                  <td
                    className={`py-3 px-2 text-right font-bold ${
                      !comp || comp.clockState === 'PRE_GAME'
                        ? 'text-slate-500'
                        : comp.pacePprDeltaVsModel >= 0
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                    }`}
                  >
                    {comp && comp.clockState !== 'PRE_GAME'
                      ? `${comp.pacePprDeltaVsModel >= 0 ? '+' : ''}${comp.pacePprDeltaVsModel}`
                      : '—'}
                  </td>
                )}
                {showCol('live_clock_status') && (
                  <td className="py-3 px-2 text-right">
                    {p.actualPpr != null ? (
                      <span className="text-emerald-300 font-bold">
                        {p.actualPpr.toFixed(1)} <span className="text-slate-400">(±{p.absErrorPpr})</span>
                      </span>
                    ) : comp && comp.clockState !== 'PRE_GAME' ? (
                      <span className={`rounded border px-2 py-0.5 text-[9px] font-bold ${PACE_BADGE_STYLES[comp.liveStatus]}`}>
                        {comp.liveStatus} ({comp.clockLabel})
                      </span>
                    ) : (
                      <span className="text-slate-500">PRE-KICK</span>
                    )}
                  </td>
                )}
                {onExplainPrediction && (
                  <td className="py-3 px-2 text-right">
                    <button
                      type="button"
                      onClick={() => onExplainPrediction(p.projId, 'FANTASY_PROJECTION')}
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
