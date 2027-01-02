"use client";

import React, { useEffect, useState } from 'react';
import { X, FileCheck2, Printer, Link2, Check, RefreshCw, AlertTriangle, ShieldCheck, ArrowLeftRight, Trophy } from 'lucide-react';
import { GeocodingSearch, GeocodingResult } from './GeocodingSearch';
import { fetchAirQualityTelemetry } from '../lib/intelligence/airQualityEngine';
import { fetchTapWaterIntelligence } from '../lib/intelligence/tapWaterEngine';
import { fetchGlobalSoilIntelligence } from '../lib/intelligence/soilContaminationEngine';
import { fetchLiveSafecastRadiation } from '../lib/intelligence/environmentalTelemetryEngine';
import { fetchSolarRadiationTelemetry } from '../lib/intelligence/solarRadiationEngine';
import { fetchNearbyWeatherModification } from '../lib/intelligence/weatherModificationEngine';
import {
  compareEnvironmentalReportCards,
  computeEnvironmentalReportCard,
  EnvironmentalReportCard,
  ReportCardComparison,
} from '../lib/intelligence/environmentalReportCardEngine';
import { recordExposureSnapshot } from '../lib/intelligence/exposureHistoryEngine';

interface EnvironmentalReportCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialLat?: number | null;
  initialLon?: number | null;
  initialLabel?: string;
  initialCompare?: boolean;
  initialLat2?: number | null;
  initialLon2?: number | null;
  initialLabel2?: string;
}

function gradeBadgeCls(grade: string): string {
  if (grade.startsWith('A')) return 'border-emerald-400/70 bg-emerald-950/60 text-emerald-300';
  if (grade.startsWith('B')) return 'border-cyan-400/70 bg-cyan-950/60 text-cyan-200';
  if (grade.startsWith('C')) return 'border-amber-400/70 bg-amber-950/60 text-amber-200';
  if (grade === 'N/A') return 'border-gray-600 bg-slate-900 text-gray-300';
  return 'border-rose-500/70 bg-rose-950/60 text-rose-200';
}

function pillarBarCls(status: string): string {
  if (status === 'good') return 'bg-emerald-400';
  if (status === 'moderate') return 'bg-amber-400';
  if (status === 'poor') return 'bg-rose-500';
  return 'bg-gray-600';
}

async function fetchLocationReportCard(
  lat: number,
  lon: number,
  label: string,
  hostOrigin: string,
  autoRecordSnapshot = false
): Promise<EnvironmentalReportCard> {
  const isUsApprox = lat >= 18 && lat <= 72 && lon >= -170 && lon <= -64;
  const [aq, water, soil, rad, solar, wxMod, nwsRes, eqRes, swpcRes] = await Promise.all([
    fetchAirQualityTelemetry(lat, lon, label, true).catch(() => null),
    fetchTapWaterIntelligence(lat, lon, { radiusKm: 40 }).catch(() => null),
    fetchGlobalSoilIntelligence(lat, lon, false).catch(() => null),
    fetchLiveSafecastRadiation(lat, lon, 250, false).catch(() => null),
    fetchSolarRadiationTelemetry(lat, lon, label, false).catch(() => null),
    fetchNearbyWeatherModification(lat, lon, 160).catch(() => null),
    isUsApprox
      ? fetch(`https://api.weather.gov/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}`, {
          headers: { Accept: 'application/geo+json' },
          signal: AbortSignal.timeout(7000),
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      : Promise.resolve(null),
    fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson', {
      signal: AbortSignal.timeout(7000),
    })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json', {
      signal: AbortSignal.timeout(6000),
    })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);

  const nwsAlertCount = Array.isArray(nwsRes?.features) ? nwsRes.features.length : 0;
  let nearbyQuakeCount = 0;
  if (Array.isArray(eqRes?.features)) {
    for (const f of eqRes.features) {
      const c = f?.geometry?.coordinates || [];
      if (c.length < 2) continue;
      if (Math.abs(Number(c[1]) - lat) <= 3.5 && Math.abs(Number(c[0]) - lon) <= 3.5) {
        nearbyQuakeCount++;
      }
    }
  }
  let spaceWeatherKp: number | null = null;
  if (Array.isArray(swpcRes) && swpcRes.length > 1) {
    const last = swpcRes[swpcRes.length - 1];
    const kp = Number(Array.isArray(last) ? last[1] : last?.Kp);
    if (Number.isFinite(kp)) spaceWeatherKp = kp;
  }

  const card = computeEnvironmentalReportCard({
    locationLabel: label,
    lat,
    lon,
    airQuality: aq,
    tapWater: water,
    soilIntel: soil,
    radiation: rad,
    solar,
    weatherMod: wxMod,
    nwsAlertCount,
    nearbyQuakeCount,
    spaceWeatherKp,
    hostOrigin,
  });

  if (autoRecordSnapshot && card.coverageCount > 0) {
    recordExposureSnapshot({
      dateIso: new Date().toISOString().slice(0, 10),
      locationLabel: card.locationLabel,
      lat,
      lon,
      overallScore: card.overallScore,
      overallGrade: card.overallGrade,
      aqi: aq?.current?.usAqi ?? null,
      pm25: aq?.current?.pm25 ?? null,
      uvIndex: solar?.current?.uvIndex ?? null,
      aod: solar?.current?.aerosolOpticalDepth ?? null,
      radiationUSvHr: rad?.maxUSvHr ?? null,
      waterScore: water?.assessment?.score ?? null,
      source: 'report_card',
    }).catch(() => {});
  }

  return card;
}

export const EnvironmentalReportCardModal: React.FC<EnvironmentalReportCardModalProps> = ({
  isOpen,
  onClose,
  initialLat,
  initialLon,
  initialLabel,
  initialCompare = false,
  initialLat2,
  initialLon2,
  initialLabel2,
}) => {
  const [compareMode, setCompareMode] = useState<boolean>(Boolean(initialCompare));
  const [target, setTarget] = useState<{ lat: number; lon: number; label: string }>({
    lat: typeof initialLat === 'number' && Number.isFinite(initialLat) ? initialLat : 40.7608,
    lon: typeof initialLon === 'number' && Number.isFinite(initialLon) ? initialLon : -111.891,
    label: initialLabel || 'Salt Lake City, UT',
  });
  const [targetB, setTargetB] = useState<{ lat: number; lon: number; label: string }>({
    lat: typeof initialLat2 === 'number' && Number.isFinite(initialLat2) ? initialLat2 : 39.7392,
    lon: typeof initialLon2 === 'number' && Number.isFinite(initialLon2) ? initialLon2 : -104.9903,
    label: initialLabel2 || 'Denver, CO',
  });
  const [report, setReport] = useState<EnvironmentalReportCard | null>(null);
  const [reportB, setReportB] = useState<EnvironmentalReportCard | null>(null);
  const [comparison, setComparison] = useState<ReportCardComparison | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCompareMode(Boolean(initialCompare));
  }, [initialCompare]);

  useEffect(() => {
    if (typeof initialLat === 'number' && Number.isFinite(initialLat) && typeof initialLon === 'number' && Number.isFinite(initialLon)) {
      setTarget({
        lat: initialLat,
        lon: initialLon,
        label: initialLabel || `${initialLat.toFixed(3)}°, ${initialLon.toFixed(3)}°`,
      });
    }
  }, [initialLat, initialLon, initialLabel]);

  useEffect(() => {
    if (typeof initialLat2 === 'number' && Number.isFinite(initialLat2) && typeof initialLon2 === 'number' && Number.isFinite(initialLon2)) {
      setTargetB({
        lat: initialLat2,
        lon: initialLon2,
        label: initialLabel2 || `${initialLat2.toFixed(3)}°, ${initialLon2.toFixed(3)}°`,
      });
    }
  }, [initialLat2, initialLon2, initialLabel2]);

  const generateReports = async () => {
    setLoading(true);
    const hostOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://sentaient.com';
    try {
      if (compareMode) {
        const [cardA, cardB] = await Promise.all([
          fetchLocationReportCard(target.lat, target.lon, target.label, hostOrigin, true),
          fetchLocationReportCard(targetB.lat, targetB.lon, targetB.label, hostOrigin, false),
        ]);
        setReport(cardA);
        setReportB(cardB);
        setComparison(compareEnvironmentalReportCards(cardA, cardB, hostOrigin));
      } else {
        const cardA = await fetchLocationReportCard(target.lat, target.lon, target.label, hostOrigin, true);
        setReport(cardA);
        setComparison(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    generateReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, compareMode, target.lat, target.lon, targetB.lat, targetB.lon]);

  if (!isOpen) return null;

  const handleSelectA = (res: GeocodingResult) => {
    setTarget({ lat: res.lat, lon: res.lon, label: res.name || `${res.lat.toFixed(3)}°, ${res.lon.toFixed(3)}°` });
  };

  const handleSelectB = (res: GeocodingResult) => {
    setTargetB({ lat: res.lat, lon: res.lon, label: res.name || `${res.lat.toFixed(3)}°, ${res.lon.toFixed(3)}°` });
  };

  const handleCopyLink = () => {
    const url = compareMode && comparison ? comparison.compareUrl : report?.shareUrl;
    if (!url) return;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') window.print();
  };

  return (
    <div
      data-testid="environmental-report-card-modal"
      className="fixed inset-0 z-[10055] flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md print:static print:bg-white print:p-0"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-5xl max-h-[93vh] flex flex-col rounded-2xl border border-cyan-500/40 bg-[#050c14] text-gray-100 shadow-2xl overflow-hidden print:max-h-none print:border-none print:shadow-none print:bg-white print:text-black">
        {/* Header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-gradient-to-r from-[#071524] to-[#061320] border-b border-cyan-900/60 print:bg-white print:border-gray-300">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-cyan-950 border border-cyan-500/50 text-cyan-300 print:border-gray-400 print:text-black">
              <FileCheck2 className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white print:text-black">
                SPHINX Environmental Report Card
              </h2>
              <p className="text-[11px] font-mono text-gray-400 print:text-gray-600">
                6 Live Pillars • EPA RadNet + Safecast + SDWIS/UCMR5 • Shareable Link &amp; PDF
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 print:hidden">
            <button
              type="button"
              data-testid="btn-toggle-compare-mode"
              onClick={() => setCompareMode((prev) => !prev)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                compareMode
                  ? 'bg-cyan-700 border-cyan-400 text-white'
                  : 'bg-slate-900 hover:bg-slate-800 border-cyan-700/60 text-cyan-200'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              {compareMode ? 'Comparing 2' : 'Compare 2'}
            </button>
            <button
              type="button"
              onClick={generateReports}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-gray-700 text-cyan-300"
              title="Refresh live data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              disabled={!report}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 border border-cyan-700/60 text-cyan-200 disabled:opacity-40"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : compareMode ? 'Copy Compare Link' : 'Share Link'}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={!report}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-cyan-600 hover:bg-cyan-500 text-white disabled:opacity-40"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Report Card"
              className="p-1.5 rounded-lg hover:bg-white/10 text-gray-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Location Search Bar(s) */}
        <div className="shrink-0 px-5 py-2.5 border-b border-gray-800/80 bg-[#040a12] print:hidden">
          <div className={`grid gap-2 ${compareMode ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
            <div className="space-y-1">
              {compareMode && <div className="text-[10px] font-mono uppercase text-cyan-400">Location A</div>}
              <GeocodingSearch
                onLocationSelected={handleSelectA}
                placeholder={compareMode ? 'Search Location A...' : 'Grade any city, address, or postal code worldwide...'}
              />
              <div className="text-[10px] font-mono text-gray-400 truncate">
                A: {target.label} ({target.lat.toFixed(3)}°, {target.lon.toFixed(3)}°)
              </div>
            </div>
            {compareMode && (
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase text-purple-300">Location B</div>
                <GeocodingSearch
                  onLocationSelected={handleSelectB}
                  placeholder="Search Location B to compare..."
                />
                <div className="text-[10px] font-mono text-gray-400 truncate">
                  B: {targetB.label} ({targetB.lat.toFixed(3)}°, {targetB.lon.toFixed(3)}°)
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {loading && (
            <div className="py-16 text-center text-cyan-300 text-sm animate-pulse">
              {compareMode
                ? 'Aggregating 6 live environmental agencies for both locations in parallel...'
                : 'Aggregating 6 live environmental agencies (Open-Meteo, CAMS, EPA SDWIS/UCMR5, SoilGrids, RadNet/Safecast, NOAA)...'}
            </div>
          )}

          {/* COMPARE TWO LOCATIONS VIEW */}
          {!loading && compareMode && comparison && report && reportB && (
            <>
              <div
                data-testid="report-compare-winner"
                className="p-4 rounded-2xl border border-cyan-500/40 bg-gradient-to-r from-[#081a2a] via-[#121226] to-[#1a0d26] flex flex-wrap items-center justify-between gap-3 print:bg-gray-50 print:border-gray-400"
              >
                <div className="flex items-center gap-2.5">
                  <Trophy className="w-6 h-6 text-amber-400 shrink-0" />
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300 print:text-gray-600">
                      Side-by-Side Comparison Verdict
                    </div>
                    <div className="text-sm sm:text-base font-bold text-white print:text-black">
                      {comparison.winnerSummary}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 font-mono">
                  <div className={`px-3 py-1.5 rounded-xl border text-center ${gradeBadgeCls(report.overallGrade)} print:text-black`}>
                    <div className="text-[9px] opacity-80">LOC A</div>
                    <div className="text-xl font-black">{report.overallGrade}</div>
                    <div className="text-[10px]">{report.overallScore ?? '—'}</div>
                  </div>
                  <span className="text-xs text-gray-400">VS</span>
                  <div className={`px-3 py-1.5 rounded-xl border text-center ${gradeBadgeCls(reportB.overallGrade)} print:text-black`}>
                    <div className="text-[9px] opacity-80">LOC B</div>
                    <div className="text-xl font-black">{reportB.overallGrade}</div>
                    <div className="text-[10px]">{reportB.overallScore ?? '—'}</div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-gray-800 overflow-x-auto print:border-gray-300">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-gray-300 font-mono text-[10px] uppercase border-b border-gray-800 print:bg-gray-100 print:text-black">
                    <tr>
                      <th className="px-3 py-2.5">Pillar (Weight)</th>
                      <th className="px-3 py-2.5">A: {report.locationLabel}</th>
                      <th className="px-3 py-2.5">B: {reportB.locationLabel}</th>
                      <th className="px-3 py-2.5 text-right">Delta (A − B)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/70 print:divide-gray-200">
                    {comparison.pillarDeltas.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-900/40">
                        <td className="px-3 py-2.5 font-semibold text-white print:text-black">
                          {d.label}
                          <span className="ml-1.5 text-[10px] font-mono text-gray-400">({d.weightPct}%)</span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`px-2 py-0.5 rounded border font-mono text-[11px] font-bold ${gradeBadgeCls(d.gradeA)} print:text-black`}>
                            {d.gradeA}{d.scoreA !== null ? ` · ${d.scoreA}` : ''}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`px-2 py-0.5 rounded border font-mono text-[11px] font-bold ${gradeBadgeCls(d.gradeB)} print:text-black`}>
                            {d.gradeB}{d.scoreB !== null ? ` · ${d.scoreB}` : ''}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold">
                          {d.delta === null ? (
                            <span className="text-gray-500">N/A</span>
                          ) : d.delta > 0 ? (
                            <span className="text-emerald-400 print:text-black">+{d.delta} (A)</span>
                          ) : d.delta < 0 ? (
                            <span className="text-purple-300 print:text-black">{d.delta} (B)</span>
                          ) : (
                            <span className="text-gray-300">Tie</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* SINGLE LOCATION VIEW */}
          {!loading && !compareMode && report && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl border border-cyan-500/35 bg-gradient-to-br from-[#081a2a] to-[#050d17] print:bg-gray-50 print:border-gray-300">
                <div className="space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 print:text-gray-600">
                    Environmental Health Assessment
                  </div>
                  <h3 className="text-xl font-bold text-white print:text-black">{report.locationLabel}</h3>
                  <div className="text-xs font-mono text-gray-400 print:text-gray-600">
                    {report.lat.toFixed(4)}°, {report.lon.toFixed(4)}° • Generated {report.generatedAtIso.slice(0, 19).replace('T', ' ')} UTC • {report.coverageCount}/{report.totalPillars} live pillars scored
                  </div>
                </div>
                <div className={`flex items-center gap-3 px-4 py-3 rounded-2xl border-2 ${gradeBadgeCls(report.overallGrade)} print:border-gray-600 print:text-black`}>
                  <div data-testid="report-card-overall-grade" className="text-4xl font-black leading-none font-mono">
                    {report.overallGrade}
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-bold font-mono">
                      {report.overallScore !== null ? `${report.overallScore} / 100` : 'N/A'}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider opacity-85">{report.overallStatus}</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {report.pillars.map((p) => (
                  <div
                    key={p.id}
                    data-testid={`report-pillar-${p.id}`}
                    className="p-3.5 rounded-xl border border-gray-800 bg-[#081320] space-y-2 print:bg-white print:border-gray-300"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-white print:text-black">{p.label}</div>
                        <div className="text-[10px] font-mono text-gray-400 print:text-gray-600">
                          Weight {p.weightPct}% • {p.sourceLabel}
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-lg border font-mono text-xs font-bold shrink-0 ${gradeBadgeCls(p.grade)} print:text-black`}>
                        {p.grade}{p.score !== null ? ` · ${p.score}` : ''}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden print:bg-gray-200">
                      <div style={{ width: `${p.score ?? 0}%` }} className={`h-full rounded-full ${pillarBarCls(p.status)}`} />
                    </div>
                    <div className="text-xs font-semibold text-gray-100 print:text-black">{p.headline}</div>
                    <div className="text-[11px] text-gray-400 print:text-gray-700">{p.details}</div>
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-xl border border-gray-800 bg-slate-950/70 space-y-1.5 print:bg-gray-50 print:border-gray-300">
                <div className="text-xs font-bold text-white flex items-center gap-1.5 print:text-black">
                  {report.overallScore !== null && report.overallScore < 75 ? (
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  )}
                  Key Takeaways &amp; Recommended Actions
                </div>
                <ul className="list-disc pl-5 text-xs text-gray-300 space-y-1 print:text-gray-800">
                  {report.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default EnvironmentalReportCardModal;
