'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  BarChart2,
  Download,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  Table2,
  TrendingUp,
} from 'lucide-react';
import { useSubscription } from '@/components/SubscriptionContext';
import { RankingsControlBar } from '@/components/common/RankingsControlBar';
import { ColumnRankToggle, RankBadge } from '@/components/common/RankBadge';
import { useDataPointRankings } from '@/hooks/useDataPointRankings';
import {
  computeDatasetRankingLookup,
  type MetricRankResult,
} from '@/lib/quant/dataPointRankingEngine';
import type {
  DossierChartSpec,
  DossierTableSpec,
  PlayerDirectoryEntry,
  PlayerMatchupDossier,
} from '@/lib/quant/playerMatchupDossierEngine';

function DossierChartCard({ chart }: { chart: DossierChartSpec }) {
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
  const [overrideType, setOverrideType] = useState<'radar' | 'bar' | 'line' | 'area'>(
    chart.chartType === 'radar'
      ? 'radar'
      : chart.chartType === 'line'
        ? 'line'
        : chart.chartType === 'area'
          ? 'area'
          : 'bar'
  );

  function exportCsv() {
    if (chart.data.length === 0) return;
    const keys = Object.keys(chart.data[0]);
    const header = keys.join(',');
    const rows = chart.data.map((r) => keys.map((k) => JSON.stringify(r[k] ?? '')).join(','));
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${chart.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-white">{chart.title}</h3>
          {chart.subtitle && (
            <p className="text-[11px] text-slate-400 mt-0.5">{chart.subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-1 text-[10px] font-mono">
          {((chart.chartType === 'radar'
            ? (['radar', 'bar', 'line', 'area'] as const)
            : (['bar', 'line', 'area'] as const))
          ).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setViewMode('chart');
                setOverrideType(t);
              }}
              className={`rounded px-2 py-0.5 capitalize transition ${
                viewMode === 'chart' && overrideType === t
                  ? 'bg-cyan-600 text-white font-bold'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {t}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setViewMode((v) => (v === 'chart' ? 'table' : 'chart'))}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 border ${
              viewMode === 'table'
                ? 'bg-indigo-600 text-white border-indigo-500'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            {viewMode === 'table' ? <BarChart2 size={10} /> : <Table2 size={10} />}
            <span>{viewMode === 'table' ? 'Chart' : 'Table'}</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            title="Export CSV"
            className="inline-flex items-center gap-1 rounded bg-slate-950 border border-slate-800 px-2 py-0.5 text-slate-300 hover:text-white"
          >
            <Download size={10} />
          </button>
        </div>
      </div>

      {viewMode === 'table' ? (
        <div className="overflow-x-auto max-h-60">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-1.5 pr-2">{chart.xKey}</th>
                {chart.series.map((s) => (
                  <th key={s.key} className="py-1.5 pr-2 text-right">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {chart.data.map((row, idx) => (
                <tr key={idx}>
                  <td className="py-1.5 pr-2 text-slate-200">{String(row[chart.xKey] ?? '')}</td>
                  {chart.series.map((s) => (
                    <td key={s.key} className="py-1.5 pr-2 text-right text-cyan-300">
                      {String(row[s.key] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {overrideType === 'radar' ? (
              <RadarChart cx="50%" cy="50%" outerRadius="74%" data={chart.data}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey={chart.xKey} tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 9 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                {chart.series.map((s) => (
                  <Radar
                    key={s.key}
                    name={s.label}
                    dataKey={s.key}
                    stroke={s.color}
                    fill={s.color}
                    fillOpacity={s.key === 'nflAvg' ? 0.1 : 0.3}
                  />
                ))}
              </RadarChart>
            ) : chart.chartType === 'composed' && overrideType === 'bar' ? (
              <ComposedChart data={chart.data} margin={{ top: 8, right: 14, left: -10, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey={chart.xKey} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                {chart.series.map((s) =>
                  s.type === 'line' ? (
                    <Line
                      key={s.key}
                      type="monotone"
                      dataKey={s.key}
                      name={s.label}
                      stroke={s.color}
                      strokeWidth={2}
                    />
                  ) : (
                    <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={[4, 4, 0, 0]} />
                  )
                )}
              </ComposedChart>
            ) : overrideType === 'line' ? (
              <LineChart data={chart.data} margin={{ top: 8, right: 14, left: -10, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey={chart.xKey} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                {chart.series.map((s) => (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label}
                    stroke={s.color}
                    strokeWidth={2}
                  />
                ))}
              </LineChart>
            ) : overrideType === 'area' ? (
              <AreaChart data={chart.data} margin={{ top: 8, right: 14, left: -10, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey={chart.xKey} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                {chart.series.map((s) => (
                  <Area
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label}
                    stroke={s.color}
                    fill={s.color}
                    fillOpacity={0.22}
                  />
                ))}
              </AreaChart>
            ) : (
              <BarChart data={chart.data} margin={{ top: 8, right: 14, left: -10, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey={chart.xKey} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                {chart.series.map((s) => (
                  <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={[4, 4, 0, 0]} />
                ))}
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

function DossierDataTable({ table }: { table: DossierTableSpec }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/85 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-800 bg-slate-950/70">
        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">
          {table.title}
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs font-mono">
          <thead>
            <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
              {table.columns.map((c) => (
                <th key={c.key} className={`py-2 px-3 ${c.align === 'right' ? 'text-right' : ''}`}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {table.rows.map((r, i) => (
              <tr key={i} className="hover:bg-slate-800/35">
                {table.columns.map((c) => (
                  <td
                    key={c.key}
                    className={`py-2 px-3 ${
                      c.align === 'right' ? 'text-right text-cyan-300 font-bold' : 'text-slate-200'
                    }`}
                  >
                    {String(r[c.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PlayerMatchupIntelWorkbench() {
  const { tier } = useSubscription();
  const searchParams = useSearchParams();
  const urlPlayer = searchParams.get('player') || '';

  const [selectedPlayer, setSelectedPlayer] = useState<string>(urlPlayer || 'Christian McCaffrey');
  const [searchQuery, setSearchQuery] = useState('');
  const [posFilter, setPosFilter] = useState<'ALL' | 'QB' | 'RB' | 'WR' | 'TE'>('ALL');
  const [accessTier, setAccessTier] = useState<'admin' | 'premium' | 'basic' | null>(null);
  const [players, setPlayers] = useState<PlayerDirectoryEntry[]>([]);
  const [dossier, setDossier] = useState<PlayerMatchupDossier | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [upgradeRequired, setUpgradeRequired] = useState<boolean>(false);
  const rankings = useDataPointRankings();

  const dossierDisplayedIds = useMemo(
    () => [
      'fant_ppr',
      'fant_dkValue',
      'dos_exploitability',
      'dos_volume',
      'dos_efficiency',
      'dos_trench',
      'dos_defMatchup',
      'dos_script',
      'dos_healthEnv',
      'bet_edgePct',
    ],
    []
  );

  const playerDirectoryRankMap = useMemo(() => {
    const raw = computeDatasetRankingLookup(players, [
      { metricId: 'fant_ppr', accessor: (p) => p.pprProj },
    ]);
    const map: Record<string, MetricRankResult | null> = {};
    players.forEach((p, idx) => {
      map[p.playerName] = raw.fant_ppr?.[idx] ?? null;
    });
    return map;
  }, [players]);

  const radarRankMap = useMemo<Record<string, MetricRankResult | null>>(() => {
    if (!dossier) return {};
    const radar = dossier.charts.find((c) => c.chartType === 'radar');
    if (!radar) return {};
    const axisToId: Record<string, string> = {
      Volume: 'dos_volume',
      Efficiency: 'dos_efficiency',
      'OL Trench': 'dos_trench',
      'Def Matchup': 'dos_defMatchup',
      'Game Script': 'dos_script',
      'Health / Env': 'dos_healthEnv',
    };
    const out: Record<string, MetricRankResult | null> = {};
    for (const row of radar.data) {
      const mId = axisToId[String(row[radar.xKey])];
      const sc = Number(row.score);
      if (mId && Number.isFinite(sc)) {
        out[mId] = {
          rank: Math.max(1, Math.round(((100 - sc) / 100) * Math.max(1, players.length)) + 1),
          total: Math.max(1, players.length),
          percentile: Math.max(0, Math.min(100, Math.round(sc))),
        };
      }
    }
    out.dos_exploitability = {
      rank: Math.max(
        1,
        Math.round(((100 - dossier.exploitabilityScore) / 100) * Math.max(1, players.length)) + 1
      ),
      total: Math.max(1, players.length),
      percentile: dossier.exploitabilityScore,
    };
    return out;
  }, [dossier, players.length]);

  const loadDossier = useCallback(
    async (playerName: string) => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/player-matchup-intel?player=${encodeURIComponent(playerName)}&clientTier=${encodeURIComponent(tier)}`,
          { cache: 'no-store' }
        );
        const json = (await res.json()) as {
          ok?: boolean;
          upgradeRequired?: boolean;
          accessTier?: 'admin' | 'premium';
          players?: PlayerDirectoryEntry[];
          dossier?: PlayerMatchupDossier;
        };
        if (res.status === 403 || json.upgradeRequired) {
          setUpgradeRequired(true);
          setAccessTier('basic');
          setDossier(null);
          return;
        }
        if (json.ok && json.dossier) {
          setUpgradeRequired(false);
          setAccessTier(json.accessTier || 'premium');
          setPlayers(json.players || []);
          setDossier(json.dossier);
        }
      } catch (err) {
        console.error('Error loading player matchup dossier:', err);
      } finally {
        setLoading(false);
      }
    },
    [tier]
  );

  useEffect(() => {
    const target = urlPlayer || selectedPlayer;
    void loadDossier(target);
  }, [urlPlayer, selectedPlayer, loadDossier]);

  const filteredDirectory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return players.filter((p) => {
      if (posFilter !== 'ALL' && p.position !== posFilter) return false;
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
  }, [players, searchQuery, posFilter]);

  function handleAskMayaBrief() {
    if (!dossier || typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('fq:ask-maya', {
        detail: {
          avatarId: 'maya',
          prompt: `Give me an Nth-degree matchup briefing for ${dossier.playerName} vs ${dossier.opponent}`,
        },
      })
    );
  }

  if (!loading && upgradeRequired) {
    return (
      <div className="max-w-3xl mx-auto py-16 px-4">
        <div className="rounded-3xl border border-cyan-500/35 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/50 p-8 text-center space-y-5 shadow-2xl">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center text-cyan-300">
            <Lock size={26} />
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white">
            Nth-Degree Player &amp; Matchup Intelligence
          </h1>
          <p className="text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
            Exclusively unlocked for <strong>Admin</strong>, <strong>Premium (Pro)</strong>, and{' '}
            <strong>Enterprise (Max)</strong> members — featuring 6-layer matchup breakdowns (DC scheme, coverage shell splits, OL YBC/PBWR trenches, WR/TE/RB CPOE &amp; YPRR/YACo micro-telemetry, injury cascades, and P10–P90 tail triggers) plus interactive radar/composed charts synced directly with Maya avatars.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 px-6 py-3 text-sm font-bold text-white hover:from-cyan-500 hover:to-indigo-500"
            >
              <Sparkles size={16} /> Upgrade to Premium / Enterprise
            </Link>
            <Link
              href="/quant-ledger"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-5 py-3 text-sm font-mono text-slate-300 hover:text-white"
            >
              Back to Quant Ledger
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-6 pb-24">
      {/* Top Directory & Controls */}
      <section className="bg-slate-900/85 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 flex items-center gap-1.5">
              <TrendingUp size={12} /> NTH-DEGREE PLAYER &amp; MATCHUP INTEL
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
              {accessTier === 'admin' ? 'SUPREME ADMIN FULL ACCESS' : 'PREMIUM / ENTERPRISE UNLOCKED'}
            </span>
          </div>
          {dossier && (
            <button
              type="button"
              onClick={handleAskMayaBrief}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 px-3.5 py-2 text-xs font-mono font-bold text-white hover:from-cyan-500 hover:to-indigo-500 shadow-lg shadow-cyan-950/50"
            >
              <Sparkles size={13} /> Brief Me with Maya Avatar ({dossier.playerName})
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[210px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter player or team..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 py-2 text-xs font-mono text-white placeholder-slate-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {(['ALL', 'QB', 'RB', 'WR', 'TE'] as const).map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => setPosFilter(pos)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono border ${
                  posFilter === pos
                    ? 'bg-cyan-600/20 border-cyan-500/55 text-white font-bold'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {pos}
              </button>
            ))}
          </div>

          <select
            value={dossier?.playerName || selectedPlayer}
            onChange={(e) => setSelectedPlayer(e.target.value)}
            aria-label="Select NFL player matchup dossier"
            className="flex-1 min-w-[260px] rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-cyan-200"
          >
            {filteredDirectory.map((p) => (
              <option key={`${p.gameId}_${p.playerName}`} value={p.playerName}>
                [{p.slot}] {p.playerName} ({p.team} {p.position} vs {p.opponent}) · {p.pprProj} PPR
              </option>
            ))}
          </select>
        </div>

        <RankingsControlBar
          rankings={rankings}
          displayedMetricIds={dossierDisplayedIds}
          primaryCategories={['matchup_dossier', 'fantasy_scoring', 'betting_props']}
          contextLabel="Matchup Dossier"
        />
      </section>

      {loading || !dossier ? (
        <div className="py-24 text-center text-slate-400 font-mono text-xs border border-slate-800 rounded-2xl bg-slate-900/40">
          Compiling Nth-Degree Player Telemetry, Coverage Shells &amp; Matchup Dossier...
        </div>
      ) : (
        <>
          {/* Player Matchup Hero Dossier */}
          <section className="rounded-2xl border border-cyan-500/35 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/25 p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <span className="px-2.5 py-0.5 rounded bg-slate-800 text-white font-bold">
                    {dossier.position} · {dossier.team}
                  </span>
                  <span className="text-cyan-300">
                    {dossier.matchupLabel} · {dossier.kickoffLabel}
                  </span>
                  <span className="text-slate-400">
                    {dossier.stadium} · {dossier.weatherSummary}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded font-bold border ${
                      dossier.injuryStatus === 'QUESTIONABLE'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                    }`}
                  >
                    {dossier.injuryStatus}
                  </span>
                </div>
                <h1 className="text-2xl md:text-3xl font-black text-white">
                  {dossier.playerName} — Complete Matchup Autopsy (Week {dossier.week})
                </h1>
                <p className="text-xs md:text-sm text-slate-300 max-w-4xl leading-relaxed">
                  {dossier.executiveThesis}
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/25 px-5 py-3 text-center shrink-0">
                <div className="text-[10px] font-mono uppercase text-emerald-300">
                  Matchup Grade
                </div>
                <div className="text-3xl font-black text-white font-mono">
                  {dossier.matchupGrade}
                </div>
                <div className="text-xs font-mono text-emerald-400">
                  {dossier.exploitabilityScore}/100 Exploitability
                </div>
              </div>
            </div>

            {/* 6 KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
              {dossier.kpis.map((k, kIdx) => {
                const kMetricId =
                  kIdx === 0
                    ? 'fant_ppr'
                    : kIdx === 2
                      ? 'dos_exploitability'
                      : kIdx === 5
                        ? 'fant_dkValue'
                        : null;
                const kRank =
                  kMetricId === 'fant_ppr'
                    ? playerDirectoryRankMap[dossier.playerName]
                    : kMetricId === 'dos_exploitability'
                      ? radarRankMap.dos_exploitability
                      : null;
                return (
                  <div
                    key={k.label}
                    className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-1"
                  >
                    <div className="text-[10px] font-mono uppercase text-slate-400 flex items-center justify-between gap-1">
                      <span>{k.label}</span>
                      {kMetricId && (
                        <ColumnRankToggle
                          metricId={kMetricId}
                          mode={rankings.getMetricMode(kMetricId)}
                          onCycle={rankings.cycleMetricMode}
                        />
                      )}
                    </div>
                    <div className="text-sm font-black font-mono text-white flex items-center gap-1.5 flex-wrap">
                      <span>{k.value}</span>
                      {kMetricId && kRank && (
                        <RankBadge
                          info={kRank}
                          mode={rankings.getMetricMode(kMetricId)}
                          compact
                        />
                      )}
                    </div>
                    {k.delta && <div className="text-[10px] font-mono text-cyan-300">{k.delta}</div>}
                  </div>
                );
              })}
            </div>

            {/* 6-Axis Exploitability Rankings Strip (Respects Radar Axis Toggle State) */}
            {Object.entries(radarRankMap).some(
              ([id]) => id !== 'dos_exploitability' && rankings.getMetricMode(id) !== 'off'
            ) && (
              <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-800/80">
                {[
                  ['dos_volume', 'Volume'],
                  ['dos_efficiency', 'Efficiency'],
                  ['dos_trench', 'OL Trench'],
                  ['dos_defMatchup', 'Def Matchup'],
                  ['dos_script', 'Game Script'],
                  ['dos_healthEnv', 'Health / Env'],
                ].map(([mId, label]) => {
                  const mode = rankings.getMetricMode(mId);
                  if (mode === 'off') return null;
                  return (
                    <div
                      key={mId}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 text-[10px] font-mono text-slate-300"
                    >
                      <span>{label}:</span>
                      <RankBadge info={radarRankMap[mId]} mode={mode} compact />
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Supreme Admin V1/V2/V3 Overlay (Strictly Admin Only) */}
          {dossier.adminOverlay && (
            <section className="rounded-2xl border border-rose-500/40 bg-rose-950/15 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-black text-rose-300 font-mono flex items-center gap-2">
                  <Lock size={14} />
                  SUPREME ADMIN INTERNAL MODEL COMPARISON ({dossier.adminOverlay.modelVersion})
                </h2>
                <span className="text-xs font-mono text-slate-300">
                  PPR Δ vs V1: {dossier.adminOverlay.v3DeltaFromV1Ppr >= 0 ? '+' : ''}
                  {dossier.adminOverlay.v3DeltaFromV1Ppr}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                  <div className="text-slate-400 text-[10px]">Prop Across V1 / V2 / V3</div>
                  <div className="text-white mt-1">
                    V1: {dossier.adminOverlay.v1PropMean} ({dossier.adminOverlay.v1PropPick})
                  </div>
                  <div className="text-amber-300">
                    V2: {dossier.adminOverlay.v2PropMean} ({dossier.adminOverlay.v2PropPick})
                  </div>
                  <div className="text-emerald-300 font-bold">
                    V3: {dossier.adminOverlay.v3PropMedian} ({dossier.adminOverlay.v3PropPick})
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                  <div className="text-slate-400 text-[10px]">PPR Across V1 / V2 / V3</div>
                  <div className="text-white mt-1">
                    V1 {dossier.adminOverlay.v1PprProj} · V2 {dossier.adminOverlay.v2PprProj} · V3{' '}
                    <strong className="text-emerald-300">{dossier.adminOverlay.v3PprProj}</strong>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {dossier.adminOverlay.adjustmentTags.map((t) => (
                      <span
                        key={t}
                        className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[9px] text-cyan-300"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                  <div className="text-slate-400 text-[10px]">Model Feature Weights</div>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {dossier.adminOverlay.featureWeights.map((w) => (
                      <span
                        key={w.feature}
                        className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-slate-300"
                      >
                        {w.feature}: {w.weightPct}%
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 5 Interactive Charts Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {dossier.charts.map((chart) => (
              <DossierChartCard key={chart.id} chart={chart} />
            ))}
          </section>

          {/* 6 Nth-Degree Minute-Detail Narrative & Metric Breakdown Modules */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {dossier.sections.map((sec) => (
              <div
                key={sec.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm md:text-base font-black text-white flex items-center gap-2">
                    <Activity size={14} className="text-cyan-400" /> {sec.title}
                  </h2>
                  <span className="rounded-full border border-cyan-500/35 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-mono font-bold text-cyan-300">
                    {sec.badge}
                  </span>
                </div>

                <p className="text-xs text-slate-200 leading-relaxed">{sec.summary}</p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {sec.metrics.map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border border-slate-800 bg-slate-950/75 p-2.5"
                    >
                      <div className="text-[10px] font-mono uppercase text-slate-400">
                        {m.label}
                      </div>
                      <div className="text-xs font-mono font-bold text-emerald-300 mt-0.5">
                        {m.value}
                      </div>
                      {m.note && (
                        <div className="text-[10px] text-slate-500 mt-0.5">{m.note}</div>
                      )}
                    </div>
                  ))}
                </div>

                <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                  {sec.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          {/* 4 Detailed Data Tables */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {dossier.tables.map((tbl) => (
              <DossierDataTable key={tbl.id} table={tbl} />
            ))}
          </section>
        </>
      )}
    </div>
  );
}
