'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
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
  ArrowUpDown,
  BarChart2,
  Download,
  ExternalLink,
  Lock,
  ShieldCheck,
  Sparkles,
  Table2,
  Volume2,
} from 'lucide-react';
import type {
  MayaChartSpec,
  MayaQuantResponse,
  MayaTableSpec,
} from '@/lib/quant/mayaQuantBrain';

interface MayaVisualRendererProps {
  response: MayaQuantResponse;
  onAskFollowUp: (prompt: string) => void;
  onSpeakText?: (text: string, avatarId?: string) => void;
}

function InteractiveMayaChart({ chart }: { chart: MayaChartSpec }) {
  const [overrideType, setOverrideType] = useState<'bar' | 'line' | 'area' | 'radar'>(
    chart.chartType === 'radar'
      ? 'radar'
      : chart.chartType === 'line'
        ? 'line'
        : chart.chartType === 'area'
          ? 'area'
          : 'bar'
  );
  const [showRawTable, setShowRawTable] = useState(false);

  const uniformData = useMemo(() => chart.data.slice(), [chart.data]);

  function exportChartCsv() {
    if (uniformData.length === 0) return;
    const keys = Object.keys(uniformData[0]);
    const header = keys.join(',');
    const rows = uniformData.map((row) =>
      keys.map((k) => JSON.stringify(row[k] ?? '')).join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${chart.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-white">{chart.title}</div>
          <div className="text-[10px] font-mono text-slate-400">Unit: {chart.unit}</div>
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
                setShowRawTable(false);
                setOverrideType(t);
              }}
              className={`rounded px-2 py-0.5 capitalize transition ${
                !showRawTable && overrideType === t
                  ? 'bg-cyan-600 text-white font-bold'
                  : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowRawTable((p) => !p)}
            title="Toggle Chart / Table"
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 ${
              showRawTable ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            {showRawTable ? <BarChart2 size={10} /> : <Table2 size={10} />}
            <span>{showRawTable ? 'Chart' : 'Data'}</span>
          </button>
          <button
            type="button"
            onClick={exportChartCsv}
            title="Download CSV"
            className="inline-flex items-center gap-1 rounded bg-slate-900 px-2 py-0.5 text-slate-300 hover:text-white"
          >
            <Download size={10} />
          </button>
        </div>
      </div>

      {showRawTable ? (
        <div className="overflow-x-auto max-h-48">
          <table className="w-full text-left text-[11px] font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-1 pr-2">{chart.xKey}</th>
                {chart.series.map((s) => (
                  <th key={s.key} className="py-1 pr-2 text-right">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {uniformData.map((row, idx) => (
                <tr key={idx}>
                  <td className="py-1 pr-2 text-slate-200">{String(row[chart.xKey] ?? '')}</td>
                  {chart.series.map((s) => (
                    <td key={s.key} className="py-1 pr-2 text-right text-cyan-300">
                      {String(row[s.key] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {overrideType === 'radar' ? (
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={uniformData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey={chart.xKey} tick={{ fill: '#cbd5e1', fontSize: 10 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 8 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '10px' }} />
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
              <ComposedChart data={uniformData} margin={{ top: 6, right: 12, left: -12, bottom: 2 }}>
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
                <Legend wrapperStyle={{ fontSize: '10px' }} />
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
              <LineChart data={uniformData} margin={{ top: 6, right: 12, left: -12, bottom: 2 }}>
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
                <Legend wrapperStyle={{ fontSize: '10px' }} />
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
              <AreaChart data={uniformData} margin={{ top: 6, right: 12, left: -12, bottom: 2 }}>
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
                <Legend wrapperStyle={{ fontSize: '10px' }} />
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
              <BarChart data={uniformData} margin={{ top: 6, right: 12, left: -12, bottom: 2 }}>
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
                <Legend wrapperStyle={{ fontSize: '10px' }} />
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

function SortableMayaTable({ table }: { table: MayaTableSpec }) {
  const [sortKey, setSortKey] = useState<string>(table.columns[0]?.key || '');
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  const sortedRows = useMemo(() => {
    if (!sortKey) return table.rows;
    return [...table.rows].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const an = typeof av === 'number' ? av : parseFloat(String(av ?? '').replace(/[^0-9.-]+/g, ''));
      const bn = typeof bv === 'number' ? bv : parseFloat(String(bv ?? '').replace(/[^0-9.-]+/g, ''));
      if (!Number.isNaN(an) && !Number.isNaN(bn)) {
        return sortAsc ? an - bn : bn - an;
      }
      return sortAsc
        ? String(av ?? '').localeCompare(String(bv ?? ''))
        : String(bv ?? '').localeCompare(String(av ?? ''));
    });
  }, [table.rows, sortKey, sortAsc]);

  function exportCsv() {
    const header = table.columns.map((c) => `"${c.label}"`).join(',');
    const lines = sortedRows.map((row) =>
      table.columns.map((c) => `"${String(row[c.key] ?? '').replace(/"/g, '""')}"`).join(',')
    );
    const blob = new Blob([[header, ...lines].join('\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${table.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-white">{table.title}</span>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1 rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-300 hover:text-white"
        >
          <Download size={10} /> CSV
        </button>
      </div>
      <div className="overflow-x-auto max-h-56">
        <table className="w-full text-left text-[11px] font-mono">
          <thead>
            <tr className="border-b border-slate-800 text-[10px] text-slate-400">
              {table.columns.map((col) => (
                <th
                  key={col.key}
                  className={`py-1.5 pr-2 ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (sortKey === col.key) setSortAsc((p) => !p);
                      else {
                        setSortKey(col.key);
                        setSortAsc(false);
                      }
                    }}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    {col.label} <ArrowUpDown size={9} />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {sortedRows.map((row, idx) => (
              <tr key={idx} className="hover:bg-slate-900/60">
                {table.columns.map((col) => (
                  <td
                    key={col.key}
                    className={`py-1.5 pr-2 text-slate-200 ${
                      col.align === 'right' ? 'text-right font-semibold text-cyan-300' : 'text-left'
                    }`}
                  >
                    {String(row[col.key] ?? '')}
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

export function MayaVisualRenderer({
  response,
  onAskFollowUp,
  onSpeakText,
}: MayaVisualRendererProps) {
  const [activeDossierSecId, setActiveDossierSecId] = useState<string>(
    response.dossier?.sections[0]?.id || 'environment_script'
  );
  const activeDossierSection =
    response.dossier?.sections.find((s) => s.id === activeDossierSecId) ||
    response.dossier?.sections[0];

  return (
    <div className="space-y-3">
      {/* KPI Cards */}
      {response.kpis.length > 0 && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {response.kpis.map((kpi, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-slate-800 bg-slate-950/90 px-3 py-2"
            >
              <div className="text-[10px] font-mono uppercase text-slate-400">{kpi.label}</div>
              <div className="mt-0.5 text-xs font-bold text-white">{kpi.value}</div>
              {kpi.delta && <div className="text-[10px] font-mono text-emerald-400">{kpi.delta}</div>}
            </div>
          ))}
        </div>
      )}

      {/* Nth-Degree Player Matchup Intelligence Breakdown */}
      {response.dossier && (
        <div className="rounded-xl border border-cyan-500/35 bg-slate-950/85 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 font-mono text-[10px] font-black text-emerald-300">
                GRADE {response.dossier.matchupGrade} ({response.dossier.exploitabilityScore}/100)
              </span>
              <span className="font-mono text-[10px] text-cyan-300">
                {response.dossier.matchupLabel} · {response.dossier.kickoffLabel}
              </span>
            </div>
            <Link
              href={`/player-matchup-intel?player=${encodeURIComponent(response.dossier.playerName)}`}
              className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-200 hover:bg-cyan-500/25"
            >
              <ShieldCheck size={11} /> Full-Screen Dossier →
            </Link>
          </div>

          <div className="flex flex-wrap gap-1">
            {response.dossier.sections.map((sec) => {
              const active = activeDossierSection?.id === sec.id;
              const shortLabel =
                sec.id === 'environment_script'
                  ? 'Environment & Script'
                  : sec.id === 'coverage_dc_scheme'
                    ? 'DC & Coverage'
                    : sec.id === 'trench_protection'
                      ? 'OL Trench'
                      : sec.id === 'position_micro_telemetry'
                        ? 'Micro-Telemetry'
                        : sec.id === 'injury_cascades_stacks'
                          ? 'Cascades & Stacks'
                          : 'Risk & Triggers';
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveDossierSecId(sec.id)}
                  className={`rounded-lg px-2 py-1 font-mono text-[10px] border transition ${
                    active
                      ? 'border-cyan-500/60 bg-cyan-600/20 text-white font-bold'
                      : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>

          {activeDossierSection && (
            <div className="rounded-lg border border-slate-800/90 bg-slate-900/60 p-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-white">{activeDossierSection.title}</span>
                <span className="rounded bg-slate-950 px-2 py-0.5 font-mono text-[9px] text-amber-300 border border-slate-800">
                  {activeDossierSection.badge}
                </span>
              </div>
              <p className="text-[11px] text-slate-200 leading-relaxed">
                {activeDossierSection.summary}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                {activeDossierSection.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded border border-slate-800 bg-slate-950/80 px-2 py-1"
                  >
                    <div className="text-[9px] font-mono uppercase text-slate-400">{m.label}</div>
                    <div className="text-[11px] font-mono font-bold text-cyan-300">{m.value}</div>
                  </div>
                ))}
              </div>
              <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-4">
                {activeDossierSection.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>
          )}

          {response.dossier.adminOverlay && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/20 p-2.5 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono font-bold text-rose-300">
                <span className="inline-flex items-center gap-1">
                  <Lock size={10} /> SUPREME ADMIN INTERNAL OVERLAY ({response.dossier.adminOverlay.modelVersion})
                </span>
                <span>Δ {response.dossier.adminOverlay.v3DeltaFromV1Ppr} PPR vs V1</span>
              </div>
              <div className="text-[10px] font-mono text-slate-300">
                V1 {response.dossier.adminOverlay.v1PropMean} ({response.dossier.adminOverlay.v1PropPick}) · V2{' '}
                {response.dossier.adminOverlay.v2PropMean} · V3 {response.dossier.adminOverlay.v3PropMedian} (
                {response.dossier.adminOverlay.v3PropPick}) · Tags:{' '}
                {response.dossier.adminOverlay.adjustmentTags.join(', ') || 'None'}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Interactive Charts */}
      {response.charts.map((chart) => (
        <InteractiveMayaChart key={chart.id} chart={chart} />
      ))}

      {/* Sortable Data Tables */}
      {response.tables.map((table) => (
        <SortableMayaTable key={table.id} table={table} />
      ))}

      {/* 4-Voice Avatar Council Debate */}
      {response.councilDebate && response.councilDebate.length > 0 && (
        <div className="rounded-xl border border-indigo-500/35 bg-indigo-950/20 p-3 space-y-2">
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-300">
            4-Voice Quant Council Perspective
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {response.councilDebate.map((seg) => (
              <div
                key={seg.avatarId}
                className="rounded-lg border border-slate-800 bg-slate-950/85 p-2.5 text-[11px] space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold" style={{ color: seg.accentColor }}>
                    {seg.name} · {seg.role}
                  </span>
                  {onSpeakText && (
                    <button
                      type="button"
                      onClick={() => onSpeakText(seg.commentary, seg.avatarId)}
                      title={`Speak as ${seg.name}`}
                      className="rounded bg-slate-900 p-1 text-slate-400 hover:text-white"
                    >
                      <Volume2 size={10} />
                    </button>
                  )}
                </div>
                <div className="font-mono text-[10px] text-slate-400">{seg.headline}</div>
                <p className="text-slate-200 leading-snug">{seg.commentary}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Follow-up Chips + Deep Links */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap gap-1.5">
          {response.followUpPrompts.map((fp, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onAskFollowUp(fp)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10px] font-mono text-slate-300 hover:border-cyan-500/50 hover:text-white transition-colors"
            >
              <Sparkles size={9} className="text-cyan-400" /> {fp}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {response.deepLinks.map((dl) => (
            <Link
              key={dl.href}
              href={dl.href}
              className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-cyan-300 hover:text-cyan-200"
            >
              {dl.label} <ExternalLink size={10} />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
