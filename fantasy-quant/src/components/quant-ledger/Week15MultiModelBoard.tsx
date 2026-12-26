'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { RankingsControlBar } from '@/components/common/RankingsControlBar';
import { ColumnRankToggle, RankBadge } from '@/components/common/RankBadge';
import { useDataPointRankings } from '@/hooks/useDataPointRankings';
import {
  computeDatasetRankingLookup,
  type MetricRankResult,
  type RankingCategoryId,
} from '@/lib/quant/dataPointRankingEngine';
import type {
  PublicWeek15PlayerRow,
  PublicWeek15Slate,
  Week15ModelSummaryMetrics,
  Week15MultiModelState,
  Week15PlayerComparisonRow,
} from '@/lib/quant/week15MultiModelEngine';
import type { WeekGameSchedule } from '@/lib/quant/nflSlateLedgerEngine';
import {
  Activity,
  BarChart2,
  Calendar,
  CloudRain,
  Filter,
  Layers,
  Lock,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react';

interface Week15MultiModelBoardProps {
  isAdmin?: boolean;
  state?: Week15MultiModelState | null;
  publicSlate?: PublicWeek15Slate | null;
  loading?: boolean;
  onRefresh?: () => void;
}

type SubTab = 'games' | 'players' | 'fixes';
type SlotFilter = 'ALL' | WeekGameSchedule['slot'];
type PositionFilter = 'ALL' | 'QB' | 'RB' | 'WR' | 'TE';
type FantasyFormatKey = 'ppr' | 'halfPpr' | 'std' | 'tep' | 'sixPtPassTd';

const FANTASY_FORMATS: Array<{ key: FantasyFormatKey; label: string }> = [
  { key: 'ppr', label: 'PPR' },
  { key: 'halfPpr', label: 'Half-PPR' },
  { key: 'std', label: 'Standard' },
  { key: 'tep', label: 'TE-Prem' },
  { key: 'sixPtPassTd', label: '6pt PassTD' },
];

const SLOT_OPTIONS: Array<{ value: SlotFilter; label: string }> = [
  { value: 'ALL', label: 'All 16 Games' },
  { value: 'TNF', label: 'Thu TNF (Tonight)' },
  { value: 'SAT', label: 'Saturday' },
  { value: 'SUN_EARLY', label: 'Sun Early' },
  { value: 'SUN_LATE', label: 'Sun Late' },
  { value: 'SNF', label: 'Sun SNF' },
  { value: 'MNF', label: 'Mon MNF' },
];

const MODEL_ACCENT: Record<
  Week15ModelSummaryMetrics['modelKey'],
  { title: string; badge: string; border: string; highlight: string }
> = {
  v1: {
    title: 'V1 Legacy (Unfiltered)',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    border: 'border-slate-800',
    highlight: 'text-rose-300',
  },
  v2: {
    title: 'V2 DC-Reanalysis',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    border: 'border-slate-800',
    highlight: 'text-amber-300',
  },
  v3: {
    title: 'V3 Calibrated (Active)',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/45',
    border: 'border-emerald-500/40 shadow-lg shadow-emerald-950/30',
    highlight: 'text-emerald-300',
  },
};

function formatSpread(spread: number): string {
  return spread > 0 ? `+${spread.toFixed(1)}` : spread.toFixed(1);
}

function getPlayerFormatValue(
  row: Week15PlayerComparisonRow | PublicWeek15PlayerRow,
  format: FantasyFormatKey
): number {
  switch (format) {
    case 'halfPpr':
      return row.halfPprProj;
    case 'std':
      return row.stdProj;
    case 'tep':
      return row.tepProj;
    case 'sixPtPassTd':
      return row.sixPtPassTdProj;
    case 'ppr':
    default:
      return 'v3PprProj' in row ? row.v3PprProj : row.pprProj;
  }
}

function formatPickPill(pick: string, kelly: number) {
  const isPass = pick === 'PASS' || pick === 'No Play' || kelly <= 0;
  if (isPass) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-800/80 text-slate-400 border border-slate-700 font-mono text-[10px]">
        No Play
      </span>
    );
  }
  const isUnder = pick.includes('UNDER');
  const isOver = pick.includes('OVER');
  const tone = isUnder
    ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35'
    : isOver
      ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded border font-mono text-[10px] font-semibold ${tone}`}
    >
      {pick} ({kelly.toFixed(2)}u)
    </span>
  );
}

export function Week15MultiModelBoard({
  isAdmin = false,
  state = null,
  publicSlate = null,
  loading,
  onRefresh,
}: Week15MultiModelBoardProps) {
  const [subTab, setSubTab] = useState<SubTab>('games');
  const [slotFilter, setSlotFilter] = useState<SlotFilter>('ALL');
  const [posFilter, setPosFilter] = useState<PositionFilter>('ALL');
  const [gameFilter, setGameFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [fantasyFormat, setFantasyFormat] = useState<FantasyFormatKey>('ppr');
  const rankings = useDataPointRankings();

  const showAdminInternals = Boolean(isAdmin && state);

  const activeFormatMetricId = useMemo(() => {
    switch (fantasyFormat) {
      case 'halfPpr':
        return 'fant_halfPpr';
      case 'std':
        return 'fant_std';
      case 'tep':
        return 'fant_tep';
      case 'sixPtPassTd':
        return 'fant_pass6';
      case 'ppr':
      default:
        return 'fant_ppr';
    }
  }, [fantasyFormat]);

  const displayedMetricIds = useMemo(() => {
    if (subTab === 'games') {
      return ['bet_vegasSpread', 'bet_vegasTotal', 'bet_kellyUnits'];
    }
    return ['bet_bookLine', 'bet_modelProj', activeFormatMetricId, 'fant_dkSalary', 'fant_fdSalary'];
  }, [subTab, activeFormatMetricId]);

  const primaryCategories = useMemo<RankingCategoryId[]>(() => {
    if (subTab === 'games') return ['betting_props'];
    return ['fantasy_scoring', 'betting_props'];
  }, [subTab]);

  const w15RankLookup = useMemo(() => {
    const gamesSource =
      showAdminInternals && state
        ? state.gameComparisons.map((g) => ({
            gameId: g.gameId,
            vegasSpread: Math.abs(g.vegasSpreadHome),
            vegasTotal: g.vegasTotal,
            kelly: g.v3TotalGameKelly,
          }))
        : (publicSlate?.games || []).map((g) => ({
            gameId: g.gameId,
            vegasSpread: Math.abs(g.vegasSpreadHome),
            vegasTotal: g.vegasTotal,
            kelly: g.spreadKelly + g.totalKelly + g.mlKelly,
          }));

    const rawG = computeDatasetRankingLookup(gamesSource, [
      { metricId: 'bet_vegasSpread', accessor: (g) => g.vegasSpread },
      { metricId: 'bet_vegasTotal', accessor: (g) => g.vegasTotal },
      { metricId: 'bet_kellyUnits', accessor: (g) => g.kelly },
    ]);
    const gameMap: Record<string, Record<string, MetricRankResult | null>> = {};
    gamesSource.forEach((g, idx) => {
      gameMap[g.gameId] = {
        bet_vegasSpread: rawG.bet_vegasSpread?.[idx] ?? null,
        bet_vegasTotal: rawG.bet_vegasTotal?.[idx] ?? null,
        bet_kellyUnits: rawG.bet_kellyUnits?.[idx] ?? null,
      };
    });

    const playersSource =
      showAdminInternals && state
        ? state.playerComparisons.map((p) => ({
            key: `${p.gameId}_${p.playerName}`,
            bookLine: p.bookLine,
            modelProj: p.v3PropMedian,
            ppr: p.v3PprProj,
            halfPpr: p.halfPprProj,
            std: p.stdProj,
            tep: p.tepProj,
            pass6: p.sixPtPassTdProj,
            dkSalary: p.dkSalary,
            fdSalary: p.fdSalary,
          }))
        : (publicSlate?.players || []).map((p) => ({
            key: `${p.gameId}_${p.playerName}`,
            bookLine: p.bookLine,
            modelProj: p.projectedProp,
            ppr: p.pprProj,
            halfPpr: p.halfPprProj,
            std: p.stdProj,
            tep: p.tepProj,
            pass6: p.sixPtPassTdProj,
            dkSalary: p.dkSalary,
            fdSalary: p.fdSalary,
          }));

    const rawP = computeDatasetRankingLookup(playersSource, [
      { metricId: 'bet_bookLine', accessor: (p) => p.bookLine },
      { metricId: 'bet_modelProj', accessor: (p) => p.modelProj },
      { metricId: 'fant_ppr', accessor: (p) => p.ppr },
      { metricId: 'fant_halfPpr', accessor: (p) => p.halfPpr },
      { metricId: 'fant_std', accessor: (p) => p.std },
      { metricId: 'fant_tep', accessor: (p) => p.tep },
      { metricId: 'fant_pass6', accessor: (p) => p.pass6 },
      { metricId: 'fant_dkSalary', accessor: (p) => p.dkSalary },
      { metricId: 'fant_fdSalary', accessor: (p) => p.fdSalary },
    ]);
    const playerMap: Record<string, Record<string, MetricRankResult | null>> = {};
    playersSource.forEach((p, idx) => {
      const entry: Record<string, MetricRankResult | null> = {};
      for (const mId of Object.keys(rawP)) {
        entry[mId] = rawP[mId]?.[idx] ?? null;
      }
      playerMap[p.key] = entry;
    });

    return { gameMap, playerMap };
  }, [showAdminInternals, state, publicSlate]);

  const filteredAdminGames = useMemo(() => {
    if (!showAdminInternals || !state) return [];
    if (slotFilter === 'ALL') return state.gameComparisons;
    return state.gameComparisons.filter((g) => g.slot === slotFilter);
  }, [showAdminInternals, state, slotFilter]);

  const filteredAdminPlayers = useMemo(() => {
    if (!showAdminInternals || !state) return [];
    const q = searchQuery.trim().toLowerCase();
    return state.playerComparisons.filter((p) => {
      if (slotFilter !== 'ALL' && p.slot !== slotFilter) return false;
      if (posFilter !== 'ALL' && p.position !== posFilter) return false;
      if (gameFilter !== 'ALL' && p.gameId !== gameFilter) return false;
      if (
        q &&
        !p.playerName.toLowerCase().includes(q) &&
        !p.team.toLowerCase().includes(q) &&
        !p.opponent.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [showAdminInternals, state, slotFilter, posFilter, gameFilter, searchQuery]);

  const filteredPublicGames = useMemo(() => {
    if (showAdminInternals || !publicSlate) return [];
    if (slotFilter === 'ALL') return publicSlate.games;
    return publicSlate.games.filter((g) => g.slot === slotFilter);
  }, [showAdminInternals, publicSlate, slotFilter]);

  const filteredPublicPlayers = useMemo(() => {
    if (showAdminInternals || !publicSlate) return [];
    const q = searchQuery.trim().toLowerCase();
    return publicSlate.players.filter((p) => {
      if (slotFilter !== 'ALL' && p.slot !== slotFilter) return false;
      if (posFilter !== 'ALL' && p.position !== posFilter) return false;
      if (gameFilter !== 'ALL' && p.gameId !== gameFilter) return false;
      if (
        q &&
        !p.playerName.toLowerCase().includes(q) &&
        !p.team.toLowerCase().includes(q) &&
        !p.opponent.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [showAdminInternals, publicSlate, slotFilter, posFilter, gameFilter, searchQuery]);

  if (loading || (!showAdminInternals && !publicSlate)) {
    return (
      <div className="py-16 text-center text-slate-400 font-mono text-xs border border-slate-800 rounded-2xl bg-slate-900/40">
        Loading NFL Week 15 Slate &amp; Projections...
      </div>
    );
  }

  const activeFormatLabel =
    FANTASY_FORMATS.find((f) => f.key === fantasyFormat)?.label || 'PPR';

  // PUBLIC CLIENT RENDERING (Zero V1/V2/V3 internals, zero structural holes, clean 5-format fantasy & picks)
  if (!showAdminInternals && publicSlate) {
    return (
      <div className="space-y-6">
        <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 flex items-center gap-1.5">
                <Calendar size={12} /> WEEK 15 FULL 16-GAME SLATE (DEC 17–21 · ZERO BYES)
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 flex items-center gap-1.5">
                <ShieldCheck size={12} /> Verified Active Depth Charts &amp; IR Guard
              </span>
            </div>
            <h2 className="text-lg md:text-xl font-black text-white tracking-tight">
              NFL Week 15 Lines, Player Props &amp; Multi-Format Fantasy Board
            </h2>
            <p className="text-xs text-slate-400 max-w-3xl">
              Real-time Week 15 projections across all 16 matchups and 48 verified skill players with sportsbook lines, +EV plays, and 5-format fantasy scoring.
            </p>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="px-3 py-2 rounded-xl border border-slate-700 bg-slate-950/70 text-xs font-mono text-slate-300 hover:text-white hover:border-cyan-500/50 transition-colors"
            >
              Refresh Slate
            </button>
          )}
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
            <div className="text-[10px] font-mono uppercase text-slate-400">Week 15 Slate</div>
            <div className="text-xl font-black text-white font-mono mt-1">
              {publicSlate.summary.totalGames} Games · Zero Byes
            </div>
            <div className="text-[11px] font-mono text-cyan-300 mt-1">
              Thu TNF SF @ LAC through Mon MNF NE @ KC
            </div>
          </div>
          <div className="bg-slate-900/80 border border-emerald-500/35 rounded-2xl p-4">
            <div className="text-[10px] font-mono uppercase text-slate-400">Qualifying Actionable Plays</div>
            <div className="text-xl font-black text-emerald-300 font-mono mt-1">
              {publicSlate.summary.activePlaysCount} High-Conviction Picks
            </div>
            <div className="text-[11px] font-mono text-slate-400 mt-1">
              Sub-threshold coin-flips filtered to No Play
            </div>
          </div>
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
            <div className="text-[10px] font-mono uppercase text-slate-400">Verified Player Pool</div>
            <div className="text-xl font-black text-white font-mono mt-1">
              {publicSlate.summary.totalPlayers} Active Players
            </div>
            <div className="text-[11px] font-mono text-emerald-400 mt-1">
              Confirmed IR/OUT players excluded automatically
            </div>
          </div>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/75 border border-slate-800 rounded-2xl p-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSubTab('games')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono border transition-colors ${
                subTab === 'games'
                  ? 'bg-cyan-600/20 border-cyan-500/55 text-white font-bold'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Layers size={13} /> 16 Games Slate ({filteredPublicGames.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('players')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono border transition-colors ${
                subTab === 'players'
                  ? 'bg-cyan-600/20 border-cyan-500/55 text-white font-bold'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <BarChart2 size={13} /> 48 Props &amp; Fantasy ({filteredPublicPlayers.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Filter size={12} className="text-slate-400 mr-1" />
            {SLOT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSlotFilter(opt.value)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                  slotFilter === opt.value
                    ? 'bg-amber-500/15 border-amber-500/45 text-amber-200 font-bold'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        <RankingsControlBar
          rankings={rankings}
          displayedMetricIds={displayedMetricIds}
          primaryCategories={primaryCategories}
          contextLabel="Week 15 Slate"
        />

        {subTab === 'games' && (
          <section className="space-y-3">
            {filteredPublicGames.map((g) => (
              <div
                key={g.gameId}
                className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">
                      {g.slot}
                    </span>
                    <h3 className="text-sm md:text-base font-black text-white">
                      {g.matchupLabel}
                    </h3>
                    <span className="text-xs font-mono text-slate-400">
                      {g.kickoffLabel}
                    </span>
                    {g.status === 'FINAL' &&
                      g.actualAwayScore !== undefined &&
                      g.actualHomeScore !== undefined && (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono text-[11px] font-bold">
                          FINAL {g.actualAwayScore}–{g.actualHomeScore}
                        </span>
                      )}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-cyan-300">
                    <CloudRain size={12} /> {g.weatherSummary}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs font-mono bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
                  <div>
                    <div className="text-[10px] text-slate-400">Vegas Line / Total</div>
                    <div className="text-white font-bold mt-0.5 flex items-center gap-1 flex-wrap">
                      <span>{formatSpread(g.vegasSpreadHome)}</span>
                      <RankBadge info={w15RankLookup.gameMap[g.gameId]?.bet_vegasSpread} mode={rankings.getMetricMode('bet_vegasSpread')} compact />
                      <span>· {g.vegasTotal.toFixed(1)}</span>
                      <RankBadge info={w15RankLookup.gameMap[g.gameId]?.bet_vegasTotal} mode={rankings.getMetricMode('bet_vegasTotal')} compact />
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Fair Projection</div>
                    <div className="text-cyan-300 font-bold mt-0.5">
                      {formatSpread(g.fairSpreadHome)} · {g.fairTotal.toFixed(1)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Spread Pick</div>
                    <div className="mt-0.5">{formatPickPill(g.spreadPick, g.spreadKelly)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Total Pick</div>
                    <div className="mt-0.5">{formatPickPill(g.totalPick, g.totalKelly)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Moneyline Pick</div>
                    <div className="mt-0.5">{formatPickPill(g.mlPick, g.mlKelly)}</div>
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}

        {subTab !== 'games' && (
          <section className="space-y-4">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3 flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search player or team..."
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['ALL', 'QB', 'RB', 'WR', 'TE'] as PositionFilter[]).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setPosFilter(pos)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border ${
                      posFilter === pos
                        ? 'bg-cyan-600/20 border-cyan-500/55 text-white font-bold'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1 bg-slate-950/80 border border-slate-800 rounded-xl p-1">
                {FANTASY_FORMATS.map((fmt) => (
                  <button
                    key={fmt.key}
                    type="button"
                    onClick={() => setFantasyFormat(fmt.key)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-mono ${
                      fantasyFormat === fmt.key
                        ? 'bg-emerald-500/20 text-emerald-300 font-bold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>

              <select
                value={gameFilter}
                onChange={(e) => setGameFilter(e.target.value)}
                aria-label="Filter Week 15 players by matchup"
                className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500/60"
              >
                <option value="ALL">All Matchups (16)</option>
                {publicSlate.games.map((g) => (
                  <option key={g.gameId} value={g.gameId}>
                    {g.slot}: {g.matchupLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs font-mono">
                  <thead>
                    <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 text-[10px] uppercase">
                      <th className="py-2.5 px-3">Player</th>
                      <th className="py-2.5 px-2">
                        Market / Line
                        <ColumnRankToggle metricId="bet_bookLine" mode={rankings.getMetricMode('bet_bookLine')} onCycle={rankings.cycleMetricMode} />
                      </th>
                      <th className="py-2.5 px-2">
                        Projection &amp; Play
                        <ColumnRankToggle metricId="bet_modelProj" mode={rankings.getMetricMode('bet_modelProj')} onCycle={rankings.cycleMetricMode} />
                      </th>
                      <th className="py-2.5 px-2">
                        Fantasy ({activeFormatLabel})
                        <ColumnRankToggle metricId={activeFormatMetricId} mode={rankings.getMetricMode(activeFormatMetricId)} onCycle={rankings.cycleMetricMode} />
                      </th>
                      <th className="py-2.5 px-2">
                        DK / FD Salary
                        <ColumnRankToggle metricId="fant_dkSalary" mode={rankings.getMetricMode('fant_dkSalary')} onCycle={rankings.cycleMetricMode} />
                      </th>
                      <th className="py-2.5 px-3 text-right">Matchup Intel</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {filteredPublicPlayers.map((p) => (
                      <tr
                        key={`${p.gameId}_${p.playerName}`}
                        className="hover:bg-slate-800/35 transition-colors"
                      >
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-white flex items-center gap-1.5">
                            <span>{p.playerName}</span>
                            {p.injuryStatus === 'QUESTIONABLE' && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[9px]">
                                Q
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {p.position} · {p.team} vs {p.opponent} ({p.slot})
                          </div>
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="text-slate-300">{p.propMarket}</div>
                          <div className="text-white font-bold inline-flex items-center gap-1">
                            <span>{p.bookLine.toFixed(1)}</span>
                            <RankBadge info={w15RankLookup.playerMap[`${p.gameId}_${p.playerName}`]?.bet_bookLine} mode={rankings.getMetricMode('bet_bookLine')} compact />
                          </div>
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="text-cyan-300 font-bold inline-flex items-center gap-1 flex-wrap">
                            <span>{p.projectedProp.toFixed(1)}</span>
                            {p.propKelly > 0 && (
                              <span className="text-[10px] text-emerald-300">
                                (+{p.propEdgePct.toFixed(1)}%)
                              </span>
                            )}
                            <RankBadge info={w15RankLookup.playerMap[`${p.gameId}_${p.playerName}`]?.bet_modelProj} mode={rankings.getMetricMode('bet_modelProj')} compact />
                          </div>
                          <div className="mt-0.5">{formatPickPill(p.propPick, p.propKelly)}</div>
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="text-emerald-300 font-bold inline-flex items-center gap-1">
                            <span>{getPlayerFormatValue(p, fantasyFormat).toFixed(1)} pts</span>
                            <RankBadge info={w15RankLookup.playerMap[`${p.gameId}_${p.playerName}`]?.[activeFormatMetricId]} mode={rankings.getMetricMode(activeFormatMetricId)} compact />
                          </div>
                          <div className="text-[10px] text-slate-400">
                            PPR {p.pprProj.toFixed(1)} · Half {p.halfPprProj.toFixed(1)} · Std {p.stdProj.toFixed(1)}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-slate-300">
                          <div className="inline-flex items-center gap-1">
                            <span>DK ${p.dkSalary.toLocaleString()}</span>
                            <RankBadge info={w15RankLookup.playerMap[`${p.gameId}_${p.playerName}`]?.fant_dkSalary} mode={rankings.getMetricMode('fant_dkSalary')} compact />
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center gap-1">
                            <span>FD ${p.fdSalary.toLocaleString()}</span>
                            <RankBadge info={w15RankLookup.playerMap[`${p.gameId}_${p.playerName}`]?.fant_fdSalary} mode={rankings.getMetricMode('fant_fdSalary')} compact />
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Link
                              href={`/player-matchup-intel?player=${encodeURIComponent(p.playerName)}`}
                              className="px-2 py-1 rounded-lg border border-cyan-500/40 bg-cyan-500/15 text-[10px] font-bold text-cyan-300 hover:bg-cyan-500/25"
                            >
                              Dossier
                            </Link>
                            <button
                              type="button"
                              onClick={() =>
                                window.dispatchEvent(
                                  new CustomEvent('fq:ask-maya', {
                                    detail: {
                                      avatarId: 'maya',
                                      prompt: `Full Nth-degree matchup dossier on ${p.playerName} vs ${p.opponent}`,
                                    },
                                  })
                                )
                              }
                              className="px-2 py-1 rounded-lg border border-indigo-500/40 bg-indigo-500/15 text-[10px] font-bold text-indigo-300 hover:bg-indigo-500/25"
                            >
                              Maya
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </div>
    );
  }

  // SUPREME ADMIN FULL RENDERING (V1 vs V2 vs V3, Adjustment Tags & 8 Structural Fixes)
  if (!state) {
    return (
      <div className="py-16 text-center text-slate-400 font-mono text-xs border border-slate-800 rounded-2xl bg-slate-900/40">
        Loading Supreme Admin Week 15 Multi-Model Console...
      </div>
    );
  }

  const summaries: Week15ModelSummaryMetrics[] = [
    state.summaryByModel.v1,
    state.summaryByModel.v2,
    state.summaryByModel.v3,
  ];

  return (
    <div className="space-y-6">
      {/* Admin Header Banner */}
      <section className="bg-slate-900/80 border border-rose-500/30 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-rose-500/15 text-rose-300 border border-rose-500/40 flex items-center gap-1.5">
              <Lock size={12} /> SUPREME ADMIN VIEW · V1 / V2 / V3 INTERNALS
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 flex items-center gap-1.5">
              <Calendar size={12} /> WEEK 15 FULL 16-GAME SLATE (DEC 17–21)
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 flex items-center gap-1.5">
              <Sparkles size={12} /> Bootstrap V3 Active + V1 &amp; V2 Shadow Tracking
            </span>
          </div>
          <h2 className="text-lg md:text-xl font-black text-white tracking-tight">
            Parallel V1 vs V2 vs V3 Pre-Kickoff Projection Matrix
          </h2>
          <p className="text-xs text-slate-400 max-w-3xl">
            Internal-only multi-model diagnostics: tracks V1 Legacy, V2 DC-Reanalysis, and calibrated V3 side-by-side across all 16 games and 48 players with full adjustment tags, Kelly exposure, and structural fix logs.
          </p>
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="px-3 py-2 rounded-xl border border-slate-700 bg-slate-950/70 text-xs font-mono text-slate-300 hover:text-white hover:border-cyan-500/50 transition-colors"
          >
            Refresh Week 15 State
          </button>
        )}
      </section>

      {/* V1 / V2 / V3 Summary Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {summaries.map((m) => {
          const style = MODEL_ACCENT[m.modelKey];
          return (
            <div
              key={m.modelKey}
              className={`bg-slate-900/85 border rounded-2xl p-4 space-y-3 ${style.border}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">{style.title}</span>
                <span
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-semibold ${style.badge}`}
                >
                  {m.versionLabel}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center bg-slate-950/60 border border-slate-800/80 rounded-xl p-2.5">
                <div>
                  <div className="text-[10px] font-mono text-slate-400">Active / Total</div>
                  <div className={`text-sm font-black font-mono ${style.highlight}`}>
                    {m.qualifyingBets}/{m.totalBets}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono text-slate-400">Kelly Risked</div>
                  <div className="text-sm font-black font-mono text-white">
                    {m.totalKellyRisked.toFixed(1)}u
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono text-slate-400">Mean PPR</div>
                  <div className="text-sm font-black font-mono text-cyan-300">
                    {m.meanFantasyPpr.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-300">
                <span>
                  Props O/U/P:{' '}
                  <strong className="text-amber-300">{m.propOversCount}O</strong> /{' '}
                  <strong className="text-cyan-300">{m.propUndersCount}U</strong> /{' '}
                  <strong className="text-slate-400">{m.propPassCount}P</strong>
                </span>
                <span>
                  Graded: {m.scorecard.gradedGamesCount}/16 ·{' '}
                  {m.scorecard.wins}-{m.scorecard.losses}-{m.scorecard.pushes} (
                  {m.scorecard.kellyUnitsPnl >= 0 ? '+' : ''}
                  {m.scorecard.kellyUnitsPnl.toFixed(2)}u)
                </span>
              </div>
            </div>
          );
        })}
      </section>

      <RankingsControlBar
        rankings={rankings}
        displayedMetricIds={displayedMetricIds}
        primaryCategories={primaryCategories}
        contextLabel="Week 15 Admin Matrix"
      />

      {/* Sub-Tabs & Day-Slot Filters */}
      <section className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/75 border border-slate-800 rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('games')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono border transition-colors ${
              subTab === 'games'
                ? 'bg-cyan-600/20 border-cyan-500/55 text-white font-bold'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Layers size={13} /> 16 Games Comparison ({filteredAdminGames.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('players')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono border transition-colors ${
              subTab === 'players'
                ? 'bg-cyan-600/20 border-cyan-500/55 text-white font-bold'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <BarChart2 size={13} /> 48 Props &amp; Fantasy ({filteredAdminPlayers.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('fixes')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono border transition-colors ${
              subTab === 'fixes'
                ? 'bg-emerald-600/20 border-emerald-500/55 text-white font-bold'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Sliders size={13} /> 8 V3 Structural Fixes ({state.structuralFixes.length})
          </button>
        </div>

        {subTab !== 'fixes' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <Filter size={12} className="text-slate-400 mr-1" />
            {SLOT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSlotFilter(opt.value)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                  slotFilter === opt.value
                    ? 'bg-amber-500/15 border-amber-500/45 text-amber-200 font-bold'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Sub-Tab 1: 16 Games Table */}
      {subTab === 'games' && (
        <section className="space-y-3">
          {filteredAdminGames.map((g) => (
            <div
              key={g.gameId}
              className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">
                    {g.slot}
                  </span>
                  <h3 className="text-sm md:text-base font-black text-white">
                    {g.matchupLabel}
                  </h3>
                  <span className="text-xs font-mono text-slate-400">
                    {g.kickoffLabel}
                  </span>
                  {g.status === 'FINAL' &&
                    g.actualAwayScore !== undefined &&
                    g.actualHomeScore !== undefined && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono text-[11px] font-bold">
                        FINAL {g.actualAwayScore}–{g.actualHomeScore}
                      </span>
                    )}
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-cyan-300">
                  <CloudRain size={12} /> {g.weatherSummary}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs font-mono">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 text-[10px] uppercase">
                      <th className="py-2 pr-3">Model</th>
                      <th className="py-2 pr-3">Home Spread</th>
                      <th className="py-2 pr-3">Spread Pick</th>
                      <th className="py-2 pr-3">Total</th>
                      <th className="py-2 pr-3">Total Pick</th>
                      <th className="py-2 pr-3">ML (Away / Home)</th>
                      <th className="py-2 text-right">Game Kelly</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    <tr>
                      <td className="py-2 pr-3 text-slate-300 font-bold">Vegas Book</td>
                      <td className="py-2 pr-3 text-white">{formatSpread(g.vegasSpreadHome)}</td>
                      <td className="py-2 pr-3 text-slate-500">—</td>
                      <td className="py-2 pr-3 text-white">{g.vegasTotal.toFixed(1)}</td>
                      <td className="py-2 pr-3 text-slate-500">—</td>
                      <td className="py-2 pr-3 text-slate-300">
                        {g.awayMoneyline > 0 ? `+${g.awayMoneyline}` : g.awayMoneyline} /{' '}
                        {g.homeMoneyline > 0 ? `+${g.homeMoneyline}` : g.homeMoneyline}
                      </td>
                      <td className="py-2 text-right text-slate-500">—</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 text-rose-300">V1 Legacy</td>
                      <td className="py-2 pr-3 text-slate-300">{formatSpread(g.v1FairSpreadHome)}</td>
                      <td className="py-2 pr-3 text-rose-200">{g.v1SpreadPick}</td>
                      <td className="py-2 pr-3 text-slate-300">{g.v1FairTotal.toFixed(1)}</td>
                      <td className="py-2 pr-3 text-rose-200">{g.v1TotalPick}</td>
                      <td className="py-2 pr-3 text-slate-500">Raw tail</td>
                      <td className="py-2 text-right text-rose-300">{g.v1TotalGameKelly.toFixed(2)}u</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 text-amber-300">V2 DC-Reanalysis</td>
                      <td className="py-2 pr-3 text-slate-300">{formatSpread(g.v2FairSpreadHome)}</td>
                      <td className="py-2 pr-3 text-amber-200">{g.v2SpreadPick}</td>
                      <td className="py-2 pr-3 text-slate-300">{g.v2FairTotal.toFixed(1)}</td>
                      <td className="py-2 pr-3 text-amber-200">{g.v2TotalPick}</td>
                      <td className="py-2 pr-3 text-slate-400">DC damped</td>
                      <td className="py-2 text-right text-amber-300">{g.v2TotalGameKelly.toFixed(2)}u</td>
                    </tr>
                    <tr className="bg-emerald-950/20">
                      <td className="py-2 pr-3 text-emerald-300 font-bold">V3 Calibrated</td>
                      <td className="py-2 pr-3 text-white font-bold">{formatSpread(g.v3FairSpreadHome)}</td>
                      <td className="py-2 pr-3">{formatPickPill(g.v3SpreadPick, g.v3SpreadKelly)}</td>
                      <td className="py-2 pr-3 text-white font-bold">{g.v3FairTotal.toFixed(1)}</td>
                      <td className="py-2 pr-3">{formatPickPill(g.v3TotalPick, g.v3TotalKelly)}</td>
                      <td className="py-2 pr-3">{formatPickPill(g.v3MlPick, g.v3MlKelly)}</td>
                      <td className="py-2 text-right text-emerald-300 font-bold">
                        {g.v3TotalGameKelly.toFixed(2)}u
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="text-[11px] font-mono text-slate-400 bg-slate-950/60 border border-slate-800/80 rounded-xl px-3 py-2 flex items-start gap-2">
                <ShieldCheck size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-emerald-300">V3 Rationale:</strong> {g.v3AdjustmentSummary}
                </span>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Sub-Tab 2: 48 Players Props & Fantasy */}
      {subTab === 'players' && (
        <section className="space-y-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search player or team (e.g. Herbert, Gibbs, KC)..."
                className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'QB', 'RB', 'WR', 'TE'] as PositionFilter[]).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setPosFilter(pos)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border ${
                    posFilter === pos
                      ? 'bg-cyan-600/20 border-cyan-500/55 text-white font-bold'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1 bg-slate-950/80 border border-slate-800 rounded-xl p-1">
              {FANTASY_FORMATS.map((fmt) => (
                <button
                  key={fmt.key}
                  type="button"
                  onClick={() => setFantasyFormat(fmt.key)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-mono ${
                    fantasyFormat === fmt.key
                      ? 'bg-emerald-500/20 text-emerald-300 font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>

            <select
              value={gameFilter}
              onChange={(e) => setGameFilter(e.target.value)}
              aria-label="Filter Week 15 players by matchup"
              className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500/60"
            >
              <option value="ALL">All Matchups (16)</option>
              {state.gameComparisons.map((g) => (
                <option key={g.gameId} value={g.gameId}>
                  {g.slot}: {g.matchupLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 text-[10px] uppercase">
                    <th className="py-2.5 px-3">Player</th>
                    <th className="py-2.5 px-2">
                      Market / Line
                      <ColumnRankToggle metricId="bet_bookLine" mode={rankings.getMetricMode('bet_bookLine')} onCycle={rankings.cycleMetricMode} />
                    </th>
                    <th className="py-2.5 px-2">V1 Mean &amp; Pick</th>
                    <th className="py-2.5 px-2">V2 Mean &amp; Pick</th>
                    <th className="py-2.5 px-2">
                      V3 Median &amp; Pick
                      <ColumnRankToggle metricId="bet_modelProj" mode={rankings.getMetricMode('bet_modelProj')} onCycle={rankings.cycleMetricMode} />
                    </th>
                    <th className="py-2.5 px-2">
                      V3 {activeFormatLabel} &amp; V1/V2/V3 PPR
                      <ColumnRankToggle metricId={activeFormatMetricId} mode={rankings.getMetricMode(activeFormatMetricId)} onCycle={rankings.cycleMetricMode} />
                    </th>
                    <th className="py-2.5 px-2">
                      DK / FD
                      <ColumnRankToggle metricId="fant_dkSalary" mode={rankings.getMetricMode('fant_dkSalary')} onCycle={rankings.cycleMetricMode} />
                    </th>
                    <th className="py-2.5 px-2">V3 Adjustments</th>
                    <th className="py-2.5 px-3 text-right">Matchup Intel</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredAdminPlayers.map((p) => (
                    <tr
                      key={`${p.gameId}_${p.playerName}`}
                      className="hover:bg-slate-800/35 transition-colors"
                    >
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <span>{p.playerName}</span>
                          {p.injuryStatus === 'QUESTIONABLE' && (
                            <span className="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[9px]">
                              Q
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {p.position} · {p.team} vs {p.opponent} ({p.slot})
                        </div>
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="text-slate-300">{p.propMarket}</div>
                        <div className="text-white font-bold inline-flex items-center gap-1">
                          <span>{p.bookLine.toFixed(1)}</span>
                          <RankBadge info={w15RankLookup.playerMap[`${p.gameId}_${p.playerName}`]?.bet_bookLine} mode={rankings.getMetricMode('bet_bookLine')} compact />
                        </div>
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="text-rose-200">{p.v1PropMean.toFixed(1)}</div>
                        <div className="mt-0.5">{formatPickPill(p.v1PropPick, p.v1PropKelly)}</div>
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="text-amber-200">{p.v2PropMean.toFixed(1)}</div>
                        <div className="mt-0.5">{formatPickPill(p.v2PropPick, p.v2PropKelly)}</div>
                      </td>
                      <td className="py-2.5 px-2 bg-emerald-950/15">
                        <div className="text-emerald-300 font-bold inline-flex items-center gap-1 flex-wrap">
                          <span>{p.v3PropMedian.toFixed(1)}</span>
                          <span className="text-[10px] text-slate-400">
                            ({p.v3PropEdgePct >= 0 ? '+' : ''}
                            {p.v3PropEdgePct.toFixed(1)}%)
                          </span>
                          <RankBadge info={w15RankLookup.playerMap[`${p.gameId}_${p.playerName}`]?.bet_modelProj} mode={rankings.getMetricMode('bet_modelProj')} compact />
                        </div>
                        <div className="mt-0.5">{formatPickPill(p.v3PropPick, p.v3PropKelly)}</div>
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="text-emerald-300 font-bold inline-flex items-center gap-1">
                          <span>{getPlayerFormatValue(p, fantasyFormat).toFixed(1)} ({activeFormatLabel})</span>
                          <RankBadge info={w15RankLookup.playerMap[`${p.gameId}_${p.playerName}`]?.[activeFormatMetricId]} mode={rankings.getMetricMode(activeFormatMetricId)} compact />
                        </div>
                        <div className="flex items-center gap-1 text-[10px]">
                          <span className="text-rose-300">{p.v1PprProj.toFixed(1)}</span>
                          <span className="text-slate-600">/</span>
                          <span className="text-amber-300">{p.v2PprProj.toFixed(1)}</span>
                          <span className="text-slate-600">/</span>
                          <span className="text-emerald-300">{p.v3PprProj.toFixed(1)}</span>
                          <span className="text-cyan-300 flex items-center gap-0.5 ml-1">
                            <Activity size={9} /> {p.v3DeltaFromV1Ppr >= 0 ? '+' : ''}
                            {p.v3DeltaFromV1Ppr.toFixed(1)}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-[10px] text-slate-300">
                        <div className="inline-flex items-center gap-1">
                          <span>${(p.dkSalary / 1000).toFixed(1)}k</span>
                          <RankBadge info={w15RankLookup.playerMap[`${p.gameId}_${p.playerName}`]?.fant_dkSalary} mode={rankings.getMetricMode('fant_dkSalary')} compact />
                        </div>
                        <div className="text-slate-400 flex items-center gap-1">
                          <span>${(p.fdSalary / 1000).toFixed(1)}k</span>
                          <RankBadge info={w15RankLookup.playerMap[`${p.gameId}_${p.playerName}`]?.fant_fdSalary} mode={rankings.getMetricMode('fant_fdSalary')} compact />
                        </div>
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="flex flex-wrap gap-1 max-w-[230px]">
                          {p.v3AdjustmentTags.map((tag) => (
                            <span
                              key={tag}
                              className="px-1.5 py-0.5 rounded bg-slate-800/80 border border-slate-700 text-slate-300 text-[9px]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            href={`/player-matchup-intel?player=${encodeURIComponent(p.playerName)}`}
                            className="px-2 py-1 rounded-lg border border-cyan-500/40 bg-cyan-500/15 text-[10px] font-bold text-cyan-300 hover:bg-cyan-500/25"
                          >
                            Dossier
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              window.dispatchEvent(
                                new CustomEvent('fq:ask-maya', {
                                  detail: {
                                    avatarId: 'maya',
                                    prompt: `Full Nth-degree matchup dossier on ${p.playerName} vs ${p.opponent}`,
                                  },
                                })
                              )
                            }
                            className="px-2 py-1 rounded-lg border border-indigo-500/40 bg-indigo-500/15 text-[10px] font-bold text-indigo-300 hover:bg-indigo-500/25"
                          >
                            Maya
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Sub-Tab 3: 8 Structural Fixes */}
      {subTab === 'fixes' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.structuralFixes.map((fix) => (
            <div
              key={fix.holeId}
              className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono text-[10px] font-bold">
                  FIX #{fix.number}
                </span>
                <span className="text-[10px] font-mono text-cyan-300">
                  {fix.affectedMarkets}
                </span>
              </div>
              <h3 className="text-sm font-black text-white">{fix.title}</h3>
              <div className="text-xs text-slate-300 space-y-1.5">
                <p>
                  <strong className="text-amber-300 font-mono">Week 14 Evidence:</strong>{' '}
                  {fix.week14Evidence}
                </p>
                <p>
                  <strong className="text-rose-300 font-mono">Old Behavior:</strong>{' '}
                  {fix.oldBehavior}
                </p>
                <p>
                  <strong className="text-emerald-300 font-mono">V3 Fix:</strong>{' '}
                  {fix.v3Fix}
                </p>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
