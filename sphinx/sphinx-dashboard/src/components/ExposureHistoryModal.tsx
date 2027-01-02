"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { X, TrendingUp, Download, PlusCircle, FileJson, FileSpreadsheet } from 'lucide-react';
import {
  computeExposureTrendStats,
  exportExposureHistoryCsv,
  exportExposureHistoryJson,
  ExposureMetricKey,
  ExposureSnapshot,
  loadExposureHistory,
  recordExposureSnapshot,
} from '../lib/intelligence/exposureHistoryEngine';
import { fetchAirQualityTelemetry } from '../lib/intelligence/airQualityEngine';
import { fetchSolarRadiationTelemetry } from '../lib/intelligence/solarRadiationEngine';
import { fetchLiveSafecastRadiation } from '../lib/intelligence/environmentalTelemetryEngine';
import { fetchLivePollenForecast } from '../lib/intelligence/recallsPollenEngine';

interface ExposureHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  lat: number;
  lon: number;
  locationLabel?: string;
}

const METRICS: Array<{ key: ExposureMetricKey; label: string; unit: string; color: string }> = [
  { key: 'overallScore', label: 'Report Score', unit: '/100', color: '#22d3ee' },
  { key: 'aqi', label: 'US AQI', unit: 'AQI', color: '#f59e0b' },
  { key: 'pm25', label: 'PM2.5', unit: 'µg/m³', color: '#fb7185' },
  { key: 'uvIndex', label: 'UV Index', unit: 'UV', color: '#facc15' },
  { key: 'aod', label: 'Aerosol OD', unit: 'AOD', color: '#a78bfa' },
  { key: 'radiationUSvHr', label: 'Radiation', unit: 'µSv/h', color: '#34d399' },
  { key: 'pollenPeak', label: 'Pollen', unit: 'gr/m³', color: '#4ade80' },
];

function triggerDownload(filename: string, content: string, mime: string) {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const ExposureHistoryModal: React.FC<ExposureHistoryModalProps> = ({
  isOpen,
  onClose,
  lat,
  lon,
  locationLabel,
}) => {
  const [days, setDays] = useState<30 | 90>(30);
  const [metric, setMetric] = useState<ExposureMetricKey>('aqi');
  const [snapshots, setSnapshots] = useState<ExposureSnapshot[]>([]);
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSnapshots(loadExposureHistory(days));
  }, [isOpen, days]);

  const activeMetric = METRICS.find((m) => m.key === metric) || METRICS[0];
  const stats = useMemo(() => computeExposureTrendStats(snapshots, metric), [snapshots, metric]);

  const chartPoints = useMemo(() => {
    return snapshots
      .map((s) => ({ dateIso: s.dateIso, val: s[metric] }))
      .filter((p): p is { dateIso: string; val: number } => typeof p.val === 'number' && Number.isFinite(p.val));
  }, [snapshots, metric]);

  const handleRecordNow = async () => {
    setRecording(true);
    try {
      const label = locationLabel || `${lat.toFixed(3)}°, ${lon.toFixed(3)}°`;
      const [aq, solar, rad, pol] = await Promise.all([
        fetchAirQualityTelemetry(lat, lon, label, true).catch(() => null),
        fetchSolarRadiationTelemetry(lat, lon, label, false).catch(() => null),
        fetchLiveSafecastRadiation(lat, lon, 250, false).catch(() => null),
        fetchLivePollenForecast(lat, lon, false).catch(() => null),
      ]);
      await recordExposureSnapshot({
        dateIso: new Date().toISOString().slice(0, 10),
        locationLabel: label,
        lat,
        lon,
        aqi: aq?.current?.usAqi ?? null,
        pm25: aq?.current?.pm25 ?? null,
        uvIndex: solar?.current?.uvIndex ?? null,
        aod: solar?.current?.aerosolOpticalDepth ?? null,
        radiationUSvHr: rad?.maxUSvHr ?? null,
        pollenPeak: pol?.overallPeak ?? null,
        source: 'manual',
      });
      setSnapshots(loadExposureHistory(days));
    } finally {
      setRecording(false);
    }
  };

  if (!isOpen) return null;

  const svgW = 640;
  const svgH = 180;
  const padX = 36;
  const padY = 20;
  const minVal = chartPoints.length > 0 ? Math.min(...chartPoints.map((p) => p.val)) : 0;
  const maxVal = chartPoints.length > 0 ? Math.max(...chartPoints.map((p) => p.val)) : 1;
  const span = Math.max(0.001, maxVal - minVal);

  const polyline = chartPoints
    .map((p, idx) => {
      const x =
        chartPoints.length === 1
          ? svgW / 2
          : padX + (idx / (chartPoints.length - 1)) * (svgW - padX * 2);
      const y = svgH - padY - ((p.val - minVal) / span) * (svgH - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div
      data-testid="exposure-history-modal"
      className="fixed inset-0 z-[10055] flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-indigo-500/40 bg-[#060b14] text-gray-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-gradient-to-r from-[#0c1226] to-[#081520] border-b border-indigo-900/50">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-indigo-950/70 border border-indigo-500/50 text-indigo-300">
              <TrendingUp className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white">
                Personal Exposure History &amp; Trends
              </h2>
              <p className="text-[11px] font-mono text-gray-400">
                30 / 90-Day Cumulative Log • Auto-Captures Report Cards, AQI &amp; Aerosol Logs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="btn-record-exposure-now"
              onClick={handleRecordNow}
              disabled={recording}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              {recording ? 'Recording...' : 'Record Now'}
            </button>
            <button
              type="button"
              onClick={() => triggerDownload(`sphinx-exposure-${days}d.csv`, exportExposureHistoryCsv(snapshots), 'text/csv')}
              disabled={snapshots.length === 0}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 border border-gray-700 text-gray-200 disabled:opacity-40"
              title="Export CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={() => triggerDownload(`sphinx-exposure-${days}d.json`, exportExposureHistoryJson(snapshots), 'application/json')}
              disabled={snapshots.length === 0}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 border border-gray-700 text-gray-200 disabled:opacity-40"
              title="Export JSON"
            >
              <FileJson className="w-3.5 h-3.5" />
              JSON
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Exposure History"
              className="p-1.5 rounded-lg hover:bg-white/10 text-gray-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Controls */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-b border-gray-800 bg-[#040810]">
          <div className="flex flex-wrap items-center gap-1">
            {METRICS.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setMetric(m.key)}
                className={`px-2 py-1 rounded text-[11px] font-mono border transition-colors ${
                  metric === m.key
                    ? 'bg-indigo-950 border-indigo-400 text-white'
                    : 'bg-slate-900 border-gray-800 text-gray-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 font-mono">
            {([30, 90] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`px-2.5 py-1 rounded text-[11px] border ${
                  days === d
                    ? 'bg-cyan-600 border-cyan-400 text-white'
                    : 'bg-slate-900 border-gray-700 text-gray-300'
                }`}
              >
                {d}D
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Summary KPI Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
            <div className="p-3 rounded-xl border border-gray-800 bg-slate-900/70">
              <div className="text-[10px] text-gray-400">AVERAGE</div>
              <div className="text-lg font-bold text-white">
                {stats.avg !== null ? `${stats.avg}` : '—'}
                <span className="text-[10px] text-gray-400 ml-1">{activeMetric.unit}</span>
              </div>
            </div>
            <div className="p-3 rounded-xl border border-gray-800 bg-slate-900/70">
              <div className="text-[10px] text-gray-400">MIN / MAX</div>
              <div className="text-base font-bold text-white">
                {stats.min !== null ? `${stats.min} / ${stats.max}` : '—'}
              </div>
            </div>
            <div className="p-3 rounded-xl border border-gray-800 bg-slate-900/70">
              <div className="text-[10px] text-gray-400">LATEST</div>
              <div className="text-lg font-bold text-white">
                {stats.latest !== null ? `${stats.latest}` : '—'}
              </div>
            </div>
            <div className="p-3 rounded-xl border border-gray-800 bg-slate-900/70">
              <div className="text-[10px] text-gray-400">TREND ({days}D)</div>
              <div
                className={`text-sm font-bold uppercase ${
                  stats.trend === 'improving'
                    ? 'text-emerald-400'
                    : stats.trend === 'worsening'
                      ? 'text-rose-400'
                      : 'text-gray-300'
                }`}
              >
                {stats.trend.replace('_', ' ')}
              </div>
            </div>
          </div>

          {/* Responsive SVG Trend Chart */}
          <div className="p-3.5 rounded-xl border border-gray-800 bg-[#07101c]">
            <div className="flex items-center justify-between text-[10px] font-mono text-gray-400 mb-2">
              <span>{activeMetric.label} ({activeMetric.unit}) — {chartPoints.length} logged day(s)</span>
              <span>{chartPoints[0]?.dateIso || ''} {chartPoints.length > 1 ? `→ ${chartPoints[chartPoints.length - 1].dateIso}` : ''}</span>
            </div>
            {chartPoints.length === 0 ? (
              <div className="py-12 text-center text-xs text-gray-400">
                No {activeMetric.label} snapshots yet. Click <span className="text-indigo-300 font-semibold">Record Now</span> or generate an Environmental Report Card to start tracking.
              </div>
            ) : (
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-44 overflow-visible">
                <line x1={padX} y1={padY} x2={svgW - padX} y2={padY} stroke="#1f2937" strokeDasharray="4 4" />
                <line x1={padX} y1={svgH / 2} x2={svgW - padX} y2={svgH / 2} stroke="#1f2937" strokeDasharray="4 4" />
                <line x1={padX} y1={svgH - padY} x2={svgW - padX} y2={svgH - padY} stroke="#374151" />
                <text x={4} y={padY + 4} fill="#9ca3af" fontSize="10" fontFamily="monospace">{maxVal.toFixed(metric === 'aod' || metric === 'radiationUSvHr' ? 2 : 0)}</text>
                <text x={4} y={svgH - padY + 4} fill="#9ca3af" fontSize="10" fontFamily="monospace">{minVal.toFixed(metric === 'aod' || metric === 'radiationUSvHr' ? 2 : 0)}</text>
                {chartPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke={activeMetric.color}
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={polyline}
                  />
                )}
                {chartPoints.map((p, idx) => {
                  const x =
                    chartPoints.length === 1
                      ? svgW / 2
                      : padX + (idx / (chartPoints.length - 1)) * (svgW - padX * 2);
                  const y = svgH - padY - ((p.val - minVal) / span) * (svgH - padY * 2);
                  return (
                    <circle key={p.dateIso} cx={x} cy={y} r="4" fill={activeMetric.color} stroke="#060b14" strokeWidth="1.5">
                      <title>{`${p.dateIso}: ${p.val} ${activeMetric.unit}`}</title>
                    </circle>
                  );
                })}
              </svg>
            )}
          </div>

          {/* Daily Log Table */}
          <div className="rounded-xl border border-gray-800 overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px]">
              <thead className="bg-slate-900 text-gray-400 border-b border-gray-800">
                <tr>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Location</th>
                  <th className="px-3 py-2">Grade</th>
                  <th className="px-3 py-2">AQI</th>
                  <th className="px-3 py-2">PM2.5</th>
                  <th className="px-3 py-2">UV</th>
                  <th className="px-3 py-2">Rad (µSv/h)</th>
                  <th className="px-3 py-2">Pollen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/70">
                {snapshots.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-3 py-6 text-center text-gray-500">
                      <Download className="w-4 h-4 mx-auto mb-1 opacity-40" />
                      Daily snapshots appear here automatically as you check Report Cards, Air Quality, and Solar/SRM telemetry.
                    </td>
                  </tr>
                ) : (
                  [...snapshots].reverse().map((s) => (
                    <tr key={s.dateIso} className="hover:bg-slate-900/50">
                      <td className="px-3 py-2 text-cyan-300">{s.dateIso}</td>
                      <td className="px-3 py-2 text-gray-200 max-w-[160px] truncate">{s.locationLabel}</td>
                      <td className="px-3 py-2 text-white font-bold">{s.overallGrade ?? '—'}</td>
                      <td className="px-3 py-2">{s.aqi ?? '—'}</td>
                      <td className="px-3 py-2">{s.pm25 !== null ? s.pm25.toFixed(1) : '—'}</td>
                      <td className="px-3 py-2">{s.uvIndex !== null ? s.uvIndex.toFixed(1) : '—'}</td>
                      <td className="px-3 py-2">{s.radiationUSvHr !== null ? s.radiationUSvHr.toFixed(3) : '—'}</td>
                      <td className="px-3 py-2">{s.pollenPeak ?? '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExposureHistoryModal;
