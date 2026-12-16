'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart2,
  Download,
  Layers,
  Radio,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { LiveComparisonToolbar } from '@/components/common/LiveComparisonToolbar';
import type { LiveComparisonPrefsApi } from '@/hooks/useLiveComparisonPreferences';
import type {
  ComparisonDomain,
  LiveModelComparisonPayload,
  LivePaceStatus,
} from '@/lib/quant/liveModelComparisonEngine';
import type {
  FormulatedBetPrediction,
  MultiFormatFantasyProjection,
  WeekGameSchedule,
} from '@/lib/quant/nflSlateLedgerEngine';
import type { FootballAnalyticsPayload } from '@/lib/quant/footballAnalyticsEngine';
import type { PredictionTargetType } from '@/lib/quant/predictionExplainabilityEngine';

interface LiveModelComparisonMatrixProps {
  schedule: WeekGameSchedule[];
  bets: FormulatedBetPrediction[];
  fantasy: MultiFormatFantasyProjection[];
  livePayload: LiveModelComparisonPayload | null;
  prefs: LiveComparisonPrefsApi;
  syncing?: boolean;
  onSyncNow?: () => void;
  onExplainPrediction?: (targetId: string, targetType: PredictionTargetType) => void;
}

const DOMAIN_TABS: Array<{
  id: ComparisonDomain;
  label: string;
  sub: string;
  icon: typeof Layers;
}> = [
  { id: 'game_bets', label: 'Game Projections & Bets', sub: 'Spreads, Totals, ML & Live Clock', icon: Layers },
  { id: 'player_props', label: 'Player Prop Bets', sub: 'Book Line vs Model μ vs Live Pace', icon: BarChart2 },
  { id: 'fantasy_projections', label: 'Fantasy Projections & Stats', sub: '5 Formats + Live Box Score', icon: Activity },
  { id: 'football_stats', label: 'Advanced Football Stats', sub: 'YAC, YACo, OL YBC, CPOE & Wk 14', icon: TrendingUp },
];

export const PACE_BADGE_STYLES: Record<LivePaceStatus, string> = {
  CASHED: 'border-emerald-500/45 bg-emerald-500/20 text-emerald-300',
  COVERING: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  ON_PACE: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
  TRAILING: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  MISSED: 'border-rose-500/45 bg-rose-500/20 text-rose-300',
  PRE_GAME: 'border-slate-700 bg-slate-800/80 text-slate-400',
};

function fmtSigned(v: number, suffix = ''): string {
  const rounded = Math.round(v * 10) / 10;
  return `${rounded > 0 ? '+' : ''}${rounded}${suffix}`;
}

export function LiveModelComparisonMatrix({
  schedule,
  bets,
  fantasy,
  livePayload,
  prefs,
  syncing = false,
  onSyncNow,
  onExplainPrediction,
}: LiveModelComparisonMatrixProps) {
  const [domain, setDomain] = useState<ComparisonDomain>('game_bets');
  const [search, setSearch] = useState('');
  const [gameFilter, setGameFilter] = useState('ALL');
  const [footballStats, setFootballStats] = useState<FootballAnalyticsPayload | null>(null);
  const [footballStatsSubTab, setFootballStatsSubTab] = useState<'receiving' | 'rushing' | 'oline' | 'qb'>('receiving');

  useEffect(() => {
    if (domain === 'football_stats' && !footballStats) {
      fetch('/api/football-analytics')
        .then((r) => r.json())
        .then((json) => {
          if (json?.status === 'success') {
            setFootballStats(json);
          }
        })
        .catch(() => {
          // Graceful fallback if offline
        });
    }
  }, [domain, footballStats]);

  const showLiveGroup = prefs.viewMode !== 'model_only';
  const showCol = (colId: string) => {
    if (!prefs.isColumnVisible(domain, colId)) return false;
    if (!showLiveGroup) {
      return !colId.startsWith('live_') && !colId.startsWith('delta_vs_');
    }
    return true;
  };

  const gameBets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bets
      .filter((b) => b.category === 'GAME_LINE')
      .filter((b) => (gameFilter === 'ALL' ? true : b.gameId === gameFilter))
      .filter((b) =>
        q
          ? b.pick.toLowerCase().includes(q) ||
            b.team.toLowerCase().includes(q) ||
            b.opponent.toLowerCase().includes(q) ||
            b.market.toLowerCase().includes(q)
          : true
      );
  }, [bets, gameFilter, search]);

  const propBets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bets
      .filter((b) => b.category === 'PLAYER_PROP')
      .filter((b) => (gameFilter === 'ALL' ? true : b.gameId === gameFilter))
      .filter((b) =>
        q
          ? (b.playerName || '').toLowerCase().includes(q) ||
            b.team.toLowerCase().includes(q) ||
            b.market.toLowerCase().includes(q)
          : true
      );
  }, [bets, gameFilter, search]);

  const fantasyRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return fantasy
      .filter((f) => (gameFilter === 'ALL' ? true : f.gameId === gameFilter))
      .filter((f) =>
        q
          ? f.playerName.toLowerCase().includes(q) ||
            f.team.toLowerCase().includes(q) ||
            f.position.toLowerCase().includes(q)
          : true
      );
  }, [fantasy, gameFilter, search]);

  const handleExportVisibleCsv = () => {
    let headers: string[] = [];
    let rows: Array<Array<string | number>> = [];

    if (domain === 'game_bets') {
      headers = ['Game', 'Market', 'Pick', 'Vegas Line', 'Model Proj', 'Live Actual', 'Live Pace', 'Delta vs Model', 'Status'];
      rows = gameBets.map((b) => {
        const comp = livePayload?.gameBetComparisons?.[b.betId];
        return [
          b.gameId,
          b.market,
          b.pick,
          b.sportsbookLine,
          comp?.modelValue ?? b.modelProjection,
          comp?.liveActual ?? 0,
          comp?.livePace ?? b.modelProjection,
          comp?.deltaVsModel ?? 0,
          comp?.liveStatus ?? 'PRE_GAME',
        ];
      });
    } else if (domain === 'player_props') {
      headers = ['Game', 'Player', 'Market', 'Pick', 'Book Line', 'Model Proj', 'Live Actual', 'Live Pace', 'Delta vs Model', 'Status'];
      rows = propBets.map((b) => {
        const comp = livePayload?.propComparisons?.[b.betId];
        return [
          b.gameId,
          b.playerName || '',
          b.market,
          b.pick,
          b.sportsbookLine,
          b.modelProjection,
          comp?.liveActual ?? 0,
          comp?.livePace ?? b.modelProjection,
          comp?.deltaVsModel ?? 0,
          comp?.liveStatus ?? 'PRE_GAME',
        ];
      });
    } else if (domain === 'fantasy_projections') {
      headers = ['Player', 'Pos', 'Team', 'Model PPR', 'Half-PPR', 'Std', 'TEP', 'Live PPR', 'Live Pace PPR', 'Delta vs Model', 'Status'];
      rows = fantasyRows.map((p) => {
        const comp = livePayload?.fantasyComparisons?.[p.projId];
        return [
          p.playerName,
          p.position,
          p.team,
          p.pprProj,
          p.halfPprProj,
          p.stdProj,
          p.tepProj,
          comp?.livePpr ?? 0,
          comp?.pacePpr ?? p.pprProj,
          comp?.deltaPprVsModel ?? 0,
          comp?.liveStatus ?? 'PRE_GAME',
        ];
      });
    } else {
      headers = ['Name', 'Team', 'Model Expected', 'Season Actual', 'Over Expected', 'Live Wk 14 PPR', 'Live Pace PPR'];
      rows = (footballStats?.receiving || []).map((r) => {
        const liveP = livePayload?.playersByKey?.[r.name.toLowerCase()];
        return [
          r.name,
          r.team,
          r.expectedYac,
          r.yac,
          r.yacOverExpected,
          liveP?.fantasyActual.ppr ?? 0,
          liveP?.fantasyPace.ppr ?? 0,
        ];
      });
    }

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fantasyquant-live-vs-model-${domain}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const summary = livePayload?.summaryStats;

  return (
    <div className="space-y-5">
      {/* KPI Header */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
          <div className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1.5">
            <Radio size={11} className="text-emerald-400" /> Slate Live Status
          </div>
          <div className="mt-1 text-lg font-black text-white font-mono">
            {summary?.liveGamesCount ?? 0} Live · {summary?.finalGamesCount ?? 1} Final · {summary?.preGameCount ?? 14} Pre-Kick
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
          <div className="text-[10px] font-mono uppercase text-slate-400">Bets Covering / Cashed</div>
          <div className="mt-1 text-lg font-black text-emerald-300 font-mono">
            {summary?.coveringOrCashedBetsCount ?? 0} Active / Settled
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
          <div className="text-[10px] font-mono uppercase text-slate-400">Live Fantasy Mean |Δ|</div>
          <div className="mt-1 text-lg font-black text-cyan-300 font-mono">
            {summary ? `${summary.meanFantasyAbsDeltaPpr} PPR` : 'Syncing...'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
          <div className="text-[10px] font-mono uppercase text-slate-400">Active View &amp; Columns</div>
          <div className="mt-1 text-sm font-black text-purple-300 font-mono truncate">
            {prefs.viewMode.replace(/_/g, ' ').toUpperCase()} ({prefs.visibleColumnsByDomain[domain].length} cols)
          </div>
        </div>
      </section>

      {/* Domain Switcher */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {DOMAIN_TABS.map((t) => {
          const Icon = t.icon;
          const active = domain === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setDomain(t.id)}
              className={`rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                active
                  ? 'border-cyan-500/60 bg-cyan-500/15 text-white shadow-md shadow-cyan-950/30'
                  : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-mono font-bold">
                <Icon size={13} className={active ? 'text-cyan-400' : ''} /> {t.label}
              </div>
              <div className="mt-0.5 text-[10px] text-slate-400">{t.sub}</div>
            </button>
          );
        })}
      </section>

      {/* Optional View Mode & Data Column Selector Toolbar */}
      <LiveComparisonToolbar
        domain={domain}
        prefs={prefs}
        syncedAtIso={livePayload?.syncedAtIso}
        liveSourceSummary={livePayload?.liveSourceSummary}
        liveGamesCount={summary?.liveGamesCount ?? 0}
        finalGamesCount={summary?.finalGamesCount ?? 1}
        syncing={syncing}
        onSyncNow={onSyncNow}
      />

      {/* Search & Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 min-w-[210px]">
            <Search size={13} className="text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter player, team, market..."
              className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
            />
          </div>
          {domain !== 'football_stats' && (
            <select
              aria-label="Filter live comparison by game"
              value={gameFilter}
              onChange={(e) => setGameFilter(e.target.value)}
              className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-200"
            >
              <option value="ALL">All {schedule.length} Games</option>
              {schedule.map((g) => (
                <option key={g.gameId} value={g.gameId}>
                  {g.awayTeam} @ {g.homeTeam} ({g.slot})
                </option>
              ))}
            </select>
          )}
        </div>
        <button
          type="button"
          onClick={handleExportVisibleCsv}
          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-mono font-bold text-white hover:bg-cyan-500"
        >
          <Download size={13} /> Export Comparison CSV
        </button>
      </div>

      {/* DOMAIN 1: GAME PROJECTIONS & BETS */}
      {domain === 'game_bets' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 overflow-x-auto">
          <table className="w-full text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                <th className="pb-3 px-2 text-left">Matchup &amp; Pick</th>
                {showCol('vegas_line') && <th className="pb-3 px-2 text-right">Vegas Line</th>}
                {showCol('model_projection') && <th className="pb-3 px-2 text-right">FQ Model</th>}
                {showCol('live_score_clock') && <th className="pb-3 px-2 text-right">Live Score / Clock</th>}
                {showCol('live_margin_total') && <th className="pb-3 px-2 text-right">Live Actual</th>}
                {showCol('live_pace') && <th className="pb-3 px-2 text-right">Full-Game Pace</th>}
                {showCol('delta_vs_model') && <th className="pb-3 px-2 text-right">Δ vs Model</th>}
                {showCol('delta_vs_line') && <th className="pb-3 px-2 text-right">Δ vs Line</th>}
                {showCol('edge_kelly') && <th className="pb-3 px-2 text-right">EV / Kelly</th>}
                {showCol('live_cover_status') && <th className="pb-3 px-2 text-center">Live Status</th>}
                {onExplainPrediction && <th className="pb-3 px-2 text-right">Why</th>}
              </tr>
            </thead>
            <tbody>
              {gameBets.map((bet) => {
                const game = schedule.find((g) => g.gameId === bet.gameId);
                const liveGame = livePayload?.gamesById?.[bet.gameId];
                const comp = livePayload?.gameBetComparisons?.[bet.betId];
                const targetType: PredictionTargetType =
                  bet.market === 'Point Spread'
                    ? 'GAME_SPREAD'
                    : bet.market === 'Game Total'
                      ? 'GAME_TOTAL'
                      : 'GAME_MONEYLINE';
                return (
                  <tr key={bet.betId} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                    <td className="py-3 px-2 text-left">
                      <div className="font-sans font-bold text-white">
                        {game ? `${game.awayTeam} @ ${game.homeTeam}` : bet.gameId} ·{' '}
                        <span className="text-cyan-300">{bet.pick}</span>
                      </div>
                      <div className="text-[10px] text-slate-400">{bet.market}</div>
                    </td>
                    {showCol('vegas_line') && (
                      <td className="py-3 px-2 text-right text-slate-300">
                        {bet.sportsbookLine} ({bet.oddsAmerican > 0 ? `+${bet.oddsAmerican}` : bet.oddsAmerican})
                      </td>
                    )}
                    {showCol('model_projection') && (
                      <td className="py-3 px-2 text-right text-cyan-300 font-bold">
                        {comp?.modelValue ?? bet.modelProjection}
                      </td>
                    )}
                    {showCol('live_score_clock') && (
                      <td className="py-3 px-2 text-right">
                        {liveGame && liveGame.clockState !== 'PRE_GAME' ? (
                          <div>
                            <div className="text-white font-bold">
                              {liveGame.awayTeam} {liveGame.liveAwayScore} - {liveGame.homeTeam} {liveGame.liveHomeScore}
                            </div>
                            <div className="text-[10px] text-emerald-300">{liveGame.clockLabel}</div>
                          </div>
                        ) : (
                          <span className="text-slate-500">{liveGame?.clockLabel || 'Pre-Kickoff'}</span>
                        )}
                      </td>
                    )}
                    {showCol('live_margin_total') && (
                      <td className="py-3 px-2 text-right text-white font-bold">
                        {comp && comp.clockState !== 'PRE_GAME' ? comp.liveActual : '—'}
                      </td>
                    )}
                    {showCol('live_pace') && (
                      <td className="py-3 px-2 text-right text-purple-300 font-bold">
                        {comp ? comp.livePace : bet.modelProjection}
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
                        {comp && comp.clockState !== 'PRE_GAME' ? fmtSigned(comp.deltaVsModel) : '—'}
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
                        {comp && comp.clockState !== 'PRE_GAME' ? fmtSigned(comp.deltaVsLine) : '—'}
                      </td>
                    )}
                    {showCol('edge_kelly') && (
                      <td className="py-3 px-2 text-right">
                        <div className="text-emerald-400 font-bold">+{bet.edgePct.toFixed(1)}%</div>
                        <div className="text-[10px] text-amber-300">{bet.kellyUnits.toFixed(2)}u</div>
                      </td>
                    )}
                    {showCol('live_cover_status') && (
                      <td className="py-3 px-2 text-center">
                        <span
                          className={`rounded border px-2 py-0.5 text-[9px] font-bold ${
                            PACE_BADGE_STYLES[comp?.liveStatus || 'PRE_GAME']
                          }`}
                        >
                          {comp?.liveStatus || 'PRE_GAME'}
                        </span>
                      </td>
                    )}
                    {onExplainPrediction && (
                      <td className="py-3 px-2 text-right">
                        <button
                          type="button"
                          onClick={() => onExplainPrediction(bet.betId, targetType)}
                          className="inline-flex items-center gap-1 rounded border border-indigo-500/40 bg-indigo-500/15 px-2 py-1 text-[10px] text-indigo-300 hover:bg-indigo-500/25"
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
      )}

      {/* DOMAIN 2: PLAYER PROPS */}
      {domain === 'player_props' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 overflow-x-auto">
          <table className="w-full text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                <th className="pb-3 px-2 text-left">Player &amp; Pick</th>
                {showCol('book_line') && <th className="pb-3 px-2 text-right">Book Line</th>}
                {showCol('model_mean_std') && <th className="pb-3 px-2 text-right">Model μ ± σ</th>}
                {showCol('live_actual') && <th className="pb-3 px-2 text-right">Live Actual</th>}
                {showCol('live_pace') && <th className="pb-3 px-2 text-right">Live Pace</th>}
                {showCol('delta_vs_model') && <th className="pb-3 px-2 text-right">Δ vs Model</th>}
                {showCol('delta_vs_line') && <th className="pb-3 px-2 text-right">Δ vs Line</th>}
                {showCol('ev_edge') && <th className="pb-3 px-2 text-right">+EV Edge</th>}
                {showCol('kelly_units') && <th className="pb-3 px-2 text-right">Kelly</th>}
                {showCol('live_status') && <th className="pb-3 px-2 text-center">Live Status</th>}
              </tr>
            </thead>
            <tbody>
              {propBets.map((b) => {
                const comp = livePayload?.propComparisons?.[b.betId];
                return (
                  <tr key={b.betId} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                    <td className="py-3 px-2 text-left">
                      <div className="font-sans font-bold text-white">
                        {b.playerName} <span className="text-[10px] font-mono text-cyan-300">({b.team})</span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {b.market} · <span className="text-cyan-300">{b.pick}</span>
                      </div>
                    </td>
                    {showCol('book_line') && <td className="py-3 px-2 text-right text-slate-300">{b.sportsbookLine}</td>}
                    {showCol('model_mean_std') && (
                      <td className="py-3 px-2 text-right text-white font-bold">
                        {b.modelProjection} <span className="text-slate-500">±{b.modelStdDev}</span>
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
                        {comp && comp.clockState !== 'PRE_GAME' ? fmtSigned(comp.deltaVsModel) : '—'}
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
                        {comp && comp.clockState !== 'PRE_GAME' ? fmtSigned(comp.deltaVsLine) : '—'}
                      </td>
                    )}
                    {showCol('ev_edge') && (
                      <td className="py-3 px-2 text-right text-emerald-400 font-bold">
                        {b.edgePct >= 0 ? '+' : ''}
                        {b.edgePct.toFixed(1)}%
                      </td>
                    )}
                    {showCol('kelly_units') && (
                      <td className="py-3 px-2 text-right text-amber-300 font-bold">{b.kellyUnits.toFixed(2)}u</td>
                    )}
                    {showCol('live_status') && (
                      <td className="py-3 px-2 text-center">
                        <span
                          className={`rounded border px-2 py-0.5 text-[9px] font-bold ${
                            PACE_BADGE_STYLES[comp?.liveStatus || 'PRE_GAME']
                          }`}
                        >
                          {comp?.liveStatus || 'PRE_GAME'}
                        </span>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* DOMAIN 3: FANTASY PROJECTIONS */}
      {domain === 'fantasy_projections' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 overflow-x-auto">
          <table className="w-full text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                <th className="pb-3 px-2 text-left">Player</th>
                {showCol('ppr') && <th className="pb-3 px-2 text-right">Model PPR</th>}
                {showCol('half_ppr') && <th className="pb-3 px-2 text-right">Half-PPR</th>}
                {showCol('std') && <th className="pb-3 px-2 text-right">Std</th>}
                {showCol('tep') && <th className="pb-3 px-2 text-right">TEP</th>}
                {showCol('pass6') && <th className="pb-3 px-2 text-right">6pt TD</th>}
                {showCol('live_fantasy_pts') && <th className="pb-3 px-2 text-right">Live PPR</th>}
                {showCol('live_fantasy_pace') && <th className="pb-3 px-2 text-right">Live Pace</th>}
                {showCol('live_stat_line') && <th className="pb-3 px-2 text-right">Live Box</th>}
                {showCol('delta_vs_model') && <th className="pb-3 px-2 text-right">Δ vs Model</th>}
                {showCol('live_clock_status') && <th className="pb-3 px-2 text-center">Clock / Status</th>}
              </tr>
            </thead>
            <tbody>
              {fantasyRows.map((p) => {
                const comp = livePayload?.fantasyComparisons?.[p.projId];
                const ls = comp?.liveStatLine;
                return (
                  <tr key={p.projId} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                    <td className="py-3 px-2 text-left">
                      <div className="font-sans font-bold text-white">
                        {p.playerName}{' '}
                        <span className="text-[10px] font-mono text-cyan-300">
                          ({p.position} · {p.team})
                        </span>
                      </div>
                      {showCol('model_stat_line') && (
                        <div className="text-[10px] text-slate-400">
                          Model: {p.position === 'QB' ? `${p.statLine.passYds} PaYds · ${p.statLine.passTds} TD` : `${p.statLine.rushYds + p.statLine.recYds} ScrimYds · ${p.statLine.rec} Rec`}
                        </div>
                      )}
                    </td>
                    {showCol('ppr') && <td className="py-3 px-2 text-right text-white font-black">{p.pprProj.toFixed(1)}</td>}
                    {showCol('half_ppr') && <td className="py-3 px-2 text-right text-cyan-300">{p.halfPprProj.toFixed(1)}</td>}
                    {showCol('std') && <td className="py-3 px-2 text-right text-slate-300">{p.stdProj.toFixed(1)}</td>}
                    {showCol('tep') && <td className="py-3 px-2 text-right text-purple-300">{p.tepProj.toFixed(1)}</td>}
                    {showCol('pass6') && <td className="py-3 px-2 text-right text-amber-300">{p.pass6Proj.toFixed(1)}</td>}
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
                        {ls ? `${ls.passYds > 0 ? `${ls.passYds} Pa ` : ''}${ls.rushYds > 0 ? `${ls.rushYds} Ru ` : ''}${ls.rec > 0 ? `${ls.rec}r/${ls.recYds}y` : ''}` || '—' : '—'}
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
                        {comp && comp.clockState !== 'PRE_GAME' ? fmtSigned(comp.pacePprDeltaVsModel, ' PPR') : '—'}
                      </td>
                    )}
                    {showCol('live_clock_status') && (
                      <td className="py-3 px-2 text-center">
                        <span
                          className={`rounded border px-2 py-0.5 text-[9px] font-bold ${
                            PACE_BADGE_STYLES[comp?.liveStatus || 'PRE_GAME']
                          }`}
                        >
                          {comp?.liveStatus || 'PRE_GAME'} ({comp?.clockLabel || 'Pre-Kick'})
                        </span>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* DOMAIN 4: ADVANCED FOOTBALL STATS */}
      {domain === 'football_stats' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['receiving', 'rushing', 'oline', 'qb'] as const).map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setFootballStatsSubTab(sub)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-mono ${
                  footballStatsSubTab === sub
                    ? 'border-cyan-500 bg-cyan-600/20 text-white font-bold'
                    : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                {sub === 'receiving'
                  ? 'Receiving (YAC / xYAC / YACOE)'
                  : sub === 'rushing'
                    ? 'Rushing (YBC / YACo / RYOE)'
                    : sub === 'oline'
                      ? 'O-Line Trenches (YBC / PBWR)'
                      : 'QB Accuracy Splits (CPOE WR/TE/RB)'}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 overflow-x-auto">
            {!footballStats ? (
              <div className="py-12 text-center text-xs font-mono text-slate-400">
                Loading advanced telemetry &amp; Week 14 live pace comparison...
              </div>
            ) : footballStatsSubTab === 'receiving' ? (
              <table className="w-full text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                    <th className="pb-3 px-2 text-left">Receiver</th>
                    {showCol('model_expected') && <th className="pb-3 px-2 text-right">Model xYAC</th>}
                    {showCol('actual_season') && <th className="pb-3 px-2 text-right">Actual YAC</th>}
                    {showCol('delta_over_expected') && <th className="pb-3 px-2 text-right">YACOE Δ</th>}
                    {showCol('efficiency_rate') && <th className="pb-3 px-2 text-right">YPRR · Sep</th>}
                    {showCol('live_week14_actual') && <th className="pb-3 px-2 text-right">Live Wk 14 PPR</th>}
                    {showCol('live_week14_pace') && <th className="pb-3 px-2 text-right">Wk 14 Pace vs Model</th>}
                    {showCol('live_clock_status') && <th className="pb-3 px-2 text-center">Clock</th>}
                  </tr>
                </thead>
                <tbody>
                  {footballStats.receiving.slice(0, 18).map((r) => {
                    const liveP = livePayload?.playersByKey?.[r.name.toLowerCase()];
                    const proj = fantasy.find((f) => f.playerName.toLowerCase() === r.name.toLowerCase());
                    return (
                      <tr key={r.playerId} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                        <td className="py-2.5 px-2 text-left font-sans font-bold text-white">
                          {r.name} <span className="font-mono text-[10px] text-slate-400">({r.team} · {r.position})</span>
                        </td>
                        {showCol('model_expected') && <td className="py-2.5 px-2 text-right text-slate-300">{r.expectedYac}</td>}
                        {showCol('actual_season') && <td className="py-2.5 px-2 text-right text-cyan-300 font-bold">{r.yac}</td>}
                        {showCol('delta_over_expected') && <td className="py-2.5 px-2 text-right text-emerald-400 font-bold">{fmtSigned(r.yacOverExpected)}</td>}
                        {showCol('efficiency_rate') && <td className="py-2.5 px-2 text-right text-amber-300">{r.yprr.toFixed(2)} · {r.avgSeparationYds.toFixed(1)}yd</td>}
                        {showCol('live_week14_actual') && (
                          <td className="py-2.5 px-2 text-right text-white font-bold">
                            {liveP ? `${liveP.fantasyActual.ppr.toFixed(1)} PPR (${liveP.statLine.recYds} yd)` : '—'}
                          </td>
                        )}
                        {showCol('live_week14_pace') && (
                          <td className="py-2.5 px-2 text-right text-purple-300">
                            {liveP && proj
                              ? `${liveP.fantasyPace.ppr.toFixed(1)} vs ${proj.pprProj.toFixed(1)} (${fmtSigned(liveP.fantasyPace.ppr - proj.pprProj)})`
                              : proj
                                ? `Model ${proj.pprProj.toFixed(1)}`
                                : '—'}
                          </td>
                        )}
                        {showCol('live_clock_status') && (
                          <td className="py-2.5 px-2 text-center text-[10px] text-slate-400">
                            {liveP?.clockLabel || 'Pre-Kick'}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : footballStatsSubTab === 'rushing' ? (
              <table className="w-full text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                    <th className="pb-3 px-2 text-left">Rusher</th>
                    {showCol('model_expected') && <th className="pb-3 px-2 text-right">xRush Yds</th>}
                    {showCol('actual_season') && <th className="pb-3 px-2 text-right">Rush Yds (YACo)</th>}
                    {showCol('delta_over_expected') && <th className="pb-3 px-2 text-right">RYOE</th>}
                    {showCol('efficiency_rate') && <th className="pb-3 px-2 text-right">YBC / YACo Att</th>}
                    {showCol('live_week14_actual') && <th className="pb-3 px-2 text-right">Live Wk 14 PPR</th>}
                    {showCol('live_week14_pace') && <th className="pb-3 px-2 text-right">Wk 14 Pace vs Model</th>}
                  </tr>
                </thead>
                <tbody>
                  {footballStats.rushing.slice(0, 16).map((r) => {
                    const liveP = livePayload?.playersByKey?.[r.name.toLowerCase()];
                    const proj = fantasy.find((f) => f.playerName.toLowerCase() === r.name.toLowerCase());
                    return (
                      <tr key={r.playerId} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                        <td className="py-2.5 px-2 text-left font-sans font-bold text-white">
                          {r.name} <span className="font-mono text-[10px] text-slate-400">({r.team})</span>
                        </td>
                        {showCol('model_expected') && <td className="py-2.5 px-2 text-right text-slate-300">{r.expectedRushingYards}</td>}
                        {showCol('actual_season') && <td className="py-2.5 px-2 text-right text-cyan-300 font-bold">{r.rushingYards} ({r.yardsAfterContact})</td>}
                        {showCol('delta_over_expected') && <td className="py-2.5 px-2 text-right text-emerald-400 font-bold">{fmtSigned(r.ryoe)}</td>}
                        {showCol('efficiency_rate') && <td className="py-2.5 px-2 text-right text-amber-300">{r.ybcPerAtt.toFixed(2)} / {r.yacoPerAtt.toFixed(2)}</td>}
                        {showCol('live_week14_actual') && (
                          <td className="py-2.5 px-2 text-right text-white font-bold">
                            {liveP ? `${liveP.fantasyActual.ppr.toFixed(1)} PPR (${liveP.statLine.rushYds} ru)` : '—'}
                          </td>
                        )}
                        {showCol('live_week14_pace') && (
                          <td className="py-2.5 px-2 text-right text-purple-300">
                            {liveP && proj
                              ? `${liveP.fantasyPace.ppr.toFixed(1)} vs ${proj.pprProj.toFixed(1)} (${fmtSigned(liveP.fantasyPace.ppr - proj.pprProj)})`
                              : proj
                                ? `Model ${proj.pprProj.toFixed(1)}`
                                : '—'}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : footballStatsSubTab === 'oline' ? (
              <table className="w-full text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                    <th className="pb-3 px-2 text-left">O-Line Unit</th>
                    {showCol('actual_season') && <th className="pb-3 px-2 text-right">Avg YBC / ALY</th>}
                    {showCol('efficiency_rate') && <th className="pb-3 px-2 text-right">RBWR / PBWR%</th>}
                    {showCol('live_week14_pace') && <th className="pb-3 px-2 text-right">Wk 14 Team Pace Score</th>}
                    {showCol('live_clock_status') && <th className="pb-3 px-2 text-center">Wk 14 Game</th>}
                  </tr>
                </thead>
                <tbody>
                  {footballStats.oline.slice(0, 16).map((o) => {
                    const teamGame = Object.values(livePayload?.gamesById || {}).find(
                      (g) => g.awayTeam === o.team || g.homeTeam === o.team
                    );
                    const teamLivePts = teamGame
                      ? teamGame.homeTeam === o.team
                        ? teamGame.liveHomeScore
                        : teamGame.liveAwayScore
                      : null;
                    const teamPacePts = teamGame
                      ? teamGame.homeTeam === o.team
                        ? teamGame.paceHomeScore
                        : teamGame.paceAwayScore
                      : null;
                    return (
                      <tr key={o.team} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                        <td className="py-2.5 px-2 text-left font-sans font-bold text-white">
                          {o.team} · {o.unitLabel}
                        </td>
                        {showCol('actual_season') && <td className="py-2.5 px-2 text-right text-emerald-400 font-bold">{o.avgYardsBeforeContact.toFixed(2)} / {o.adjustedLineYards.toFixed(2)}</td>}
                        {showCol('efficiency_rate') && <td className="py-2.5 px-2 text-right text-cyan-300">{o.runBlockWinRatePct.toFixed(1)}% / {o.passBlockWinRatePct.toFixed(1)}%</td>}
                        {showCol('live_week14_pace') && (
                          <td className="py-2.5 px-2 text-right text-white">
                            {teamGame ? `${teamLivePts} live · ${teamPacePts} pace` : 'BYE'}
                          </td>
                        )}
                        {showCol('live_clock_status') && (
                          <td className="py-2.5 px-2 text-center text-[10px] text-slate-400">
                            {teamGame ? `${teamGame.awayTeam}@${teamGame.homeTeam} (${teamGame.clockLabel})` : 'BYE'}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                    <th className="pb-3 px-2 text-left">Quarterback</th>
                    {showCol('model_expected') && <th className="pb-3 px-2 text-right">xComp%</th>}
                    {showCol('actual_season') && <th className="pb-3 px-2 text-right">Actual Comp%</th>}
                    {showCol('delta_over_expected') && <th className="pb-3 px-2 text-right">CPOE</th>}
                    {showCol('efficiency_rate') && <th className="pb-3 px-2 text-right">WR / TE / RB CPOE</th>}
                    {showCol('live_week14_actual') && <th className="pb-3 px-2 text-right">Live Wk 14 PPR</th>}
                  </tr>
                </thead>
                <tbody>
                  {footballStats.qb.slice(0, 16).map((q) => {
                    const liveP = livePayload?.playersByKey?.[q.name.toLowerCase()];
                    return (
                      <tr key={q.playerId} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                        <td className="py-2.5 px-2 text-left font-sans font-bold text-white">
                          {q.name} <span className="font-mono text-[10px] text-slate-400">({q.team})</span>
                        </td>
                        {showCol('model_expected') && <td className="py-2.5 px-2 text-right text-slate-300">{q.expectedCompletionPct.toFixed(1)}%</td>}
                        {showCol('actual_season') && <td className="py-2.5 px-2 text-right text-white font-bold">{q.completionPct.toFixed(1)}%</td>}
                        {showCol('delta_over_expected') && <td className="py-2.5 px-2 text-right text-emerald-400 font-bold">{fmtSigned(q.cpoe, '%')}</td>}
                        {showCol('efficiency_rate') && (
                          <td className="py-2.5 px-2 text-right text-cyan-300">
                            {fmtSigned(q.byTargetGroup.WR.cpoe)} / {fmtSigned(q.byTargetGroup.TE.cpoe)} / {fmtSigned(q.byTargetGroup.RB.cpoe)}
                          </td>
                        )}
                        {showCol('live_week14_actual') && (
                          <td className="py-2.5 px-2 text-right text-purple-300 font-bold">
                            {liveP ? `${liveP.fantasyActual.ppr.toFixed(1)} PPR (${liveP.statLine.passYds} yds)` : '—'}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
