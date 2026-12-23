'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import { LiveComparisonToolbar } from '@/components/common/LiveComparisonToolbar';
import { RankingsControlBar } from '@/components/common/RankingsControlBar';
import { ColumnRankToggle, RankBadge } from '@/components/common/RankBadge';
import { useLiveComparisonPreferences } from '@/hooks/useLiveComparisonPreferences';
import { useDataPointRankings } from '@/hooks/useDataPointRankings';
import {
  computeDatasetRankingLookup,
  type MetricRankResult,
} from '@/lib/quant/dataPointRankingEngine';
import type { LiveModelComparisonPayload } from '@/lib/quant/liveModelComparisonEngine';
import {
  Activity,
  ArrowUpDown,
  Award,
  BarChart2,
  Compass,
  Crosshair,
  Download,
  Filter,
  Flame,
  Layers,
  Search,
  Shield,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ZAxis,
  Cell,
} from 'recharts';
import { HistoricalSparkline } from '@/components/football-analytics/HistoricalSparkline';
import { RecommendedSignalsPanel } from '@/components/football-analytics/RecommendedSignalsPanel';
import { HistoricalAnalyticsWorkbench } from '@/components/football-analytics/HistoricalAnalyticsWorkbench';
import type {
  EntityHistoricalProfile,
  HistoricalAnalyticsBundle,
  HistoricalCategory,
} from '@/lib/quant/footballHistoricalEngine';
import type {
  FootballAnalyticsPayload,
  OffensiveLineMetric,
  QbAccuracyMetric,
  ReceivingPerformanceMetric,
  RushingPerformanceMetric,
  TargetGroupKey,
} from '@/lib/quant/footballAnalyticsEngine';

type TabId = 'receiving' | 'rushing' | 'oline' | 'qb';
type SortDir = 'asc' | 'desc';

const TAB_CONFIG: { id: TabId; label: string; sub: string }[] = [
  { id: 'receiving', label: 'Receiving & YAC', sub: 'YAC, xYAC, YACOE, YPRR & Separation' },
  { id: 'rushing', label: 'Rushing & Contact', sub: 'YBC vs YACo Split, RYOE & Broken Tackles' },
  { id: 'oline', label: 'O-Line Trenches', sub: 'Avg YBC/Att, ALY, PBWR, RBWR & Pressure' },
  { id: 'qb', label: 'QB Accuracy Splits', sub: 'WR vs TE vs RB Relative CPOE & On-Target %' },
];

const DELTA_COLOR = (val: number) =>
  val > 0 ? 'text-emerald-400' : val < 0 ? 'text-rose-400' : 'text-slate-400';

const FORMAT_SIGNED = (val: number, suffix = '') =>
  `${val > 0 ? '+' : ''}${val.toFixed(1)}${suffix}`;

function sortRows<T extends Record<string, any>>(
  rows: T[],
  key: keyof T,
  dir: SortDir
): T[] {
  return [...rows].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    if (typeof av === 'number' && typeof bv === 'number') {
      return dir === 'asc' ? av - bv : bv - av;
    }
    return dir === 'asc'
      ? String(av).localeCompare(String(bv))
      : String(bv).localeCompare(String(av));
  });
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    return str.includes(',') || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function FootballAnalyticsHubPage() {
  const comparisonPrefs = useLiveComparisonPreferences();
  const [liveComparison, setLiveComparison] = useState<LiveModelComparisonPayload | null>(null);
  const [syncingLive, setSyncingLive] = useState(false);
  const [payload, setPayload] = useState<
    (FootballAnalyticsPayload & { dataSource?: string; historical?: HistoricalAnalyticsBundle }) | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('receiving');
  const [selectedTeam, setSelectedTeam] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSignalsBlueprint, setShowSignalsBlueprint] = useState(true);
  const [historyEntityByTab, setHistoryEntityByTab] = useState<Record<TabId, string>>({
    receiving: 'rec-chase',
    rushing: 'rush-barkley',
    oline: 'ol-PHI',
    qb: 'qb-burrow',
  });
  const [historyMetricByTab, setHistoryMetricByTab] = useState<Record<TabId, string>>({
    receiving: 'yprr',
    rushing: 'yacoPerAtt',
    oline: 'avgYardsBeforeContact',
    qb: 'cpoe',
  });

  const [recSort, setRecSort] = useState<{ key: keyof ReceivingPerformanceMetric; dir: SortDir }>({
    key: 'yacOverExpected',
    dir: 'desc',
  });
  const [rushSort, setRushSort] = useState<{ key: keyof RushingPerformanceMetric; dir: SortDir }>({
    key: 'yacoPerAtt',
    dir: 'desc',
  });
  const [olSort, setOlSort] = useState<{ key: keyof OffensiveLineMetric; dir: SortDir }>({
    key: 'avgYardsBeforeContact',
    dir: 'desc',
  });
  const [qbSort, setQbSort] = useState<{ key: keyof QbAccuracyMetric; dir: SortDir }>({
    key: 'cpoe',
    dir: 'desc',
  });
  const [selectedQbId, setSelectedQbId] = useState<string>('qb-burrow');

  const fetchLiveComparison = useCallback(async () => {
    setSyncingLive(true);
    try {
      const res = await fetch('/api/live/model-comparison', { cache: 'no-store' });
      const json = (await res.json()) as LiveModelComparisonPayload;
      if (json?.ok) setLiveComparison(json);
    } catch {
      // Non-blocking background sync
    } finally {
      setSyncingLive(false);
    }
  }, []);

  useEffect(() => {
    fetch('/api/football-analytics')
      .then((res) => res.json())
      .then((json) => {
        if (json.status === 'success') {
          setPayload(json);
          if (json.qb?.length > 0) {
            setSelectedQbId(json.qb[0].playerId);
          }
        }
      })
      .catch((err) => console.error('Failed loading football analytics:', err))
      .finally(() => setLoading(false));
    fetchLiveComparison();
  }, [fetchLiveComparison]);

  useEffect(() => {
    if (!comparisonPrefs.autoRefreshSec) return;
    const id = window.setInterval(() => {
      fetchLiveComparison();
    }, comparisonPrefs.autoRefreshSec * 1000);
    return () => window.clearInterval(id);
  }, [comparisonPrefs.autoRefreshSec, fetchLiveComparison]);

  const showStatCol = (id: string) => {
    if (!comparisonPrefs.isColumnVisible('football_stats', id)) return false;
    if (comparisonPrefs.viewMode === 'model_only' && id.startsWith('live_')) return false;
    return true;
  };

  const rankings = useDataPointRankings();

  const displayedMetricIds = useMemo(() => {
    const actualOn = comparisonPrefs.isColumnVisible('football_stats', 'actual_season');
    const expOn = comparisonPrefs.isColumnVisible('football_stats', 'model_expected');
    const doeOn = comparisonPrefs.isColumnVisible('football_stats', 'delta_over_expected');
    const effOn = comparisonPrefs.isColumnVisible('football_stats', 'efficiency_rate');

    if (activeTab === 'receiving') {
      const ids = ['rec_targets', 'rec_receptions', 'rec_yards'];
      if (actualOn) ids.push('rec_yac', 'rec_yacPerRec');
      if (doeOn) ids.push('rec_yacoe');
      if (effOn) ids.push('rec_yprr', 'rec_adot', 'rec_racr', 'rec_separation', 'rec_epaPerTarget');
      return ids;
    }
    if (activeTab === 'rushing') {
      const ids = ['rush_carries', 'rush_yards'];
      if (actualOn) ids.push('rush_ybcPerAtt', 'rush_yacoPerAtt');
      if (doeOn) ids.push('rush_ryoe', 'rush_ryoePerAtt');
      if (effOn) ids.push('rush_mtfPerAtt', 'rush_explosive', 'rush_stuffRate', 'rush_loadedBox', 'rush_epaPerRush');
      return ids;
    }
    if (activeTab === 'oline') {
      const ids: string[] = [];
      if (actualOn) ids.push('ol_ybc', 'ol_aly');
      if (effOn) {
        ids.push(
          'ol_rbwr',
          'ol_pbwr',
          'ol_pressureAllowed',
          'ol_quickPressure',
          'ol_timeToPressure',
          'ol_stuffedRate'
        );
      }
      ids.push('ol_grade');
      return ids;
    }
    const ids: string[] = [];
    if (actualOn) ids.push('qb_compPct');
    if (doeOn) ids.push('qb_cpoe');
    if (effOn) {
      ids.push(
        'qb_onTarget',
        'qb_wrCpoe',
        'qb_teCpoe',
        'qb_rbCpoe',
        'qb_cleanPocket',
        'qb_underPressure',
        'qb_deepBall',
        'qb_epaPerDb'
      );
    }
    return ids;
  }, [activeTab, comparisonPrefs.visibleColumnsByDomain]);

  const rankByEntity = useMemo(() => {
    const empty = {
      rec: {} as Record<string, Record<string, MetricRankResult | null>>,
      rush: {} as Record<string, Record<string, MetricRankResult | null>>,
      ol: {} as Record<string, Record<string, MetricRankResult | null>>,
      qb: {} as Record<string, Record<string, MetricRankResult | null>>,
    };
    if (!payload) return empty;

    const toIdMap = <T,>(
      rows: T[],
      keyFn: (r: T) => string,
      specs: Array<{ metricId: string; accessor: (r: T) => number | null | undefined }>
    ) => {
      const raw = computeDatasetRankingLookup(rows, specs);
      const map: Record<string, Record<string, MetricRankResult | null>> = {};
      rows.forEach((row, idx) => {
        const entry: Record<string, MetricRankResult | null> = {};
        for (const k of Object.keys(raw)) entry[k] = raw[k]?.[idx] ?? null;
        map[keyFn(row)] = entry;
      });
      return map;
    };

    return {
      rec: toIdMap(payload.receiving, (r) => r.playerId, [
        { metricId: 'rec_targets', accessor: (r) => r.targets },
        { metricId: 'rec_receptions', accessor: (r) => r.receptions },
        { metricId: 'rec_yards', accessor: (r) => r.receivingYards },
        { metricId: 'rec_yac', accessor: (r) => r.yac },
        { metricId: 'rec_yacPerRec', accessor: (r) => r.yacPerReception },
        { metricId: 'rec_yacoe', accessor: (r) => r.yacOverExpected },
        { metricId: 'rec_yprr', accessor: (r) => r.yprr },
        { metricId: 'rec_adot', accessor: (r) => r.adot },
        { metricId: 'rec_racr', accessor: (r) => r.racr },
        { metricId: 'rec_separation', accessor: (r) => r.avgSeparationYds },
        { metricId: 'rec_epaPerTarget', accessor: (r) => r.epaPerTarget },
      ]),
      rush: toIdMap(payload.rushing, (r) => r.playerId, [
        { metricId: 'rush_carries', accessor: (r) => r.carries },
        { metricId: 'rush_yards', accessor: (r) => r.rushingYards },
        { metricId: 'rush_ybcPerAtt', accessor: (r) => r.ybcPerAtt },
        { metricId: 'rush_yacoPerAtt', accessor: (r) => r.yacoPerAtt },
        { metricId: 'rush_ryoe', accessor: (r) => r.ryoe },
        { metricId: 'rush_ryoePerAtt', accessor: (r) => r.ryoePerAtt },
        { metricId: 'rush_mtfPerAtt', accessor: (r) => r.missedTacklesForcedPerAtt },
        { metricId: 'rush_explosive', accessor: (r) => r.explosiveRunRatePct },
        { metricId: 'rush_stuffRate', accessor: (r) => r.stuffRatePct },
        { metricId: 'rush_loadedBox', accessor: (r) => r.loadedBoxRatePct },
        { metricId: 'rush_epaPerRush', accessor: (r) => r.epaPerRush },
      ]),
      ol: toIdMap(payload.oline, (o) => o.team, [
        { metricId: 'ol_ybc', accessor: (o) => o.avgYardsBeforeContact },
        { metricId: 'ol_aly', accessor: (o) => o.adjustedLineYards },
        { metricId: 'ol_rbwr', accessor: (o) => o.runBlockWinRatePct },
        { metricId: 'ol_pbwr', accessor: (o) => o.passBlockWinRatePct },
        { metricId: 'ol_pressureAllowed', accessor: (o) => o.pressureRateAllowedPct },
        { metricId: 'ol_quickPressure', accessor: (o) => o.quickPressureAllowedPct },
        { metricId: 'ol_timeToPressure', accessor: (o) => o.avgTimeToPressureSec },
        { metricId: 'ol_stuffedRate', accessor: (o) => o.stuffedRunRatePct },
        { metricId: 'ol_grade', accessor: (o) => o.overallOlGrade },
      ]),
      qb: toIdMap(payload.qb, (q) => q.playerId, [
        { metricId: 'qb_compPct', accessor: (q) => q.completionPct },
        { metricId: 'qb_cpoe', accessor: (q) => q.cpoe },
        { metricId: 'qb_onTarget', accessor: (q) => q.onTargetPct },
        { metricId: 'qb_wrCpoe', accessor: (q) => q.byTargetGroup.WR.cpoe },
        { metricId: 'qb_teCpoe', accessor: (q) => q.byTargetGroup.TE.cpoe },
        { metricId: 'qb_rbCpoe', accessor: (q) => q.byTargetGroup.RB.cpoe },
        { metricId: 'qb_cleanPocket', accessor: (q) => q.cleanPocketCompPct },
        { metricId: 'qb_underPressure', accessor: (q) => q.underPressureCompPct },
        { metricId: 'qb_deepBall', accessor: (q) => q.deepBallCompPct },
        { metricId: 'qb_epaPerDb', accessor: (q) => q.epaPerDropback },
      ]),
    };
  }, [payload]);

  const allTeams = useMemo(() => {
    if (!payload) return ['ALL'];
    const set = new Set<string>();
    payload.receiving.forEach((r) => set.add(r.team));
    payload.rushing.forEach((r) => set.add(r.team));
    payload.oline.forEach((o) => set.add(o.team));
    payload.qb.forEach((q) => set.add(q.team));
    return ['ALL', ...Array.from(set).sort()];
  }, [payload]);

  const filterMatch = (name: string, team: string) => {
    const teamOk = selectedTeam === 'ALL' || team === selectedTeam;
    const q = searchQuery.trim().toLowerCase();
    const searchOk = !q || name.toLowerCase().includes(q) || team.toLowerCase().includes(q);
    return teamOk && searchOk;
  };

  const filteredReceiving = useMemo(() => {
    if (!payload) return [];
    const list = payload.receiving.filter((r) => filterMatch(r.name, r.team));
    return sortRows(list, recSort.key, recSort.dir);
  }, [payload, selectedTeam, searchQuery, recSort]);

  const filteredRushing = useMemo(() => {
    if (!payload) return [];
    const list = payload.rushing.filter((r) => filterMatch(r.name, r.team));
    return sortRows(list, rushSort.key, rushSort.dir);
  }, [payload, selectedTeam, searchQuery, rushSort]);

  const filteredOline = useMemo(() => {
    if (!payload) return [];
    const list = payload.oline.filter((o) => filterMatch(o.unitLabel, o.team));
    return sortRows(list, olSort.key, olSort.dir);
  }, [payload, selectedTeam, searchQuery, olSort]);

  const filteredQb = useMemo(() => {
    if (!payload) return [];
    const list = payload.qb.filter((q) => filterMatch(q.name, q.team));
    return sortRows(list, qbSort.key, qbSort.dir);
  }, [payload, selectedTeam, searchQuery, qbSort]);

  const activeQb = useMemo(() => {
    if (!payload || payload.qb.length === 0) return null;
    return (
      filteredQb.find((q) => q.playerId === selectedQbId) ||
      filteredQb[0] ||
      payload.qb.find((q) => q.playerId === selectedQbId) ||
      payload.qb[0]
    );
  }, [payload, filteredQb, selectedQbId]);

  const handleInspectEntityHistory = (tab: TabId, entityId: string) => {
    setActiveTab(tab);
    setHistoryEntityByTab((prev) => ({ ...prev, [tab]: entityId }));
    if (tab === 'qb') {
      setSelectedQbId(entityId);
    }
    const el = document.getElementById('historical-workbench');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleInspectRecommendedSignal = (category: HistoricalCategory, metricKey: string) => {
    setActiveTab(category);
    setHistoryMetricByTab((prev) => ({ ...prev, [category]: metricKey }));
    const el = document.getElementById('historical-workbench');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeCategoryProfiles = useMemo<EntityHistoricalProfile[]>(() => {
    const profilesById = payload?.historical?.profilesById;
    if (!profilesById) return [];
    const ids =
      activeTab === 'receiving'
        ? filteredReceiving.map((r) => r.playerId)
        : activeTab === 'rushing'
          ? filteredRushing.map((r) => r.playerId)
          : activeTab === 'oline'
            ? filteredOline.map((o) => `ol-${o.team}`)
            : filteredQb.map((q) => q.playerId);
    return ids.map((id) => profilesById[id]).filter(Boolean);
  }, [payload, activeTab, filteredReceiving, filteredRushing, filteredOline, filteredQb]);

  const handleToggleSort = <T,>(
    current: { key: keyof T; dir: SortDir },
    setter: React.Dispatch<React.SetStateAction<{ key: keyof T; dir: SortDir }>>,
    key: keyof T
  ) => {
    setter({
      key,
      dir: current.key === key && current.dir === 'desc' ? 'asc' : 'desc',
    });
  };

  const handleExportCsv = () => {
    if (!payload) return;
    if (activeTab === 'receiving') {
      downloadCsv(
        'fantasyquant-receiving-yac.csv',
        ['Player', 'Team', 'Pos', 'Tgt', 'Rec', 'Yds', 'YAC', 'xYAC', 'YAC/Rec', 'YACOE', 'YPRR', 'TPRR%', 'aDOT', 'RACR', 'MTF', 'Sep', 'EPA/Tgt'],
        filteredReceiving.map((r) => [
          r.name, r.team, r.position, r.targets, r.receptions, r.receivingYards, r.yac, r.expectedYac,
          r.yacPerReception, r.yacOverExpected, r.yprr, r.tprrPct, r.adot, r.racr, r.missedTacklesForced, r.avgSeparationYds, r.epaPerTarget,
        ])
      );
    } else if (activeTab === 'rushing') {
      downloadCsv(
        'fantasyquant-rushing-contact.csv',
        ['Player', 'Team', 'Att', 'Rush Yds', 'YBC', 'YACo', 'YBC/Att', 'YACo/Att', 'xRush Yds', 'RYOE', 'RYOE/Att', 'MTF', 'Elusive', 'Explosive%', 'Stuff%', 'EPA/Rush'],
        filteredRushing.map((r) => [
          r.name, r.team, r.carries, r.rushingYards, r.yardsBeforeContact, r.yardsAfterContact,
          r.ybcPerAtt, r.yacoPerAtt, r.expectedRushingYards, r.ryoe, r.ryoePerAtt, r.brokenTackles,
          r.elusiveRating, r.explosiveRunRatePct, r.stuffRatePct, r.epaPerRush,
        ])
      );
    } else if (activeTab === 'oline') {
      downloadCsv(
        'fantasyquant-oline-trenches.csv',
        ['Team', 'YBC/Att', 'ALY', 'RBWR%', 'PBWR%', 'Pressure%', 'Quick Press%', 'TimeToPress(s)', 'Stuff%', 'Zone YBC', 'Gap YBC', 'OL Grade', 'Weakest Link'],
        filteredOline.map((o) => [
          o.team, o.avgYardsBeforeContact, o.adjustedLineYards, o.runBlockWinRatePct, o.passBlockWinRatePct,
          o.pressureRateAllowedPct, o.quickPressureAllowedPct, o.avgTimeToPressureSec, o.stuffedRunRatePct,
          o.zoneSchemeYbc, o.gapSchemeYbc, o.overallOlGrade, o.weakestLinkPosition,
        ])
      );
    } else {
      downloadCsv(
        'fantasyquant-qb-target-accuracy.csv',
        ['QB', 'Team', 'Att', 'Comp%', 'xComp%', 'CPOE', 'On-Tgt%', 'Clean%', 'Pressure%', 'WR Comp%', 'WR CPOE', 'TE Comp%', 'TE CPOE', 'RB Comp%', 'RB CPOE'],
        filteredQb.map((q) => [
          q.name, q.team, q.attempts, q.completionPct, q.expectedCompletionPct, q.cpoe, q.onTargetPct,
          q.cleanPocketCompPct, q.underPressureCompPct,
          q.byTargetGroup.WR.completionPct, q.byTargetGroup.WR.cpoe,
          q.byTargetGroup.TE.completionPct, q.byTargetGroup.TE.cpoe,
          q.byTargetGroup.RB.completionPct, q.byTargetGroup.RB.cpoe,
        ])
      );
    }
  };

  const SortHeader = ({
    label,
    tooltipKey,
    onClick,
    active,
    rankMetricId,
  }: {
    label: string;
    tooltipKey?: string;
    onClick: () => void;
    active: boolean;
    rankMetricId?: string;
  }) => (
    <th className="pb-3 px-2.5 text-right whitespace-nowrap">
      <div className="inline-flex items-center justify-end gap-1">
        <button
          type="button"
          onClick={onClick}
          className={`inline-flex items-center gap-1 uppercase text-[10px] font-mono tracking-wider transition-colors ${
            active ? 'text-cyan-300 font-bold' : 'text-slate-400 hover:text-white'
          }`}
        >
          {label}
          <ArrowUpDown size={10} />
        </button>
        {tooltipKey && <QuantTooltip termKey={tooltipKey} />}
        {rankMetricId && (
          <ColumnRankToggle
            metricId={rankMetricId}
            mode={rankings.getMetricMode(rankMetricId)}
            onCycle={rankings.cycleMetricMode}
          />
        )}
      </div>
    </th>
  );

  return (
    <div className="min-h-screen bg-[#06090f] text-slate-200 pb-24">
      <GlobalNavbar />
      <main className="max-w-7xl mx-auto p-4 md:p-8 space-y-6">
        {/* Hero Header */}
        <section className="bg-gradient-to-br from-slate-900/95 via-slate-900/80 to-cyan-950/30 border border-slate-800 rounded-2xl p-6 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/25 flex items-center gap-1.5">
                  <Activity size={12} /> Institutional Micro-Stat Engine
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                  {payload?.dataSource === 'live-supabase-enriched' ? 'Supabase + 10Hz Quant Feed' : '2026 NFL Quant Benchmark Feed'}
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                Advanced Football Performance Analytics
              </h1>
              <p className="text-xs md:text-sm text-slate-400 max-w-3xl">
                True attribution separating scheme & blocking from individual skill: receiver{' '}
                <strong className="text-slate-200">YAC &amp; YACOE</strong>, RB{' '}
                <strong className="text-slate-200">Yards After Contact &amp; RYOE</strong>, O-Line{' '}
                <strong className="text-slate-200">Average Yards Before Contact &amp; Win Rates</strong>, and QB{' '}
                <strong className="text-slate-200">Relative Accuracy vs WR / TE / RB</strong>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSignalsBlueprint((v) => !v)}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-mono font-bold transition-colors ${
                  showSignalsBlueprint
                    ? 'bg-purple-600/25 border-purple-500/50 text-purple-200'
                    : 'bg-slate-950/70 border-slate-700 text-slate-300 hover:border-purple-500/40'
                }`}
              >
                <Compass size={14} /> {showSignalsBlueprint ? 'Hide' : 'Show'} Historical Signals (16)
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={!payload}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white text-xs font-mono font-bold shadow-lg shadow-cyan-950/50 transition-colors"
              >
                <Download size={14} /> Export Active CSV
              </button>
            </div>
          </div>
        </section>

        {/* League Leaders Strip */}
        {payload && (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
                <span className="flex items-center gap-1"><Zap size={12} className="text-cyan-400" /> #1 Receiver YACOE</span>
                <QuantTooltip termKey="yac_oe" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <div className="text-base font-bold text-white">{payload.leaders.topYacOverExpected?.name}</div>
                <div className="text-lg font-mono font-black text-emerald-400">
                  +{payload.leaders.topYacOverExpected?.yacOverExpected} yds
                </div>
              </div>
              <div className="mt-1 text-[11px] font-mono text-slate-500">
                {payload.leaders.topYacOverExpected?.team} · {payload.leaders.topYacOverExpected?.yac} YAC ({payload.leaders.topYacOverExpected?.yacPerReception}/rec)
              </div>
            </div>

            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
                <span className="flex items-center gap-1"><Flame size={12} className="text-amber-400" /> #1 RB YACo/Att</span>
                <QuantTooltip termKey="yaco_att" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <div className="text-base font-bold text-white">{payload.leaders.topYacoPerAtt?.name}</div>
                <div className="text-lg font-mono font-black text-amber-400">
                  {payload.leaders.topYacoPerAtt?.yacoPerAtt.toFixed(2)} yds
                </div>
              </div>
              <div className="mt-1 text-[11px] font-mono text-slate-500">
                {payload.leaders.topYacoPerAtt?.team} · {payload.leaders.topYacoPerAtt?.yardsAfterContact} total YACo · +{payload.leaders.topYacoPerAtt?.ryoe} RYOE
              </div>
            </div>

            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
                <span className="flex items-center gap-1"><Shield size={12} className="text-emerald-400" /> #1 O-Line Avg YBC</span>
                <QuantTooltip termKey="ybc_att" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <div className="text-base font-bold text-white">{payload.leaders.topOlYardsBeforeContact?.team} Offensive Line</div>
                <div className="text-lg font-mono font-black text-emerald-400">
                  {payload.leaders.topOlYardsBeforeContact?.avgYardsBeforeContact.toFixed(2)} yds
                </div>
              </div>
              <div className="mt-1 text-[11px] font-mono text-slate-500">
                ALY {payload.leaders.topOlYardsBeforeContact?.adjustedLineYards} · RBWR {payload.leaders.topOlYardsBeforeContact?.runBlockWinRatePct}%
              </div>
            </div>

            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
                <span className="flex items-center gap-1"><Crosshair size={12} className="text-purple-400" /> #1 QB CPOE</span>
                <QuantTooltip termKey="cpoe" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <div className="text-base font-bold text-white">{payload.leaders.topQbCpoe?.name}</div>
                <div className="text-lg font-mono font-black text-purple-400">
                  +{payload.leaders.topQbCpoe?.cpoe.toFixed(1)}%
                </div>
              </div>
              <div className="mt-1 text-[11px] font-mono text-slate-500">
                {payload.leaders.topQbCpoe?.team} · Comp {payload.leaders.topQbCpoe?.completionPct}% vs xComp {payload.leaders.topQbCpoe?.expectedCompletionPct}%
              </div>
            </div>
          </section>
        )}

        {/* Navigation Tabs + Filters */}
        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {TAB_CONFIG.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`text-left px-4 py-3 rounded-xl border transition-all ${
                    active
                      ? 'bg-cyan-500/15 border-cyan-500/50 text-white shadow-lg shadow-cyan-950/40'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-mono font-bold uppercase tracking-wider">{tab.label}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{tab.sub}</div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
            <div className="flex items-center gap-2 flex-1 min-w-[220px]">
              <Search size={14} className="text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by player, team, or O-Line unit..."
                className="w-full max-w-sm bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter size={14} className="text-slate-400" />
              <label htmlFor="team-filter" className="text-xs font-mono text-slate-400">
                Team:
              </label>
              <select
                id="team-filter"
                value={selectedTeam}
                onChange={(e) => setSelectedTeam(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
              >
                {allTeams.map((tm) => (
                  <option key={tm} value={tm}>
                    {tm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <LiveComparisonToolbar
            domain="football_stats"
            prefs={comparisonPrefs}
            syncedAtIso={liveComparison?.syncedAtIso}
            liveSourceSummary={liveComparison?.liveSourceSummary}
            liveGamesCount={liveComparison?.summaryStats.liveGamesCount ?? 0}
            finalGamesCount={liveComparison?.summaryStats.finalGamesCount ?? 1}
            syncing={syncingLive}
            onSyncNow={fetchLiveComparison}
          />

          <RankingsControlBar
            rankings={rankings}
            displayedMetricIds={displayedMetricIds}
            primaryCategories={[activeTab]}
            contextLabel={TAB_CONFIG.find((t) => t.id === activeTab)?.label || 'Football Telemetry'}
          />
        </section>

        {loading || !payload ? (
          <div className="py-24 text-center text-slate-400 font-mono text-xs border border-slate-800 rounded-2xl bg-slate-900/40">
            Loading multi-dimensional NFL performance splits...
          </div>
        ) : (
          <>
            {/* TAB 1: RECEIVING & YAC */}
            {activeTab === 'receiving' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-sm font-bold text-white flex items-center gap-2">
                          <BarChart2 size={15} className="text-cyan-400" /> Actual YAC vs Expected YAC (xYAC)
                        </h2>
                        <p className="text-[11px] text-slate-400">Open-field yardage generated beyond 10Hz defender spacing baseline</p>
                      </div>
                      <QuantTooltip termKey="yac_oe" />
                    </div>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={filteredReceiving.slice(0, 8)} margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} angle={-15} textAnchor="end" interval={0} />
                          <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                          <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                          <Legend wrapperStyle={{ fontSize: '11px' }} />
                          <Bar dataKey="yac" name="Actual YAC" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="expectedYac" name="Expected YAC (xYAC)" fill="#475569" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-sm font-bold text-white flex items-center gap-2">
                          <TrendingUp size={15} className="text-emerald-400" /> aDOT vs YACOE Per Reception
                        </h2>
                        <p className="text-[11px] text-slate-400">Bubble size scales with Yards Per Route Run (YPRR)</p>
                      </div>
                      <QuantTooltip termKey="yprr" />
                    </div>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart margin={{ top: 10, right: 15, left: -10, bottom: 10 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis type="number" dataKey="adot" name="aDOT" unit=" yd" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                          <YAxis type="number" dataKey="yacOverExpectedPerRec" name="YACOE/Rec" unit=" yd" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                          <ZAxis type="number" dataKey="yprr" range={[70, 320]} name="YPRR" />
                          <ReferenceLine y={1.0} stroke="#334155" strokeDasharray="4 4" />
                          <Tooltip
                            cursor={{ strokeDasharray: '3 3' }}
                            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }}
                            formatter={(val: any, name: any) => [val, name]}
                            labelFormatter={(_, items) => items?.[0]?.payload?.name || ''}
                          />
                          <Scatter name="WR/TE Efficiency" data={filteredReceiving} fill="#10b981">
                            {filteredReceiving.map((entry) => (
                              <Cell key={entry.playerId} fill={entry.position === 'TE' ? '#a855f7' : '#10b981'} />
                            ))}
                          </Scatter>
                        </ScatterChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Receiving Table */}
                <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5 overflow-x-auto">
                  <table className="w-full text-xs font-mono">
                    <thead>
                      <tr className="border-b border-slate-800">
                        <th className="pb-3 px-2 text-left text-[10px] text-slate-400 uppercase">Player</th>
                        <SortHeader label="Tgt" rankMetricId="rec_targets" onClick={() => handleToggleSort(recSort, setRecSort, 'targets')} active={recSort.key === 'targets'} />
                        <SortHeader label="Rec" rankMetricId="rec_receptions" onClick={() => handleToggleSort(recSort, setRecSort, 'receptions')} active={recSort.key === 'receptions'} />
                        <SortHeader label="Yds" rankMetricId="rec_yards" onClick={() => handleToggleSort(recSort, setRecSort, 'receivingYards')} active={recSort.key === 'receivingYards'} />
                        {showStatCol('actual_season') && (
                          <>
                            <SortHeader label="YAC" rankMetricId="rec_yac" onClick={() => handleToggleSort(recSort, setRecSort, 'yac')} active={recSort.key === 'yac'} />
                            <SortHeader label="YAC/Rec" rankMetricId="rec_yacPerRec" onClick={() => handleToggleSort(recSort, setRecSort, 'yacPerReception')} active={recSort.key === 'yacPerReception'} />
                          </>
                        )}
                        {showStatCol('model_expected') && (
                          <SortHeader label="xYAC" onClick={() => handleToggleSort(recSort, setRecSort, 'expectedYac')} active={recSort.key === 'expectedYac'} />
                        )}
                        {showStatCol('delta_over_expected') && (
                          <SortHeader label="YACOE" tooltipKey="yac_oe" rankMetricId="rec_yacoe" onClick={() => handleToggleSort(recSort, setRecSort, 'yacOverExpected')} active={recSort.key === 'yacOverExpected'} />
                        )}
                        {showStatCol('efficiency_rate') && (
                          <>
                            <SortHeader label="YPRR" tooltipKey="yprr" rankMetricId="rec_yprr" onClick={() => handleToggleSort(recSort, setRecSort, 'yprr')} active={recSort.key === 'yprr'} />
                            <SortHeader label="aDOT" tooltipKey="adot" rankMetricId="rec_adot" onClick={() => handleToggleSort(recSort, setRecSort, 'adot')} active={recSort.key === 'adot'} />
                            <SortHeader label="RACR" tooltipKey="racr" rankMetricId="rec_racr" onClick={() => handleToggleSort(recSort, setRecSort, 'racr')} active={recSort.key === 'racr'} />
                            <SortHeader label="MTF" onClick={() => handleToggleSort(recSort, setRecSort, 'missedTacklesForced')} active={recSort.key === 'missedTacklesForced'} />
                            <SortHeader label="Sep" tooltipKey="separation_catch" rankMetricId="rec_separation" onClick={() => handleToggleSort(recSort, setRecSort, 'avgSeparationYds')} active={recSort.key === 'avgSeparationYds'} />
                            <SortHeader label="EPA/Tgt" tooltipKey="epa" rankMetricId="rec_epaPerTarget" onClick={() => handleToggleSort(recSort, setRecSort, 'epaPerTarget')} active={recSort.key === 'epaPerTarget'} />
                          </>
                        )}
                        {showStatCol('live_week14_actual') && <th className="pb-3 px-2.5 text-right text-[10px] text-emerald-300 uppercase whitespace-nowrap">Live Wk 14</th>}
                        {showStatCol('live_week14_pace') && <th className="pb-3 px-2.5 text-right text-[10px] text-purple-300 uppercase whitespace-nowrap">Wk 14 Pace vs Model</th>}
                        {showStatCol('live_clock_status') && <th className="pb-3 px-2.5 text-center text-[10px] text-slate-400 uppercase whitespace-nowrap">Clock</th>}
                        {showStatCol('trend_sparkline') && <th className="pb-3 px-2.5 text-right text-[10px] text-slate-400 uppercase whitespace-nowrap">12-Wk YPRR</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredReceiving.map((r) => {
                        const hist = payload.historical?.profilesById?.[r.playerId];
                        const liveP = liveComparison?.playersByKey?.[r.name.toLowerCase()];
                        const fantComp = Object.values(liveComparison?.fantasyComparisons || {}).find(
                          (f) => f.playerName.toLowerCase() === r.name.toLowerCase()
                        );
                        return (
                        <tr
                          key={r.playerId}
                          onClick={() => handleInspectEntityHistory('receiving', r.playerId)}
                          className="border-b border-slate-800/50 hover:bg-slate-800/30 cursor-pointer transition-colors"
                        >
                          <td className="py-3 px-2 text-left">
                            <div className="font-sans font-bold text-white">{r.name}</div>
                            <div className="text-[10px] text-slate-400">{r.team} · {r.position} · Drop {r.dropRatePct}%</div>
                          </td>
                          <td className="py-3 px-2.5 text-right text-slate-300">
                            <div>{r.targets}</div>
                            <RankBadge info={rankByEntity.rec[r.playerId]?.rec_targets} mode={rankings.getMetricMode('rec_targets')} compact />
                          </td>
                          <td className="py-3 px-2.5 text-right text-slate-300">
                            <div>{r.receptions}</div>
                            <RankBadge info={rankByEntity.rec[r.playerId]?.rec_receptions} mode={rankings.getMetricMode('rec_receptions')} compact />
                          </td>
                          <td className="py-3 px-2.5 text-right text-white font-bold">
                            <div>{r.receivingYards}</div>
                            <RankBadge info={rankByEntity.rec[r.playerId]?.rec_yards} mode={rankings.getMetricMode('rec_yards')} compact />
                          </td>
                          {showStatCol('actual_season') && (
                            <>
                              <td className="py-3 px-2.5 text-right text-cyan-300 font-bold">
                                <div>{r.yac}</div>
                                <RankBadge info={rankByEntity.rec[r.playerId]?.rec_yac} mode={rankings.getMetricMode('rec_yac')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-slate-300">
                                <div>{r.yacPerReception.toFixed(1)}</div>
                                <RankBadge info={rankByEntity.rec[r.playerId]?.rec_yacPerRec} mode={rankings.getMetricMode('rec_yacPerRec')} compact />
                              </td>
                            </>
                          )}
                          {showStatCol('model_expected') && (
                            <td className="py-3 px-2.5 text-right text-slate-400">{r.expectedYac}</td>
                          )}
                          {showStatCol('delta_over_expected') && (
                            <td className="py-3 px-2.5 text-right font-bold text-emerald-400">
                              <div>+{r.yacOverExpected}</div>
                              <RankBadge info={rankByEntity.rec[r.playerId]?.rec_yacoe} mode={rankings.getMetricMode('rec_yacoe')} compact />
                            </td>
                          )}
                          {showStatCol('efficiency_rate') && (
                            <>
                              <td className="py-3 px-2.5 text-right text-amber-300 font-bold">
                                <div>{r.yprr.toFixed(2)}</div>
                                <RankBadge info={rankByEntity.rec[r.playerId]?.rec_yprr} mode={rankings.getMetricMode('rec_yprr')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-slate-300">
                                <div>{r.adot.toFixed(1)}</div>
                                <RankBadge info={rankByEntity.rec[r.playerId]?.rec_adot} mode={rankings.getMetricMode('rec_adot')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-purple-300">
                                <div>{r.racr.toFixed(2)}</div>
                                <RankBadge info={rankByEntity.rec[r.playerId]?.rec_racr} mode={rankings.getMetricMode('rec_racr')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-slate-300">{r.missedTacklesForced}</td>
                              <td className="py-3 px-2.5 text-right text-slate-300">
                                <div>{r.avgSeparationYds.toFixed(2)}</div>
                                <RankBadge info={rankByEntity.rec[r.playerId]?.rec_separation} mode={rankings.getMetricMode('rec_separation')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-emerald-300">
                                <div>+{r.epaPerTarget.toFixed(2)}</div>
                                <RankBadge info={rankByEntity.rec[r.playerId]?.rec_epaPerTarget} mode={rankings.getMetricMode('rec_epaPerTarget')} compact />
                              </td>
                            </>
                          )}
                          {showStatCol('live_week14_actual') && (
                            <td className="py-3 px-2.5 text-right text-emerald-300 font-bold whitespace-nowrap">
                              {liveP ? `${liveP.fantasyActual.ppr.toFixed(1)} PPR (${liveP.statLine.recYds}y)` : '—'}
                            </td>
                          )}
                          {showStatCol('live_week14_pace') && (
                            <td className="py-3 px-2.5 text-right text-purple-300 whitespace-nowrap">
                              {fantComp && fantComp.clockState !== 'PRE_GAME'
                                ? `${fantComp.pacePpr.toFixed(1)} vs ${fantComp.modelPpr.toFixed(1)} (${fantComp.pacePprDeltaVsModel >= 0 ? '+' : ''}${fantComp.pacePprDeltaVsModel})`
                                : fantComp
                                  ? `Mod ${fantComp.modelPpr.toFixed(1)}`
                                  : '—'}
                            </td>
                          )}
                          {showStatCol('live_clock_status') && (
                            <td className="py-3 px-2.5 text-center text-[10px] text-slate-400 whitespace-nowrap">
                              {fantComp?.clockLabel || 'Pre-Kick'}
                            </td>
                          )}
                          {showStatCol('trend_sparkline') && (
                            <td className="py-3 px-2.5 text-right">
                              <HistoricalSparkline
                                values={hist ? hist.weekly.map((w) => w.metrics.yprr) : []}
                                slope={hist?.slopePrimary}
                              />
                            </td>
                          )}
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: RUSHING & CONTACT */}
            {activeTab === 'rushing' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-sm font-bold text-white flex items-center gap-2">
                          <Layers size={15} className="text-amber-400" /> YBC/Att (O-Line) vs YACo/Att (RB Creation)
                        </h2>
                        <p className="text-[11px] text-slate-400">Exact decomposition of rushing yards per carry into blocking vs contact balance</p>
                      </div>
                      <QuantTooltip termKey="yaco_att" />
                    </div>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={filteredRushing} margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} angle={-15} textAnchor="end" interval={0} />
                          <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                          <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                          <Legend wrapperStyle={{ fontSize: '11px' }} />
                          <Bar dataKey="ybcPerAtt" stackId="a" name="YBC / Att (O-Line)" fill="#0ea5e9" />
                          <Bar dataKey="yacoPerAtt" stackId="a" name="YACo / Att (RB After Contact)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-sm font-bold text-white flex items-center gap-2">
                          <Flame size={15} className="text-emerald-400" /> RYOE/Att vs Missed Tackles Forced / Att
                        </h2>
                        <p className="text-[11px] text-slate-400">Pinpoints elite individual rushers creating yards independent of box density</p>
                      </div>
                      <QuantTooltip termKey="ryoe" />
                    </div>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart margin={{ top: 10, right: 15, left: -10, bottom: 10 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis type="number" dataKey="missedTacklesForcedPerAtt" name="MTF/Att" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                          <YAxis type="number" dataKey="ryoePerAtt" name="RYOE/Att" unit=" yd" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                          <ZAxis type="number" dataKey="elusiveRating" range={[80, 320]} name="Elusive" />
                          <ReferenceLine y={0.5} stroke="#334155" strokeDasharray="4 4" />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }}
                            labelFormatter={(_, items) => items?.[0]?.payload?.name || ''}
                          />
                          <Scatter name="RB Contact Creation" data={filteredRushing} fill="#f59e0b" />
                        </ScatterChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Rushing Table */}
                <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5 overflow-x-auto">
                  <table className="w-full text-xs font-mono">
                    <thead>
                      <tr className="border-b border-slate-800">
                        <th className="pb-3 px-2 text-left text-[10px] text-slate-400 uppercase">Runner</th>
                        <SortHeader label="Att" rankMetricId="rush_carries" onClick={() => handleToggleSort(rushSort, setRushSort, 'carries')} active={rushSort.key === 'carries'} />
                        <SortHeader label="Yds" rankMetricId="rush_yards" onClick={() => handleToggleSort(rushSort, setRushSort, 'rushingYards')} active={rushSort.key === 'rushingYards'} />
                        {showStatCol('actual_season') && (
                          <>
                            <SortHeader label="YBC/Att" tooltipKey="ybc_att" rankMetricId="rush_ybcPerAtt" onClick={() => handleToggleSort(rushSort, setRushSort, 'ybcPerAtt')} active={rushSort.key === 'ybcPerAtt'} />
                            <SortHeader label="YACo/Att" tooltipKey="yaco_att" rankMetricId="rush_yacoPerAtt" onClick={() => handleToggleSort(rushSort, setRushSort, 'yacoPerAtt')} active={rushSort.key === 'yacoPerAtt'} />
                            <th className="pb-3 px-2.5 text-center text-[10px] text-slate-400 uppercase">OL / RB Split</th>
                          </>
                        )}
                        {showStatCol('delta_over_expected') && (
                          <>
                            <SortHeader label="RYOE" tooltipKey="ryoe" rankMetricId="rush_ryoe" onClick={() => handleToggleSort(rushSort, setRushSort, 'ryoe')} active={rushSort.key === 'ryoe'} />
                            <SortHeader label="RYOE/Att" rankMetricId="rush_ryoePerAtt" onClick={() => handleToggleSort(rushSort, setRushSort, 'ryoePerAtt')} active={rushSort.key === 'ryoePerAtt'} />
                          </>
                        )}
                        {showStatCol('efficiency_rate') && (
                          <>
                            <SortHeader label="MTF/Att" rankMetricId="rush_mtfPerAtt" onClick={() => handleToggleSort(rushSort, setRushSort, 'missedTacklesForcedPerAtt')} active={rushSort.key === 'missedTacklesForcedPerAtt'} />
                            <SortHeader label="Expl%" rankMetricId="rush_explosive" onClick={() => handleToggleSort(rushSort, setRushSort, 'explosiveRunRatePct')} active={rushSort.key === 'explosiveRunRatePct'} />
                            <SortHeader label="Stuff%" rankMetricId="rush_stuffRate" onClick={() => handleToggleSort(rushSort, setRushSort, 'stuffRatePct')} active={rushSort.key === 'stuffRatePct'} />
                            <SortHeader label="8+Box%" rankMetricId="rush_loadedBox" onClick={() => handleToggleSort(rushSort, setRushSort, 'loadedBoxRatePct')} active={rushSort.key === 'loadedBoxRatePct'} />
                            <SortHeader label="EPA/Rush" tooltipKey="epa" rankMetricId="rush_epaPerRush" onClick={() => handleToggleSort(rushSort, setRushSort, 'epaPerRush')} active={rushSort.key === 'epaPerRush'} />
                          </>
                        )}
                        {showStatCol('live_week14_actual') && <th className="pb-3 px-2.5 text-right text-[10px] text-emerald-300 uppercase whitespace-nowrap">Live Wk 14</th>}
                        {showStatCol('live_week14_pace') && <th className="pb-3 px-2.5 text-right text-[10px] text-purple-300 uppercase whitespace-nowrap">Wk 14 Pace vs Model</th>}
                        {showStatCol('live_clock_status') && <th className="pb-3 px-2.5 text-center text-[10px] text-slate-400 uppercase whitespace-nowrap">Clock</th>}
                        {showStatCol('trend_sparkline') && <th className="pb-3 px-2.5 text-right text-[10px] text-slate-400 uppercase whitespace-nowrap">12-Wk YACo</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRushing.map((r) => {
                        const hist = payload.historical?.profilesById?.[r.playerId];
                        const liveP = liveComparison?.playersByKey?.[r.name.toLowerCase()];
                        const fantComp = Object.values(liveComparison?.fantasyComparisons || {}).find(
                          (f) => f.playerName.toLowerCase() === r.name.toLowerCase()
                        );
                        return (
                        <tr
                          key={r.playerId}
                          onClick={() => handleInspectEntityHistory('rushing', r.playerId)}
                          className="border-b border-slate-800/50 hover:bg-slate-800/30 cursor-pointer transition-colors"
                        >
                          <td className="py-3 px-2 text-left">
                            <div className="font-sans font-bold text-white">{r.name}</div>
                            <div className="text-[10px] text-slate-400">{r.team} · Elusive {r.elusiveRating} · {r.brokenTackles} MTF</div>
                          </td>
                          <td className="py-3 px-2.5 text-right text-slate-300">
                            <div>{r.carries}</div>
                            <RankBadge info={rankByEntity.rush[r.playerId]?.rush_carries} mode={rankings.getMetricMode('rush_carries')} compact />
                          </td>
                          <td className="py-3 px-2.5 text-right text-white font-bold">
                            <div>{r.rushingYards}</div>
                            <RankBadge info={rankByEntity.rush[r.playerId]?.rush_yards} mode={rankings.getMetricMode('rush_yards')} compact />
                          </td>
                          {showStatCol('actual_season') && (
                            <>
                              <td className="py-3 px-2.5 text-right text-sky-400 font-bold">
                                <div>{r.ybcPerAtt.toFixed(2)}</div>
                                <RankBadge info={rankByEntity.rush[r.playerId]?.rush_ybcPerAtt} mode={rankings.getMetricMode('rush_ybcPerAtt')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-amber-400 font-bold">
                                <div>{r.yacoPerAtt.toFixed(2)}</div>
                                <RankBadge info={rankByEntity.rush[r.playerId]?.rush_yacoPerAtt} mode={rankings.getMetricMode('rush_yacoPerAtt')} compact />
                              </td>
                              <td className="py-3 px-2.5 min-w-[120px]">
                                <div className="flex h-2 w-full rounded-full overflow-hidden bg-slate-800">
                                  <div className="bg-sky-500" style={{ width: `${r.olCreationSharePct}%` }} />
                                  <div className="bg-amber-500" style={{ width: `${r.rbCreationSharePct}%` }} />
                                </div>
                                <div className="flex justify-between text-[9px] text-slate-400 mt-1">
                                  <span>{r.olCreationSharePct}% OL</span>
                                  <span>{r.rbCreationSharePct}% RB</span>
                                </div>
                              </td>
                            </>
                          )}
                          {showStatCol('delta_over_expected') && (
                            <>
                              <td className="py-3 px-2.5 text-right text-emerald-400 font-bold">
                                <div>+{r.ryoe}</div>
                                <RankBadge info={rankByEntity.rush[r.playerId]?.rush_ryoe} mode={rankings.getMetricMode('rush_ryoe')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-emerald-300">
                                <div>+{r.ryoePerAtt.toFixed(2)}</div>
                                <RankBadge info={rankByEntity.rush[r.playerId]?.rush_ryoePerAtt} mode={rankings.getMetricMode('rush_ryoePerAtt')} compact />
                              </td>
                            </>
                          )}
                          {showStatCol('efficiency_rate') && (
                            <>
                              <td className="py-3 px-2.5 text-right text-slate-200">
                                <div>{r.missedTacklesForcedPerAtt.toFixed(2)}</div>
                                <RankBadge info={rankByEntity.rush[r.playerId]?.rush_mtfPerAtt} mode={rankings.getMetricMode('rush_mtfPerAtt')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-slate-300">
                                <div>{r.explosiveRunRatePct}%</div>
                                <RankBadge info={rankByEntity.rush[r.playerId]?.rush_explosive} mode={rankings.getMetricMode('rush_explosive')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-rose-300">
                                <div>{r.stuffRatePct}%</div>
                                <RankBadge info={rankByEntity.rush[r.playerId]?.rush_stuffRate} mode={rankings.getMetricMode('rush_stuffRate')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-slate-400">
                                <div>{r.loadedBoxRatePct}%</div>
                                <RankBadge info={rankByEntity.rush[r.playerId]?.rush_loadedBox} mode={rankings.getMetricMode('rush_loadedBox')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-emerald-300">
                                <div>+{r.epaPerRush.toFixed(2)}</div>
                                <RankBadge info={rankByEntity.rush[r.playerId]?.rush_epaPerRush} mode={rankings.getMetricMode('rush_epaPerRush')} compact />
                              </td>
                            </>
                          )}
                          {showStatCol('live_week14_actual') && (
                            <td className="py-3 px-2.5 text-right text-emerald-300 font-bold whitespace-nowrap">
                              {liveP ? `${liveP.fantasyActual.ppr.toFixed(1)} PPR (${liveP.statLine.rushYds}ru)` : '—'}
                            </td>
                          )}
                          {showStatCol('live_week14_pace') && (
                            <td className="py-3 px-2.5 text-right text-purple-300 whitespace-nowrap">
                              {fantComp && fantComp.clockState !== 'PRE_GAME'
                                ? `${fantComp.pacePpr.toFixed(1)} vs ${fantComp.modelPpr.toFixed(1)} (${fantComp.pacePprDeltaVsModel >= 0 ? '+' : ''}${fantComp.pacePprDeltaVsModel})`
                                : fantComp
                                  ? `Mod ${fantComp.modelPpr.toFixed(1)}`
                                  : '—'}
                            </td>
                          )}
                          {showStatCol('live_clock_status') && (
                            <td className="py-3 px-2.5 text-center text-[10px] text-slate-400 whitespace-nowrap">
                              {fantComp?.clockLabel || 'Pre-Kick'}
                            </td>
                          )}
                          {showStatCol('trend_sparkline') && (
                            <td className="py-3 px-2.5 text-right">
                              <HistoricalSparkline
                                values={hist ? hist.weekly.map((w) => w.metrics.yacoPerAtt) : []}
                                slope={hist?.slopePrimary}
                              />
                            </td>
                          )}
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: OFFENSIVE LINE TRENCHES */}
            {activeTab === 'oline' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-sm font-bold text-white flex items-center gap-2">
                          <Shield size={15} className="text-emerald-400" /> O-Line Trench Quadrant (PBWR% vs RBWR%)
                        </h2>
                        <p className="text-[11px] text-slate-400">Dashed axes mark league benchmarks; bubble size scales with Avg YBC/Att</p>
                      </div>
                      <QuantTooltip termKey="pbwr" />
                    </div>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart margin={{ top: 10, right: 15, left: -10, bottom: 10 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis type="number" dataKey="passBlockWinRatePct" name="PBWR%" domain={[55, 72]} unit="%" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                          <YAxis type="number" dataKey="runBlockWinRatePct" name="RBWR%" domain={[56, 78]} unit="%" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                          <ZAxis type="number" dataKey="avgYardsBeforeContact" range={[90, 360]} name="Avg YBC" />
                          <ReferenceLine x={payload.leagueBenchmarks.avgPassBlockWinRatePct} stroke="#475569" strokeDasharray="4 4" />
                          <ReferenceLine y={payload.leagueBenchmarks.avgRunBlockWinRatePct} stroke="#475569" strokeDasharray="4 4" />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }}
                            labelFormatter={(_, items) => items?.[0]?.payload?.team || ''}
                          />
                          <Scatter name="NFL O-Lines" data={filteredOline} fill="#10b981" />
                        </ScatterChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-sm font-bold text-white flex items-center gap-2">
                          <BarChart2 size={15} className="text-sky-400" /> Zone vs Gap Scheme Yards Before Contact
                        </h2>
                        <p className="text-[11px] text-slate-400">Run-blocking YBC differential across inside-gap/duo vs outside-zone concepts</p>
                      </div>
                      <QuantTooltip termKey="ybc_att" />
                    </div>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={filteredOline.slice(0, 10)} margin={{ top: 10, right: 10, left: -10, bottom: 10 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="team" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                          <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                          <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                          <Legend wrapperStyle={{ fontSize: '11px' }} />
                          <Bar dataKey="zoneSchemeYbc" name="Zone Scheme YBC" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="gapSchemeYbc" name="Gap Scheme YBC" fill="#a855f7" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* O-Line Table */}
                <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5 overflow-x-auto">
                  <table className="w-full text-xs font-mono">
                    <thead>
                      <tr className="border-b border-slate-800">
                        <th className="pb-3 px-2 text-left text-[10px] text-slate-400 uppercase">Team &amp; Five</th>
                        {showStatCol('actual_season') && (
                          <>
                            <SortHeader label="Avg YBC" tooltipKey="ybc_att" rankMetricId="ol_ybc" onClick={() => handleToggleSort(olSort, setOlSort, 'avgYardsBeforeContact')} active={olSort.key === 'avgYardsBeforeContact'} />
                            <SortHeader label="ALY" tooltipKey="aly" rankMetricId="ol_aly" onClick={() => handleToggleSort(olSort, setOlSort, 'adjustedLineYards')} active={olSort.key === 'adjustedLineYards'} />
                          </>
                        )}
                        {showStatCol('efficiency_rate') && (
                          <>
                            <SortHeader label="RBWR%" tooltipKey="rbwr" rankMetricId="ol_rbwr" onClick={() => handleToggleSort(olSort, setOlSort, 'runBlockWinRatePct')} active={olSort.key === 'runBlockWinRatePct'} />
                            <SortHeader label="PBWR%" tooltipKey="pbwr" rankMetricId="ol_pbwr" onClick={() => handleToggleSort(olSort, setOlSort, 'passBlockWinRatePct')} active={olSort.key === 'passBlockWinRatePct'} />
                            <SortHeader label="Press%" rankMetricId="ol_pressureAllowed" onClick={() => handleToggleSort(olSort, setOlSort, 'pressureRateAllowedPct')} active={olSort.key === 'pressureRateAllowedPct'} />
                            <SortHeader label="<2.5s%" rankMetricId="ol_quickPressure" onClick={() => handleToggleSort(olSort, setOlSort, 'quickPressureAllowedPct')} active={olSort.key === 'quickPressureAllowedPct'} />
                            <SortHeader label="TTP(s)" rankMetricId="ol_timeToPressure" onClick={() => handleToggleSort(olSort, setOlSort, 'avgTimeToPressureSec')} active={olSort.key === 'avgTimeToPressureSec'} />
                            <SortHeader label="Stuff%" rankMetricId="ol_stuffedRate" onClick={() => handleToggleSort(olSort, setOlSort, 'stuffedRunRatePct')} active={olSort.key === 'stuffedRunRatePct'} />
                            <SortHeader label="2ndLvl" onClick={() => handleToggleSort(olSort, setOlSort, 'secondLevelYardsPerAtt')} active={olSort.key === 'secondLevelYardsPerAtt'} />
                          </>
                        )}
                        <SortHeader label="OL Grade" rankMetricId="ol_grade" onClick={() => handleToggleSort(olSort, setOlSort, 'overallOlGrade')} active={olSort.key === 'overallOlGrade'} />
                        {showStatCol('live_week14_pace') && <th className="pb-3 px-2.5 text-right text-[10px] text-purple-300 uppercase whitespace-nowrap">Wk 14 Team Pace</th>}
                        {showStatCol('live_clock_status') && <th className="pb-3 px-2.5 text-center text-[10px] text-slate-400 uppercase whitespace-nowrap">Wk 14 Game</th>}
                        {showStatCol('trend_sparkline') && <th className="pb-3 px-2.5 text-right text-[10px] text-slate-400 uppercase whitespace-nowrap">12-Wk YBC</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOline.map((o) => {
                        const hist = payload.historical?.profilesById?.[`ol-${o.team}`];
                        const teamGame = Object.values(liveComparison?.gamesById || {}).find(
                          (g) => g.awayTeam === o.team || g.homeTeam === o.team
                        );
                        const teamLiveScore = teamGame
                          ? teamGame.homeTeam === o.team
                            ? teamGame.liveHomeScore
                            : teamGame.liveAwayScore
                          : null;
                        const teamPaceScore = teamGame
                          ? teamGame.homeTeam === o.team
                            ? teamGame.paceHomeScore
                            : teamGame.paceAwayScore
                          : null;
                        return (
                        <tr
                          key={o.team}
                          onClick={() => handleInspectEntityHistory('oline', `ol-${o.team}`)}
                          className="border-b border-slate-800/50 hover:bg-slate-800/30 cursor-pointer transition-colors"
                        >
                          <td className="py-3 px-2 text-left max-w-[260px]">
                            <div className="font-sans font-bold text-white flex items-center gap-2">
                              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-cyan-300">{o.team}</span>
                              <span className="truncate">{o.unitLabel}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">Weakness: {o.weakestLinkPosition}</div>
                          </td>
                          {showStatCol('actual_season') && (
                            <>
                              <td className="py-3 px-2.5 text-right text-emerald-400 font-bold">
                                <div>{o.avgYardsBeforeContact.toFixed(2)}</div>
                                <RankBadge info={rankByEntity.ol[o.team]?.ol_ybc} mode={rankings.getMetricMode('ol_ybc')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-cyan-300 font-bold">
                                <div>{o.adjustedLineYards.toFixed(2)}</div>
                                <RankBadge info={rankByEntity.ol[o.team]?.ol_aly} mode={rankings.getMetricMode('ol_aly')} compact />
                              </td>
                            </>
                          )}
                          {showStatCol('efficiency_rate') && (
                            <>
                              <td className="py-3 px-2.5 text-right text-slate-200">
                                <div>{o.runBlockWinRatePct.toFixed(1)}%</div>
                                <RankBadge info={rankByEntity.ol[o.team]?.ol_rbwr} mode={rankings.getMetricMode('ol_rbwr')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-slate-200">
                                <div>{o.passBlockWinRatePct.toFixed(1)}%</div>
                                <RankBadge info={rankByEntity.ol[o.team]?.ol_pbwr} mode={rankings.getMetricMode('ol_pbwr')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-amber-300">
                                <div>{o.pressureRateAllowedPct.toFixed(1)}%</div>
                                <RankBadge info={rankByEntity.ol[o.team]?.ol_pressureAllowed} mode={rankings.getMetricMode('ol_pressureAllowed')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-rose-300">
                                <div>{o.quickPressureAllowedPct.toFixed(1)}%</div>
                                <RankBadge info={rankByEntity.ol[o.team]?.ol_quickPressure} mode={rankings.getMetricMode('ol_quickPressure')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-slate-300">
                                <div>{o.avgTimeToPressureSec.toFixed(2)}s</div>
                                <RankBadge info={rankByEntity.ol[o.team]?.ol_timeToPressure} mode={rankings.getMetricMode('ol_timeToPressure')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-rose-300">
                                <div>{o.stuffedRunRatePct.toFixed(1)}%</div>
                                <RankBadge info={rankByEntity.ol[o.team]?.ol_stuffedRate} mode={rankings.getMetricMode('ol_stuffedRate')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-slate-300">{o.secondLevelYardsPerAtt.toFixed(2)}</td>
                            </>
                          )}
                          <td className="py-3 px-2.5 text-right font-bold text-white">
                            <div>{o.overallOlGrade.toFixed(1)}</div>
                            <RankBadge info={rankByEntity.ol[o.team]?.ol_grade} mode={rankings.getMetricMode('ol_grade')} compact />
                          </td>
                          {showStatCol('live_week14_pace') && (
                            <td className="py-3 px-2.5 text-right text-purple-300 whitespace-nowrap">
                              {teamGame ? `${teamLiveScore} live · ${teamPaceScore} pace` : 'BYE'}
                            </td>
                          )}
                          {showStatCol('live_clock_status') && (
                            <td className="py-3 px-2.5 text-center text-[10px] text-slate-400 whitespace-nowrap">
                              {teamGame ? `${teamGame.awayTeam}@${teamGame.homeTeam} (${teamGame.clockLabel})` : 'BYE'}
                            </td>
                          )}
                          {showStatCol('trend_sparkline') && (
                            <td className="py-3 px-2.5 text-right">
                              <HistoricalSparkline
                                values={hist ? hist.weekly.map((w) => w.metrics.avgYardsBeforeContact) : []}
                                slope={hist?.slopePrimary}
                              />
                            </td>
                          )}
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 4: QB ACCURACY & WR/TE/RB TARGET-GROUP SPLITS */}
            {activeTab === 'qb' && activeQb && (
              <div className="space-y-6">
                {/* QB Selector Strip */}
                <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                      <Crosshair size={14} className="text-purple-400" /> Inspect Quarterback Positional Accuracy Splits:
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
                      Relative Delta vs QB Baseline <QuantTooltip termKey="target_group_cpoe" />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {filteredQb.map((q) => (
                      <button
                        key={q.playerId}
                        type="button"
                        onClick={() => setSelectedQbId(q.playerId)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                          activeQb.playerId === q.playerId
                            ? 'bg-purple-600 text-white font-bold shadow-md shadow-purple-950/60'
                            : 'bg-slate-950 border border-slate-800 text-slate-300 hover:border-purple-500/40'
                        }`}
                      >
                        {q.name} ({q.team}) · {q.cpoe > 0 ? `+${q.cpoe.toFixed(1)}` : q.cpoe.toFixed(1)}%
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3 Positional Split Cards (WR / TE / RB relative to QB overall accuracy) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(['WR', 'TE', 'RB'] as TargetGroupKey[]).map((grp) => {
                    const split = activeQb.byTargetGroup[grp];
                    return (
                      <div key={grp} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                          <div>
                            <div className="text-xs font-mono text-slate-400 uppercase">{activeQb.name} → {grp} Targets</div>
                            <div className="text-xl font-black text-white mt-0.5">
                              {split.completionPct.toFixed(1)}% <span className="text-xs font-mono text-slate-400">({split.completions}/{split.targets})</span>
                            </div>
                          </div>
                          <div className="text-right font-mono">
                            <div className="text-[10px] text-slate-400">xComp {split.expectedCompletionPct.toFixed(1)}%</div>
                            <div className={`text-sm font-black ${DELTA_COLOR(split.cpoe)}`}>
                              CPOE {FORMAT_SIGNED(split.cpoe, '%')}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                          <div className="bg-slate-950/80 border border-slate-800/80 rounded-lg p-2.5">
                            <div className="text-[10px] text-slate-500">Δ vs Overall Comp%</div>
                            <div className={`text-sm font-bold ${DELTA_COLOR(split.accuracyDeltaVsOverall)}`}>
                              {FORMAT_SIGNED(split.accuracyDeltaVsOverall, '%')}
                            </div>
                          </div>
                          <div className="bg-slate-950/80 border border-slate-800/80 rounded-lg p-2.5">
                            <div className="text-[10px] text-slate-500">Δ vs Overall CPOE</div>
                            <div className={`text-sm font-bold ${DELTA_COLOR(split.cpoeDeltaVsOverall)}`}>
                              {FORMAT_SIGNED(split.cpoeDeltaVsOverall, '%')}
                            </div>
                          </div>
                          <div className="bg-slate-950/80 border border-slate-800/80 rounded-lg p-2.5">
                            <div className="text-[10px] text-slate-500">On-Tgt / Catchable</div>
                            <div className="text-slate-200 font-bold">
                              {split.onTargetPct.toFixed(1)}% / {split.catchableRatePct.toFixed(1)}%
                            </div>
                          </div>
                          <div className="bg-slate-950/80 border border-slate-800/80 rounded-lg p-2.5">
                            <div className="text-[10px] text-slate-500">aDOT / YPA / Share</div>
                            <div className="text-cyan-300 font-bold">
                              {split.adot}y / {split.yardsPerAttempt}y ({split.targetSharePct}%)
                            </div>
                          </div>
                        </div>
                        <div className="flex justify-between items-center text-[11px] font-mono pt-1 text-slate-400">
                          <span>EPA per Target</span>
                          <span className="text-emerald-400 font-bold">+{split.epaPerTarget.toFixed(2)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* QB Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-sm font-bold text-white flex items-center gap-2">
                          <BarChart2 size={15} className="text-purple-400" /> {activeQb.name}: WR vs TE vs RB Accuracy Profile
                        </h2>
                        <p className="text-[11px] text-slate-400">Comp %, Expected Comp %, and On-Target % across target position groups</p>
                      </div>
                      <QuantTooltip termKey="on_target_pct" />
                    </div>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={(['WR', 'TE', 'RB'] as TargetGroupKey[]).map((grp) => ({
                            group: `${grp} Targets`,
                            completionPct: activeQb.byTargetGroup[grp].completionPct,
                            expectedCompletionPct: activeQb.byTargetGroup[grp].expectedCompletionPct,
                            onTargetPct: activeQb.byTargetGroup[grp].onTargetPct,
                          }))}
                          margin={{ top: 10, right: 10, left: -10, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="group" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                          <YAxis domain={[40, 95]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                          <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                          <Legend wrapperStyle={{ fontSize: '11px' }} />
                          <Bar dataKey="completionPct" name="Actual Comp %" fill="#a855f7" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="expectedCompletionPct" name="Expected Comp %" fill="#475569" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="onTargetPct" name="On-Target %" fill="#10b981" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-sm font-bold text-white flex items-center gap-2">
                          <Award size={15} className="text-cyan-400" /> {activeQb.name}: Pocket &amp; Depth Accuracy Splits
                        </h2>
                        <p className="text-[11px] text-slate-400">Clean vs Under Pressure, Play-Action, Short, Intermediate, Deep Ball %</p>
                      </div>
                      <QuantTooltip termKey="cpoe" />
                    </div>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={[
                            { split: 'Clean Pocket', pct: activeQb.cleanPocketCompPct },
                            { split: 'Play-Action', pct: activeQb.playActionCompPct },
                            { split: 'Under Pressure', pct: activeQb.underPressureCompPct },
                            { split: 'Short (0-9y)', pct: activeQb.shortCompPct },
                            { split: 'Int (10-19y)', pct: activeQb.intermediateCompPct },
                            { split: 'Deep (20+y)', pct: activeQb.deepBallCompPct },
                          ]}
                          margin={{ top: 10, right: 10, left: -10, bottom: 15 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="split" tick={{ fill: '#94a3b8', fontSize: 10 }} angle={-12} textAnchor="end" interval={0} />
                          <YAxis domain={[30, 90]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                          <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                          <Bar dataKey="pct" name="Completion %" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* All-QBs Comparison Table */}
                <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5 overflow-x-auto">
                  <table className="w-full text-xs font-mono">
                    <thead>
                      <tr className="border-b border-slate-800">
                        <th className="pb-3 px-2 text-left text-[10px] text-slate-400 uppercase">Quarterback</th>
                        <SortHeader label="Att" onClick={() => handleToggleSort(qbSort, setQbSort, 'attempts')} active={qbSort.key === 'attempts'} />
                        {showStatCol('model_expected') && (
                          <SortHeader label="xComp%" onClick={() => handleToggleSort(qbSort, setQbSort, 'expectedCompletionPct')} active={qbSort.key === 'expectedCompletionPct'} />
                        )}
                        {showStatCol('actual_season') && (
                          <SortHeader label="Comp%" rankMetricId="qb_compPct" onClick={() => handleToggleSort(qbSort, setQbSort, 'completionPct')} active={qbSort.key === 'completionPct'} />
                        )}
                        {showStatCol('delta_over_expected') && (
                          <SortHeader label="CPOE" tooltipKey="cpoe" rankMetricId="qb_cpoe" onClick={() => handleToggleSort(qbSort, setQbSort, 'cpoe')} active={qbSort.key === 'cpoe'} />
                        )}
                        {showStatCol('efficiency_rate') && (
                          <>
                            <SortHeader label="On-Tgt%" tooltipKey="on_target_pct" rankMetricId="qb_onTarget" onClick={() => handleToggleSort(qbSort, setQbSort, 'onTargetPct')} active={qbSort.key === 'onTargetPct'} />
                            <th className="pb-3 px-2.5 text-right text-[10px] text-slate-400 uppercase whitespace-nowrap">
                              <span className="inline-flex items-center justify-end gap-0.5">
                                WR Comp / CPOE
                                <ColumnRankToggle metricId="qb_wrCpoe" mode={rankings.getMetricMode('qb_wrCpoe')} onCycle={rankings.cycleMetricMode} />
                              </span>
                            </th>
                            <th className="pb-3 px-2.5 text-right text-[10px] text-slate-400 uppercase whitespace-nowrap">
                              <span className="inline-flex items-center justify-end gap-0.5">
                                TE Comp / CPOE
                                <ColumnRankToggle metricId="qb_teCpoe" mode={rankings.getMetricMode('qb_teCpoe')} onCycle={rankings.cycleMetricMode} />
                              </span>
                            </th>
                            <th className="pb-3 px-2.5 text-right text-[10px] text-slate-400 uppercase whitespace-nowrap">
                              <span className="inline-flex items-center justify-end gap-0.5">
                                RB Comp / CPOE
                                <ColumnRankToggle metricId="qb_rbCpoe" mode={rankings.getMetricMode('qb_rbCpoe')} onCycle={rankings.cycleMetricMode} />
                              </span>
                            </th>
                            <SortHeader label="Clean%" rankMetricId="qb_cleanPocket" onClick={() => handleToggleSort(qbSort, setQbSort, 'cleanPocketCompPct')} active={qbSort.key === 'cleanPocketCompPct'} />
                            <SortHeader label="Press%" rankMetricId="qb_underPressure" onClick={() => handleToggleSort(qbSort, setQbSort, 'underPressureCompPct')} active={qbSort.key === 'underPressureCompPct'} />
                            <SortHeader label="Deep%" rankMetricId="qb_deepBall" onClick={() => handleToggleSort(qbSort, setQbSort, 'deepBallCompPct')} active={qbSort.key === 'deepBallCompPct'} />
                            <SortHeader label="EPA/DB" tooltipKey="epa" rankMetricId="qb_epaPerDb" onClick={() => handleToggleSort(qbSort, setQbSort, 'epaPerDropback')} active={qbSort.key === 'epaPerDropback'} />
                          </>
                        )}
                        {showStatCol('live_week14_actual') && <th className="pb-3 px-2.5 text-right text-[10px] text-emerald-300 uppercase whitespace-nowrap">Live Wk 14</th>}
                        {showStatCol('live_week14_pace') && <th className="pb-3 px-2.5 text-right text-[10px] text-purple-300 uppercase whitespace-nowrap">Wk 14 Pace vs Model</th>}
                        {showStatCol('trend_sparkline') && <th className="pb-3 px-2.5 text-right text-[10px] text-slate-400 uppercase whitespace-nowrap">12-Wk CPOE</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredQb.map((q) => {
                        const hist = payload.historical?.profilesById?.[q.playerId];
                        const liveP = liveComparison?.playersByKey?.[q.name.toLowerCase()];
                        const fantComp = Object.values(liveComparison?.fantasyComparisons || {}).find(
                          (f) => f.playerName.toLowerCase() === q.name.toLowerCase()
                        );
                        return (
                        <tr
                          key={q.playerId}
                          onClick={() => {
                            setSelectedQbId(q.playerId);
                            setHistoryEntityByTab((prev) => ({ ...prev, qb: q.playerId }));
                          }}
                          className={`border-b border-slate-800/50 cursor-pointer transition-colors ${
                            activeQb.playerId === q.playerId ? 'bg-purple-500/10' : 'hover:bg-slate-800/30'
                          }`}
                        >
                          <td className="py-3 px-2 text-left">
                            <div className="font-sans font-bold text-white">{q.name}</div>
                            <div className="text-[10px] text-slate-400">{q.team} · TTT {q.timeToThrowSec}s · BadThrow {q.badThrowPct}%</div>
                          </td>
                          <td className="py-3 px-2.5 text-right text-slate-300">{q.attempts}</td>
                          {showStatCol('model_expected') && (
                            <td className="py-3 px-2.5 text-right text-slate-400">{q.expectedCompletionPct.toFixed(1)}%</td>
                          )}
                          {showStatCol('actual_season') && (
                            <td className="py-3 px-2.5 text-right text-white font-bold">
                              <div>{q.completionPct.toFixed(1)}%</div>
                              <RankBadge info={rankByEntity.qb[q.playerId]?.qb_compPct} mode={rankings.getMetricMode('qb_compPct')} compact />
                            </td>
                          )}
                          {showStatCol('delta_over_expected') && (
                            <td className={`py-3 px-2.5 text-right font-bold ${DELTA_COLOR(q.cpoe)}`}>
                              <div>{FORMAT_SIGNED(q.cpoe, '%')}</div>
                              <RankBadge info={rankByEntity.qb[q.playerId]?.qb_cpoe} mode={rankings.getMetricMode('qb_cpoe')} compact />
                            </td>
                          )}
                          {showStatCol('efficiency_rate') && (
                            <>
                              <td className="py-3 px-2.5 text-right text-emerald-300">
                                <div>{q.onTargetPct.toFixed(1)}%</div>
                                <RankBadge info={rankByEntity.qb[q.playerId]?.qb_onTarget} mode={rankings.getMetricMode('qb_onTarget')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-slate-200">
                                <div>
                                  {q.byTargetGroup.WR.completionPct.toFixed(1)}%{' '}
                                  <span className={DELTA_COLOR(q.byTargetGroup.WR.cpoe)}>({FORMAT_SIGNED(q.byTargetGroup.WR.cpoe)})</span>
                                </div>
                                <RankBadge info={rankByEntity.qb[q.playerId]?.qb_wrCpoe} mode={rankings.getMetricMode('qb_wrCpoe')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-slate-200">
                                <div>
                                  {q.byTargetGroup.TE.completionPct.toFixed(1)}%{' '}
                                  <span className={DELTA_COLOR(q.byTargetGroup.TE.cpoe)}>({FORMAT_SIGNED(q.byTargetGroup.TE.cpoe)})</span>
                                </div>
                                <RankBadge info={rankByEntity.qb[q.playerId]?.qb_teCpoe} mode={rankings.getMetricMode('qb_teCpoe')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-slate-200">
                                <div>
                                  {q.byTargetGroup.RB.completionPct.toFixed(1)}%{' '}
                                  <span className={DELTA_COLOR(q.byTargetGroup.RB.cpoe)}>({FORMAT_SIGNED(q.byTargetGroup.RB.cpoe)})</span>
                                </div>
                                <RankBadge info={rankByEntity.qb[q.playerId]?.qb_rbCpoe} mode={rankings.getMetricMode('qb_rbCpoe')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-slate-300">
                                <div>{q.cleanPocketCompPct.toFixed(1)}%</div>
                                <RankBadge info={rankByEntity.qb[q.playerId]?.qb_cleanPocket} mode={rankings.getMetricMode('qb_cleanPocket')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-amber-300">
                                <div>{q.underPressureCompPct.toFixed(1)}%</div>
                                <RankBadge info={rankByEntity.qb[q.playerId]?.qb_underPressure} mode={rankings.getMetricMode('qb_underPressure')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-cyan-300">
                                <div>{q.deepBallCompPct.toFixed(1)}%</div>
                                <RankBadge info={rankByEntity.qb[q.playerId]?.qb_deepBall} mode={rankings.getMetricMode('qb_deepBall')} compact />
                              </td>
                              <td className="py-3 px-2.5 text-right text-emerald-400 font-bold">
                                <div>+{q.epaPerDropback.toFixed(2)}</div>
                                <RankBadge info={rankByEntity.qb[q.playerId]?.qb_epaPerDb} mode={rankings.getMetricMode('qb_epaPerDb')} compact />
                              </td>
                            </>
                          )}
                          {showStatCol('live_week14_actual') && (
                            <td className="py-3 px-2.5 text-right text-emerald-300 font-bold whitespace-nowrap">
                              {liveP ? `${liveP.fantasyActual.ppr.toFixed(1)} PPR (${liveP.statLine.passYds}p)` : '—'}
                            </td>
                          )}
                          {showStatCol('live_week14_pace') && (
                            <td className="py-3 px-2.5 text-right text-purple-300 whitespace-nowrap">
                              {fantComp && fantComp.clockState !== 'PRE_GAME'
                                ? `${fantComp.pacePpr.toFixed(1)} vs ${fantComp.modelPpr.toFixed(1)} (${fantComp.pacePprDeltaVsModel >= 0 ? '+' : ''}${fantComp.pacePprDeltaVsModel})`
                                : fantComp
                                  ? `Mod ${fantComp.modelPpr.toFixed(1)}`
                                  : '—'}
                            </td>
                          )}
                          {showStatCol('trend_sparkline') && (
                            <td className="py-3 px-2.5 text-right">
                            <HistoricalSparkline
                              values={hist ? hist.weekly.map((w) => w.metrics.cpoe) : []}
                              slope={hist?.slopePrimary}
                            />
                            </td>
                          )}
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* HISTORICAL MULTI-CHART & MULTI-SEASON WORKBENCH */}
            {payload.historical && activeCategoryProfiles.length > 0 && (
              <div id="historical-workbench" className="pt-2">
                <HistoricalAnalyticsWorkbench
                  category={activeTab}
                  entities={activeCategoryProfiles}
                  selectedEntityId={historyEntityByTab[activeTab]}
                  onSelectEntity={(id) => {
                    setHistoryEntityByTab((prev) => ({ ...prev, [activeTab]: id }));
                    if (activeTab === 'qb') setSelectedQbId(id);
                  }}
                  selectedMetricKey={historyMetricByTab[activeTab]}
                  onSelectMetric={(metricKey) =>
                    setHistoryMetricByTab((prev) => ({ ...prev, [activeTab]: metricKey }))
                  }
                />
              </div>
            )}

            {/* RECOMMENDED DATA POINTS TO TRACK HISTORICALLY */}
            {showSignalsBlueprint && payload.historical && (
              <RecommendedSignalsPanel
                signals={payload.historical.recommendedSignals}
                onInspectSignal={handleInspectRecommendedSignal}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
