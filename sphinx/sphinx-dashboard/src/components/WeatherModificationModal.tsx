"use client";

import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Search,
  Download,
  Link2,
  Check,
  ExternalLink,
  MapPin,
  Bell,
  CloudRain,
  Filter,
  Scale,
  Info,
  ChevronDown,
} from 'lucide-react';
import {
  WeatherModDataset,
  WeatherModDocumentType,
  WeatherModFilters,
  WeatherModFunding,
  WeatherModRecord,
  WeatherModSort,
  WEATHER_MOD_TYPES,
  WEATHER_MOD_FEDERAL_CONTEXT,
  US_STATE_TILE_GRID,
  US_STATE_WEATHER_MOD_LEGISLATION,
  FUNDING_LABELS,
  buildPlainEnglishSummary,
  computeCrossFilteredFacets,
  computeEntityLeaderboards,
  decodeWeatherModUrlParams,
  encodeWeatherModUrlParams,
  exportWeatherModCsv,
  fetchWeatherModificationDataset,
  linkAgentToChemicalInfo,
} from '../lib/intelligence/weatherModificationEngine';
import { filterWeatherModRecords } from '../lib/intelligence/weatherModificationEngine';

interface WeatherModificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  userLat?: number | null;
  userLon?: number | null;
  initialSearch?: string;
  initialState?: string;
  correlatedFlightsCount?: number;
  confirmedFlightsCount?: number;
  correlatedFlightSummary?: string;
  onFocusLocation?: (lat: number, lon: number, record: WeatherModRecord) => void;
  onOpenAlerts?: () => void;
}

const FUNDING_OPTIONS: WeatherModFunding[] = [
  'fully_taxpayer',
  'partially_taxpayer',
  'private',
  'unclear',
];

const DOCUMENT_OPTIONS: WeatherModDocumentType[] = [
  'Initial or interim report',
  'Final report',
  'Map',
  'Attachment',
];

const TYPE_DOT_COLORS: Record<string, string> = {
  'Snowpack Augmentation': 'bg-sky-400',
  'Rain Augmentation': 'bg-cyan-400',
  'Ground Generator': 'bg-amber-400',
  'Hail Mitigation': 'bg-rose-400',
  'Fog Dissipation': 'bg-slate-300',
  'Cloud Brightening / Sun Dimming': 'bg-yellow-300',
  'Lightning Prevention': 'bg-violet-400',
  Research: 'bg-emerald-400',
  Other: 'bg-gray-400',
};

const LEGISLATION_BADGE: Record<string, { label: string; cls: string }> = {
  ban_enacted: { label: 'State Ban Enacted', cls: 'bg-rose-950 text-rose-300 border-rose-700/70' },
  srm_ban_carveout: { label: 'SRM Ban (Seeding Carveout)', cls: 'bg-amber-950 text-amber-300 border-amber-700/70' },
  bills_active: { label: 'Active Bills Proposed', cls: 'bg-orange-950 text-orange-300 border-orange-700/70' },
  bills_failed: { label: 'Bills Proposed / Failed', cls: 'bg-slate-900 text-slate-300 border-slate-700' },
  active_programs: { label: 'Permitted / Active Programs', cls: 'bg-cyan-950 text-cyan-300 border-cyan-700/70' },
  no_recent_bills: { label: 'No NOAA Filings on Record', cls: 'bg-gray-900 text-gray-300 border-gray-700' },
};

function formatDateRange(rec: WeatherModRecord): string {
  if (rec.startDateIso && rec.endDateIso && rec.startDateIso !== rec.endDateIso) {
    return `${rec.startDateIso} → ${rec.endDateIso}`;
  }
  return rec.startDateIso || rec.rawDateRange || 'Date unspecified';
}

export const WeatherModificationModal: React.FC<WeatherModificationModalProps> = ({
  isOpen,
  onClose,
  userLat,
  userLon,
  initialSearch = '',
  initialState = '',
  correlatedFlightsCount = 0,
  confirmedFlightsCount = 0,
  correlatedFlightSummary = '',
  onFocusLocation,
  onOpenAlerts,
}) => {
  const [dataset, setDataset] = useState<WeatherModDataset | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [visibleCount, setVisibleCount] = useState(50);
  const [selectedRecord, setSelectedRecord] = useState<WeatherModRecord | null>(null);
  const [selectedLegState, setSelectedLegState] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const [filters, setFilters] = useState<WeatherModFilters>({
    q: initialSearch,
    states: initialState ? [initialState.toUpperCase()] : [],
    yearFrom: null,
    yearTo: null,
    clients: [],
    contractors: [],
    funding: [],
    types: [],
    agents: [],
    apparatus: [],
    documentTypes: [],
    includeAttachments: false,
    activeOnly: false,
    sort: 'newest',
  });

  // Hydrate from URL params or props when modal opens
  useEffect(() => {
    if (!isOpen) return;
    if (typeof window !== 'undefined' && window.location.search.includes('wm_')) {
      const fromUrl = decodeWeatherModUrlParams(window.location.search);
      setFilters((prev) => ({
        ...prev,
        ...fromUrl,
        q: initialSearch || fromUrl.q || '',
        states: initialState ? [initialState.toUpperCase()] : fromUrl.states || [],
      }));
    } else if (initialSearch || initialState) {
      setFilters((prev) => ({
        ...prev,
        q: initialSearch || prev.q || '',
        states: initialState ? [initialState.toUpperCase()] : prev.states || [],
      }));
    }
  }, [isOpen, initialSearch, initialState]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchWeatherModificationDataset()
      .then((d) => {
        if (!cancelled) setDataset(d);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Failed to load NOAA dataset.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const effectiveFilters = useMemo<WeatherModFilters>(
    () => ({
      ...filters,
      nearLat: typeof userLat === 'number' && Number.isFinite(userLat) ? userLat : null,
      nearLon: typeof userLon === 'number' && Number.isFinite(userLon) ? userLon : null,
    }),
    [filters, userLat, userLon]
  );

  const filteredRecords = useMemo(() => {
    if (!dataset) return [];
    return filterWeatherModRecords(dataset.records, effectiveFilters);
  }, [dataset, effectiveFilters]);

  const facets = useMemo(() => {
    if (!dataset) return null;
    return computeCrossFilteredFacets(dataset.records, effectiveFilters);
  }, [dataset, effectiveFilters]);

  const leaderboards = useMemo(() => computeEntityLeaderboards(filteredRecords), [filteredRecords]);

  const yearRange = useMemo(() => {
    const min = dataset?.stats?.minYear || 1999;
    const max = dataset?.stats?.maxYear || 2026;
    const out: number[] = [];
    for (let y = min; y <= max; y++) out.push(y);
    return out;
  }, [dataset]);

  const maxYearCount = useMemo(() => {
    if (!facets) return 1;
    return Math.max(1, ...Object.values(facets.yearCounts));
  }, [facets]);

  const maxStateCount = useMemo(() => {
    if (!facets) return 1;
    return Math.max(1, ...Object.values(facets.stateCounts));
  }, [facets]);

  const clientOptions = useMemo(() => {
    if (!dataset) return [];
    const counts: Record<string, number> = {};
    for (const r of dataset.records) counts[r.client] = (counts[r.client] || 0) + 1;
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [dataset]);

  const contractorOptions = useMemo(() => {
    if (!dataset) return [];
    const counts: Record<string, number> = {};
    for (const r of dataset.records) {
      counts[r.contractor] = (counts[r.contractor] || 0) + 1;
      if (r.parentEntity && r.parentEntity !== r.contractor) {
        counts[r.parentEntity] = (counts[r.parentEntity] || 0) + 1;
      }
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [dataset]);

  const agentOptions = useMemo(() => {
    if (!dataset) return [];
    const counts: Record<string, number> = {};
    for (const r of dataset.records) {
      for (const a of r.agents) counts[a] = (counts[a] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [dataset]);

  const apparatusOptions = useMemo(() => {
    if (!dataset) return [];
    const counts: Record<string, number> = {};
    for (const r of dataset.records) {
      for (const ap of r.apparatus) counts[ap] = (counts[ap] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [dataset]);

  const toggleMulti = <K extends 'states' | 'clients' | 'contractors' | 'types' | 'agents' | 'apparatus'>(
    key: K,
    value: string
  ) => {
    setVisibleCount(50);
    setFilters((prev) => {
      const list: string[] = (prev[key] as string[] | undefined) || [];
      const exists = list.includes(value);
      return { ...prev, [key]: exists ? list.filter((x) => x !== value) : [...list, value] };
    });
  };

  const toggleFunding = (value: WeatherModFunding) => {
    setVisibleCount(50);
    setFilters((prev) => {
      const list = prev.funding || [];
      return { ...prev, funding: list.includes(value) ? list.filter((x) => x !== value) : [...list, value] };
    });
  };

  const toggleDoc = (value: WeatherModDocumentType) => {
    setVisibleCount(50);
    setFilters((prev) => {
      const list = prev.documentTypes || [];
      return { ...prev, documentTypes: list.includes(value) ? list.filter((x) => x !== value) : [...list, value] };
    });
  };

  const clearFilters = () => {
    setVisibleCount(50);
    setFilters({
      q: '',
      states: [],
      yearFrom: null,
      yearTo: null,
      clients: [],
      contractors: [],
      funding: [],
      types: [],
      agents: [],
      apparatus: [],
      documentTypes: [],
      includeAttachments: false,
      activeOnly: false,
      sort: 'newest',
    });
    setOpenMenu(null);
  };

  const activeChips: Array<{ label: string; onRemove: () => void }> = [];
  if (filters.q) activeChips.push({ label: `"${filters.q}"`, onRemove: () => setFilters((p) => ({ ...p, q: '' })) });
  if (filters.activeOnly) activeChips.push({ label: 'Active Now Only', onRemove: () => setFilters((p) => ({ ...p, activeOnly: false })) });
  if (filters.yearFrom || filters.yearTo) {
    activeChips.push({
      label: `Years ${filters.yearFrom || 'Any'}–${filters.yearTo || 'Any'}`,
      onRemove: () => setFilters((p) => ({ ...p, yearFrom: null, yearTo: null })),
    });
  }
  for (const s of filters.states || []) activeChips.push({ label: `State: ${s}`, onRemove: () => toggleMulti('states', s) });
  for (const c of filters.clients || []) activeChips.push({ label: `Client: ${c}`, onRemove: () => toggleMulti('clients', c) });
  for (const c of filters.contractors || []) activeChips.push({ label: `Contractor: ${c}`, onRemove: () => toggleMulti('contractors', c) });
  for (const f of filters.funding || []) activeChips.push({ label: FUNDING_LABELS[f], onRemove: () => toggleFunding(f) });
  for (const t of filters.types || []) activeChips.push({ label: t, onRemove: () => toggleMulti('types', t) });
  for (const a of filters.agents || []) activeChips.push({ label: `Agent: ${a}`, onRemove: () => toggleMulti('agents', a) });
  for (const ap of filters.apparatus || []) activeChips.push({ label: `Method: ${ap}`, onRemove: () => toggleMulti('apparatus', ap) });
  for (const d of filters.documentTypes || []) activeChips.push({ label: d, onRemove: () => toggleDoc(d) });

  const handleCopyLink = () => {
    const qs = encodeWeatherModUrlParams(filters);
    const base = `${window.location.origin}${window.location.pathname}`;
    const url = `${base}?wm_open=1${qs ? `&${qs}` : ''}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleExportCsv = () => {
    const csv = exportWeatherModCsv(filteredRecords);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'noaa-weather-modification-reports.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  const legInfo = selectedLegState ? US_STATE_WEATHER_MOD_LEGISLATION[selectedLegState] : null;
  const activeCountInFiltered = filteredRecords.filter((r) => r.isActiveNow).length;

  return (
    <div
      data-testid="weather-mod-modal"
      className="fixed inset-0 z-[10050] flex items-center justify-center bg-black/80 backdrop-blur-md p-2 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-6xl max-h-[94vh] flex flex-col rounded-2xl border border-cyan-500/40 bg-[#050c14] text-gray-100 shadow-[0_0_50px_rgba(6,182,212,0.2)] overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-gradient-to-r from-[#071524] via-[#081a2c] to-[#061320] border-b border-cyan-900/60">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-cyan-950/80 border border-cyan-500/50 text-cyan-300 shrink-0">
              <CloudRain className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold tracking-wide text-white">
                  NOAA Weather Modification & Cloud Seeding Registry
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-700/60">
                  15 U.S.C. § 330
                </span>
                {dataset && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/90 text-emerald-300 border border-emerald-700/60">
                    {dataset.stats.activeNowCount} ACTIVE TODAY
                  </span>
                )}
              </div>
              <p className="text-[11px] text-gray-400 truncate">
                {dataset
                  ? `${dataset.stats.reportsOnlyCount.toLocaleString()} public filings (${dataset.stats.totalRecords.toLocaleString()} incl. maps/attachments) • ${dataset.stats.form174Matches.toLocaleString()} Form 17-4 enriched • ${dataset.stats.minYear}–${dataset.stats.maxYear}`
                  : 'Loading official NOAA Central Library archive & structured Form 17-4 dataset...'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {onOpenAlerts && (
              <button
                type="button"
                onClick={onOpenAlerts}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-950/70 hover:bg-amber-900/70 text-amber-300 border border-amber-700/60 transition-colors"
              >
                <Bell className="w-3.5 h-3.5" />
                Alerts
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyLink}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 text-cyan-200 border border-cyan-800/60 transition-colors"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5" />}
              {copiedLink ? 'Link copied' : 'Copy view'}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!filteredRecords.length}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-cyan-950/80 hover:bg-cyan-900/80 text-cyan-200 border border-cyan-700/60 disabled:opacity-40 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Weather Modification Registry"
              className="p-1.5 rounded-lg hover:bg-white/10 text-gray-300 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {loading && (
            <div className="py-16 text-center text-cyan-300 text-sm animate-pulse">
              Loading 1,298 official NOAA weather modification filings & Form 17-4 chemical data...
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl border border-rose-700/60 bg-rose-950/40 text-rose-200 text-sm">
              {error}
            </div>
          )}

          {dataset && !loading && (
            <>
              {/* Live Flight & Radar Correlation Banner */}
              <div
                data-testid="wm-flight-correlation-banner"
                className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border text-[11px] ${
                  confirmedFlightsCount > 0
                    ? 'bg-emerald-950/40 border-emerald-500/60 text-emerald-200'
                    : correlatedFlightsCount > 0
                      ? 'bg-amber-950/35 border-amber-500/50 text-amber-200'
                      : 'bg-slate-950/70 border-gray-800 text-gray-300'
                }`}
              >
                <span>
                  <strong className="uppercase tracking-wide mr-1.5">Live ADS-B Flight Correlation:</strong>
                  {confirmedFlightsCount > 0
                    ? `${confirmedFlightsCount} FAA-matched cloud-seeding operator aircraft active inside a NOAA target zone${correlatedFlightSummary ? ` (${correlatedFlightSummary})` : ''}.`
                    : correlatedFlightsCount > 0
                      ? `${correlatedFlightsCount} candidate flight(s) matching seeding fleet or zone-orbit criteria${correlatedFlightSummary ? ` (${correlatedFlightSummary})` : ''}.`
                      : 'Monitoring live ADS-B traffic against FAA cloud-seeding fleets (WMI, NAWC/Rainmaker, DRI, WWC, RHS, TX associations) & active NOAA target zones.'}
                </span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-black/40 border border-white/10">
                  {confirmedFlightsCount > 0 ? 'LIVE MATCH' : correlatedFlightsCount > 0 ? 'TRACKING' : 'SCANNING'}
                </span>
              </div>

              {/* 3-Step Onboarding Strip */}
              {showOnboarding && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-cyan-950/25 border border-cyan-900/60 text-[11px] text-gray-300">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span><strong className="text-cyan-300">1. Filter or search</strong> — including seeding agents like <em>silver iodide</em>.</span>
                    <span><strong className="text-cyan-300">2. Tap map tiles or year bars</strong> — all charts cross-filter live.</span>
                    <span><strong className="text-cyan-300">3. Focus on Map or open NOAA PDF</strong> — zero-report states show legislation.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowOnboarding(false)}
                    className="text-gray-400 hover:text-white text-[10px] underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Search & Filter Bar */}
              <div className="sticky top-0 z-20 -mx-4 px-4 py-2.5 bg-[#050c14]/95 backdrop-blur border-b border-gray-800/80 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      data-testid="wm-search-input"
                      type="text"
                      value={filters.q || ''}
                      onChange={(e) => {
                        setVisibleCount(50);
                        setFilters((p) => ({ ...p, q: e.target.value }));
                      }}
                      placeholder="Search place, basin, operator, NOAA #, or seeding agent (e.g. silver iodide)"
                      className="w-full pl-8 pr-8 py-1.5 rounded-lg bg-slate-950 border border-gray-700 focus:border-cyan-500 outline-none text-xs text-white placeholder:text-gray-500"
                    />
                    {filters.q && (
                      <button
                        type="button"
                        onClick={() => setFilters((p) => ({ ...p, q: '' }))}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Quick filter buttons */}
                  {[
                    { key: 'state', label: `State${filters.states?.length ? ` (${filters.states.length})` : ''}` },
                    { key: 'year', label: filters.yearFrom || filters.yearTo ? `${filters.yearFrom || 'Any'}–${filters.yearTo || 'Any'}` : 'Year' },
                    { key: 'agent', label: `Agent${filters.agents?.length ? ` (${filters.agents.length})` : ''}` },
                    { key: 'type', label: `Type${filters.types?.length ? ` (${filters.types.length})` : ''}` },
                    { key: 'contractor', label: `Contractor${filters.contractors?.length ? ` (${filters.contractors.length})` : ''}` },
                    { key: 'client', label: `Client${filters.clients?.length ? ` (${filters.clients.length})` : ''}` },
                    { key: 'funding', label: `Funding${filters.funding?.length ? ` (${filters.funding.length})` : ''}` },
                    { key: 'doc', label: `Document${filters.documentTypes?.length ? ` (${filters.documentTypes.length})` : ''}` },
                  ].map((btn) => (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => setOpenMenu((m) => (m === btn.key ? null : btn.key))}
                      className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                        openMenu === btn.key
                          ? 'bg-cyan-950 border-cyan-500 text-cyan-200'
                          : 'bg-slate-900/90 border-gray-700 hover:border-cyan-700 text-gray-200'
                      }`}
                    >
                      {btn.label}
                      <ChevronDown className="w-3 h-3 opacity-70" />
                    </button>
                  ))}

                  <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] border border-emerald-800/60 bg-emerald-950/30 text-emerald-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(filters.activeOnly)}
                      onChange={(e) => {
                        setVisibleCount(50);
                        setFilters((p) => ({ ...p, activeOnly: e.target.checked }));
                      }}
                      className="accent-emerald-500"
                    />
                    Active Only
                  </label>

                  <label className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] border border-gray-800 bg-slate-950/60 text-gray-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(filters.includeAttachments)}
                      onChange={(e) => {
                        setVisibleCount(50);
                        setFilters((p) => ({ ...p, includeAttachments: e.target.checked }));
                      }}
                      className="accent-cyan-500"
                    />
                    Maps & attachments
                  </label>
                </div>

                {/* Dropdown filter drawer */}
                {openMenu && (
                  <div className="p-3 rounded-xl border border-cyan-800/70 bg-[#07131f] text-xs max-h-56 overflow-y-auto">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-cyan-300 uppercase tracking-wider text-[10px]">
                        <Filter className="w-3 h-3 inline mr-1" />
                        Filter by {openMenu}
                      </span>
                      <button type="button" onClick={() => setOpenMenu(null)} className="text-gray-400 hover:text-white text-[11px]">
                        Done
                      </button>
                    </div>

                    {openMenu === 'state' && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1.5">
                        {US_STATE_TILE_GRID.filter((t) => (facets?.stateCounts[t.code] || 0) > 0 || filters.states?.includes(t.code))
                          .sort((a, b) => (facets?.stateCounts[b.code] || 0) - (facets?.stateCounts[a.code] || 0))
                          .map((t) => (
                            <label key={t.code} className="flex items-center gap-1.5 cursor-pointer hover:text-white">
                              <input
                                type="checkbox"
                                checked={Boolean(filters.states?.includes(t.code))}
                                onChange={() => toggleMulti('states', t.code)}
                                className="accent-cyan-500"
                              />
                              <span className="truncate">{t.code} ({facets?.stateCounts[t.code] || 0})</span>
                            </label>
                          ))}
                      </div>
                    )}

                    {openMenu === 'year' && (
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-2">
                          <span className="text-gray-400">From:</span>
                          <select
                            value={filters.yearFrom || ''}
                            onChange={(e) => setFilters((p) => ({ ...p, yearFrom: e.target.value ? Number(e.target.value) : null }))}
                            className="bg-slate-950 border border-gray-700 rounded px-2 py-1 text-white"
                          >
                            <option value="">Any</option>
                            {yearRange.map((y) => <option key={y} value={y}>{y}</option>)}
                          </select>
                        </label>
                        <label className="flex items-center gap-2">
                          <span className="text-gray-400">To:</span>
                          <select
                            value={filters.yearTo || ''}
                            onChange={(e) => setFilters((p) => ({ ...p, yearTo: e.target.value ? Number(e.target.value) : null }))}
                            className="bg-slate-950 border border-gray-700 rounded px-2 py-1 text-white"
                          >
                            <option value="">Any</option>
                            {yearRange.map((y) => <option key={y} value={y}>{y}</option>)}
                          </select>
                        </label>
                      </div>
                    )}

                    {openMenu === 'agent' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5">
                        {agentOptions.map(([name, total]) => (
                          <label key={name} className="flex items-center gap-1.5 cursor-pointer hover:text-white">
                            <input
                              type="checkbox"
                              checked={Boolean(filters.agents?.includes(name))}
                              onChange={() => toggleMulti('agents', name)}
                              className="accent-cyan-500"
                            />
                            <span className="truncate">{name} ({total})</span>
                          </label>
                        ))}
                        {apparatusOptions.length > 0 && (
                          <div className="col-span-full mt-2 pt-2 border-t border-gray-800 flex flex-wrap gap-2">
                            <span className="text-[10px] text-gray-400 uppercase mr-1">Apparatus:</span>
                            {apparatusOptions.map(([name, total]) => (
                              <label key={name} className="flex items-center gap-1 cursor-pointer text-[11px]">
                                <input
                                  type="checkbox"
                                  checked={Boolean(filters.apparatus?.includes(name))}
                                  onChange={() => toggleMulti('apparatus', name)}
                                  className="accent-amber-500"
                                />
                                {name} ({total})
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {openMenu === 'type' && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                        {WEATHER_MOD_TYPES.map((t) => (
                          <label key={t} className="flex items-center gap-1.5 cursor-pointer hover:text-white">
                            <input
                              type="checkbox"
                              checked={Boolean(filters.types?.includes(t))}
                              onChange={() => toggleMulti('types', t)}
                              className="accent-cyan-500"
                            />
                            <span className={`w-2 h-2 rounded-full ${TYPE_DOT_COLORS[t] || 'bg-gray-400'}`} />
                            <span className="truncate">{t} ({facets?.typeCounts[t] || 0})</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {openMenu === 'contractor' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5">
                        {contractorOptions.slice(0, 60).map(([name, total]) => (
                          <label key={name} className="flex items-center gap-1.5 cursor-pointer hover:text-white">
                            <input
                              type="checkbox"
                              checked={Boolean(filters.contractors?.includes(name))}
                              onChange={() => toggleMulti('contractors', name)}
                              className="accent-cyan-500"
                            />
                            <span className="truncate">{name} ({total})</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {openMenu === 'client' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5">
                        {clientOptions.slice(0, 60).map(([name, total]) => (
                          <label key={name} className="flex items-center gap-1.5 cursor-pointer hover:text-white">
                            <input
                              type="checkbox"
                              checked={Boolean(filters.clients?.includes(name))}
                              onChange={() => toggleMulti('clients', name)}
                              className="accent-cyan-500"
                            />
                            <span className="truncate">{name} ({total})</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {openMenu === 'funding' && (
                      <div className="space-y-1.5">
                        <p className="text-[10px] text-amber-300/90">
                          Editorial classification inferred from public sponsor type (not an official NOAA field).
                        </p>
                        <div className="flex flex-wrap gap-3">
                          {FUNDING_OPTIONS.map((f) => (
                            <label key={f} className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(filters.funding?.includes(f))}
                                onChange={() => toggleFunding(f)}
                                className="accent-cyan-500"
                              />
                              {FUNDING_LABELS[f]} ({facets?.fundingCounts[f] || 0})
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    {openMenu === 'doc' && (
                      <div className="flex flex-wrap gap-3">
                        {DOCUMENT_OPTIONS.map((d) => (
                          <label key={d} className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(filters.documentTypes?.includes(d))}
                              onChange={() => toggleDoc(d)}
                              className="accent-cyan-500"
                            />
                            {d} ({facets?.documentTypeCounts[d] || 0})
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Active filter chips */}
                {activeChips.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeChips.map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={chip.onRemove}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-cyan-950/90 text-cyan-200 border border-cyan-700/70 hover:bg-cyan-900"
                      >
                        {chip.label}
                        <X className="w-3 h-3" />
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="text-[10px] text-rose-300 hover:text-rose-200 underline ml-1"
                    >
                      Clear filters
                    </button>
                  </div>
                )}
              </div>

              {/* Cross-Filter Visualizations: US Tile-Grid Map + Annual Timeline Bar Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {/* US State Tile Grid */}
                <div className="p-3 rounded-xl border border-gray-800/90 bg-[#081320]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-white">Tap a state <span className="text-gray-400 font-normal">(0-report states show legislation)</span></span>
                    <span className="text-[10px] text-cyan-300 font-mono">
                      {Object.values(facets?.stateCounts || {}).filter((n) => n > 0).length} jurisdictions
                    </span>
                  </div>
                  <div
                    className="grid gap-1"
                    style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gridTemplateRows: 'repeat(8, 24px)' }}
                  >
                    {US_STATE_TILE_GRID.map((tile) => {
                      const count = facets?.stateCounts[tile.code] || 0;
                      const isSelected = Boolean(filters.states?.includes(tile.code));
                      const intensity = count > 0 ? Math.max(0.22, Math.min(1, Math.log10(count + 1) / Math.log10(maxStateCount + 1))) : 0;
                      const leg = US_STATE_WEATHER_MOD_LEGISLATION[tile.code];
                      const hasBan = leg?.status === 'ban_enacted';
                      return (
                        <button
                          key={tile.code}
                          type="button"
                          data-testid={`wm-state-tile-${tile.code}`}
                          title={`${tile.name}: ${count} report(s)${hasBan ? ' — Ban Enacted' : ''}`}
                          onClick={() => {
                            if (count === 0) {
                              setSelectedLegState(tile.code);
                            } else {
                              toggleMulti('states', tile.code);
                            }
                          }}
                          style={{
                            gridRowStart: tile.row + 1,
                            gridColumnStart: tile.col + 1,
                            backgroundColor:
                              count > 0
                                ? `rgba(6, 182, 212, ${intensity.toFixed(2)})`
                                : hasBan
                                  ? 'rgba(190, 18, 60, 0.35)'
                                  : 'rgba(30, 41, 59, 0.55)',
                          }}
                          className={`rounded text-[9px] font-bold flex flex-col items-center justify-center leading-none transition-transform hover:scale-110 border ${
                            isSelected
                              ? 'border-white ring-1 ring-white text-white'
                              : hasBan && count === 0
                                ? 'border-rose-500/70 text-rose-200'
                                : count > 0
                                  ? 'border-cyan-400/30 text-white'
                                  : 'border-gray-700/60 text-gray-500'
                          }`}
                        >
                          <span>{tile.code}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-gray-400">
                    <span className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-cyan-500/80 inline-block" /> Filings</span>
                      <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-rose-700/60 border border-rose-500/70 inline-block" /> State ban</span>
                      <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-slate-800 inline-block" /> 0 filings</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedLegState(filters.states?.[0] || 'TN')}
                      className="text-cyan-300 hover:underline flex items-center gap-1"
                    >
                      <Scale className="w-3 h-3" /> Legislation Guide
                    </button>
                  </div>
                </div>

                {/* Annual Timeline Bar Chart */}
                <div className="p-3 rounded-xl border border-gray-800/90 bg-[#081320] flex flex-col">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-white">Tap a year <span className="text-gray-400 font-normal">(1999–{dataset.stats.maxYear})</span></span>
                    <span className="text-[10px] text-cyan-300 font-mono">
                      peak {maxYearCount} / yr
                    </span>
                  </div>
                  <div className="flex-1 flex items-end gap-[3px] min-h-[168px] pt-4 pb-1 px-1">
                    {yearRange.map((y) => {
                      const count = facets?.yearCounts[y] || 0;
                      const pct = Math.max(count > 0 ? 5 : 1, (count / maxYearCount) * 100);
                      const isInRange =
                        (filters.yearFrom === null || filters.yearFrom === undefined || y >= filters.yearFrom) &&
                        (filters.yearTo === null || filters.yearTo === undefined || y <= filters.yearTo);
                      const isExact = filters.yearFrom === y && filters.yearTo === y;
                      return (
                        <button
                          key={y}
                          type="button"
                          title={`${y}: ${count} report(s)`}
                          onClick={() => {
                            setVisibleCount(50);
                            setFilters((p) =>
                              p.yearFrom === y && p.yearTo === y
                                ? { ...p, yearFrom: null, yearTo: null }
                                : { ...p, yearFrom: y, yearTo: y }
                            );
                          }}
                          className="flex-1 h-full flex flex-col justify-end items-center group"
                        >
                          <div
                            style={{ height: `${pct}%` }}
                            className={`w-full rounded-t-sm transition-colors ${
                              isExact
                                ? 'bg-amber-400'
                                : count > 0 && isInRange
                                  ? 'bg-cyan-500/80 group-hover:bg-cyan-300'
                                  : 'bg-gray-800/80'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex justify-between text-[10px] font-mono text-gray-500 mt-1">
                    <span>{yearRange[0]}</span>
                    <span>{yearRange[Math.floor(yearRange.length / 2)]}</span>
                    <span>{yearRange[yearRange.length - 1]}</span>
                  </div>
                </div>
              </div>

              {/* Contextual Entity Leaderboards */}
              {(leaderboards.topContractors.length > 0 || leaderboards.topClients.length > 0 || leaderboards.topAgents.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  <div className="p-2.5 rounded-xl bg-slate-950/70 border border-gray-800/80">
                    <div className="text-[10px] uppercase tracking-wider text-gray-400 mb-1.5 font-semibold">Top Contractors</div>
                    <div className="space-y-1">
                      {leaderboards.topContractors.slice(0, 4).map((e) => (
                        <button
                          key={e.name}
                          type="button"
                          onClick={() => toggleMulti('contractors', e.name)}
                          className="w-full flex items-center justify-between text-[11px] hover:text-cyan-300 text-left gap-2"
                        >
                          <span className="truncate">{e.name}</span>
                          <span className="font-mono text-cyan-400 shrink-0">{e.count}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950/70 border border-gray-800/80">
                    <div className="text-[10px] uppercase tracking-wider text-gray-400 mb-1.5 font-semibold">Top Clients / Sponsors</div>
                    <div className="space-y-1">
                      {leaderboards.topClients.slice(0, 4).map((e) => (
                        <button
                          key={e.name}
                          type="button"
                          onClick={() => toggleMulti('clients', e.name)}
                          className="w-full flex items-center justify-between text-[11px] hover:text-cyan-300 text-left gap-2"
                        >
                          <span className="truncate">{e.name}</span>
                          <span className="font-mono text-cyan-400 shrink-0">{e.count}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950/70 border border-gray-800/80">
                    <div className="text-[10px] uppercase tracking-wider text-gray-400 mb-1.5 font-semibold">Extracted Seeding Agents</div>
                    <div className="space-y-1">
                      {leaderboards.topAgents.slice(0, 4).map((e) => (
                        <button
                          key={e.name}
                          type="button"
                          onClick={() => toggleMulti('agents', e.name)}
                          className="w-full flex items-center justify-between text-[11px] hover:text-amber-300 text-left gap-2"
                        >
                          <span className="truncate">{e.name}</span>
                          <span className="font-mono text-amber-400 shrink-0">{e.count}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {leaderboards.hasNawcRainmakerOverlap && (
                <div className="px-3 py-1.5 rounded-lg border border-amber-800/50 bg-amber-950/25 text-[11px] text-amber-200 flex items-center gap-2">
                  <Info className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Acquisition note: Rainmaker Technology Corporation acquired NAWC in October 2024. Post-sale NAWC filings are cross-counted under both entities.
                  </span>
                </div>
              )}

              {/* Results header & sort */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="text-xs text-gray-300">
                  <strong data-testid="wm-results-count" className="text-white text-sm">
                    {filteredRecords.length.toLocaleString()}
                  </strong>{' '}
                  {filteredRecords.length === 1 ? 'report' : 'reports'}
                  {activeCountInFiltered > 0 && (
                    <span className="ml-2 text-emerald-300 font-mono text-[11px]">
                      ({activeCountInFiltered} active today)
                    </span>
                  )}
                </div>
                <label className="flex items-center gap-1.5 text-[11px] text-gray-400">
                  Sort:
                  <select
                    value={filters.sort || 'newest'}
                    onChange={(e) => setFilters((p) => ({ ...p, sort: e.target.value as WeatherModSort }))}
                    className="bg-slate-950 border border-gray-700 rounded px-2 py-1 text-white text-[11px]"
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="active_first">Active first</option>
                    {typeof userLat === 'number' && <option value="nearest">Nearest to me</option>}
                    <option value="state">By state</option>
                    <option value="client">By client</option>
                    <option value="contractor">By contractor</option>
                  </select>
                </label>
              </div>

              {/* Plain-English Report Cards */}
              {filteredRecords.length === 0 ? (
                <div className="py-10 text-center rounded-xl border border-gray-800 bg-slate-950/40 text-gray-400 text-sm">
                  No reports match these filters.{' '}
                  <button type="button" onClick={clearFilters} className="text-cyan-300 underline">
                    Clear filters
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredRecords.slice(0, visibleCount).map((rec) => (
                    <div
                      key={rec.id}
                      className="p-3 rounded-xl border border-gray-800/90 hover:border-cyan-700/70 bg-[#08121e] transition-colors"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                            <span className="text-xs sm:text-sm font-bold text-white">{rec.title}</span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-gray-700 text-cyan-300">
                              {rec.stateCode}
                            </span>
                            {rec.isActiveNow && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/60 text-emerald-300">
                                ACTIVE SEASON
                              </span>
                            )}
                            {rec.documentType !== 'Initial or interim report' && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-950/70 border border-indigo-700/60 text-indigo-300">
                                {rec.documentType}
                              </span>
                            )}
                            {rec.distanceKm !== undefined && (
                              <span className="text-[10px] font-mono text-gray-400">
                                {Math.round(rec.distanceKm)} km away
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-gray-300">{buildPlainEnglishSummary(rec)}</p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span className="text-gray-400 font-mono">{formatDateRange(rec)}</span>
                            <span className="text-gray-600">•</span>
                            <span className="text-gray-400 font-mono">{rec.noaaNumber}</span>
                            {rec.types.map((t) => (
                              <span key={t} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900/90 border border-gray-800 text-gray-200">
                                <span className={`w-1.5 h-1.5 rounded-full ${TYPE_DOT_COLORS[t] || 'bg-gray-400'}`} />
                                {t}
                              </span>
                            ))}
                            {rec.agents.map((a) => (
                              <span key={a} className="px-1.5 py-0.5 rounded bg-amber-950/60 border border-amber-700/50 text-amber-200">
                                {a}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {onFocusLocation && (
                            <button
                              type="button"
                              onClick={() => {
                                onFocusLocation(rec.lat, rec.lon, rec);
                                onClose();
                              }}
                              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold bg-cyan-950/80 hover:bg-cyan-900 text-cyan-200 border border-cyan-700/60"
                            >
                              <MapPin className="w-3 h-3" />
                              Map
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedRecord(rec)}
                            className="px-2 py-1 rounded-lg text-[10px] font-semibold bg-slate-900 hover:bg-slate-800 text-gray-200 border border-gray-700"
                          >
                            Details
                          </button>
                          {rec.noaaUrl && (
                            <a
                              href={rec.noaaUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold bg-slate-900 hover:bg-slate-800 text-sky-300 border border-sky-800/60"
                            >
                              PDF
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {visibleCount < filteredRecords.length && (
                    <div className="pt-2 text-center">
                      <button
                        type="button"
                        onClick={() => setVisibleCount((c) => c + 50)}
                        className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-800/70"
                      >
                        Show more ({(filteredRecords.length - visibleCount).toLocaleString()} remaining)
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Transparency Footer */}
              <div className="mt-4 pt-3 border-t border-gray-800/90 text-[11px] text-gray-400 space-y-1.5">
                <div className="font-semibold text-gray-200">About these records & legal scope</div>
                <p>
                  Sources:{' '}
                  <a href={WEATHER_MOD_FEDERAL_CONTEXT.noaaArchive.url} target="_blank" rel="noopener noreferrer" className="text-cyan-300 underline">
                    NOAA Library Weather Modification Reports
                  </a>{' '}
                  ({WEATHER_MOD_FEDERAL_CONTEXT.reportingStatute.label}) and Donohue &amp; Lamb (2025) structured Form 17-4 CSV (MIT / CC-BY-4.0,{' '}
                  <a href="https://doi.org/10.5281/zenodo.14925811" target="_blank" rel="noopener noreferrer" className="text-cyan-300 underline">
                    DOI 10.5281/zenodo.14925811
                  </a>
                  ). Federal and military programs are exempt under{' '}
                  <a href={WEATHER_MOD_FEDERAL_CONTEXT.federalExemption.url} target="_blank" rel="noopener noreferrer" className="text-cyan-300 underline">
                    15 C.F.R. § 908.1
                  </a>
                  . See{' '}
                  <a href={WEATHER_MOD_FEDERAL_CONTEXT.gaoReport.url} target="_blank" rel="noopener noreferrer" className="text-cyan-300 underline">
                    GAO-26-108013
                  </a>{' '}
                  regarding non-reporting gaps and{' '}
                  <a href={WEATHER_MOD_FEDERAL_CONTEXT.geoLawWatch.url} target="_blank" rel="noopener noreferrer" className="text-cyan-300 underline">
                    GeoLawWatch
                  </a>{' '}
                  for state legislation tracking. Funding labels are editorial classifications derived from sponsor type (not official NOAA metadata). Last synced:{' '}
                  <span className="font-mono text-gray-300">{dataset.updatedAt.slice(0, 10)}</span>.
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Record Details Sub-Modal */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-[10060] flex items-center justify-center bg-black/75 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedRecord(null);
          }}
        >
          <div className="w-full max-w-lg rounded-2xl border border-cyan-500/50 bg-[#071320] text-gray-100 p-4 space-y-3 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white">{selectedRecord.title}</h3>
                <p className="text-[11px] font-mono text-cyan-300">
                  {selectedRecord.noaaNumber} • {selectedRecord.stateName} • {formatDateRange(selectedRecord)}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedRecord(null)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-gray-200">{buildPlainEnglishSummary(selectedRecord)}</p>

            <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-950/70 p-2.5 rounded-xl border border-gray-800">
              <div>
                <div className="text-gray-400">Client / Sponsor</div>
                <div className="text-white font-medium">{selectedRecord.client}</div>
                {selectedRecord.client !== 'Not recorded' && (
                  <button
                    type="button"
                    onClick={() => {
                      setFilters((p) => ({ ...p, clients: [selectedRecord.client] }));
                      setSelectedRecord(null);
                    }}
                    className="text-cyan-400 text-[10px] hover:underline"
                  >
                    See all by client
                  </button>
                )}
              </div>
              <div>
                <div className="text-gray-400">Contractor / Operator</div>
                <div className="text-white font-medium">{selectedRecord.contractor}</div>
                {selectedRecord.contractor !== 'Not recorded' && (
                  <button
                    type="button"
                    onClick={() => {
                      setFilters((p) => ({ ...p, contractors: [selectedRecord.contractor] }));
                      setSelectedRecord(null);
                    }}
                    className="text-cyan-400 text-[10px] hover:underline"
                  >
                    See all by contractor
                  </button>
                )}
              </div>
              <div>
                <div className="text-gray-400">Target Area ({selectedRecord.geoPrecision})</div>
                <div className="text-white">{selectedRecord.targetArea}</div>
              </div>
              <div>
                <div className="text-gray-400">Funding (Editorial)</div>
                <div className="text-white">{FUNDING_LABELS[selectedRecord.funding]}</div>
              </div>
              <div>
                <div className="text-gray-400">Apparatus / Delivery</div>
                <div className="text-white">{selectedRecord.apparatus.length ? selectedRecord.apparatus.join(', ') : 'Not extracted'}</div>
              </div>
              <div>
                <div className="text-gray-400">Document & Source</div>
                <div className="text-white">{selectedRecord.documentType} ({selectedRecord.sourceRef})</div>
              </div>
            </div>

            {selectedRecord.agents.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-amber-300">Seeding Agents (Form 17-4 Extracted)</div>
                {selectedRecord.agents.map((ag) => {
                  const info = linkAgentToChemicalInfo(ag);
                  return (
                    <div key={ag} className="p-2 rounded-lg bg-amber-950/30 border border-amber-800/50 text-[11px]">
                      <div className="font-bold text-amber-200">
                        {ag} {info?.casNumber ? <span className="font-mono text-[10px] text-gray-400">CAS {info.casNumber}</span> : null}
                      </div>
                      {info && <div className="text-gray-300">{info.role} — {info.summary}</div>}
                    </div>
                  );
                })}
              </div>
            )}

            {selectedRecord.acquisitionNote && (
              <div className="p-2 rounded-lg bg-slate-900 border border-amber-700/50 text-[11px] text-amber-200">
                {selectedRecord.acquisitionNote}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              {onFocusLocation && (
                <button
                  type="button"
                  onClick={() => {
                    onFocusLocation(selectedRecord.lat, selectedRecord.lon, selectedRecord);
                    setSelectedRecord(null);
                    onClose();
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-950 text-cyan-200 border border-cyan-600/70"
                >
                  <MapPin className="w-3.5 h-3.5" /> Focus on Map
                </button>
              )}
              {selectedRecord.noaaUrl && (
                <a
                  href={selectedRecord.noaaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white"
                >
                  Open NOAA Document <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* State Legislation & Transparency Modal */}
      {legInfo && (
        <div
          data-testid="wm-legislation-drawer"
          className="fixed inset-0 z-[10060] flex items-center justify-center bg-black/75 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedLegState(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-[#08121f] text-gray-100 p-4 space-y-3 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-cyan-300" />
                  <h3 className="text-base font-bold text-white">{legInfo.name} ({legInfo.code})</h3>
                </div>
                <span className={`inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${LEGISLATION_BADGE[legInfo.status]?.cls || ''}`}>
                  {LEGISLATION_BADGE[legInfo.status]?.label || legInfo.status}
                </span>
              </div>
              <button type="button" onClick={() => setSelectedLegState(null)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-gray-200">{legInfo.summary}</p>

            {legInfo.bills && legInfo.bills.length > 0 && (
              <div className="text-[11px] bg-slate-950/70 p-2.5 rounded-xl border border-gray-800 space-y-1">
                <div className="font-semibold text-gray-300">Tracked Bills & Enacted Laws</div>
                <ul className="list-disc pl-4 text-gray-300 space-y-0.5">
                  {legInfo.bills.map((b) => <li key={b}>{b}</li>)}
                </ul>
              </div>
            )}

            <div className="text-[11px] bg-slate-950/70 p-2.5 rounded-xl border border-gray-800 space-y-1 text-gray-300">
              <div className="font-semibold text-cyan-300">Why a state can show 0 NOAA reports</div>
              <ul className="list-disc pl-4 space-y-0.5">
                <li>No active non-federal program filed under 15 U.S.C. § 330.</li>
                <li>Federal and military projects are exempt (15 C.F.R. § 908.1).</li>
                <li>Documented non-reporting gaps (GAO-26-108013).</li>
              </ul>
              <p className="text-[10px] text-gray-400 pt-1">{WEATHER_MOD_FEDERAL_CONTEXT.preemptionNote}</p>
            </div>

            <div className="flex items-center justify-between pt-1">
              <a
                href={legInfo.sourceUrl || WEATHER_MOD_FEDERAL_CONTEXT.geoLawWatch.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-cyan-300 hover:underline flex items-center gap-1"
              >
                Source / Bill Tracker <ExternalLink className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={() => setSelectedLegState(null)}
                className="px-3 py-1 rounded-lg text-xs bg-slate-800 hover:bg-slate-700 text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WeatherModificationModal;
