"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { X, AlertTriangle, Flower2, RefreshCw, Search, ShieldAlert, CheckCircle2 } from 'lucide-react';
import {
  fetchLiveFdaRecalls,
  fetchLivePollenForecast,
  FdaRecallsPayload,
  PollenForecastTelemetry,
  PollenLevel,
} from '../lib/intelligence/recallsPollenEngine';

interface RecallsPollenModalProps {
  isOpen: boolean;
  onClose: () => void;
  lat: number;
  lon: number;
  locationLabel?: string;
  initialTab?: 'recalls' | 'pollen';
}

const US_STATES = [
  '', 'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN',
  'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA',
  'WA', 'WV', 'WI', 'WY',
];

function pollenBarClass(level: PollenLevel): string {
  switch (level) {
    case 'very_high': return 'bg-rose-500';
    case 'high': return 'bg-orange-400';
    case 'moderate': return 'bg-amber-400';
    case 'low': return 'bg-emerald-400';
    default: return 'bg-slate-600';
  }
}

function pollenBadgeClass(level: PollenLevel): string {
  switch (level) {
    case 'very_high': return 'border-rose-500/60 bg-rose-950/60 text-rose-200';
    case 'high': return 'border-orange-500/60 bg-orange-950/60 text-orange-200';
    case 'moderate': return 'border-amber-500/60 bg-amber-950/60 text-amber-200';
    case 'low': return 'border-emerald-500/60 bg-emerald-950/60 text-emerald-200';
    default: return 'border-slate-700 bg-slate-900 text-gray-300';
  }
}

function inferStateCodeFromLabel(label?: string): string {
  if (!label) return '';
  const m = label.match(/,\s*([A-Z]{2})\b/);
  if (m && US_STATES.includes(m[1])) return m[1];
  return '';
}

export const RecallsPollenModal: React.FC<RecallsPollenModalProps> = ({
  isOpen,
  onClose,
  lat,
  lon,
  locationLabel,
  initialTab = 'recalls',
}) => {
  const [tab, setTab] = useState<'recalls' | 'pollen'>(initialTab);
  const [stateFilter, setStateFilter] = useState<string>(() => inferStateCodeFromLabel(locationLabel));
  const [classFilter, setClassFilter] = useState<'ALL' | 'Class I' | 'Class II' | 'Class III'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [recallsData, setRecallsData] = useState<FdaRecallsPayload | null>(null);
  const [pollenData, setPollenData] = useState<PollenForecastTelemetry | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const inferred = inferStateCodeFromLabel(locationLabel);
    if (inferred && !stateFilter) setStateFilter(inferred);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, locationLabel]);

  const loadAll = async (forcePollen = false) => {
    setLoading(true);
    try {
      const [rec, pol] = await Promise.all([
        fetchLiveFdaRecalls({ state: stateFilter, limit: 35 }).catch(() => null),
        fetchLivePollenForecast(lat, lon, forcePollen).catch(() => null),
      ]);
      setRecallsData(rec);
      setPollenData(pol);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    loadAll(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, stateFilter, lat, lon]);

  const filteredRecalls = useMemo(() => {
    const list = recallsData?.recalls || [];
    const q = searchQuery.trim().toLowerCase();
    return list.filter((r) => {
      if (classFilter !== 'ALL' && r.classification !== classFilter) return false;
      if (q) {
        const hay = `${r.firm} ${r.productDescription} ${r.reasonForRecall} ${r.hazardTags.join(' ')} ${r.distributionPattern}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [recallsData, classFilter, searchQuery]);

  if (!isOpen) return null;

  return (
    <div
      data-testid="recalls-pollen-modal"
      className="fixed inset-0 z-[10055] flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-rose-500/40 bg-[#070d14] text-gray-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-gradient-to-r from-[#190c12] via-[#0e101c] to-[#0a1914] border-b border-gray-800">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-300">
              {tab === 'recalls' ? <ShieldAlert className="w-5 h-5" /> : <Flower2 className="w-5 h-5 text-emerald-300" />}
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white">
                FDA Food/Drug Recalls &amp; Live Pollen Tracker
              </h2>
              <p className="text-[11px] font-mono text-gray-400">
                U.S. FDA openFDA Enforcement • Copernicus CAMS 3-Day Allergen Forecast
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => loadAll(true)}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-gray-700 text-gray-200"
              title="Refresh live recalls and pollen"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close FDA Recalls and Pollen Modal"
              className="p-1.5 rounded-lg hover:bg-white/10 text-gray-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="shrink-0 flex items-center justify-between flex-wrap gap-2 px-5 py-2.5 border-b border-gray-800 bg-[#050910]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="tab-fda-recalls"
              onClick={() => setTab('recalls')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                tab === 'recalls'
                  ? 'bg-rose-950/70 border-rose-500/60 text-rose-200'
                  : 'bg-slate-900 border-gray-800 text-gray-400 hover:text-white'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              FDA Recalls
              {recallsData && recallsData.classICount > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-rose-600 text-white text-[10px] font-mono">
                  {recallsData.classICount} Class I
                </span>
              )}
            </button>
            <button
              type="button"
              data-testid="tab-live-pollen"
              onClick={() => setTab('pollen')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                tab === 'pollen'
                  ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
                  : 'bg-slate-900 border-gray-800 text-gray-400 hover:text-white'
              }`}
            >
              <Flower2 className="w-3.5 h-3.5" />
              Live Pollen ({pollenData?.overallPeak ?? 0} gr/m³)
            </button>
          </div>
          <span className="text-[10px] font-mono text-gray-400">
            {locationLabel || `${lat.toFixed(3)}°, ${lon.toFixed(3)}°`}
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {tab === 'recalls' && (
            <>
              {/* Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter recalls by state"
                  value={stateFilter}
                  onChange={(e) => setStateFilter(e.target.value)}
                  className="bg-slate-900 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono"
                >
                  <option value="">All U.S. States</option>
                  {US_STATES.filter(Boolean).map((st) => (
                    <option key={st} value={st}>{st} + Nationwide</option>
                  ))}
                </select>
                <div className="flex items-center gap-1">
                  {(['ALL', 'Class I', 'Class II', 'Class III'] as const).map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setClassFilter(cls)}
                      className={`px-2 py-1 rounded text-[11px] font-mono border ${
                        classFilter === cls
                          ? 'bg-rose-600 border-rose-400 text-white'
                          : 'bg-slate-900 border-gray-700 text-gray-300'
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter brand, hazard, pathogen..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-gray-700 text-xs text-white placeholder-gray-500"
                  />
                </div>
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-3 gap-2 text-center font-mono">
                <div className="p-2.5 rounded-xl border border-gray-800 bg-slate-900/70">
                  <div className="text-[10px] text-gray-400">ONGOING RECALLS</div>
                  <div className="text-lg font-bold text-white">{filteredRecalls.length}</div>
                </div>
                <div className="p-2.5 rounded-xl border border-rose-800/50 bg-rose-950/30">
                  <div className="text-[10px] text-rose-300">CLASS I (SEVERE)</div>
                  <div className="text-lg font-bold text-rose-300">
                    {filteredRecalls.filter((r) => r.classification === 'Class I').length}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl border border-amber-800/50 bg-amber-950/30">
                  <div className="text-[10px] text-amber-300">HEAVY METALS</div>
                  <div className="text-lg font-bold text-amber-300">
                    {filteredRecalls.filter((r) => r.hazardTags.includes('Heavy Metals')).length}
                  </div>
                </div>
              </div>

              {loading && !recallsData && (
                <div className="py-10 text-center text-sm text-rose-300 animate-pulse">
                  Querying U.S. FDA openFDA Enforcement database...
                </div>
              )}

              {!loading && (!recallsData?.isLive || filteredRecalls.length === 0) && (
                <div className="p-6 text-center rounded-xl border border-gray-800 bg-slate-900/50 text-xs text-gray-400">
                  {recallsData?.note || 'No matching ongoing FDA recalls found for the current filters.'}
                </div>
              )}

              <div className="space-y-2.5">
                {filteredRecalls.map((r) => (
                  <div
                    key={r.id}
                    className={`p-3.5 rounded-xl border space-y-1.5 ${
                      r.classification === 'Class I'
                        ? 'border-rose-700/60 bg-rose-950/20'
                        : 'border-gray-800 bg-slate-900/60'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-white">{r.firm}</div>
                        <div className="text-[10px] font-mono text-gray-400">
                          {r.recallNumber} • {r.category.toUpperCase()} • Reported {r.reportDate}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {r.isNationwide && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-950 border border-sky-700/60 text-sky-300 text-[9px] font-mono">
                            NATIONWIDE
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                            r.classification === 'Class I'
                              ? 'bg-rose-950 border-rose-500 text-rose-200'
                              : r.classification === 'Class II'
                                ? 'bg-amber-950 border-amber-600 text-amber-200'
                                : 'bg-slate-800 border-gray-600 text-gray-200'
                          }`}
                        >
                          {r.classification}
                        </span>
                      </div>
                    </div>
                    <div className="text-[11px] text-gray-200">{r.productDescription}</div>
                    <div className="text-[11px] text-rose-200/90">
                      <span className="font-semibold">Reason:</span> {r.reasonForRecall}
                    </div>
                    <div className="flex flex-wrap items-center gap-1 pt-0.5">
                      {r.hazardTags.map((tag) => (
                        <span
                          key={tag}
                          className="px-1.5 py-0.5 rounded bg-slate-800 border border-gray-700 text-[9px] font-mono text-cyan-200"
                        >
                          {tag}
                        </span>
                      ))}
                      <span className="text-[9px] font-mono text-gray-500 ml-auto truncate max-w-[260px]">
                        Dist: {r.distributionPattern}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'pollen' && (
            <>
              {loading && !pollenData && (
                <div className="py-10 text-center text-sm text-emerald-300 animate-pulse">
                  Loading live Copernicus CAMS pollen forecast...
                </div>
              )}

              {pollenData && (
                <>
                  <div className="p-4 rounded-xl border border-emerald-700/40 bg-gradient-to-br from-[#071915] to-[#08121c] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[10px] font-mono uppercase text-emerald-400">Overall Airborne Allergen Status</div>
                      <div className="text-lg font-bold text-white mt-0.5">
                        Dominant: {pollenData.dominantSpecies} • Peak {pollenData.overallPeak} grains/m³
                      </div>
                      <div className="text-[11px] text-gray-300">{pollenData.sourceLabel}</div>
                    </div>
                    <span className={`px-3 py-1 rounded-xl border font-mono text-xs font-bold uppercase ${pollenBadgeClass(pollenData.overallLevel)}`}>
                      {pollenData.overallLevel.replace('_', ' ')}
                    </span>
                  </div>

                  {/* 6 Species Gauges */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {pollenData.species.map((s) => {
                      const val = s.peakToday ?? s.current ?? 0;
                      const pct = Math.min(100, Math.round((val / 150) * 100));
                      return (
                        <div key={s.key} className="p-3 rounded-xl border border-gray-800 bg-slate-900/70 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white">{s.label} Pollen</span>
                            <span className={`px-1.5 py-0.5 rounded border text-[9px] font-mono uppercase ${pollenBadgeClass(s.level)}`}>
                              {s.level.replace('_', ' ')}
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                            <div style={{ width: `${Math.max(val > 0 ? 4 : 0, pct)}%` }} className={`h-full rounded-full ${pollenBarClass(s.level)}`} />
                          </div>
                          <div className="flex items-center justify-between text-[10px] font-mono text-gray-300">
                            <span>Now: {s.current !== null ? `${s.current} gr/m³` : '—'}</span>
                            <span>Peak: {s.peakToday !== null ? `${s.peakToday} gr/m³` : '—'}</span>
                          </div>
                          <div className="text-[10px] text-gray-400">{s.advice}</div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 3-Day Peaks */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-gray-400">3-Day Peak Pollen Outlook</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {pollenData.dailyPeaks.map((d) => (
                        <div key={d.dateIso} className="p-3 rounded-xl border border-gray-800 bg-slate-950/70 flex items-center justify-between">
                          <div>
                            <div className="text-xs font-bold text-white">{d.dayLabel}</div>
                            <div className="text-[10px] text-gray-400">Dominant: {d.dominantSpecies}</div>
                          </div>
                          <div className="text-right font-mono">
                            <div className="text-sm font-bold text-white">{d.maxGrainsM3}</div>
                            <div className="text-[9px] text-gray-400">gr/m³</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {!pollenData.isLive && (
                    <div className="p-3 rounded-xl border border-gray-700 bg-slate-900/60 text-xs text-gray-400 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-gray-400 shrink-0" />
                      <span>{pollenData.note || 'No live pollen readings available for this location/season.'}</span>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default RecallsPollenModal;
