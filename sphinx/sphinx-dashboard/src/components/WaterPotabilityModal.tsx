"use client";
import React, { useEffect, useState } from 'react';
import {
  X,
  Droplets,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Filter,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { WaterPotabilityEngine, WaterDossier } from '../lib/intelligence/waterPotabilityEngine';
import {
  fetchTapWaterIntelligence,
  resolveEpaContaminantName,
  describeViolationCategory,
  TapWaterIntelligence,
} from '../lib/intelligence/tapWaterEngine';

interface WaterPotabilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  userLat?: number | null;
  userLon?: number | null;
  locationLabel?: string;
  defaultTab?: 'municipal' | 'wilderness';
  sourceData?: {
    name: string;
    lat: number;
    lon: number;
    elevationFt?: number;
    type?: string;
  };
  selectedSource?: {
    name?: string;
    lat?: number;
    lon?: number;
    elevationFt?: number;
    type?: string;
  } | null;
}

export const WaterPotabilityModal: React.FC<WaterPotabilityModalProps> = ({
  isOpen,
  onClose,
  userLat,
  userLon,
  locationLabel,
  defaultTab,
  sourceData,
  selectedSource,
}) => {
  const hasExplicitSpring = Boolean(selectedSource || sourceData);
  const [activeTab, setActiveTab] = useState<'municipal' | 'wilderness'>(
    defaultTab || (hasExplicitSpring ? 'wilderness' : 'municipal')
  );
  const activeSource = selectedSource || sourceData || {
    name: locationLabel || 'Selected Location',
    lat: userLat ?? 40.7608,
    lon: userLon ?? -111.891,
    elevationFt: 4300,
    type: 'Artesian Spring',
  };
  const [elevation, setElevation] = useState<number>(activeSource.elevationFt || 4300);
  const [sourceType, setSourceType] = useState<string>(activeSource.type || 'Artesian Spring');
  const [tapIntel, setTapIntel] = useState<TapWaterIntelligence | null>(null);
  const [tapLoading, setTapLoading] = useState(false);

  const queryLat = typeof activeSource.lat === 'number' && Number.isFinite(activeSource.lat) ? activeSource.lat : (userLat ?? null);
  const queryLon = typeof activeSource.lon === 'number' && Number.isFinite(activeSource.lon) ? activeSource.lon : (userLon ?? null);

  const loadTapWater = (force = false) => {
    if (queryLat === null || queryLon === null) return;
    setTapLoading(true);
    fetchTapWaterIntelligence(queryLat, queryLon, { radiusKm: 40, force })
      .then((res) => setTapIntel(res))
      .catch(() => setTapIntel(null))
      .finally(() => setTapLoading(false));
  };

  useEffect(() => {
    if (!isOpen) return;
    if (defaultTab) setActiveTab(defaultTab);
    else setActiveTab(hasExplicitSpring ? 'wilderness' : 'municipal');
  }, [isOpen, defaultTab, hasExplicitSpring]);

  useEffect(() => {
    if (!isOpen || activeTab !== 'municipal') return;
    loadTapWater(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, activeTab, queryLat, queryLon]);

  if (!isOpen) return null;

  const dossier: WaterDossier = WaterPotabilityEngine.evaluateWaterSource(
    activeSource.name || 'Natural Water Source',
    queryLat ?? 40.7608,
    queryLon ?? -111.891,
    elevation,
    sourceType
  );

  const gradeColors = {
    POTABLE_RAW_SPRING: 'border-emerald-500/40 text-emerald-400 bg-emerald-950/30',
    PURIFICATION_MANDATORY: 'border-amber-500/40 text-amber-400 bg-amber-950/30',
    CRITICAL_CONTAMINANT_HAZARD: 'border-red-500/40 text-red-400 bg-red-950/30',
  };

  const tapStatusCls = (status?: string) => {
    if (status === 'violation') return 'border-red-500/50 bg-red-950/35 text-red-300';
    if (status === 'exceedance') return 'border-orange-500/50 bg-orange-950/35 text-orange-300';
    if (status === 'advisory') return 'border-amber-500/40 bg-amber-950/30 text-amber-300';
    if (status === 'clean') return 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300';
    return 'border-gray-700 bg-slate-900/60 text-gray-300';
  };

  return (
    <div
      data-testid="water-potability-modal"
      className="fixed inset-0 z-[10050] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-3xl max-h-[92vh] bg-neutral-950 border border-cyan-500/30 rounded-xl shadow-2xl flex flex-col overflow-hidden text-gray-200 font-sans">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-neutral-900/60">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shrink-0">
              <Droplets className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white tracking-wide truncate">
                TAP WATER, PFAS &amp; POTABILITY INTELLIGENCE
              </h2>
              <p className="text-[11px] font-mono text-cyan-400/80 truncate">
                {locationLabel || activeSource.name} •{' '}
                {queryLat !== null && queryLon !== null
                  ? `${queryLat.toFixed(4)}°, ${queryLon.toFixed(4)}°`
                  : 'No coordinate set'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {activeTab === 'municipal' && (
              <button
                type="button"
                onClick={() => loadTapWater(true)}
                title="Refresh live EPA data"
                className="p-1.5 rounded-lg text-cyan-300 hover:bg-white/10 transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${tapLoading ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Water Intelligence"
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="flex items-center gap-2 px-5 py-2 border-b border-white/10 bg-black/40">
          <button
            type="button"
            data-testid="water-tab-municipal"
            onClick={() => setActiveTab('municipal')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
              activeTab === 'municipal'
                ? 'bg-cyan-950 border-cyan-400 text-cyan-200'
                : 'bg-neutral-900 border-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            🚰 Municipal Tap Water &amp; PFAS (EPA)
          </button>
          <button
            type="button"
            data-testid="water-tab-wilderness"
            onClick={() => setActiveTab('wilderness')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
              activeTab === 'wilderness'
                ? 'bg-cyan-950 border-cyan-400 text-cyan-200'
                : 'bg-neutral-900 border-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            💧 Wilderness &amp; Spring Potability
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
          {activeTab === 'municipal' && (
            <>
              {tapLoading && (
                <div className="py-12 text-center text-cyan-300 text-sm animate-pulse">
                  Querying U.S. EPA SDWIS Envirofacts &amp; EPA PFAS Analytic Tools (UCMR 5)...
                </div>
              )}

              {!tapLoading && !tapIntel && (
                <div className="p-4 rounded-lg border border-amber-500/30 bg-amber-950/20 text-amber-200">
                  Unable to reach EPA drinking-water APIs right now. Try refreshing or switch to Wilderness &amp; Spring Potability.
                </div>
              )}

              {!tapLoading && tapIntel && (
                <>
                  {/* Overall Grade */}
                  <div
                    data-testid="tap-water-summary-card"
                    className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 ${tapStatusCls(tapIntel.assessment.status)}`}
                  >
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-gray-300">
                        EPA Drinking Water Compliance Status
                      </div>
                      <div className="text-sm font-bold text-white mt-0.5">{tapIntel.assessment.summary}</div>
                      <div className="text-[10px] text-gray-300 mt-0.5">
                        {tapIntel.systems.length} public utility system(s) • {tapIntel.pfasDetections.length} UCMR detection(s) •{' '}
                        {tapIntel.superfundSites.length} PFAS Superfund site(s) within {tapIntel.radiusKm} km
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-2xl font-black font-mono text-white">{tapIntel.assessment.grade}</div>
                      <div className="text-[10px] font-mono text-gray-300">
                        {tapIntel.assessment.score !== null ? `${tapIntel.assessment.score}/100` : 'No data'}
                      </div>
                    </div>
                  </div>

                  {/* Utilities */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-cyan-300 uppercase tracking-wider">
                      Nearby Public Water Systems (EPA SDWIS / UCMR 5)
                    </div>
                    {tapIntel.systems.length === 0 ? (
                      <div className="p-3 rounded-lg bg-neutral-900/50 border border-white/10 text-gray-400">
                        No U.S. EPA-tracked public water systems found within {tapIntel.radiusKm} km (common outside the United States or on private wells).
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {tapIntel.systems.map((sys) => (
                          <div key={sys.pwsid} className="p-2.5 rounded-lg bg-neutral-900/50 border border-white/10 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="font-bold text-white leading-tight">{sys.pwsName}</div>
                              <a
                                href={sys.echoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[9px] text-sky-300 hover:underline flex items-center gap-0.5 shrink-0"
                              >
                                ECHO <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            </div>
                            <div className="text-[10px] font-mono text-gray-400">
                              {sys.pwsid} • Pop {sys.populationServed?.toLocaleString() ?? '—'} • {sys.waterType || 'Public Supply'}
                              {sys.distanceKm !== null ? ` • ${sys.distanceKm} km` : ''}
                            </div>
                            <div className="flex flex-wrap gap-1 pt-0.5 text-[9px] font-mono">
                              <span className={`px-1.5 py-0.5 rounded border ${sys.healthViolationCount > 0 ? 'bg-red-950 text-red-300 border-red-700' : 'bg-emerald-950/60 text-emerald-300 border-emerald-800/70'}`}>
                                {sys.healthViolationCount} Health Viol.
                              </span>
                              <span className={`px-1.5 py-0.5 rounded border ${sys.pfasExceedanceCount > 0 ? 'bg-orange-950 text-orange-300 border-orange-700' : 'bg-slate-900 text-gray-300 border-gray-700'}`}>
                                {sys.pfasDetectionCount} PFAS ({sys.pfasExceedanceCount} &gt;MCL)
                              </span>
                              {sys.latestLeadMgL !== null && (
                                <span className={`px-1.5 py-0.5 rounded border ${sys.latestLeadMgL > 0.015 ? 'bg-red-950 text-red-300 border-red-700' : 'bg-slate-900 text-gray-300 border-gray-700'}`}>
                                  Pb {(sys.latestLeadMgL * 1000).toFixed(1)} ppb
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* UCMR 5 PFAS & Lithium Detections */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      UCMR 5 PFAS &amp; Lithium Detections vs. EPA 2024 MCLs
                    </div>
                    {tapIntel.pfasDetections.length === 0 ? (
                      <div className="p-2.5 rounded-lg bg-emerald-950/25 border border-emerald-800/40 text-emerald-200">
                        No UCMR 5 detections above minimum reporting levels recorded in this radius.
                      </div>
                    ) : (
                      <div className="overflow-x-auto border border-white/10 rounded-lg">
                        <table className="w-full text-left text-[10px]">
                          <thead className="bg-neutral-900 text-gray-400 font-mono uppercase">
                            <tr>
                              <th className="px-2 py-1.5">Contaminant</th>
                              <th className="px-2 py-1.5">Utility</th>
                              <th className="px-2 py-1.5">Result</th>
                              <th className="px-2 py-1.5">EPA MCL</th>
                              <th className="px-2 py-1.5">Date</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {tapIntel.pfasDetections.slice(0, 15).map((d, i) => (
                              <tr key={`${d.pwsid}-${d.contaminant}-${i}`} className={d.exceedsMcl ? 'bg-red-950/30' : ''}>
                                <td className="px-2 py-1.5 font-bold text-white">{d.contaminant}</td>
                                <td className="px-2 py-1.5 text-gray-300 truncate max-w-[180px]">{d.pwsName}</td>
                                <td className={`px-2 py-1.5 font-mono font-bold ${d.exceedsMcl ? 'text-red-300' : d.exceedsHbwc ? 'text-amber-300' : 'text-cyan-200'}`}>
                                  {d.resultPpt} ppt
                                </td>
                                <td className="px-2 py-1.5 font-mono text-gray-400">
                                  {d.mclPpt !== null ? `${d.mclPpt} ppt` : d.hbwcPpt !== null ? `${d.hbwcPpt} ppt HBWC` : 'Monitor'}
                                  {d.exceedsMcl && <span className="ml-1 text-red-400 font-bold">EXCEEDS</span>}
                                </td>
                                <td className="px-2 py-1.5 font-mono text-gray-400">{d.collectionDate || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Lead & Copper 90th percentile */}
                  {tapIntel.lcrSamples.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-sky-300 uppercase tracking-wider">
                        Lead &amp; Copper Rule (90th Percentile Lab Results)
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {tapIntel.lcrSamples.slice(0, 6).map((s, idx) => {
                          const pct = s.actionLevelMgL ? Math.min(100, Math.round((s.valueMgL / s.actionLevelMgL) * 100)) : 0;
                          return (
                            <div key={`${s.pwsid}-${s.sampleId}-${idx}`} className="p-2 rounded-lg bg-neutral-900/40 border border-white/10 space-y-1">
                              <div className="flex justify-between text-[10px]">
                                <span className="font-bold text-white">{s.label} • {s.pwsid}</span>
                                <span className={`font-mono ${s.exceedsActionLevel ? 'text-red-300 font-bold' : 'text-emerald-300'}`}>
                                  {s.contaminantCode === 'PB90'
                                    ? `${(s.valueMgL * 1000).toFixed(1)} ppb / 15 ppb AL`
                                    : `${s.valueMgL.toFixed(3)} / 1.3 mg/L AL`}
                                </span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                <div
                                  style={{ width: `${pct}%` }}
                                  className={`h-full rounded-full ${s.exceedsActionLevel ? 'bg-red-500' : pct >= 60 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* SDWIS Violations */}
                  {tapIntel.violations.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-rose-300 uppercase tracking-wider">
                        Recent EPA SDWIS Violations ({tapIntel.violations.length})
                      </div>
                      <div className="divide-y divide-white/5 border border-white/10 rounded-lg bg-neutral-900/30">
                        {tapIntel.violations.slice(0, 8).map((v, i) => (
                          <div key={`${v.violationId}-${i}`} className="p-2 flex items-center justify-between gap-2 text-[10px]">
                            <div className="min-w-0">
                              <div className="font-bold text-white truncate">
                                {resolveEpaContaminantName(v.contaminantCode)} — {describeViolationCategory(v.categoryCode)}
                              </div>
                              <div className="text-gray-400 font-mono">
                                {v.pwsid} • {v.beginDate || '—'} → {v.endDate || 'open'} • Status: {v.complianceStatus || 'Recorded'}
                              </div>
                            </div>
                            <span className={`px-1.5 py-0.5 rounded font-mono text-[9px] shrink-0 border ${v.isHealthBased ? 'bg-red-950 text-red-300 border-red-700' : 'bg-slate-900 text-gray-300 border-gray-700'}`}>
                              {v.isHealthBased ? 'HEALTH' : 'MON/RPT'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* PFAS Superfund Sites */}
                  {tapIntel.superfundSites.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-bold text-orange-300 uppercase tracking-wider">
                        PFAS-Confirmed Superfund Sites Nearby ({tapIntel.superfundSites.length})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {tapIntel.superfundSites.slice(0, 6).map((sf) => (
                          <div key={sf.id} className="p-2 rounded-lg bg-orange-950/20 border border-orange-800/40 flex items-center justify-between gap-2 text-[10px]">
                            <div className="min-w-0">
                              <div className="font-bold text-orange-200 truncate">{sf.name}</div>
                              <div className="text-gray-400">{sf.city}, {sf.state} • {sf.nplStatus || 'SEMS'} {sf.distanceKm !== null ? `• ${sf.distanceKm} km` : ''}</div>
                            </div>
                            {sf.url && (
                              <a href={sf.url} target="_blank" rel="noopener noreferrer" className="text-sky-300 hover:underline shrink-0">
                                EPA ↗
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {activeTab === 'wilderness' && (
            <>
              <div className={`p-3.5 rounded-lg border flex items-center justify-between ${gradeColors[dossier.grade]}`}>
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-gray-400">Field Potability Rating</div>
                  <div className="text-sm sm:text-base font-bold mt-0.5">
                    {dossier.grade === 'POTABLE_RAW_SPRING' ? '🟢 Potable Raw Spring (Artesian Source)' :
                      dossier.grade === 'PURIFICATION_MANDATORY' ? '🟡 Purification Mandatory (Surface Water)' :
                        '🔴 High Contaminant Hazard (Chemical/Algal)'}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg sm:text-xl font-bold font-mono">{dossier.safetyScore}/100</div>
                  <div className="text-[10px] text-gray-400">Safety Index</div>
                </div>
              </div>

              <div className="bg-neutral-900/50 border border-white/10 rounded-lg p-3 space-y-2.5">
                <div className="text-[11px] font-bold text-gray-300 uppercase tracking-wider">Hydrological Parameters</div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-gray-400">Source Type:</span>
                    {(['Artesian Spring', 'Alpine Lake', 'River / Stream'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setSourceType(t)}
                        className={`px-2.5 py-1 rounded font-mono text-[10px] border transition-colors ${sourceType === t ? 'bg-cyan-950 border-cyan-400 text-cyan-300 font-bold' : 'bg-black/30 border-gray-700 text-gray-400 hover:text-white'}`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400">Elevation:</span>
                    <button
                      type="button"
                      onClick={() => setElevation((prev) => Math.max(0, prev - 1000))}
                      className="px-2 py-0.5 rounded bg-neutral-800 border border-gray-700 hover:bg-neutral-700 text-white font-mono"
                    >
                      -1k
                    </button>
                    <span className="font-mono text-cyan-400 font-bold">{elevation} ft</span>
                    <button
                      type="button"
                      onClick={() => setElevation((prev) => prev + 1000)}
                      className="px-2 py-0.5 rounded bg-neutral-800 border border-gray-700 hover:bg-neutral-700 text-white font-mono"
                    >
                      +1k
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-neutral-900/40 border border-white/10 p-2.5 rounded-lg">
                  <div className="text-[10px] text-gray-400 font-mono">ESTIMATED TDS</div>
                  <div className="text-sm font-bold text-white mt-1 font-mono">{dossier.tdsEstimatedPpm} PPM</div>
                  <div className="text-[9px] text-emerald-400 mt-0.5">Low Mineral Load</div>
                </div>
                <div className="bg-neutral-900/40 border border-white/10 p-2.5 rounded-lg">
                  <div className="text-[10px] text-gray-400 font-mono">PH SPECTRUM</div>
                  <div className="text-sm font-bold text-white mt-1 font-mono">{dossier.phRange}</div>
                  <div className="text-[9px] text-cyan-400 mt-0.5">Bio-Compatible</div>
                </div>
                <div className="bg-neutral-900/40 border border-white/10 p-2.5 rounded-lg">
                  <div className="text-[10px] text-gray-400 font-mono">MANDATORY BOIL</div>
                  <div className="text-sm font-bold text-amber-300 mt-1 font-mono flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-orange-400" /> {dossier.recommendedBoilTimeMinutes} Min
                  </div>
                  <div className="text-[9px] text-gray-400 mt-0.5">Altitude Adjusted</div>
                </div>
                <div className="bg-neutral-900/40 border border-white/10 p-2.5 rounded-lg">
                  <div className="text-[10px] text-gray-400 font-mono">CHEMICAL RISK</div>
                  <div className="text-sm font-bold text-emerald-300 mt-1 font-mono">{dossier.chemicalThreatRisk}</div>
                  <div className="text-[9px] text-gray-400 mt-0.5">No Industrial Runoff</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  Biological Pathogen Profile &amp; Vulnerabilities
                </div>
                <div className="divide-y divide-white/5 border border-white/10 rounded-lg overflow-hidden bg-neutral-900/30">
                  {dossier.pathogens.map((p, idx) => (
                    <div key={idx} className="p-2.5 flex items-start justify-between gap-3">
                      <div>
                        <div className="font-bold text-white flex items-center gap-1.5">
                          {p.name}
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-neutral-800 text-gray-400 font-mono">
                            {p.type} • {p.sizeMicrons}
                          </span>
                        </div>
                        <div className="text-[11px] text-gray-400 mt-0.5">{p.inactivation}</div>
                      </div>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold shrink-0 ${p.severity === 'Severe' ? 'bg-red-950 text-red-300 border border-red-800' : 'bg-amber-950 text-amber-300 border border-amber-800'}`}>
                        {p.severity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-cyan-400" />
                  Tactical Field Purification Action Plan
                </div>
                <div className="space-y-2">
                  {dossier.fieldPurificationSteps.map((step) => (
                    <div key={step.step} className="p-2.5 rounded-lg border border-cyan-500/20 bg-cyan-950/10 flex items-start gap-3">
                      <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 flex items-center justify-center font-bold font-mono text-[11px] shrink-0">
                        {step.step}
                      </span>
                      <div className="space-y-0.5">
                        <div className="font-bold text-white">{step.action}</div>
                        <div className="text-cyan-400/90 text-[11px] font-mono">Tool: {step.toolRequired}</div>
                        <div className="text-gray-400 text-[10px]">{step.notes}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/10 bg-neutral-900/60 flex items-center justify-between text-[11px] text-gray-400">
          <span className="flex items-center gap-1 font-mono text-cyan-400">
            <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
            {activeTab === 'municipal' ? 'Live U.S. EPA SDWIS & UCMR 5 Feeds' : 'Offline Hydrology Engine Active'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-bold transition-colors"
          >
            Acknowledge &amp; Close
          </button>
        </div>
      </div>
    </div>
  );
};
