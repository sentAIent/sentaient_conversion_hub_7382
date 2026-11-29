'use client';

import React, { useState, useMemo } from 'react';
import {
  X,
  AlertTriangle,
  Biohazard,
  Wind,
  ShieldAlert,
  MapPin,
  ExternalLink,
  ChevronRight,
  TrendingDown,
  Clock,
  Sparkles,
  Info,
  Layers,
  Crosshair
} from 'lucide-react';
import {
  DetonationEvent,
  ToxinProfile,
  StabilityClass,
  MONITORED_DETONATION_EVENTS,
  GLOBAL_TOXIN_CATALOG,
  ToxicDetonationEngine,
  DetonationSimulationResult
} from '../lib/intelligence/toxicDetonationEngine';

interface ToxicDetonationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToCoordinates?: (coords: [number, number], zoom?: number) => void;
  onSelectEventForMap?: (event: DetonationEvent) => void;
}

const WIND_DIRECTIONS: { label: string; deg: number }[] = [
  { label: 'N', deg: 0 },
  { label: 'NNE', deg: 25 },
  { label: 'NE', deg: 45 },
  { label: 'ENE', deg: 67 },
  { label: 'E', deg: 90 },
  { label: 'ESE', deg: 112 },
  { label: 'SE', deg: 135 },
  { label: 'SSE', deg: 157 },
  { label: 'S', deg: 180 },
  { label: 'SSW', deg: 202 },
  { label: 'SW', deg: 225 },
  { label: 'WSW', deg: 247 },
  { label: 'W', deg: 270 },
  { label: 'WNW', deg: 292 },
  { label: 'NW', deg: 315 },
  { label: 'NNW', deg: 337 }
];

const STABILITY_CLASSES: { id: StabilityClass; label: string; desc: string }[] = [
  { id: 'A', label: 'CLASS A', desc: 'Extremely Unstable (Intense Sunlight)' },
  { id: 'B', label: 'CLASS B', desc: 'Moderately Unstable (Moderate Sun)' },
  { id: 'C', label: 'CLASS C', desc: 'Slightly Unstable (Cloudy Daytime)' },
  { id: 'D', label: 'CLASS D', desc: 'Neutral (Overcast / High Wind / Inversion)' },
  { id: 'E', label: 'CLASS E', desc: 'Slightly Stable (Nightfall)' },
  { id: 'F', label: 'CLASS F', desc: 'Moderately Stable (Nocturnal Thermal Inversion)' }
];

export const ToxicDetonationModal: React.FC<ToxicDetonationModalProps> = ({
  isOpen,
  onClose,
  onFlyToCoordinates,
  onSelectEventForMap
}) => {
  const [selectedEventId, setSelectedEventId] = useState<string>('evt-iowa-aap-lead-azide-2026');
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'FARMS_ALERT' | 'LONG_TERM_HAZARD' | 'CONTROLS'>('OVERVIEW');

  // Mutable parameters for active simulation
  const initialEvent = MONITORED_DETONATION_EVENTS.find(e => e.id === selectedEventId) || MONITORED_DETONATION_EVENTS[0];
  const [currentToxinId, setCurrentToxinId] = useState<string>(initialEvent.toxinId);
  const [currentPayloadKg, setCurrentPayloadKg] = useState<number>(initialEvent.payloadKg);
  const [currentWindSpeedKts, setCurrentWindSpeedKts] = useState<number>(initialEvent.windSpeedKts);
  const [currentWindDirDeg, setCurrentWindDirDeg] = useState<number>(initialEvent.windDirectionDeg);
  const [currentStability, setCurrentStability] = useState<StabilityClass>(initialEvent.stabilityClass);

  // Switch event
  const handleSelectEvent = (evt: DetonationEvent) => {
    setSelectedEventId(evt.id);
    setCurrentToxinId(evt.toxinId);
    setCurrentPayloadKg(evt.payloadKg);
    setCurrentWindSpeedKts(evt.windSpeedKts);
    setCurrentWindDirDeg(evt.windDirectionDeg);
    setCurrentStability(evt.stabilityClass);
    if (onSelectEventForMap) onSelectEventForMap(evt);
  };

  // Compile active simulation
  const simulation: DetonationSimulationResult = useMemo(() => {
    const baseEvent = MONITORED_DETONATION_EVENTS.find(e => e.id === selectedEventId) || MONITORED_DETONATION_EVENTS[0];
    const liveEvent: DetonationEvent = {
      ...baseEvent,
      toxinId: currentToxinId,
      payloadKg: currentPayloadKg,
      windSpeedKts: currentWindSpeedKts,
      windDirectionDeg: currentWindDirDeg,
      stabilityClass: currentStability
    };
    return ToxicDetonationEngine.calculateDetonationImpact(liveEvent);
  }, [selectedEventId, currentToxinId, currentPayloadKg, currentWindSpeedKts, currentWindDirDeg, currentStability]);

  if (!isOpen) return null;

  return (
    <div 
      data-testid="toxic-detonation-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md font-mono"
    >
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col bg-neutral-950 border border-red-700/80 rounded-2xl shadow-[0_0_50px_rgba(239,68,68,0.35)] overflow-hidden text-neutral-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-red-950/90 via-neutral-900 to-black border-b border-red-800/60 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-red-900/60 border border-red-500/80 rounded-xl text-red-300 shadow-[0_0_15px_rgba(239,68,68,0.5)]">
              <Biohazard size={22} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wider flex items-center gap-1.5">
                  GLOBAL TOXIC DETONATION & FALLOUT FOOD SENTINEL
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-red-900/80 text-red-200 border border-red-600">
                  LIVE TELEMETRY
                </span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-700">
                  ZERO-SLIDER RULE COMPLIANT
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 mt-0.5">
                Gaussian particulate dispersion • Agricultural fallout zones • Short & long-term food supply bioaccumulation alerts
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="btn-close-toxic-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-neutral-900 hover:bg-red-950 text-neutral-400 hover:text-white transition-colors border border-neutral-800 hover:border-red-600"
          >
            <X size={18} />
          </button>
        </div>

        {/* Global Detonation Event Selector Ribbon */}
        <div className="px-5 py-2.5 bg-neutral-900/90 border-b border-neutral-800 flex items-center gap-2 overflow-x-auto shrink-0 scrollbar-thin">
          <span className="text-[11px] font-bold text-neutral-400 shrink-0 flex items-center gap-1">
            <Layers size={13} className="text-red-400" /> INCIDENT DOSSIER:
          </span>
          {MONITORED_DETONATION_EVENTS.map(evt => {
            const isSel = evt.id === selectedEventId;
            return (
              <button
                key={evt.id}
                type="button"
                data-testid={`btn-event-${evt.id}`}
                onClick={() => handleSelectEvent(evt)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 border ${
                  isSel
                    ? 'bg-red-950 border-red-500 text-red-200 shadow-[0_0_12px_rgba(239,68,68,0.4)]'
                    : 'bg-neutral-950/80 border-neutral-800 text-neutral-400 hover:bg-neutral-800 hover:text-white'
                }`}
              >
                <span>{evt.isRealEvent ? '💥' : '⚠️'}</span>
                <span>{evt.title}</span>
                {evt.isRealEvent && <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-ping" />}
              </button>
            );
          })}
        </div>

        {/* Key Metrics Quick Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 px-5 py-3 bg-black/60 border-b border-neutral-800/80 text-xs shrink-0">
          <div className="p-2.5 rounded-xl bg-neutral-900/60 border border-neutral-800 flex flex-col justify-between">
            <span className="text-[10px] text-neutral-400 font-medium">DETONATED AGENT</span>
            <span className="font-bold text-red-400 truncate text-sm mt-0.5">{simulation.toxin.name}</span>
            <span className="text-[9px] text-neutral-500">{simulation.toxin.chemicalFormula}</span>
          </div>

          <div className="p-2.5 rounded-xl bg-neutral-900/60 border border-neutral-800 flex flex-col justify-between">
            <span className="text-[10px] text-neutral-400 font-medium">PLUME DOWNWIND TRAJECTORY</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="font-bold text-amber-300 text-sm">{simulation.plumeLengthKm} km</span>
              <span className="text-[10px] text-neutral-400">@ {simulation.downwindBearingDeg}° ({simulation.event.windSpeedKts} kts)</span>
            </div>
            <span className="text-[9px] text-neutral-500">Max lateral width: {simulation.maxCrosswindSpreadKm} km</span>
          </div>

          <div className="p-2.5 rounded-xl bg-neutral-900/60 border border-neutral-800 flex flex-col justify-between">
            <span className="text-[10px] text-neutral-400 font-medium">FARMS & RANCHES AT RISK</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="font-bold text-orange-400 text-sm">{simulation.affectedFarms.length} FACILITIES</span>
            </div>
            <span className="text-[9px] text-neutral-500">{simulation.totalAgriculturalAcresCompromised.toLocaleString()} total acres</span>
          </div>

          <div className="p-2.5 rounded-xl bg-neutral-900/60 border border-neutral-800 flex flex-col justify-between">
            <span className="text-[10px] text-neutral-400 font-medium">SOIL MATRIX RESIDENCE</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="font-bold text-emerald-400 text-sm">~{simulation.longTermHazards.soilVadoseRetentionYears} YEARS</span>
            </div>
            <span className="text-[9px] text-neutral-500">Bioaccum factor: {simulation.toxin.plantBioaccumulationFactor}x</span>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center px-5 border-b border-neutral-800 bg-neutral-950 shrink-0 text-xs">
          <button
            type="button"
            data-testid="tab-toxic-overview"
            onClick={() => setActiveTab('OVERVIEW')}
            className={`py-2.5 px-3.5 font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'OVERVIEW'
                ? 'border-red-500 text-red-300 bg-red-950/20'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <span>📊</span>
            <span>FALLOUT ZONES & DISPERSION</span>
          </button>

          <button
            type="button"
            data-testid="tab-toxic-farms"
            onClick={() => setActiveTab('FARMS_ALERT')}
            className={`py-2.5 px-3.5 font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'FARMS_ALERT'
                ? 'border-red-500 text-red-300 bg-red-950/20'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <span>🌾</span>
            <span>FOOD SUPPLY & FARM ALERTS ({simulation.affectedFarms.length})</span>
          </button>

          <button
            type="button"
            data-testid="tab-toxic-hazard"
            onClick={() => setActiveTab('LONG_TERM_HAZARD')}
            className={`py-2.5 px-3.5 font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'LONG_TERM_HAZARD'
                ? 'border-red-500 text-red-300 bg-red-950/20'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <span>🧬</span>
            <span>SHORT & LONG-TERM BIOACCUMULATION</span>
          </button>

          <button
            type="button"
            data-testid="tab-toxic-controls"
            onClick={() => setActiveTab('CONTROLS')}
            className={`py-2.5 px-3.5 font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'CONTROLS'
                ? 'border-red-500 text-red-300 bg-red-950/20'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <span>🎛️</span>
            <span>DISCRETE PARAMETER STEPPERS</span>
          </button>
        </div>

        {/* Scrollable Body Content */}
        <div className="flex-1 overflow-y-auto p-5 text-xs space-y-4">
          
          {/* TAB 1: OVERVIEW & FALLOUT ZONES */}
          {activeTab === 'OVERVIEW' && (
            <div className="space-y-4">
              {/* Event Context Card */}
              <div className="p-4 rounded-xl bg-neutral-900/80 border border-neutral-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-red-400 font-bold text-sm">📍 {simulation.event.locationName}</span>
                    <span className="text-neutral-400">({simulation.event.countryOrState})</span>
                    <span className="px-2 py-0.5 rounded bg-black text-[10px] text-neutral-300 border border-neutral-700">
                      {simulation.event.coordinates[1].toFixed(4)}°N, {simulation.event.coordinates[0].toFixed(4)}°W
                    </span>
                  </div>
                  {onFlyToCoordinates && (
                    <button
                      type="button"
                      data-testid="btn-fly-to-detonation"
                      onClick={() => onFlyToCoordinates(simulation.event.coordinates, 9)}
                      className="px-2.5 py-1 rounded-lg bg-red-900/80 hover:bg-red-800 text-white font-bold text-[11px] flex items-center gap-1 shadow-md transition-all border border-red-600"
                    >
                      <Crosshair size={13} />
                      <span>FLY TO DETONATION</span>
                    </button>
                  )}
                </div>
                <p className="text-neutral-300 leading-relaxed text-[11px]">{simulation.event.sourceContext}</p>
                <div className="flex items-center gap-4 text-[10px] text-neutral-400 pt-1 border-t border-neutral-800">
                  <span>⏱️ DETONATION TIME: <strong className="text-white">{new Date(simulation.event.detonationTimestamp).toLocaleString()}</strong></span>
                  <span>🛡️ REPORTING AGENCY: <strong className="text-cyan-300">{simulation.event.verifiedAgency}</strong></span>
                </div>
              </div>

              {/* 3-Tier Fallout Deposition Zones */}
              <div className="space-y-2.5">
                <h3 className="font-bold text-neutral-300 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Layers size={14} className="text-amber-400" /> Projected Atmospheric & Ground Deposition Zones
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {simulation.zones.map((zone, idx) => (
                    <div 
                      key={zone.tier}
                      className="p-3.5 rounded-xl border flex flex-col justify-between space-y-2.5"
                      style={{
                        backgroundColor: `${zone.color}10`,
                        borderColor: `${zone.color}50`
                      }}
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs" style={{ color: zone.color }}>
                            {zone.tierLabel.split(':')[0]}
                          </span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/60 border border-neutral-700 text-white">
                            0 – {zone.maxDistanceKm} KM
                          </span>
                        </div>
                        <p className="text-[10px] font-bold text-white mt-1">
                          {zone.tierLabel.split(':')[1]}
                        </p>
                      </div>

                      <div className="space-y-1.5 bg-black/40 p-2.5 rounded-lg border border-neutral-800/80 text-[10px]">
                        <div className="flex justify-between">
                          <span className="text-neutral-400">Ground Deposition Flux:</span>
                          <span className="font-bold text-white">{zone.projectedDepositionMgM2.toLocaleString()} mg/m²</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-400">Soil Concentration Shift:</span>
                          <span className="font-bold text-amber-300">+{zone.estimatedSoilIncreasePpm} ppm</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-400">Lateral Spread Cone:</span>
                          <span className="font-bold text-neutral-300">±{zone.lateralSpreadKm} km</span>
                        </div>
                      </div>

                      <div className="space-y-1 text-[10px]">
                        <p className="text-red-300 leading-snug">
                          <strong>Crops:</strong> {zone.cropDirective}
                        </p>
                        <p className="text-amber-300 leading-snug">
                          <strong>Livestock:</strong> {zone.livestockDirective}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Toxin Chemical Dossier */}
              <div className="p-4 rounded-xl bg-neutral-900/60 border border-neutral-800 space-y-2">
                <h4 className="font-bold text-neutral-200 text-xs flex items-center gap-1.5">
                  <Biohazard size={14} className="text-red-400" /> TOXIN TOXICOLOGICAL & ENVIRONMENTAL STANDARDS
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
                  <div className="bg-black/40 p-2 rounded border border-neutral-800">
                    <span className="text-neutral-400">EPA Soil Threshold:</span>
                    <p className="font-bold text-white text-xs mt-0.5">{simulation.toxin.epaSoilActionThresholdMgKg} mg/kg (ppm)</p>
                  </div>
                  <div className="bg-black/40 p-2 rounded border border-neutral-800">
                    <span className="text-neutral-400">WHO Drinking Water:</span>
                    <p className="font-bold text-cyan-300 text-xs mt-0.5">{simulation.toxin.whoWaterLimitMgL} mg/L</p>
                  </div>
                  <div className="bg-black/40 p-2 rounded border border-neutral-800">
                    <span className="text-neutral-400">Inhalation AEGL-2:</span>
                    <p className="font-bold text-amber-300 text-xs mt-0.5">{simulation.toxin.aegl2_mg_m3} mg/m³</p>
                  </div>
                  <div className="bg-black/40 p-2 rounded border border-neutral-800">
                    <span className="text-neutral-400">Particulate Settling Rate:</span>
                    <p className="font-bold text-emerald-300 text-xs mt-0.5">{simulation.toxin.dryDepositionVelocityMs * 1000} mm/s</p>
                  </div>
                </div>
                <p className="text-[11px] text-neutral-300 mt-1">
                  <strong>Agricultural Hazard Summary:</strong> {simulation.toxin.primaryAgriculturalHazard}
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: FARMS & RANCHES AT RISK */}
          {activeTab === 'FARMS_ALERT' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <span>🌾</span> Downwind Agricultural Intersections & Food Alerts
                  </h3>
                  <p className="text-[10px] text-neutral-400">
                    Facilities intersected by the active {simulation.plumeLengthKm} km fallout cone with real-time ETA and food supply impact estimates.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-red-950 text-red-200 border border-red-700 text-xs font-bold">
                  {simulation.affectedFarms.length} FACILITIES THREATENED
                </span>
              </div>

              {simulation.affectedFarms.length === 0 ? (
                <div className="p-8 rounded-xl bg-neutral-900/60 border border-neutral-800 text-center space-y-2">
                  <p className="text-sm font-bold text-neutral-300">Zero Commercial Agricultural Facilities in Immediate Fallout Cone</p>
                  <p className="text-xs text-neutral-500">
                    Wind heading ({simulation.downwindBearingDeg}°) carries plume over non-cataloged regional pastureland or protected wildlife tracts.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {simulation.affectedFarms.map((alert, idx) => {
                    const isCritical = alert.alertSeverity === 'CRITICAL_FALLOUT';
                    const isWarning = alert.alertSeverity === 'WARNING_BUFFER';

                    return (
                      <div
                        key={alert.farm.id}
                        data-testid={`farm-alert-${alert.farm.id}`}
                        className={`p-3.5 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3 transition-all ${
                          isCritical
                            ? 'bg-red-950/40 border-red-700/80 shadow-[0_0_15px_rgba(239,68,68,0.2)]'
                            : isWarning
                            ? 'bg-orange-950/30 border-orange-700/60'
                            : 'bg-neutral-900/60 border-neutral-800'
                        }`}
                      >
                        <div className="space-y-1 md:max-w-[55%]">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-white text-sm">
                              {alert.farm.icon} {alert.farm.name}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-black/60 border border-neutral-700 text-neutral-300">
                              {alert.farm.categoryLabel}
                            </span>
                            <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                              isCritical ? 'bg-red-900 text-red-100 border border-red-500' :
                              isWarning ? 'bg-orange-900 text-orange-100 border border-orange-500' :
                              'bg-amber-900 text-amber-100 border border-amber-500'
                            }`}>
                              {alert.alertSeverity.replace('_', ' ')}
                            </span>
                          </div>

                          <p className="text-[10px] text-neutral-400">
                            📍 {alert.farm.region}, {alert.farm.stateOrCountry} • {alert.farm.acreage.toLocaleString()} Acres • Practice: {alert.farm.farmingPractice}
                          </p>

                          <p className="text-[11px] text-amber-300 font-medium">
                            ⚠️ {alert.foodSupplyLossEstimate}
                          </p>

                          <div className="flex items-center gap-3 text-[10px] text-neutral-400 pt-1">
                            <span>Downwind: <strong className="text-white">{alert.distanceKm} km</strong></span>
                            <span>Bearing: <strong className="text-white">{alert.radialAngleDeg}°</strong></span>
                            <span>Plume ETA: <strong className="text-red-400">{alert.estimatedArrivalMinutes} min</strong></span>
                            <span>Est. Deposition: <strong className="text-orange-400">{alert.predictedDepositionMgM2} mg/m²</strong></span>
                          </div>
                        </div>

                        {/* Action Directives & Fly To */}
                        <div className="flex flex-col md:items-end gap-2 shrink-0">
                          <div className="text-[10px] bg-black/60 p-2.5 rounded-lg border border-neutral-800 space-y-1 max-w-sm">
                            <span className="text-red-400 font-bold block">IMMEDIATE MITIGATION PROTOCOL:</span>
                            <ul className="list-disc list-inside text-neutral-300 space-y-0.5">
                              {alert.actionProtocol.slice(0, 2).map((proto, pidx) => (
                                <li key={pidx} className="truncate">{proto}</li>
                              ))}
                            </ul>
                          </div>

                          {onFlyToCoordinates && (
                            <button
                              type="button"
                              data-testid={`btn-fly-farm-${alert.farm.id}`}
                              onClick={() => onFlyToCoordinates(alert.farm.coordinates, 12)}
                              className="px-3 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs flex items-center gap-1 transition-all border border-neutral-700"
                            >
                              <Crosshair size={12} className="text-amber-400" />
                              <span>INSPECT FACILITY ON MAP</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: SHORT & LONG-TERM BIOACCUMULATION */}
          {activeTab === 'LONG_TERM_HAZARD' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-neutral-900/80 border border-neutral-800 space-y-2">
                <h3 className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Clock size={14} className="text-red-400" /> Short-Term Tactical Containment (0 – 72 Hours)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] pt-1">
                  <div className="p-3 rounded-lg bg-black/50 border border-neutral-800 space-y-1">
                    <span className="font-bold text-red-400">Mandatory Exclusion Perimeter:</span>
                    <p className="text-neutral-300">
                      Evacuate all non-essential personnel within <strong>{simulation.shortTermHazards.evacuationPerimeterKm} km</strong> radius. Full Level B/C respiratory protection required for entry.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-black/50 border border-neutral-800 space-y-1">
                    <span className="font-bold text-amber-400">Livestock Shelter Duration:</span>
                    <p className="text-neutral-300">
                      Herd animals must remain sheltered for at least <strong>{simulation.shortTermHazards.immediateLivestockShelterHours} hours</strong> until airborne particulate settles and ground monitoring confirms air clears.
                    </p>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-red-950/30 border border-red-800 text-[11px] text-red-200">
                  <strong>Water Trough Advisory:</strong> {simulation.shortTermHazards.drinkingWaterTroughWarning}
                </div>
              </div>

              {/* Long-Term Vadose & Bioaccumulation */}
              <div className="p-4 rounded-xl bg-neutral-900/80 border border-neutral-800 space-y-2.5">
                <h3 className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <TrendingDown size={14} className="text-amber-400" /> Long-Term Food Chain Bioaccumulation (1 – 30+ Years)
                </h3>

                <div className="space-y-2 text-[11px]">
                  <div className="p-3 rounded-lg bg-black/50 border border-neutral-800 space-y-1">
                    <span className="font-bold text-orange-400">Bovine & Dairy Bioaccumulation Vector:</span>
                    <p className="text-neutral-300 leading-relaxed">
                      {simulation.longTermHazards.dairyBioaccumulationTimeline}
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-black/50 border border-neutral-800 space-y-1">
                    <span className="font-bold text-yellow-400">Cereal Grain & Produce Translocation:</span>
                    <p className="text-neutral-300 leading-relaxed">
                      {simulation.longTermHazards.grainPhytotoxicityRisk}
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-black/50 border border-neutral-800 space-y-1">
                    <span className="font-bold text-cyan-400">Groundwater Aquifer Seepage Dynamics:</span>
                    <p className="text-neutral-300 leading-relaxed">
                      Advection-dispersion Darcy velocity estimated at <strong>{simulation.longTermHazards.aquiferMigrationSpeedFtYr} ft/year</strong> through glacial till / alluvial silt. Downgradient municipal and private irrigation wells must install quarterly heavy metal / toxin screening.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: DISCRETE PARAMETER CONTROLS (ZERO SLIDERS) */}
          {activeTab === 'CONTROLS' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-white text-xs uppercase tracking-wider">
                    Interactive Fallout Dispersion Solver (Zero-Slider Compliant)
                  </h3>
                  <p className="text-[10px] text-neutral-400">
                    Adjust detonation yield, wind velocity, compass heading, and atmospheric stability class via discrete steppers.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="btn-reset-simulation"
                  onClick={() => {
                    const base = MONITORED_DETONATION_EVENTS.find(e => e.id === selectedEventId) || MONITORED_DETONATION_EVENTS[0];
                    setCurrentPayloadKg(base.payloadKg);
                    setCurrentWindSpeedKts(base.windSpeedKts);
                    setCurrentWindDirDeg(base.windDirectionDeg);
                    setCurrentStability(base.stabilityClass);
                  }}
                  className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-300 transition-colors"
                >
                  Reset Defaults
                </button>
              </div>

              {/* Toxin Selector Chips */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-neutral-300">1. AGENT / CHEMICAL COMPONENT</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {Object.values(GLOBAL_TOXIN_CATALOG).map(tox => {
                    const isSel = tox.id === currentToxinId;
                    return (
                      <button
                        key={tox.id}
                        type="button"
                        data-testid={`btn-toxin-${tox.id}`}
                        onClick={() => setCurrentToxinId(tox.id)}
                        className={`p-2.5 rounded-xl text-left border transition-all ${
                          isSel
                            ? 'bg-red-950 border-red-500 text-white shadow-[0_0_12px_rgba(239,68,68,0.4)]'
                            : 'bg-neutral-900/60 border-neutral-800 text-neutral-400 hover:bg-neutral-800 hover:text-white'
                        }`}
                      >
                        <span className="font-bold text-xs block truncate">{tox.name}</span>
                        <span className="text-[10px] text-neutral-400 block mt-0.5">{tox.categoryLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Detonation Payload Stepper */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-bold text-neutral-300">2. EXPLOSIVE DETONATION PAYLOAD</label>
                  <span className="text-sm font-bold text-red-400">{currentPayloadKg.toLocaleString()} KG (~{(currentPayloadKg * 2.20462).toFixed(0).toLocaleString()} LBS)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="btn-payload-sub-1000"
                    onClick={() => setCurrentPayloadKg(Math.max(50, currentPayloadKg - 1000))}
                    className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 font-bold border border-neutral-800"
                  >
                    -1,000 kg
                  </button>
                  <button
                    type="button"
                    data-testid="btn-payload-sub-100"
                    onClick={() => setCurrentPayloadKg(Math.max(50, currentPayloadKg - 100))}
                    className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 font-bold border border-neutral-800"
                  >
                    -100 kg
                  </button>
                  <div className="flex-1 text-center font-bold text-white bg-black/60 py-1.5 rounded-lg border border-neutral-800">
                    {currentPayloadKg} KG
                  </div>
                  <button
                    type="button"
                    data-testid="btn-payload-add-100"
                    onClick={() => setCurrentPayloadKg(Math.min(100000, currentPayloadKg + 100))}
                    className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 font-bold border border-neutral-800"
                  >
                    +100 kg
                  </button>
                  <button
                    type="button"
                    data-testid="btn-payload-add-1000"
                    onClick={() => setCurrentPayloadKg(Math.min(100000, currentPayloadKg + 1000))}
                    className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 font-bold border border-neutral-800"
                  >
                    +1,000 kg
                  </button>
                </div>
              </div>

              {/* Wind Speed Stepper */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-bold text-neutral-300">3. SURFACE WIND SPEED</label>
                  <span className="text-sm font-bold text-amber-300">{currentWindSpeedKts.toFixed(1)} KTS ({(currentWindSpeedKts * 1.15078).toFixed(1)} MPH)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="btn-wind-sub-5"
                    onClick={() => setCurrentWindSpeedKts(Math.max(1, currentWindSpeedKts - 5))}
                    className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 font-bold border border-neutral-800"
                  >
                    -5 kts
                  </button>
                  <button
                    type="button"
                    data-testid="btn-wind-sub-1"
                    onClick={() => setCurrentWindSpeedKts(Math.max(1, currentWindSpeedKts - 1))}
                    className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 font-bold border border-neutral-800"
                  >
                    -1 kt
                  </button>
                  <div className="flex-1 text-center font-bold text-white bg-black/60 py-1.5 rounded-lg border border-neutral-800">
                    {currentWindSpeedKts} KNOTS
                  </div>
                  <button
                    type="button"
                    data-testid="btn-wind-add-1"
                    onClick={() => setCurrentWindSpeedKts(Math.min(60, currentWindSpeedKts + 1))}
                    className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 font-bold border border-neutral-800"
                  >
                    +1 kt
                  </button>
                  <button
                    type="button"
                    data-testid="btn-wind-add-5"
                    onClick={() => setCurrentWindSpeedKts(Math.min(60, currentWindSpeedKts + 5))}
                    className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 font-bold border border-neutral-800"
                  >
                    +5 kts
                  </button>
                </div>
              </div>

              {/* Wind Direction Compass Buttons */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-bold text-neutral-300">4. WIND ORIGIN HEADING (BLOWING TOWARD {simulation.downwindBearingDeg}°)</label>
                  <span className="text-sm font-bold text-cyan-300">{currentWindDirDeg}° ({WIND_DIRECTIONS.find(w => Math.abs(w.deg - currentWindDirDeg) < 12)?.label || 'DIR'})</span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                  {WIND_DIRECTIONS.map(dir => {
                    const isSel = Math.abs(dir.deg - currentWindDirDeg) < 6;
                    return (
                      <button
                        key={dir.label}
                        type="button"
                        data-testid={`btn-dir-${dir.label}`}
                        onClick={() => setCurrentWindDirDeg(dir.deg)}
                        className={`py-1.5 px-2 rounded-lg text-center font-bold text-xs transition-all border ${
                          isSel
                            ? 'bg-cyan-950 border-cyan-400 text-cyan-200 shadow-[0_0_10px_rgba(6,182,212,0.4)]'
                            : 'bg-neutral-900/70 border-neutral-800 text-neutral-400 hover:bg-neutral-800 hover:text-white'
                        }`}
                      >
                        {dir.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stability Class Chips */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-neutral-300">5. PASQUILL-GIFFORD STABILITY CLASS</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {STABILITY_CLASSES.map(st => {
                    const isSel = st.id === currentStability;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        data-testid={`btn-stability-${st.id}`}
                        onClick={() => setCurrentStability(st.id)}
                        className={`p-2 rounded-xl text-left border transition-all ${
                          isSel
                            ? 'bg-amber-950 border-amber-500 text-white shadow-[0_0_10px_rgba(245,158,11,0.3)]'
                            : 'bg-neutral-900/60 border-neutral-800 text-neutral-400 hover:bg-neutral-800 hover:text-white'
                        }`}
                      >
                        <span className="font-bold text-xs block text-white">{st.label}</span>
                        <span className="text-[9px] text-neutral-400 block mt-0.5">{st.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-5 py-3 bg-neutral-900/90 border-t border-neutral-800 shrink-0 text-xs">
          <div className="flex items-center gap-2 text-neutral-400">
            <span className="text-red-400">☣️ SPHINX C2:</span>
            <span>Continuous atmospheric soundings via Open-Meteo & USGS meteorological nodes.</span>
          </div>
          <button
            type="button"
            data-testid="btn-dismiss-toxic-modal"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold transition-colors"
          >
            DISMISS SENTINEL
          </button>
        </div>

      </div>
    </div>
  );
};

export default ToxicDetonationModal;
