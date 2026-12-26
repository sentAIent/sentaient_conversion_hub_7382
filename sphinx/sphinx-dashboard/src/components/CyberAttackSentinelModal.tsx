// CyberAttackSentinelModal.tsx
// SPHINX Tactical Cyber Attack Sentinel Modal
// Real-time attack telemetry radar, ballistic arc controls, and comprehensive historical incident dossiers.
// Adheres strictly to the 100% Zero-Slider Rule (buttons, steppers, and chips only).

import React, { useState, useEffect, useMemo } from 'react';
import {
  LiveCyberAttack,
  HistoricalCyberIncident,
  HISTORICAL_CYBER_INCIDENTS,
  THREAT_ACTOR_PROFILES,
  ThreatActorProfile,
  CyberAttackSeverity,
  TargetSector,
  SEVERITY_COLORS,
  SECTOR_ICONS,
  SECTOR_LABELS,
  getCyberAttackSentinel
} from '../lib/intelligence/cyberAttackEngine';
import {
  fetchLiveCisaKevAdvisories,
  CisaKevTelemetry,
  CISA_KEV_PORTAL_URL
} from '../lib/intelligence/cyberGridTelemetryEngine';

export type CyberViewMode = 'all' | 'live' | 'historical' | 'off';

interface CyberAttackSentinelModalProps {
  isOpen: boolean;
  onClose: () => void;
  viewMode: CyberViewMode;
  onViewModeChange: (mode: CyberViewMode) => void;
  onFlyToLocation?: (coords: [number, number], zoom?: number) => void;
}

export const CyberAttackSentinelModal: React.FC<CyberAttackSentinelModalProps> = ({
  isOpen,
  onClose,
  viewMode,
  onViewModeChange,
  onFlyToLocation
}) => {
  const [activeTab, setActiveTab] = useState<'live' | 'historical' | 'sectors' | 'actors'>('live');
  const [liveAttacks, setLiveAttacks] = useState<LiveCyberAttack[]>([]);
  const [cisaKev, setCisaKev] = useState<CisaKevTelemetry | null>(null);
  const [loadingKev, setLoadingKev] = useState<boolean>(false);
  const [pollingRateMs, setPollingRateMs] = useState<number>(5000);
  const [severityFilter, setSeverityFilter] = useState<'all' | CyberAttackSeverity>('all');
  const [searchFilter, setSearchFilter] = useState<string>('');

  // Historical tab state
  const [eraFilter, setEraFilter] = useState<'all' | '2010-2015' | '2016-2020' | '2021-present'>('all');
  const [historicalSectorFilter, setHistoricalSectorFilter] = useState<'all' | TargetSector>('all');
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>(HISTORICAL_CYBER_INCIDENTS[0].id);

  // Subscribe to live attack telemetry singleton
  useEffect(() => {
    if (!isOpen) return;
    const sentinel = getCyberAttackSentinel();
    setPollingRateMs(sentinel.getPollingRate());

    const unsubscribe = sentinel.subscribe((attacks) => {
      setLiveAttacks(attacks);
    });

    return () => {
      unsubscribe();
    };
  }, [isOpen]);

  // Load live CISA Known Exploited Vulnerabilities (KEV) advisories
  const refreshCisaKev = (force = false) => {
    setLoadingKev(true);
    fetchLiveCisaKevAdvisories(force)
      .then((res) => setCisaKev(res))
      .finally(() => setLoadingKev(false));
  };

  useEffect(() => {
    if (!isOpen) return;
    refreshCisaKev(false);
  }, [isOpen]);

  // Adjust telemetry polling rate via discrete stepper (Zero-Slider Rule)
  const handleRateStep = (deltaMs: number) => {
    const sentinel = getCyberAttackSentinel();
    const newRate = Math.max(500, Math.min(10000, pollingRateMs + deltaMs));
    setPollingRateMs(newRate);
    sentinel.setPollingRate(newRate);
  };

  // Filtered live attacks
  const filteredLiveAttacks = useMemo(() => {
    return liveAttacks.filter((attack) => {
      if (severityFilter !== 'all' && attack.severity !== severityFilter) return false;
      if (searchFilter) {
        const q = searchFilter.toLowerCase();
        const matchesEntity = attack.targetEntity.toLowerCase().includes(q);
        const matchesOrigin = attack.originCountry.toLowerCase().includes(q) || attack.originCity.toLowerCase().includes(q);
        const matchesVector = attack.vector.toLowerCase().includes(q);
        const matchesCve = attack.cve?.toLowerCase().includes(q);
        if (!matchesEntity && !matchesOrigin && !matchesVector && !matchesCve) return false;
      }
      return true;
    });
  }, [liveAttacks, severityFilter, searchFilter]);

  // Live telemetry aggregate statistics
  const liveStats = useMemo(() => {
    const totalCount = liveAttacks.length;
    const totalBandwidth = liveAttacks.reduce((acc, a) => acc + a.bandwidthGbps, 0);
    const criticalCount = liveAttacks.filter(a => a.severity === 'critical').length;
    const highCount = liveAttacks.filter(a => a.severity === 'high').length;

    // Top targeted sector
    const sectorCounts: Partial<Record<TargetSector, number>> = {};
    liveAttacks.forEach(a => {
      sectorCounts[a.targetSector] = (sectorCounts[a.targetSector] || 0) + 1;
    });
    let topSector: TargetSector = 'energy_grid';
    let maxSectorCount = 0;
    (Object.entries(sectorCounts) as [TargetSector, number][]).forEach(([sec, cnt]) => {
      if (cnt > maxSectorCount) {
        maxSectorCount = cnt;
        topSector = sec;
      }
    });

    return {
      totalCount,
      totalBandwidth: totalBandwidth.toFixed(1),
      criticalCount,
      highCount,
      topSector,
      topSectorLabel: SECTOR_LABELS[topSector] || topSector
    };
  }, [liveAttacks]);

  // Filtered historical incidents
  const filteredHistoricalIncidents = useMemo(() => {
    return HISTORICAL_CYBER_INCIDENTS.filter((inc) => {
      if (historicalSectorFilter !== 'all' && inc.targetSector !== historicalSectorFilter) return false;
      if (eraFilter === '2010-2015' && (inc.year < 2010 || inc.year > 2015)) return false;
      if (eraFilter === '2016-2020' && (inc.year < 2016 || inc.year > 2020)) return false;
      if (eraFilter === '2021-present' && inc.year < 2021) return false;
      if (searchFilter) {
        const q = searchFilter.toLowerCase();
        const matchesName = inc.name.toLowerCase().includes(q);
        const matchesEntity = inc.targetEntity.toLowerCase().includes(q);
        const matchesActor = inc.attackerGroup.toLowerCase().includes(q);
        const matchesCve = inc.cve?.toLowerCase().includes(q);
        if (!matchesName && !matchesEntity && !matchesActor && !matchesCve) return false;
      }
      return true;
    });
  }, [eraFilter, historicalSectorFilter, searchFilter]);

  const selectedIncident = useMemo(() => {
    return HISTORICAL_CYBER_INCIDENTS.find(i => i.id === selectedIncidentId) || HISTORICAL_CYBER_INCIDENTS[0];
  }, [selectedIncidentId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md font-mono select-none">
      <div 
        data-testid="cyber-attack-sentinel-modal"
        className="w-full max-w-6xl max-h-[92vh] flex flex-col bg-gray-950/95 border border-cyan-500/60 rounded-xl shadow-[0_0_35px_rgba(6,182,212,0.25)] overflow-hidden text-gray-200"
      >
        {/* Modal Top Header Bar */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-gray-900 via-gray-950 to-gray-900 border-b border-cyan-800/60">
          <div className="flex items-center gap-3">
            <span className="text-2xl animate-pulse">🛰️</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-wider text-cyan-300">
                  CYBER ATTACK SENTINEL // VECTOR RADAR
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-cyan-950 border border-cyan-500/60 text-cyan-400">
                  DEFCON 2
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-amber-950 border border-amber-500/60 text-amber-300">
                  SIMULATED LIVE ARCS • VERIFIED ARCHIVE
                </span>
              </div>
              <p className="text-[11px] text-gray-400">
                Simulated real-time attack arc visualizer (non-alerting) &amp; verified historical cyber warfare archive
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Map View Mode Quick Selector */}
            <div className="hidden sm:flex items-center gap-1 bg-black/60 p-1 rounded-lg border border-gray-800 text-xs">
              <span className="text-[10px] text-gray-400 px-1">MAP LAYER:</span>
              <button
                type="button"
                data-testid="cyber-view-mode-all"
                onClick={() => onViewModeChange('all')}
                className={`px-2 py-1 rounded text-[11px] font-bold transition-all ${
                  viewMode === 'all'
                    ? 'bg-cyan-500 text-black shadow-[0_0_10px_rgba(6,182,212,0.6)]'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                ALL
              </button>
              <button
                type="button"
                data-testid="cyber-view-mode-live"
                onClick={() => onViewModeChange('live')}
                className={`px-2 py-1 rounded text-[11px] font-bold transition-all ${
                  viewMode === 'live'
                    ? 'bg-red-500 text-white shadow-[0_0_10px_rgba(239,68,68,0.6)]'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                LIVE ONLY
              </button>
              <button
                type="button"
                data-testid="cyber-view-mode-historical"
                onClick={() => onViewModeChange('historical')}
                className={`px-2 py-1 rounded text-[11px] font-bold transition-all ${
                  viewMode === 'historical'
                    ? 'bg-amber-500 text-black shadow-[0_0_10px_rgba(245,158,11,0.6)]'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                HISTORICAL ONLY
              </button>
              <button
                type="button"
                data-testid="cyber-view-mode-off"
                onClick={() => onViewModeChange('off')}
                className={`px-2 py-1 rounded text-[11px] font-bold transition-all ${
                  viewMode === 'off'
                    ? 'bg-gray-700 text-gray-300'
                    : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                OFF
              </button>
            </div>

            <button
              type="button"
              data-testid="cyber-modal-close-btn"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-gray-900 border border-gray-700 hover:border-red-500 hover:text-red-400 text-gray-300 transition-colors"
              title="Close Cyber Sentinel"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Tactical Primary Navigation Tabs */}
        <div className="flex items-center gap-2 px-4 py-2 bg-black/40 border-b border-gray-800 text-xs overflow-x-auto">
          <button
            type="button"
            data-testid="cyber-tab-live"
            onClick={() => setActiveTab('live')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 ${
              activeTab === 'live'
                ? 'bg-red-950/80 text-red-300 border border-red-500/80 shadow-[0_0_12px_rgba(239,68,68,0.4)]'
                : 'text-gray-400 hover:text-gray-200 hover:bg-gray-900/60 border border-transparent'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
            <span>LIVE ATTACK RADAR</span>
            <span className="px-1.5 py-0.2 bg-red-900/60 rounded text-[10px] text-red-200">
              {liveAttacks.length}
            </span>
          </button>

          <button
            type="button"
            data-testid="cyber-tab-historical"
            onClick={() => setActiveTab('historical')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 ${
              activeTab === 'historical'
                ? 'bg-amber-950/80 text-amber-300 border border-amber-500/80 shadow-[0_0_12px_rgba(245,158,11,0.4)]'
                : 'text-gray-400 hover:text-gray-200 hover:bg-gray-900/60 border border-transparent'
            }`}
          >
            <span>🏛️</span>
            <span>HISTORICAL ARCHIVE</span>
            <span className="px-1.5 py-0.2 bg-amber-900/60 rounded text-[10px] text-amber-200">
              {HISTORICAL_CYBER_INCIDENTS.length}
            </span>
          </button>

          <button
            type="button"
            data-testid="cyber-tab-sectors"
            onClick={() => setActiveTab('sectors')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 ${
              activeTab === 'sectors'
                ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-500/80 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                : 'text-gray-400 hover:text-gray-200 hover:bg-gray-900/60 border border-transparent'
            }`}
          >
            <span>⚡</span>
            <span>CRITICAL INFRASTRUCTURE</span>
          </button>

          <button
            type="button"
            data-testid="cyber-tab-actors"
            onClick={() => setActiveTab('actors')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 ${
              activeTab === 'actors'
                ? 'bg-purple-950/80 text-purple-300 border border-purple-500/80 shadow-[0_0_12px_rgba(168,85,247,0.4)]'
                : 'text-gray-400 hover:text-gray-200 hover:bg-gray-900/60 border border-transparent'
            }`}
          >
            <span>🦹</span>
            <span>THREAT ACTORS</span>
            <span className="px-1.5 py-0.2 bg-purple-900/60 rounded text-[10px] text-purple-200">
              {THREAT_ACTOR_PROFILES.length}
            </span>
          </button>
        </div>

        {/* Tab 1: Live Attack Radar */}
        {activeTab === 'live' && (
          <div className="flex-1 flex flex-col overflow-hidden p-3 sm:p-4 gap-4">
            {/* Top Telemetry Metric Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-black/60 p-3 rounded-lg border border-red-900/40 flex flex-col">
                <span className="text-[10px] text-gray-400">ACTIVE INTERCEPTED ARCS</span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-red-400">{liveStats.totalCount}</span>
                  <span className="text-[10px] text-red-500/80">BURST/SEC</span>
                </div>
              </div>

              <div className="bg-black/60 p-3 rounded-lg border border-cyan-900/40 flex flex-col">
                <span className="text-[10px] text-gray-400">AGGREGATE BANDWIDTH</span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-cyan-400">{liveStats.totalBandwidth}</span>
                  <span className="text-[10px] text-cyan-500/80">Gbps</span>
                </div>
              </div>

              <div className="bg-black/60 p-3 rounded-lg border border-amber-900/40 flex flex-col">
                <span className="text-[10px] text-gray-400">CRITICAL / HIGH SEVERITY</span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-amber-400">{liveStats.criticalCount + liveStats.highCount}</span>
                  <span className="text-[10px] text-amber-500/80">TARGETS IMPACTED</span>
                </div>
              </div>

              <div className="bg-black/60 p-3 rounded-lg border border-purple-900/40 flex flex-col">
                <span className="text-[10px] text-gray-400">HIGHEST TARGETED SECTOR</span>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-lg">{SECTOR_ICONS[liveStats.topSector] || '⚡'}</span>
                  <span className="text-xs font-bold text-purple-300 truncate">{liveStats.topSectorLabel}</span>
                </div>
              </div>
            </div>

            {/* Live CISA KEV Active Advisories Panel */}
            <div className="bg-black/60 border border-cyan-800/60 rounded-lg p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-cyan-300 tracking-wide">
                    LIVE CISA KEV ACTIVE ADVISORIES
                  </span>
                  {cisaKev?.isLive && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/50 text-cyan-200 font-bold">
                      {cisaKev.totalCount.toLocaleString()} CVEs{cisaKev.catalogVersion ? ` • v${cisaKev.catalogVersion}` : ''}
                    </span>
                  )}
                  {cisaKev && cisaKev.recent72hCount > 0 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-950/80 border border-red-500/60 text-red-300 font-bold">
                      {cisaKev.recent72hCount} ADDED &lt;72H
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => refreshCisaKev(true)}
                    disabled={loadingKev}
                    className="px-2 py-0.5 rounded bg-gray-900 hover:bg-gray-800 border border-gray-700 text-[10px] text-cyan-300 font-bold cursor-pointer disabled:opacity-50"
                  >
                    {loadingKev ? 'SYNCING...' : 'REFRESH KEV'}
                  </button>
                  <a
                    href={CISA_KEV_PORTAL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-0.5 rounded bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-600/60 text-[10px] text-cyan-200 font-bold"
                  >
                    CISA CATALOG ↗
                  </a>
                </div>
              </div>
              {!cisaKev || cisaKev.advisories.length === 0 ? (
                <div className="text-[11px] text-gray-400">
                  {loadingKev
                    ? 'Loading official CISA Known Exploited Vulnerabilities catalog...'
                    : (cisaKev?.note || 'No CISA KEV advisories loaded yet.')}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[140px] overflow-y-auto pr-1">
                  {cisaKev.advisories.slice(0, 6).map((adv) => (
                    <a
                      key={adv.cveID}
                      href={adv.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded bg-gray-950/90 hover:bg-gray-900 border border-gray-800 hover:border-cyan-600/60 transition-colors flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px]">
                        <span className="font-bold text-cyan-300">{adv.cveID}</span>
                        <div className="flex items-center gap-1">
                          {adv.ransomwareKnown && (
                            <span className="px-1 py-0.2 rounded bg-red-950 text-red-300 border border-red-600/60 font-bold text-[9px]">
                              RANSOMWARE
                            </span>
                          )}
                          {adv.isRecent72h && (
                            <span className="px-1 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-500/60 font-bold text-[9px]">
                              NEW
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-[11px] text-white font-semibold truncate">
                        {adv.vendorProject} {adv.product}
                      </div>
                      <div className="text-[10px] text-gray-400 line-clamp-1">
                        {adv.vulnerabilityName}
                      </div>
                      <div className="text-[9px] text-gray-500">
                        Added {adv.dateAdded}{adv.dueDate ? ` • Due ${adv.dueDate}` : ''}
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Controls Bar: Polling Stepper (0 Sliders) & Severity Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-gray-900/60 p-2.5 rounded-lg border border-gray-800 text-xs">
              {/* Telemetry Polling Rate Stepper */}
              <div className="flex items-center gap-2">
                <span className="text-gray-400 text-[11px]">TELEMETRY REFRESH:</span>
                <button
                  type="button"
                  data-testid="cyber-rate-minus"
                  onClick={() => handleRateStep(-500)}
                  className="px-2 py-0.5 rounded bg-gray-800 border border-gray-700 hover:bg-gray-700 active:bg-cyan-900 text-cyan-300 font-bold"
                  title="Decrease refresh interval by 0.5s"
                >
                  -0.5s
                </button>
                <span className="px-2 py-0.5 rounded bg-black border border-cyan-700/50 text-cyan-400 font-mono font-bold text-[11px]">
                  {(pollingRateMs / 1000).toFixed(1)}s
                </span>
                <button
                  type="button"
                  data-testid="cyber-rate-plus"
                  onClick={() => handleRateStep(500)}
                  className="px-2 py-0.5 rounded bg-gray-800 border border-gray-700 hover:bg-gray-700 active:bg-cyan-900 text-cyan-300 font-bold"
                  title="Increase refresh interval by 0.5s"
                >
                  +0.5s
                </button>
              </div>

              {/* Severity Filter Chips */}
              <div className="flex items-center gap-1.5">
                <span className="text-gray-400 text-[11px]">SEVERITY:</span>
                {(['all', 'critical', 'high', 'medium', 'low'] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    data-testid={`cyber-filter-${sev}`}
                    onClick={() => setSeverityFilter(sev)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-all ${
                      severityFilter === sev
                        ? sev === 'critical' ? 'bg-red-600 text-white shadow-[0_0_8px_rgba(239,68,68,0.5)]'
                        : sev === 'high' ? 'bg-amber-600 text-black shadow-[0_0_8px_rgba(245,158,11,0.5)]'
                        : sev === 'medium' ? 'bg-sky-600 text-white shadow-[0_0_8px_rgba(56,189,248,0.5)]'
                        : sev === 'low' ? 'bg-emerald-600 text-white shadow-[0_0_8px_rgba(34,197,94,0.5)]'
                        : 'bg-cyan-600 text-black shadow-[0_0_8px_rgba(6,182,212,0.5)]'
                        : 'bg-gray-800/80 text-gray-400 hover:text-white'
                    }`}
                  >
                    {sev}
                  </button>
                ))}
              </div>

              {/* Search Bar */}
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  data-testid="cyber-live-search"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Filter entity, origin, vector, CVE..."
                  className="px-2.5 py-1 text-xs bg-black/80 border border-gray-700 rounded-lg text-gray-200 placeholder-gray-500 focus:outline-none focus:border-cyan-500 w-full sm:w-64"
                />
              </div>
            </div>

            {/* Live Attack Stream Table / Card Feed */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {filteredLiveAttacks.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <span>No live attacks match the current severity or search filters.</span>
                </div>
              ) : (
                filteredLiveAttacks.map((attack) => (
                  <div
                    key={attack.id}
                    className="p-2.5 rounded-lg bg-black/50 border border-gray-800 hover:border-gray-700 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-start sm:items-center gap-3">
                      <span className="text-lg mt-0.5 sm:mt-0">
                        {SECTOR_ICONS[attack.targetSector] || '🎯'}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-white text-xs sm:text-sm">
                            {attack.targetEntity}
                          </span>
                          <span 
                            className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase"
                            style={{ 
                              backgroundColor: `${SEVERITY_COLORS[attack.severity]}25`,
                              color: SEVERITY_COLORS[attack.severity],
                              border: `1px solid ${SEVERITY_COLORS[attack.severity]}80`
                            }}
                          >
                            {attack.severity}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-gray-900 border border-gray-700 text-gray-300 text-[10px] font-mono">
                            {attack.vector.toUpperCase()}
                          </span>
                          {attack.cve && (
                            <span className="px-1.5 py-0.5 rounded bg-red-950/60 border border-red-800/60 text-red-300 text-[9px]">
                              {attack.cve}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-gray-400">
                          <span className="text-red-400">
                            {attack.originCity}, {attack.originCountry} ({attack.originIp})
                          </span>
                          <span>➜</span>
                          <span className="text-emerald-400">
                            {attack.targetCity}, {attack.targetCountry}
                          </span>
                          <span className="text-gray-500">•</span>
                          <span className="text-cyan-400">{attack.portProtocol}</span>
                          <span className="text-gray-500">•</span>
                          <span className="text-amber-400">{attack.bandwidthGbps} Gbps</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <button
                        type="button"
                        data-testid="cyber-btn-fly-to-live"
                        onClick={() => onFlyToLocation && onFlyToLocation(attack.targetCoords, 9)}
                        className="px-2.5 py-1 rounded bg-gray-900 border border-gray-700 hover:border-cyan-500 text-cyan-300 text-[11px] font-bold transition-all flex items-center gap-1.5"
                        title="Fly camera to target coordinates"
                      >
                        <span>🎯</span> Fly Target
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Historical Cyber Incident Archive */}
        {activeTab === 'historical' && (
          <div className="flex-1 flex flex-col sm:flex-row overflow-hidden p-3 sm:p-4 gap-4">
            {/* Left Column: Filter list & Incident Selector */}
            <div className="w-full sm:w-5/12 flex flex-col gap-3 overflow-hidden border-b sm:border-b-0 sm:border-r border-gray-800 pb-3 sm:pb-0 sm:pr-4">
              {/* Era Selector Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
                <span className="text-gray-400 shrink-0">ERA:</span>
                {[
                  { id: 'all', label: 'ALL ERAS' },
                  { id: '2010-2015', label: '2010–2015' },
                  { id: '2016-2020', label: '2016–2020' },
                  { id: '2021-present', label: '2021–PRES' }
                ].map((era) => (
                  <button
                    key={era.id}
                    type="button"
                    data-testid={`cyber-era-${era.id}`}
                    onClick={() => setEraFilter(era.id as any)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-all shrink-0 ${
                      eraFilter === era.id
                        ? 'bg-amber-500 text-black font-bold shadow-[0_0_8px_rgba(245,158,11,0.5)]'
                        : 'bg-gray-900 text-gray-400 hover:text-white'
                    }`}
                  >
                    {era.label}
                  </button>
                ))}
              </div>

              {/* Historical Search Bar */}
              <input
                type="text"
                data-testid="cyber-history-search"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Search landmark incidents, actors, malware..."
                className="px-2.5 py-1 text-xs bg-black/80 border border-gray-700 rounded-lg text-gray-200 placeholder-gray-500 focus:outline-none focus:border-amber-500"
              />

              {/* Historical Incidents List */}
              <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                {filteredHistoricalIncidents.map((incident) => {
                  const isSelected = incident.id === selectedIncidentId;
                  return (
                    <button
                      key={incident.id}
                      type="button"
                      data-testid={`cyber-incident-${incident.id}`}
                      onClick={() => setSelectedIncidentId(incident.id)}
                      className={`w-full p-2.5 rounded-lg text-left transition-all flex items-start gap-2.5 ${
                        isSelected
                          ? 'bg-amber-950/70 border border-amber-500/80 shadow-[0_0_12px_rgba(245,158,11,0.3)]'
                          : 'bg-black/40 border border-gray-800 hover:border-gray-700'
                      }`}
                    >
                      <span className="text-xl mt-0.5">
                        {SECTOR_ICONS[incident.targetSector] || '🏛️'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className={`text-xs font-bold truncate ${isSelected ? 'text-amber-300' : 'text-gray-200'}`}>
                            {incident.name}
                          </span>
                          <span className="px-1.5 py-0.2 rounded bg-black/80 border border-gray-700 text-gray-400 text-[10px] font-mono">
                            {incident.year}
                          </span>
                        </div>
                        <div className="text-[11px] text-gray-400 truncate mt-0.5">
                          {incident.targetEntity} • {incident.targetCountry}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[10px]">
                          <span className="text-red-400 truncate">{incident.attackerGroup}</span>
                          <span className="text-gray-500">•</span>
                          <span className="text-cyan-400 font-mono">{incident.vector.toUpperCase()}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Deep Forensic Dossier Panel */}
            <div className="w-full sm:w-7/12 flex flex-col gap-3 overflow-y-auto pr-1 custom-scrollbar">
              {selectedIncident ? (
                <div className="bg-black/60 p-4 rounded-xl border border-gray-800 flex flex-col gap-3">
                  {/* Dossier Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{SECTOR_ICONS[selectedIncident.targetSector]}</span>
                        <h3 className="text-base sm:text-lg font-bold text-amber-300">
                          {selectedIncident.name}
                        </h3>
                      </div>
                      <span className="text-xs text-gray-400">
                        Date: <strong className="text-gray-200">{selectedIncident.dateStr}</strong> | Target: <strong className="text-gray-200">{selectedIncident.targetEntity} ({selectedIncident.targetCountry})</strong>
                      </span>
                    </div>

                    <button
                      type="button"
                      data-testid="cyber-btn-fly-to-historical"
                      onClick={() => onFlyToLocation && onFlyToLocation(selectedIncident.targetCoords, 8)}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 text-black font-bold text-xs hover:bg-amber-400 transition-colors flex items-center gap-1.5 self-start sm:self-center shrink-0 shadow-[0_0_12px_rgba(245,158,11,0.4)]"
                      title="Fly camera to landmark target coordinates"
                    >
                      <span>📍</span> Center Map on Target
                    </button>
                  </div>

                  {/* High-level forensic breakdown metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    <div className="bg-gray-900/80 p-2.5 rounded border border-gray-800">
                      <span className="text-[10px] text-gray-500">ATTACKER & ORIGIN</span>
                      <p className="font-bold text-red-300 mt-0.5">{selectedIncident.attackerGroup}</p>
                      <span className="text-[10px] text-gray-400">State: {selectedIncident.attackerCountry}</span>
                    </div>

                    <div className="bg-gray-900/80 p-2.5 rounded border border-gray-800">
                      <span className="text-[10px] text-gray-500">ATTACK VECTOR & EXPLOIT</span>
                      <p className="font-bold text-cyan-300 mt-0.5">{selectedIncident.vector.toUpperCase()}</p>
                      <span className="text-[10px] text-gray-400 truncate block">{selectedIncident.cve || 'Zero-day / Custom'}</span>
                    </div>

                    <div className="bg-gray-900/80 p-2.5 rounded border border-gray-800">
                      <span className="text-[10px] text-gray-500">DAMAGE & RADIUS</span>
                      <p className="font-bold text-amber-300 mt-0.5">{selectedIncident.estimatedDamageUsd}</p>
                      <span className="text-[10px] text-gray-400">Radius: ~{selectedIncident.blastRadiusMiles} miles</span>
                    </div>
                  </div>

                  {/* Impact Summary */}
                  <div>
                    <h4 className="text-xs font-bold text-gray-300 mb-1 flex items-center gap-1.5">
                      <span>💥</span> STRATEGIC IMPACT SUMMARY
                    </h4>
                    <p className="text-xs text-gray-300 bg-gray-900/50 p-2.5 rounded border border-gray-800 leading-relaxed">
                      {selectedIncident.impactSummary}
                    </p>
                  </div>

                  {/* Technical Mechanics */}
                  <div>
                    <h4 className="text-xs font-bold text-cyan-300 mb-1 flex items-center gap-1.5">
                      <span>🔬</span> DEEP TECHNICAL EXPLOITATION MECHANICS
                    </h4>
                    <p className="text-xs text-cyan-100/90 bg-cyan-950/20 p-2.5 rounded border border-cyan-900/40 leading-relaxed font-mono">
                      {selectedIncident.technicalDetails}
                    </p>
                  </div>

                  {/* Mitigation & Remediation Guidelines */}
                  <div>
                    <h4 className="text-xs font-bold text-emerald-300 mb-1 flex items-center gap-1.5">
                      <span>🛡️</span> REMEDIATION & RESILIENCE LESSONS LEARNED
                    </h4>
                    <p className="text-xs text-emerald-200/90 bg-emerald-950/20 p-2.5 rounded border border-emerald-900/40 leading-relaxed">
                      {selectedIncident.remediation}
                    </p>
                  </div>

                  {/* MITRE ATT&CK Tactics */}
                  <div>
                    <h4 className="text-[11px] font-bold text-purple-300 mb-1.5 flex items-center gap-1.5">
                      <span>🏷️</span> MITRE ATT&CK MATRIX TACTICS
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedIncident.mitreTactics.map((tactic, idx) => (
                        <span key={idx} className="px-2 py-0.5 rounded bg-purple-950/60 border border-purple-800/60 text-purple-200 text-[10px]">
                          {tactic}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}

        {/* Tab 3: Critical Infrastructure Sector Analysis */}
        {activeTab === 'sectors' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            <div className="p-3 bg-cyan-950/30 border border-cyan-800/40 rounded-lg text-xs text-cyan-200 leading-relaxed">
              <strong>CRITICAL INFRASTRUCTURE DEFENSE ASSESSMENT:</strong> Monitored SCADA, industrial control systems, and backbone networks mapped across primary North American and international grid interconnects.
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {(Object.keys(SECTOR_LABELS) as TargetSector[]).map((sectorKey) => {
                const sectorIncidents = HISTORICAL_CYBER_INCIDENTS.filter(i => i.targetSector === sectorKey);
                const activeLoads = liveAttacks.filter(a => a.targetSector === sectorKey);
                const bandwidth = activeLoads.reduce((sum, a) => sum + a.bandwidthGbps, 0);

                return (
                  <div key={sectorKey} className="p-3 bg-black/60 rounded-xl border border-gray-800 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-2xl">{SECTOR_ICONS[sectorKey]}</span>
                        <span className="px-2 py-0.5 rounded bg-gray-900 border border-gray-700 text-gray-300 text-[10px] font-bold">
                          {sectorIncidents.length} HISTORICAL INCIDENTS
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-white mt-1.5">
                        {SECTOR_LABELS[sectorKey]}
                      </h4>
                      <p className="text-[11px] text-gray-400 mt-1">
                        Active Telemetry Threat Load: <strong className="text-red-400">{activeLoads.length} Arcs</strong> ({bandwidth.toFixed(1)} Gbps)
                      </p>
                    </div>

                    <div className="pt-2 border-t border-gray-800/80 flex items-center justify-between text-[11px]">
                      <span className="text-gray-500">Resilience: <strong className="text-emerald-400">HARDENED</strong></span>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('historical');
                          setHistoricalSectorFilter(sectorKey);
                        }}
                        className="text-cyan-400 hover:text-cyan-300 font-bold"
                      >
                        Inspect Dossiers ➜
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 4: Threat Actor Profiles */}
        {activeTab === 'actors' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            <div className="p-3 bg-purple-950/30 border border-purple-800/40 rounded-lg text-xs text-purple-200 leading-relaxed">
              <strong>MITRE ATT&CK THREAT ACTOR SURVEILLANCE:</strong> Dossiers on state-sponsored Advanced Persistent Threats (APTs) and transnational extortion syndicates targeting energy, water, telecommunications, and defense grids.
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {THREAT_ACTOR_PROFILES.map((actor) => (
                <div key={actor.id} className="p-4 bg-black/60 rounded-xl border border-gray-800 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-purple-300">{actor.name}</h4>
                      <span className="text-[10px] text-gray-400">State: <strong className="text-white">{actor.originCountry}</strong> | Observed since {actor.firstObserved}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-red-950 border border-red-500/60 text-red-300 text-[10px] font-bold uppercase">
                      {actor.threatLevel} THREAT
                    </span>
                  </div>

                  <div className="text-xs text-gray-400">
                    <span className="text-[10px] text-gray-500 block">KNOWN ALIASES:</span>
                    <span>{actor.aliases.join(', ')}</span>
                  </div>

                  <div className="text-xs text-gray-300 bg-gray-900/50 p-2 rounded border border-gray-800">
                    <span className="text-[10px] text-gray-500 block">CURRENT STRATEGIC CAMPAIGNS:</span>
                    {actor.activeCampaigns}
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-500 block mb-1">SIGNATURE TTPs:</span>
                    <div className="flex flex-wrap gap-1">
                      {actor.signatureTactics.map((tac, idx) => (
                        <span key={idx} className="px-1.5 py-0.2 rounded bg-black border border-gray-700 text-gray-300 text-[9px]">
                          {tac}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-500 block mb-1">EXPLOITED CVEs:</span>
                    <div className="flex flex-wrap gap-1">
                      {actor.cveExploited.map((cve, idx) => (
                        <span key={idx} className="px-1.5 py-0.2 rounded bg-red-950/50 border border-red-800/50 text-red-300 text-[9px]">
                          {cve}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Modal Bottom Status Bar */}
        <div className="px-4 py-2.5 bg-black/90 border-t border-gray-800 flex flex-wrap items-center justify-between text-[11px] text-gray-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>ENCRYPTED SPHINX C2 LINK // ZERO-SLIDER COMPLIANT</span>
          </div>
          <div className="flex items-center gap-4">
            <span>Historical Incidents: <strong className="text-white">{HISTORICAL_CYBER_INCIDENTS.length} Dossiers</strong></span>
            <span>Live Vector Buffer: <strong className="text-white">{liveAttacks.length} Nodes</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
};
