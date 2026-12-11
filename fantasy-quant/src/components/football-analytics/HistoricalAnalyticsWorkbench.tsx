'use client';

import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  LineChart,
  AreaChart,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import type {
  EntityHistoricalProfile,
  HistoricalCategory,
} from '@/lib/quant/footballHistoricalEngine';
import { computeStdDev, computeZScore } from '@/lib/quant/footballHistoricalEngine';
import {
  Activity,
  BarChart2,
  Download,
  GitCompare,
  Layers,
  Radar as RadarIcon,
  Table as TableIcon,
  TrendingUp,
} from 'lucide-react';

export type HistoryChartStyle = 'composed' | 'line' | 'area' | 'radar' | 'table';
type TimeframeMode = 'weekly' | 'seasonal';

interface HistoricalChartRow {
  period: string;
  matchup: string;
  value: number;
  rolling4w: number;
  compareValue?: number;
  compareRolling4w?: number;
  zScore?: number;
  epa?: number;
  grade?: number;
  wrCpoe?: number;
  teCpoe?: number;
  rbCpoe?: number;
  ybcPerAtt?: number;
  yacoPerAtt?: number;
}

export interface MetricDefinition {
  key: string;
  label: string;
  unit?: string;
  dictionaryKey?: string;
}

export const CATEGORY_METRICS: Record<HistoricalCategory, MetricDefinition[]> = {
  receiving: [
    { key: 'yprr', label: 'YPRR', dictionaryKey: 'yprr' },
    { key: 'yacOverExpected', label: 'YACOE', dictionaryKey: 'yac_oe' },
    { key: 'yacPerReception', label: 'YAC / Rec', dictionaryKey: 'yac_oe' },
    { key: 'firstReadSharePct', label: 'First-Read %', unit: '%', dictionaryKey: 'first_read' },
    { key: 'avgSeparationYds', label: 'Separation (yds)', dictionaryKey: 'separation_catch' },
    { key: 'adot', label: 'aDOT (yds)', dictionaryKey: 'adot' },
    { key: 'epaPerTarget', label: 'EPA / Target', dictionaryKey: 'epa' },
  ],
  rushing: [
    { key: 'yacoPerAtt', label: 'YACo / Att', dictionaryKey: 'yaco_att' },
    { key: 'ybcPerAtt', label: 'YBC / Att', dictionaryKey: 'ybc_att' },
    { key: 'ryoePerAtt', label: 'RYOE / Att', dictionaryKey: 'ryoe' },
    { key: 'mtfPerAtt', label: 'MTF / Att', dictionaryKey: 'rush_success_rate' },
    { key: 'explosiveRunRatePct', label: 'Explosive Run %', unit: '%', dictionaryKey: 'ryoe' },
    { key: 'stuffRatePct', label: 'Stuff Rate %', unit: '%', dictionaryKey: 'aly' },
    { key: 'epaPerRush', label: 'EPA / Rush', dictionaryKey: 'epa' },
  ],
  oline: [
    { key: 'avgYardsBeforeContact', label: 'Avg YBC / Att', dictionaryKey: 'ybc_att' },
    { key: 'adjustedLineYards', label: 'Adjusted Line Yards', dictionaryKey: 'aly' },
    { key: 'passBlockWinRatePct', label: 'PBWR %', unit: '%', dictionaryKey: 'pbwr' },
    { key: 'runBlockWinRatePct', label: 'RBWR %', unit: '%', dictionaryKey: 'rbwr' },
    { key: 'pressureRateAllowedPct', label: 'Pressure Allowed %', unit: '%', dictionaryKey: 'true_pass_set_pbwr' },
    { key: 'avgTimeToPressureSec', label: 'Time to Pressure (s)', dictionaryKey: 'pbwr' },
    { key: 'zoneSchemeYbc', label: 'Zone YBC', dictionaryKey: 'ybc_att' },
    { key: 'gapSchemeYbc', label: 'Gap YBC', dictionaryKey: 'ybc_att' },
  ],
  qb: [
    { key: 'cpoe', label: 'Overall CPOE %', unit: '%', dictionaryKey: 'cpoe' },
    { key: 'wrCpoe', label: 'WR Target CPOE %', unit: '%', dictionaryKey: 'target_group_cpoe' },
    { key: 'teCpoe', label: 'TE Target CPOE %', unit: '%', dictionaryKey: 'target_group_cpoe' },
    { key: 'rbCpoe', label: 'RB Target CPOE %', unit: '%', dictionaryKey: 'target_group_cpoe' },
    { key: 'onTargetPct', label: 'On-Target %', unit: '%', dictionaryKey: 'on_target_pct' },
    { key: 'completionPct', label: 'Completion %', unit: '%', dictionaryKey: 'cpoe' },
    { key: 'cleanPocketCompPct', label: 'Clean Pocket Comp%', unit: '%', dictionaryKey: 'cpoe' },
    { key: 'underPressureCompPct', label: 'Under Pressure Comp%', unit: '%', dictionaryKey: 'btt_twp_ratio' },
    { key: 'epaPerDropback', label: 'EPA / Dropback', dictionaryKey: 'epa' },
  ],
};

const TREND_BADGES: Record<EntityHistoricalProfile['trendLabel'], string> = {
  BREAKOUT: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  ASCENDING: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  STABLE: 'bg-slate-700/40 text-slate-300 border-slate-600/50',
  REGRESSION_RISK: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
};

const DEEP_SPLIT_LABELS: Record<string, string> = {
  yprrVsMan: 'YPRR vs Man',
  yprrVsZone: 'YPRR vs Zone',
  manZoneDelta: 'Man - Zone Δ',
  slotRatePct: 'Slot Rate %',
  wideRatePct: 'Wide Rate %',
  unrealizedAirYards: 'Unrealized Air Yds',
  rushSuccessRatePct: 'Rush Success %',
  ryoeVsLoadedBox: 'RYOE vs 8+ Box',
  goalLineTdRatePct: 'Goal-Line TD %',
  olIsolatedSkillAlpha: 'YACo - YBC Alpha',
  truePassSetPbwrPct: 'True Pass Set PBWR%',
  p2sAllowedPct: 'Press-to-Sack %',
  stuntPickupGrade: 'Stunt Pickup Grade',
  q4YbcDelta: 'Q4 Fatigue YBC Δ',
  gapMinusZoneYbc: 'Gap - Zone YBC',
  bttPct: 'Big-Time Throw %',
  twpPct: 'Turnover-Worthy %',
  bttMinusTwp: 'BTT - TWP Spread',
  paCpoeLift: 'Play-Action Lift %',
  cleanPressureResilience: 'Pressure Resilience',
  wrVsRbCpoeSpread: 'WR vs RB CPOE Δ',
};

interface HistoricalAnalyticsWorkbenchProps {
  category: HistoricalCategory;
  entities: EntityHistoricalProfile[];
  selectedEntityId: string;
  onSelectEntity: (entityId: string) => void;
  selectedMetricKey: string;
  onSelectMetric: (metricKey: string) => void;
}

export function HistoricalAnalyticsWorkbench({
  category,
  entities,
  selectedEntityId,
  onSelectEntity,
  selectedMetricKey,
  onSelectMetric,
}: HistoricalAnalyticsWorkbenchProps) {
  const [chartStyle, setChartStyle] = useState<HistoryChartStyle>('composed');
  const [timeframe, setTimeframe] = useState<TimeframeMode>('weekly');
  const [compareEntityId, setCompareEntityId] = useState<string>('NONE');

  const metricDefs = CATEGORY_METRICS[category];
  const activeMetric =
    metricDefs.find((m) => m.key === selectedMetricKey) || metricDefs[0];

  const primary = useMemo(
    () => entities.find((e) => e.entityId === selectedEntityId) || entities[0] || null,
    [entities, selectedEntityId]
  );

  const comparator = useMemo(
    () =>
      compareEntityId !== 'NONE'
        ? entities.find((e) => e.entityId === compareEntityId && e.entityId !== primary?.entityId) || null
        : null,
    [entities, compareEntityId, primary]
  );

  const chartData = useMemo<HistoricalChartRow[]>(() => {
    if (!primary) return [];
    const k = activeMetric.key;

    if (timeframe === 'weekly') {
      const vals = primary.weekly.map((w) => w.metrics[k] ?? 0);
      const mean = vals.reduce((s, v) => s + v, 0) / (vals.length || 1);
      const std = computeStdDev(vals);

      return primary.weekly.map((w, idx) => {
        const val = w.metrics[k] ?? 0;
        const roll = w.rolling4w[k] ?? val;
        const compVal = comparator?.weekly[idx]?.metrics[k];
        const compRoll = comparator?.weekly[idx]?.rolling4w[k];
        const zScore = computeZScore(val, mean, std);

        return {
          period: `Wk ${w.week}`,
          matchup: `${w.isHome ? 'vs' : '@'} ${w.opponent}`,
          value: val,
          rolling4w: roll,
          compareValue: compVal,
          compareRolling4w: compRoll,
          zScore,
          wrCpoe: w.metrics.wrCpoe,
          teCpoe: w.metrics.teCpoe,
          rbCpoe: w.metrics.rbCpoe,
          ybcPerAtt: w.metrics.ybcPerAtt,
          yacoPerAtt: w.metrics.yacoPerAtt,
        };
      });
    }

    return primary.seasons.map((s, idx) => {
      const val = s.metrics[k] ?? s.primary;
      const compVal = comparator?.seasons[idx]?.metrics[k];
      return {
        period: String(s.season),
        matchup: `Season ${s.season}`,
        value: val,
        rolling4w: val,
        compareValue: compVal,
        epa: s.epa,
        grade: s.grade,
        wrCpoe: s.metrics.wrCpoe,
        teCpoe: s.metrics.teCpoe,
        rbCpoe: s.metrics.rbCpoe,
        ybcPerAtt: s.metrics.ybcPerAtt,
        yacoPerAtt: s.metrics.yacoPerAtt,
      };
    });
  }, [primary, comparator, timeframe, activeMetric]);

  const radarData = useMemo(() => {
    if (!primary) return [];
    return primary.radarPercentiles.map((axisItem, idx) => ({
      axis: axisItem.axis,
      primary: axisItem.value,
      leagueAvg: axisItem.leagueAvg,
      comparator: comparator?.radarPercentiles[idx]?.value,
    }));
  }, [primary, comparator]);

  const handleExportHistoryCsv = () => {
    if (!primary) return;
    const escape = (v: string | number | undefined) => {
      const s = String(v ?? '');
      return s.includes(',') ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const headers = ['Entity', 'Team', 'Timeframe', 'Period', 'Matchup', activeMetric.label, '4-Wk Rolling', 'Z-Score'];
    const rows = chartData.map((d) => [
      primary.name,
      primary.team,
      timeframe,
      d.period,
      d.matchup,
      d.value,
      d.rolling4w,
      'zScore' in d ? d.zScore : 0,
    ]);
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${primary.entityId}-${activeMetric.key}-${timeframe}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!primary) return null;

  return (
    <section className="bg-slate-900/85 border border-cyan-500/25 rounded-2xl p-5 space-y-5 shadow-2xl">
      {/* Workbench Header & Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
              <TrendingUp size={13} /> Historical Time-Series Workbench
            </span>
            <span className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${TREND_BADGES[primary.trendLabel]}`}>
              {primary.trendLabel.replace('_', ' ')}
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              YoY Δ: <strong className={primary.yoyDeltaPrimary >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {primary.yoyDeltaPrimary >= 0 ? '+' : ''}{primary.yoyDeltaPrimary}
              </strong> · σ: <strong className="text-slate-200">{primary.volatilityPrimary}</strong>
            </span>
          </div>
          <h3 className="text-lg font-black text-white">
            {primary.name} ({primary.team}) — {activeMetric.label} History
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select primary entity for historical view"
            value={primary.entityId}
            onChange={(e) => onSelectEntity(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
          >
            {entities.map((e) => (
              <option key={e.entityId} value={e.entityId}>
                {e.name} ({e.team})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1">
            <GitCompare size={12} className="text-slate-400" />
            <select
              aria-label="Select comparison entity"
              value={compareEntityId}
              onChange={(e) => setCompareEntityId(e.target.value)}
              className="bg-transparent text-xs font-mono text-slate-200 focus:outline-none"
            >
              <option value="NONE">Compare: None</option>
              {entities
                .filter((e) => e.entityId !== primary.entityId)
                .map((e) => (
                  <option key={e.entityId} value={e.entityId} className="bg-slate-950">
                    vs {e.name} ({e.team})
                  </option>
                ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleExportHistoryCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[11px] font-mono text-cyan-300 transition-colors"
          >
            <Download size={12} /> CSV
          </button>
        </div>
      </div>

      {/* Timeframe + Metric Selector + Chart Style Switcher */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Timeframe toggle */}
          <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => setTimeframe('weekly')}
              className={`px-3 py-1 rounded-md text-xs font-mono transition-colors ${
                timeframe === 'weekly' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              2026 Weekly (Wks 1–12)
            </button>
            <button
              type="button"
              onClick={() => setTimeframe('seasonal')}
              className={`px-3 py-1 rounded-md text-xs font-mono transition-colors ${
                timeframe === 'seasonal' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Multi-Season (2023–2026)
            </button>
          </div>

          {/* 5 Chart & Table Mode Switcher */}
          <div className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-950 p-1 border border-slate-800">
            {[
              { id: 'composed' as const, label: 'Bar + 4W Trend', icon: BarChart2 },
              { id: 'line' as const, label: 'Line Trajectory', icon: Activity },
              { id: 'area' as const, label: 'Split Area', icon: Layers },
              { id: 'radar' as const, label: 'Percentile Radar', icon: RadarIcon },
              { id: 'table' as const, label: 'YoY & Weekly Tables', icon: TableIcon },
            ].map((mode) => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setChartStyle(mode.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${
                    chartStyle === mode.id
                      ? 'bg-purple-600 text-white font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon size={12} /> {mode.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Metric Selector Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-mono uppercase text-slate-500 mr-1">Metric:</span>
          {metricDefs.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => onSelectMetric(m.key)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors ${
                activeMetric.key === m.key
                  ? 'bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 font-bold'
                  : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {m.label}
              {m.dictionaryKey && <QuantTooltip termKey={m.dictionaryKey} />}
            </button>
          ))}
        </div>
      </div>

      {/* Main Visualization Area */}
      {chartStyle === 'composed' && (
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4">
          <div className="text-xs font-mono text-slate-400 mb-3 flex items-center justify-between">
            <span>
              {activeMetric.label} ({timeframe === 'weekly' ? 'Bars = Weekly Raw · Cyan Line = 4-Wk Rolling Mean' : 'Multi-Season Trajectory 2023–2026'})
            </span>
            <QuantTooltip termKey="rolling_4w_slope" />
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 15, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="period" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="value" name={`${primary.name} (${activeMetric.label})`} fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="rolling4w" name="4-Wk Rolling Mean" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 3 }} />
                {comparator && (
                  <Line type="monotone" dataKey="compareValue" name={`${comparator.name} (${activeMetric.label})`} stroke="#f59e0b" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3 }} />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {chartStyle === 'line' && (
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4">
          <div className="text-xs font-mono text-slate-400 mb-3">
            {category === 'qb' && !comparator
              ? `${primary.name}: WR vs TE vs RB Positional CPOE Trajectory`
              : `${primary.name}${comparator ? ` vs ${comparator.name}` : ''} — ${activeMetric.label} Curve`}
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 15, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="period" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                {category === 'qb' && !comparator ? (
                  <>
                    <Line type="monotone" dataKey="wrCpoe" name="WR Target CPOE %" stroke="#a855f7" strokeWidth={2.4} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="teCpoe" name="TE Target CPOE %" stroke="#06b6d4" strokeWidth={2.4} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="rbCpoe" name="RB Target CPOE %" stroke="#f59e0b" strokeWidth={2.4} dot={{ r: 3 }} />
                  </>
                ) : (
                  <>
                    <Line type="monotone" dataKey="value" name={primary.name} stroke="#10b981" strokeWidth={2.5} dot={{ r: 3.5 }} />
                    <Line type="monotone" dataKey="rolling4w" name="4-Wk Rolling Mean" stroke="#06b6d4" strokeWidth={1.8} strokeDasharray="3 3" dot={false} />
                    {comparator && (
                      <Line type="monotone" dataKey="compareValue" name={comparator.name} stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 3.5 }} />
                    )}
                  </>
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {chartStyle === 'area' && (
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4">
          <div className="text-xs font-mono text-slate-400 mb-3">
            {category === 'rushing' && !comparator
              ? `${primary.name}: Yards Before Contact (OL) vs Yards After Contact (RB) Cumulative Split`
              : `${primary.name} — ${activeMetric.label} Momentum Envelope`}
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 15, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="period" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                {category === 'rushing' && !comparator ? (
                  <>
                    <Area type="monotone" dataKey="ybcPerAtt" stackId="1" name="YBC / Att (OL Created)" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.35} />
                    <Area type="monotone" dataKey="yacoPerAtt" stackId="1" name="YACo / Att (RB Created)" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.45} />
                  </>
                ) : (
                  <>
                    <Area type="monotone" dataKey="value" name={primary.name} stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.28} />
                    {comparator && (
                      <Area type="monotone" dataKey="compareValue" name={comparator.name} stroke="#a855f7" fill="#a855f7" fillOpacity={0.22} />
                    )}
                  </>
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {chartStyle === 'radar' && (
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4">
          <div className="text-xs font-mono text-slate-400 mb-3">
            6-Axis Percentile Profile (0–99 Scale vs League Baseline)
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="axis" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Radar name={primary.name} dataKey="primary" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.35} />
                <Radar name="League Avg" dataKey="leagueAvg" stroke="#64748b" fill="#64748b" fillOpacity={0.12} />
                {comparator && (
                  <Radar name={comparator.name} dataKey="comparator" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.25} />
                )}
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {chartStyle === 'table' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Season-over-Season Table */}
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 overflow-x-auto">
            <h4 className="text-xs font-mono font-bold uppercase text-cyan-300 mb-3">
              Multi-Season Progression (2023–2026)
            </h4>
            <table className="w-full text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                  <th className="py-2 text-left">Season</th>
                  <th className="py-2 text-right">{activeMetric.label}</th>
                  <th className="py-2 text-right">YoY Δ</th>
                  <th className="py-2 text-right">EPA</th>
                  <th className="py-2 text-right">Grade</th>
                </tr>
              </thead>
              <tbody>
                {primary.seasons.map((s, idx) => {
                  const val = s.metrics[activeMetric.key] ?? s.primary;
                  const prev = idx > 0 ? primary.seasons[idx - 1].metrics[activeMetric.key] ?? primary.seasons[idx - 1].primary : null;
                  const yoy = prev != null ? Math.round((val - prev) * 100) / 100 : null;
                  return (
                    <tr key={s.season} className="border-b border-slate-800/50">
                      <td className="py-2 font-bold text-white">{s.season}</td>
                      <td className="py-2 text-right text-cyan-300 font-bold">{val}</td>
                      <td className={`py-2 text-right ${yoy == null ? 'text-slate-500' : yoy >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {yoy == null ? '—' : `${yoy >= 0 ? '+' : ''}${yoy}`}
                      </td>
                      <td className="py-2 text-right text-slate-300">{s.epa >= 0 ? `+${s.epa}` : s.epa}</td>
                      <td className="py-2 text-right text-amber-300 font-bold">{s.grade}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Weekly Game-by-Game Log Table */}
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 overflow-x-auto max-h-80 overflow-y-auto">
            <h4 className="text-xs font-mono font-bold uppercase text-purple-300 mb-3">
              2026 Week-by-Week Log &amp; 4-Wk Rolling
            </h4>
            <table className="w-full text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                  <th className="py-2 text-left">Week</th>
                  <th className="py-2 text-left">Matchup</th>
                  <th className="py-2 text-right">{activeMetric.label}</th>
                  <th className="py-2 text-right">4W Roll</th>
                  <th className="py-2 text-right">Z-Score</th>
                </tr>
              </thead>
              <tbody>
                {primary.weekly.map((w) => {
                  const vals = primary.weekly.map((item) => item.metrics[activeMetric.key] ?? 0);
                  const mean = vals.reduce((sum, x) => sum + x, 0) / vals.length;
                  const z = computeZScore(w.metrics[activeMetric.key] ?? 0, mean, computeStdDev(vals));
                  return (
                    <tr key={w.week} className="border-b border-slate-800/50">
                      <td className="py-1.5 text-slate-300 font-bold">Wk {w.week}</td>
                      <td className="py-1.5 text-slate-400">{w.isHome ? 'vs' : '@'} {w.opponent}</td>
                      <td className="py-1.5 text-right text-white font-bold">{w.metrics[activeMetric.key]}</td>
                      <td className="py-1.5 text-right text-cyan-300">{w.rolling4w[activeMetric.key]}</td>
                      <td className={`py-1.5 text-right font-bold ${z >= 1 ? 'text-emerald-400' : z <= -1 ? 'text-rose-400' : 'text-slate-400'}`}>
                        {z >= 0 ? `+${z}` : z}σ
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Deep Micro-Splits Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1">
        {Object.entries(primary.deepSplits).map(([k, val]) => (
          <div key={k} className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2.5">
            <div className="text-[10px] font-mono text-slate-400 truncate">
              {DEEP_SPLIT_LABELS[k] || k}
            </div>
            <div className="text-sm font-mono font-bold text-white mt-0.5">{val}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
