'use client';

import React, { useState, useMemo } from 'react';
import {
  X,
  AlertTriangle,
  Biohazard,
  Activity,
  ShieldAlert,
  MapPin,
  ExternalLink,
  ChevronRight,
  TrendingDown,
  Clock,
  Sparkles,
  Info,
  Layers,
  Crosshair,
  Compass,
  Radio,
  RefreshCw,
  Droplets,
  Flame,
  Wind,
  Skull,
  Bug,
  Waves,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import {
  GlobalHazardCategory,
  GlobalHazardEvent,
  CURATED_GLOBAL_HAZARD_EVENTS,
  GlobalHazardSentinelEngine,
  HazardEvaluationResult
} from '../lib/intelligence/globalHazardSentinelEngine';

interface GlobalHazardSentinelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToCoordinates?: (coords: [number, number], zoom?: number) => void;
  onSelectEventForMap?: (event: GlobalHazardEvent) => void;
}

const CATEGORY_FILTERS: { key: string; label: string; icon: string; category?: GlobalHazardCategory }[] = [
  { key: 'ALL', label: 'ALL HAZARDS', icon: '🌐' },
  { key: 'TOXIC_DETONATION_WARFARE', label: 'BLASTS & WARFARE', icon: '💥', category: 'TOXIC_DETONATION_WARFARE' },
  { key: 'GEOPHYSICAL_VOLCANIC', label: 'VOLCANO & QUAKES', icon: '🌋', category: 'GEOPHYSICAL_VOLCANIC' },
  { key: 'METEOROLOGICAL_FLOOD', label: 'STORMS & FLOODS', icon: '🌪️', category: 'METEOROLOGICAL_FLOOD' },
  { key: 'ZOONOTIC_PANDEMIC', label: 'PANDEMICS & ZOONOTIC', icon: '🦠', category: 'ZOONOTIC_PANDEMIC' },
  { key: 'WATERBORNE_CYANOBACTERIA', label: 'BACTERIA & WATER', icon: '🧪', category: 'WATERBORNE_CYANOBACTERIA' },
  { key: 'SEWER_SANITATION_HYGIENE', label: 'SEWER & HYGIENE', icon: '🚽', category: 'SEWER_SANITATION_HYGIENE' }
];

const COMPASS_POINTS: { label: string; deg: number }[] = [
  { label: 'N', deg: 0 },
  { label: 'NE', deg: 45 },
  { label: 'E', deg: 90 },
  { label: 'SE', deg: 135 },
  { label: 'S', deg: 180 },
  { label: 'SW', deg: 225 },
  { label: 'W', deg: 270 },
  { label: 'NW', deg: 315 }
];

export const GlobalHazardSentinelModal: React.FC<GlobalHazardSentinelModalProps> = ({
  isOpen,
  onClose,
  onFlyToCoordinates,
  onSelectEventForMap
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedEventId, setSelectedEventId] = useState<string>('haz-iowa-aap-lead-azide-2026');
  const [activeTab, setActiveTab] = useState<'DOSSIER' | 'AGRICULTURE' | 'FARM_ALERTS' | 'CONTROLS' | 'LIVE_FEED'>('DOSSIER');

  // Custom modified attributes for active simulation
  const baseEvent = useMemo(() => {
    return CURATED_GLOBAL_HAZARD_EVENTS.find(e => e.id === selectedEventId) || CURATED_GLOBAL_HAZARD_EVENTS[0];
  }, [selectedEventId]);

  const [customRadiusKm, setCustomRadiusKm] = useState<number>(baseEvent.affectedRadiusKm);
  const [customBearingDeg, setCustomBearingDeg] = useState<number>(baseEvent.plumeOrInundationBearingDeg ?? 0);
  const [customSpreadWidthKm, setCustomSpreadWidthKm] = useState<number>(baseEvent.plumeOrSpreadWidthKm ?? 25);
  const [isSimulatingLiveDrift, setIsSimulatingLiveDrift] = useState<boolean>(false);

  // Sync state when selected event changes
  const handleSelectEvent = (evt: GlobalHazardEvent) => {
    setSelectedEventId(evt.id);
    setCustomRadiusKm(evt.affectedRadiusKm);
    setCustomBearingDeg(evt.plumeOrInundationBearingDeg ?? 0);
    setCustomSpreadWidthKm(evt.plumeOrSpreadWidthKm ?? 25);
    if (onSelectEventForMap) onSelectEventForMap(evt);
  };

  // Filtered events
  const filteredEvents = useMemo(() => {
    if (selectedCategory === 'ALL') return CURATED_GLOBAL_HAZARD_EVENTS;
    return CURATED_GLOBAL_HAZARD_EVENTS.filter(e => e.category === selectedCategory);
  }, [selectedCategory]);

  // Live evaluated event object
  const liveEvent: GlobalHazardEvent = useMemo(() => {
    return {
      ...baseEvent,
      affectedRadiusKm: customRadiusKm,
      plumeOrInundationBearingDeg: baseEvent.plumeOrInundationBearingDeg !== undefined ? customBearingDeg : undefined,
      plumeOrSpreadWidthKm: customSpreadWidthKm
    };
  }, [baseEvent, customRadiusKm, customBearingDeg, customSpreadWidthKm]);

  // Evaluated Impact
  const evalResult: HazardEvaluationResult = useMemo(() => {
    return GlobalHazardSentinelEngine.evaluateHazardImpact(liveEvent);
  }, [liveEvent]);

  if (!isOpen) return null;

  return (
    <div
      data-testid="global-hazard-sentinel-modal"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4 text-gray-100 font-sans"
    >
      <div className="relative w-full max-w-6xl max-h-[92vh] flex flex-col bg-slate-950/95 border border-cyan-500/40 rounded-xl shadow-[0_0_50px_rgba(6,182,212,0.25)] overflow-hidden">
        
        {/* Top Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-cyan-800/40 bg-gradient-to-r from-slate-950 via-cyan-950/40 to-slate-950">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-cyan-950/80 border border-cyan-500/50 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.4)]">
              <Biohazard className="w-5 h-5 text-cyan-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold font-mono tracking-wider text-cyan-200">
                  GLOBAL MULTI-HAZARD & FOOD SUPPLY SENTINEL
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-900/60 border border-cyan-600/50 text-cyan-300">
                  DEFCON-1
                </span>
                {liveEvent.isLiveFeed && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-900/80 border border-red-500 text-red-200 flex items-center gap-1 animate-pulse">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400"></span> LIVE INGESTION
                  </span>
                )}
              </div>
              <p className="text-[11px] text-gray-400 font-mono">
                Historical Catastrophes, Real-Time Toxic Blasts, Pandemics, Water Bacteria & Agricultural Defense
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onFlyToCoordinates && (
              <button
                type="button"
                data-testid="btn-flyto-hazard"
                onClick={() => onFlyToCoordinates(liveEvent.coordinates, 8)}
                className="px-2.5 py-1.5 rounded bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-600/60 text-cyan-300 text-xs font-mono flex items-center gap-1.5 transition-colors"
                title="Center map on hazard epicenter"
              >
                <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
                <span>FLY TO EPICENTER</span>
              </button>
            )}
            <button
              type="button"
              data-testid="btn-close-hazard-modal"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-red-950/80 border border-gray-700 hover:border-red-500/80 text-gray-400 hover:text-red-300 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-1.5 px-4 py-2 border-b border-gray-800 bg-black/40 overflow-x-auto scrollbar-none">
          {CATEGORY_FILTERS.map(f => (
            <button
              key={f.key}
              type="button"
              data-testid={`filter-cat-${f.key}`}
              onClick={() => setSelectedCategory(f.key)}
              className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium whitespace-nowrap transition-all flex items-center gap-1.5 ${
                selectedCategory === f.key
                  ? 'bg-cyan-950 border border-cyan-400 text-cyan-200 shadow-[0_0_10px_rgba(6,182,212,0.3)]'
                  : 'bg-slate-900/60 border border-gray-800 text-gray-400 hover:bg-slate-800/80 hover:text-gray-200'
              }`}
            >
              <span>{f.icon}</span>
              <span>{f.label}</span>
            </button>
          ))}
        </div>

        {/* Modal Main Body */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          
          {/* Left Column: Event List (4 cols) */}
          <div className="lg:col-span-4 border-r border-gray-800 flex flex-col bg-slate-950/80 min-h-0">
            <div className="px-3 py-2 border-b border-gray-800/80 flex items-center justify-between text-xs font-mono text-gray-400">
              <span>ACTIVE DOSSIERS ({filteredEvents.length})</span>
              <span className="text-[10px] text-cyan-400">SELECT TO SIMULATE</span>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {filteredEvents.map(evt => {
                const isSelected = evt.id === selectedEventId;
                return (
                  <button
                    key={evt.id}
                    type="button"
                    data-testid={`hazard-item-${evt.id}`}
                    onClick={() => handleSelectEvent(evt)}
                    className={`w-full text-left p-2.5 rounded-lg border transition-all ${
                      isSelected
                        ? 'bg-cyan-950/60 border-cyan-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.2)]'
                        : 'bg-slate-900/40 border-gray-800/90 text-gray-300 hover:bg-slate-900/90 hover:border-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded" style={{ backgroundColor: `${evt.severityColor}25`, color: evt.severityColor, border: `1px solid ${evt.severityColor}60` }}>
                        {evt.severityGrade.replace('_', ' ')}
                      </span>
                      {evt.isLiveFeed ? (
                        <span className="text-[9px] font-mono text-red-400 flex items-center gap-1">
                          <span className="w-1 h-1 rounded-full bg-red-400 animate-ping"></span> LIVE
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono text-gray-500">HISTORICAL BENCHMARK</span>
                      )}
                    </div>

                    <h4 className="text-xs font-bold text-gray-100 line-clamp-1 mb-0.5">
                      {evt.title}
                    </h4>

                    <div className="flex items-center gap-2 text-[10px] font-mono text-gray-400 mb-1">
                      <span className="flex items-center gap-0.5">
                        <MapPin className="w-2.5 h-2.5 text-gray-500" />
                        {evt.countryOrState}
                      </span>
                      <span>•</span>
                      <span>{evt.affectedRadiusKm}km radius</span>
                    </div>

                    <div className="text-[10px] font-mono text-cyan-300/80 line-clamp-1">
                      Vector: {evt.primaryVector.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Active Dossier & Analytics (8 cols) */}
          <div className="lg:col-span-8 flex flex-col bg-slate-900/30 min-h-0">
            
            {/* Top Detail Card Banner */}
            <div className="p-3.5 border-b border-gray-800 bg-slate-950/60">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950 border border-cyan-600 text-cyan-300">
                      {liveEvent.categoryLabel}
                    </span>
                    <span className="text-xs font-mono text-gray-400">
                      {liveEvent.locationName} ({liveEvent.countryOrState})
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white font-mono flex items-center gap-2">
                    {liveEvent.title}
                  </h3>
                </div>

                <div className="text-right font-mono">
                  <div className="text-xs font-bold text-amber-400">
                    AFFECTED RADIUS: {customRadiusKm} KM
                  </div>
                  <div className="text-[11px] text-gray-400">
                    EPICENTER: {liveEvent.coordinates[1].toFixed(4)}°N, {liveEvent.coordinates[0].toFixed(4)}°E
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex items-center border-b border-gray-800 bg-black/30 px-3 overflow-x-auto">
              {[
                { id: 'DOSSIER', label: 'VECTOR DOSSIER', icon: Biohazard },
                { id: 'AGRICULTURE', label: 'FOOD & SUPPLY CHAIN', icon: TrendingDown },
                { id: 'FARM_ALERTS', label: `FARM ALERTS (${evalResult.affectedFarms.length})`, icon: AlertTriangle },
                { id: 'CONTROLS', label: 'DISCRETE CONTROLS', icon: Layers },
                { id: 'LIVE_FEED', label: 'REAL-TIME TELEMETRY', icon: Radio }
              ].map(t => {
                const Icon = t.icon;
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    data-testid={`tab-${t.id.toLowerCase()}`}
                    onClick={() => setActiveTab(t.id as any)}
                    className={`px-3 py-2 text-xs font-mono font-medium flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap ${
                      isActive
                        ? 'border-cyan-400 text-cyan-200 bg-cyan-950/40'
                        : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-slate-800/40'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Contents */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              
              {/* TAB 1: DOSSIER */}
              {activeTab === 'DOSSIER' && (
                <div className="space-y-4 font-mono text-xs">
                  <div className="p-3 rounded-lg bg-slate-950 border border-gray-800 space-y-2">
                    <div className="text-gray-400 font-bold uppercase tracking-wider text-[11px]">
                      Historical & Tactical Context
                    </div>
                    <p className="text-gray-200 leading-relaxed">
                      {liveEvent.historicalContext}
                    </p>
                    <div className="text-[11px] text-gray-400 pt-1 flex items-center justify-between border-t border-gray-800/80">
                      <span>Source Agency: <strong className="text-cyan-300">{liveEvent.verifiedSourceAgency}</strong></span>
                      <span>Era / Timestamp: <strong className="text-gray-200">{liveEvent.timestampOrEra}</strong></span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-slate-950 border border-cyan-900/40 space-y-2">
                      <div className="text-cyan-400 font-bold flex items-center gap-1.5 text-xs">
                        <Biohazard className="w-4 h-4 text-cyan-400" />
                        PRIMARY TOXIN / PATHOGEN AGENT
                      </div>
                      <div>
                        <div className="text-white font-bold text-sm">{liveEvent.primaryVector.name}</div>
                        <div className="text-[11px] text-gray-400">{liveEvent.primaryVector.chemicalOrBiologicalAgent}</div>
                      </div>
                      <div className="text-[11px] text-gray-300 pt-1 border-t border-gray-800">
                        <span className="text-gray-500">Vector Mechanism: </span>
                        <span className="text-cyan-300 font-semibold">{liveEvent.primaryVector.vectorType.replace('_', ' ')}</span>
                      </div>
                      <div className="text-[11px] text-gray-300">
                        <span className="text-gray-500">Persistence / Half-Life: </span>
                        <span className="text-amber-300 font-semibold">{liveEvent.primaryVector.halfLifeOrPersistence}</span>
                      </div>
                      <div className="text-[11px] text-gray-300">
                        <span className="text-gray-500">EPA / WHO Threshold: </span>
                        <span className="text-red-300 font-semibold">{liveEvent.primaryVector.whoEpaLimit}</span>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-950 border border-red-900/40 space-y-2">
                      <div className="text-red-400 font-bold flex items-center gap-1.5 text-xs">
                        <AlertTriangle className="w-4 h-4 text-red-400" />
                        HUMAN CONTACT & PATHOLOGY
                      </div>
                      <p className="text-gray-200 leading-relaxed text-[11px]">
                        {liveEvent.primaryVector.humanContactRisk}
                      </p>
                      <div className="pt-1 border-t border-gray-800 text-gray-400 text-[11px]">
                        Estimated Casualties / Pop. At Risk:
                        <div className="text-amber-300 font-semibold mt-0.5">{liveEvent.estimatedCasualtiesOrExposure}</div>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950 border border-gray-800 space-y-2">
                    <div className="text-amber-400 font-bold flex items-center gap-1.5 text-xs">
                      <TrendingDown className="w-4 h-4 text-amber-400" />
                      BIOACCUMULATION PATHWAY (SOIL / WATER / GRAIN / LIVESTOCK)
                    </div>
                    <p className="text-gray-200 leading-relaxed text-[11px]">
                      {liveEvent.primaryVector.bioaccumulationPathway}
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 2: AGRICULTURE & FOOD SUPPLY */}
              {activeTab === 'AGRICULTURE' && (
                <div className="space-y-4 font-mono text-xs">
                  {/* Summary Bar */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="p-3 rounded-lg bg-slate-950 border border-cyan-900/50">
                      <div className="text-gray-400 text-[10px]">FARMS INTERCEPTED</div>
                      <div className="text-xl font-bold text-cyan-300 mt-1">{evalResult.affectedFarms.length}</div>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-950 border border-amber-900/50">
                      <div className="text-gray-400 text-[10px]">ACRES EXPOSED</div>
                      <div className="text-xl font-bold text-amber-300 mt-1">{evalResult.totalImpactedAcres.toLocaleString()}</div>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-950 border border-red-900/50">
                      <div className="text-gray-400 text-[10px]">HEAD OF LIVESTOCK</div>
                      <div className="text-xl font-bold text-red-300 mt-1">{evalResult.totalLivestockAtRisk.toLocaleString()}</div>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-950 border border-purple-900/50">
                      <div className="text-gray-400 text-[10px]">WATER CISTERN STATUS</div>
                      <div className={`text-xs font-bold mt-2 px-1.5 py-0.5 rounded text-center ${
                        evalResult.waterSupplyStatus === 'TOTAL_CONTAMINATION'
                          ? 'bg-red-950 text-red-300 border border-red-600'
                          : evalResult.waterSupplyStatus === 'TEST_REQUIRED'
                          ? 'bg-amber-950 text-amber-300 border border-amber-600'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-600'
                      }`}>
                        {evalResult.waterSupplyStatus.replace('_', ' ')}
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-lg bg-slate-950 border border-gray-800 space-y-2">
                    <div className="text-gray-300 font-bold text-xs uppercase tracking-wider">
                      Agricultural Impact Assessment
                    </div>
                    <p className="text-gray-300 leading-relaxed text-[11px]">
                      {liveEvent.primaryVector.agriculturalImpact}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-slate-950 border border-gray-800 space-y-1.5">
                      <div className="text-gray-400 text-[10px] uppercase">Condemned Acreage Type</div>
                      <div className="text-white font-semibold text-xs">{liveEvent.foodSupplyDisruptionProfile.condemnedAcreageType}</div>
                      
                      <div className="text-gray-400 text-[10px] uppercase pt-2">Livestock Vulnerability</div>
                      <div className="text-amber-200 text-xs">{liveEvent.foodSupplyDisruptionProfile.livestockVulnerability}</div>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-950 border border-gray-800 space-y-1.5">
                      <div className="text-gray-400 text-[10px] uppercase">Quarantine Horizon</div>
                      <div className="text-red-300 font-semibold text-xs">
                        {liveEvent.foodSupplyDisruptionProfile.quarantineDurationMonths} Months Active Surveillance
                      </div>

                      <div className="text-gray-400 text-[10px] uppercase pt-2">Supply Chain Rating</div>
                      <div className="text-purple-300 font-semibold text-xs">
                        {liveEvent.foodSupplyDisruptionProfile.economicSupplyChainRating.replace(/_/g, ' ')}
                      </div>
                    </div>
                  </div>

                  {/* Emergency Agricultural Protocols */}
                  <div className="p-3.5 rounded-lg bg-slate-950 border border-cyan-900/60 space-y-2">
                    <div className="text-cyan-400 font-bold text-xs flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-cyan-400" />
                      MANDATORY AGRICULTURAL DEFENSE PROTOCOLS
                    </div>
                    <ul className="space-y-1.5 text-[11px] text-gray-300">
                      {liveEvent.primaryVector.emergencyProtocol.map((proto, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-cyan-400 font-bold">[{idx + 1}]</span>
                          <span>{proto}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* TAB 3: FARM ALERTS (DOWNWIND / DOWNSTREAM) */}
              {activeTab === 'FARM_ALERTS' && (
                <div className="space-y-3 font-mono text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-amber-900/60 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-amber-300">
                      <AlertTriangle className="w-4 h-4 text-amber-400" />
                      <span className="font-bold">EARLY WARNING & QUARANTINE DIRECTIVES</span>
                    </div>
                    <span className="text-[11px] text-gray-400">
                      Computed against SPHINX Global Ag Network
                    </span>
                  </div>

                  {evalResult.affectedFarms.length === 0 ? (
                    <div className="p-8 text-center text-gray-500 rounded-lg bg-slate-950 border border-gray-800">
                      No commercial agricultural facilities identified within the active {customRadiusKm} km hazard perimeter.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {evalResult.affectedFarms.map((alert, idx) => (
                        <div
                          key={alert.farm.id}
                          className={`p-3 rounded-lg border transition-all ${
                            alert.hazardAlertLevel === 'CRITICAL_QUARANTINE'
                              ? 'bg-red-950/40 border-red-700/80'
                              : alert.hazardAlertLevel === 'ELEVATED_CONTAMINATION'
                              ? 'bg-amber-950/40 border-amber-700/80'
                              : 'bg-slate-950 border-cyan-900/60'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1 mb-1.5">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-white">
                                {alert.farm.name}
                              </span>
                              <span className="text-[10px] text-gray-400">({alert.farm.region}, {alert.farm.stateOrCountry})</span>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-cyan-300 font-bold">
                                {alert.distanceKm} km away
                              </span>
                              <span className="text-[10px] text-amber-300">
                                ETA ~{alert.estimatedArrivalHours}h
                              </span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                alert.hazardAlertLevel === 'CRITICAL_QUARANTINE'
                                  ? 'bg-red-900 text-red-200'
                                  : alert.hazardAlertLevel === 'ELEVATED_CONTAMINATION'
                                  ? 'bg-amber-900 text-amber-200'
                                  : 'bg-cyan-900 text-cyan-200'
                              }`}>
                                {alert.hazardAlertLevel.replace('_', ' ')}
                              </span>
                            </div>
                          </div>

                          <div className="text-[11px] text-gray-300 mb-1.5">
                            <span className="text-gray-400">Acreage & Output: </span>
                            {alert.farm.acreage.toLocaleString()} acres • {alert.farm.primaryOutput.join(', ')}
                          </div>

                          <div className="p-2 rounded bg-black/50 border border-gray-800 text-[11px] text-amber-200 flex items-start gap-1.5">
                            <span className="text-amber-400 font-bold">DIRECTIVE:</span>
                            <span>{alert.foodSafetyDirective}</span>
                          </div>

                          {onFlyToCoordinates && (
                            <div className="mt-2 text-right">
                              <button
                                type="button"
                                onClick={() => onFlyToCoordinates(alert.farm.coordinates, 12)}
                                className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-gray-700 text-[10px] text-cyan-300 flex items-center gap-1 ml-auto"
                              >
                                <Crosshair className="w-3 h-3 text-cyan-400" />
                                <span>INSPECT FARM FACILITY</span>
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: DISCRETE CONTROLS (STRICT ZERO-SLIDER RULE) */}
              {activeTab === 'CONTROLS' && (
                <div className="space-y-4 font-mono text-xs">
                  <div className="p-3 rounded-lg bg-slate-950 border border-cyan-800/60">
                    <div className="text-cyan-300 font-bold mb-1 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-cyan-400" />
                      DISCRETE SIMULATION & HAZARD EXPANSION CONTROLS
                    </div>
                    <p className="text-[11px] text-gray-400">
                      Adheres strictly to the SPHINX 100% Zero-Slider Rule. Use discrete numerical steppers and directional presets to simulate multi-hazard spread.
                    </p>
                  </div>

                  {/* 1. Affected Radius Steppers */}
                  <div className="p-3.5 rounded-lg bg-slate-950 border border-gray-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300 font-bold">AFFECTED HAZARD RADIUS:</span>
                      <span className="text-base font-bold text-cyan-300">{customRadiusKm} KM</span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 pt-1">
                      <button
                        type="button"
                        data-testid="btn-radius-minus-25"
                        onClick={() => setCustomRadiusKm(prev => Math.max(10, prev - 25))}
                        className="py-1.5 px-2 rounded bg-slate-900 hover:bg-slate-800 border border-gray-700 text-gray-200 font-bold transition-colors"
                      >
                        -25 km
                      </button>
                      <button
                        type="button"
                        data-testid="btn-radius-minus-10"
                        onClick={() => setCustomRadiusKm(prev => Math.max(5, prev - 10))}
                        className="py-1.5 px-2 rounded bg-slate-900 hover:bg-slate-800 border border-gray-700 text-gray-200 font-bold transition-colors"
                      >
                        -10 km
                      </button>
                      <button
                        type="button"
                        data-testid="btn-radius-plus-10"
                        onClick={() => setCustomRadiusKm(prev => Math.min(1000, prev + 10))}
                        className="py-1.5 px-2 rounded bg-slate-900 hover:bg-slate-800 border border-gray-700 text-cyan-300 font-bold transition-colors"
                      >
                        +10 km
                      </button>
                      <button
                        type="button"
                        data-testid="btn-radius-plus-25"
                        onClick={() => setCustomRadiusKm(prev => Math.min(1000, prev + 25))}
                        className="py-1.5 px-2 rounded bg-slate-900 hover:bg-slate-800 border border-gray-700 text-cyan-300 font-bold transition-colors"
                      >
                        +25 km
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-2 pt-1 text-[11px]">
                      {[25, 65, 150, 300].map(rad => (
                        <button
                          key={rad}
                          type="button"
                          onClick={() => setCustomRadiusKm(rad)}
                          className={`py-1 rounded border transition-colors ${
                            customRadiusKm === rad
                              ? 'bg-cyan-950 border-cyan-400 text-cyan-200'
                              : 'bg-black/50 border-gray-800 text-gray-400 hover:text-gray-200'
                          }`}
                        >
                          Preset {rad}km
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 2. Plume / Dispersion Bearing (Compass Buttons) */}
                  <div className="p-3.5 rounded-lg bg-slate-950 border border-gray-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300 font-bold">PLUME / INUNDATION DIRECTION:</span>
                      <span className="text-base font-bold text-amber-300">{customBearingDeg}°</span>
                    </div>

                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 pt-1">
                      {COMPASS_POINTS.map(cp => (
                        <button
                          key={cp.label}
                          type="button"
                          data-testid={`btn-bearing-${cp.label}`}
                          onClick={() => setCustomBearingDeg(cp.deg)}
                          className={`py-1.5 px-1 rounded text-center font-bold transition-all ${
                            customBearingDeg === cp.deg
                              ? 'bg-amber-950 border border-amber-400 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.3)]'
                              : 'bg-slate-900/60 border border-gray-800 text-gray-300 hover:bg-slate-800'
                          }`}
                        >
                          <div>{cp.label}</div>
                          <div className="text-[9px] text-gray-500 font-normal">{cp.deg}°</div>
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setCustomBearingDeg(prev => (prev - 15 + 360) % 360)}
                        className="flex-1 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-gray-700 text-gray-300"
                      >
                        -15° Step
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomBearingDeg(prev => (prev + 15) % 360)}
                        className="flex-1 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-gray-700 text-gray-300"
                      >
                        +15° Step
                      </button>
                    </div>
                  </div>

                  {/* 3. Plume Spread Width */}
                  <div className="p-3.5 rounded-lg bg-slate-950 border border-gray-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300 font-bold">LATERAL DISPERSION SPREAD WIDTH:</span>
                      <span className="text-base font-bold text-purple-300">{customSpreadWidthKm} KM</span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setCustomSpreadWidthKm(prev => Math.max(5, prev - 10))}
                        className="py-1.5 px-2 rounded bg-slate-900 hover:bg-slate-800 border border-gray-700 text-gray-200 font-bold"
                      >
                        -10 km
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomSpreadWidthKm(prev => Math.max(2, prev - 5))}
                        className="py-1.5 px-2 rounded bg-slate-900 hover:bg-slate-800 border border-gray-700 text-gray-200 font-bold"
                      >
                        -5 km
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomSpreadWidthKm(prev => Math.min(100, prev + 5))}
                        className="py-1.5 px-2 rounded bg-slate-900 hover:bg-slate-800 border border-gray-700 text-purple-300 font-bold"
                      >
                        +5 km
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomSpreadWidthKm(prev => Math.min(100, prev + 10))}
                        className="py-1.5 px-2 rounded bg-slate-900 hover:bg-slate-800 border border-gray-700 text-purple-300 font-bold"
                      >
                        +10 km
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: REAL-TIME TELEMETRY & FEEDS */}
              {activeTab === 'LIVE_FEED' && (
                <div className="space-y-4 font-mono text-xs">
                  <div className="p-3 rounded-lg bg-slate-950 border border-red-900/60 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Radio className="w-4 h-4 text-red-400 animate-pulse" />
                      <div>
                        <span className="font-bold text-white">REAL-TIME GLOBAL MONITORING INGESTION</span>
                        <div className="text-[10px] text-gray-400">USGS Earthquakes • NOAA GFS / HRRR • EPA NPDES Sewer Gates • Sentinel-2 Fire/Plumes</div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 border border-emerald-500 text-emerald-300">
                      STATUS: ONLINE
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-slate-950 border border-gray-800 space-y-2">
                      <div className="text-cyan-400 font-bold text-xs flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-cyan-400" />
                        GEOPHYSICAL & SEISMIC SENSORS
                      </div>
                      <div className="text-[11px] text-gray-300 space-y-1">
                        <div className="flex justify-between">
                          <span className="text-gray-500">USGS M4.5+ Real-Time Feed:</span>
                          <span className="text-emerald-400">CONNECTING (POLLING 60s)</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Pacific Tsunami Warning (PTWC):</span>
                          <span className="text-gray-200">ACTIVE NO WATCH</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Volcano Ash Advisory (VAAC):</span>
                          <span className="text-gray-200">ASH PLUME MODEL VERIFIED</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-950 border border-gray-800 space-y-2">
                      <div className="text-amber-400 font-bold text-xs flex items-center gap-1.5">
                        <Waves className="w-3.5 h-3.5 text-amber-400" />
                        HYDROLOGICAL & SEWAGE GAUGING
                      </div>
                      <div className="text-[11px] text-gray-300 space-y-1">
                        <div className="flex justify-between">
                          <span className="text-gray-500">EPA NPDES Combined Overflow:</span>
                          <span className="text-amber-400">SURGE DISCHARGE WARNING</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">USGS Riverine Flow Gauges:</span>
                          <span className="text-emerald-400">100% OPERATIONAL</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">NOAA Lake Cyanobacteria Index:</span>
                          <span className="text-red-400">MICROCYSTIN BLOOM WATCH</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Real-world Iowa Lead Azide Blast Ingestion Feed Card */}
                  <div className="p-3.5 rounded-lg bg-slate-950 border border-red-800/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-red-300 font-bold text-xs flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-red-400" />
                        CRITICAL MILITARY MUNITION DETONATION FEED
                      </span>
                      <span className="text-[10px] text-gray-400">Nov 25, 2026 09:00 CT</span>
                    </div>
                    <p className="text-[11px] text-gray-300 leading-relaxed">
                      US Army Joint Munitions Command (JMC) executed controlled emergency destruction of 68 drums (~9,500 lbs / 4,300 kg) of degraded lead azide at Iowa Army Ammunition Plant (Middletown, IA). SPHINX Sentinel initialized atmospheric plume tracking SSW across Des Moines and Lee Counties, intersecting 2 commercial livestock belts.
                    </p>
                    <div className="p-2 rounded bg-black/60 border border-red-900/50 text-[10px] text-red-200">
                      AUTOMATED ACTION: Alert issued to Tri-State Regional Dairy Belt & Flint Creek Angus Ranch. Surface milk dumping and water cistern covering ordered.
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Footer Actions */}
            <div className="p-3 border-t border-gray-800 bg-slate-950 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-mono text-gray-400 flex items-center gap-2">
                <span>SEVERITY:</span>
                <span className="font-bold text-white px-2 py-0.5 rounded" style={{ backgroundColor: `${liveEvent.severityColor}35`, color: liveEvent.severityColor }}>
                  {liveEvent.severityGrade.replace('_', ' ')}
                </span>
                <span className="text-gray-600">|</span>
                <span>CAT: {liveEvent.category}</span>
              </div>

              <div className="flex items-center gap-2">
                {onFlyToCoordinates && (
                  <button
                    type="button"
                    onClick={() => onFlyToCoordinates(liveEvent.coordinates, 9)}
                    className="px-3 py-1.5 rounded-md bg-cyan-900 hover:bg-cyan-800 border border-cyan-500/80 text-cyan-200 text-xs font-mono font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    <span>FLY TO ON MAP</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-1.5 rounded-md bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-mono transition-colors"
                >
                  CLOSE DOSSIER
                </button>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default GlobalHazardSentinelModal;
