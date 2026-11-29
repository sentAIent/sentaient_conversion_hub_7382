"use client";
import React, { useState } from 'react';
import {
  X,
  Compass,
  AlertTriangle,
  Layers,
  Search,
  Radio,
  Wind,
  ShieldCheck,
  CheckCircle2,
  Navigation,
  MapPin,
  ChevronRight,
  Gauge
} from 'lucide-react';
import {
  CaveSpeleologyEngine,
  KNOWN_CAVE_SYSTEMS,
  PROBABLE_UNKNOWN_CAVE_ZONES,
  KnownCaveSystem,
  ProbableUnknownCaveZone,
  CaveLithology
} from '../lib/geo/caveSpeleologyEngine';

interface CaveSpeleologyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToCave?: (coords: [number, number]) => void;
}

export const CaveSpeleologyModal: React.FC<CaveSpeleologyModalProps> = ({
  isOpen,
  onClose,
  onFlyToCave
}) => {
  const [activeTab, setActiveTab] = useState<'KNOWN' | 'PROBABLE' | 'SLAM_GAS'>('KNOWN');
  const [selectedLithology, setSelectedLithology] = useState<CaveLithology | 'ALL'>('ALL');
  const [selectedCave, setSelectedCave] = useState<KnownCaveSystem>(KNOWN_CAVE_SYSTEMS[0]);
  const [minKspiThreshold, setMinKspiThreshold] = useState<number>(75);
  const [selectedZone, setSelectedZone] = useState<ProbableUnknownCaveZone>(PROBABLE_UNKNOWN_CAVE_ZONES[0]);

  // Micro-LIDAR SLAM & Gas Telemetry Stepper State
  const [distanceMeters, setDistanceMeters] = useState<number>(350);
  const [elapsedMinutes, setElapsedMinutes] = useState<number>(45);
  const [o2Pct, setO2Pct] = useState<number>(20.4);
  const [ch4Ppm, setCh4Ppm] = useState<number>(450);
  const [coPpm, setCoPpm] = useState<number>(8);
  const [h2sPpm, setH2sPpm] = useState<number>(1);

  if (!isOpen) return null;

  const filteredCaves = KNOWN_CAVE_SYSTEMS.filter(
    c => selectedLithology === 'ALL' || c.lithology === selectedLithology
  );

  const filteredZones = PROBABLE_UNKNOWN_CAVE_ZONES.filter(
    z => z.kspiScore >= minKspiThreshold
  );

  const slamDrift = CaveSpeleologyEngine.calculateSlamDrift(distanceMeters, elapsedMinutes);
  const meshRelaySpecs = CaveSpeleologyEngine.calculateRelayHopSpacing(selectedCave.lithology);
  const airStatus = CaveSpeleologyEngine.evaluateAtmosphericSafety(o2Pct, ch4Ppm, coPpm, h2sPpm);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-4xl max-h-[92vh] bg-neutral-950 border border-emerald-500/40 rounded-xl shadow-[0_0_30px_rgba(16,185,129,0.25)] flex flex-col overflow-hidden text-gray-200 font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-neutral-900/70">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <Compass className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wide">
                  SUBTERRANEAN SPELEOLOGY & PREDICTIVE CAVE SUITE
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 font-semibold">
                  KSPI KARST VOID SOLVER
                </span>
              </div>
              <p className="text-[11px] font-mono text-emerald-400/80">
                Known Subterranean Networks • Karst Speleogenesis Probability Index (KSPI) • Micro-LIDAR SLAM
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-white/10 bg-black/40 px-5 pt-2 gap-2 text-xs font-mono">
          <button
            type="button"
            data-testid="cave-tab-known"
            onClick={() => setActiveTab('KNOWN')}
            className={`px-3 py-2 rounded-t-lg border-t border-x transition-colors flex items-center gap-2 ${
              activeTab === 'KNOWN'
                ? 'bg-neutral-900 border-emerald-500/50 text-emerald-300 font-semibold shadow-sm'
                : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>KNOWN CAVE SYSTEMS ({KNOWN_CAVE_SYSTEMS.length})</span>
          </button>

          <button
            type="button"
            data-testid="cave-tab-probable"
            onClick={() => setActiveTab('PROBABLE')}
            className={`px-3 py-2 rounded-t-lg border-t border-x transition-colors flex items-center gap-2 ${
              activeTab === 'PROBABLE'
                ? 'bg-neutral-900 border-amber-500/50 text-amber-300 font-semibold shadow-sm'
                : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>PROBABLE UNKNOWN CAVES (KSPI)</span>
          </button>

          <button
            type="button"
            data-testid="cave-tab-slam"
            onClick={() => setActiveTab('SLAM_GAS')}
            className={`px-3 py-2 rounded-t-lg border-t border-x transition-colors flex items-center gap-2 ${
              activeTab === 'SLAM_GAS'
                ? 'bg-neutral-900 border-cyan-500/50 text-cyan-300 font-semibold shadow-sm'
                : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5'
            }`}
          >
            <Gauge className="w-3.5 h-3.5" />
            <span>MICRO-LIDAR SLAM & GAS TRIAGE</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
          
          {/* TAB 1: KNOWN CAVE SYSTEMS */}
          {activeTab === 'KNOWN' && (
            <div className="space-y-4">
              {/* Lithology Filter Chips */}
              <div>
                <label className="text-[11px] font-mono text-gray-400 block mb-1.5 uppercase tracking-wider">
                  Filter by Bedrock Formation Lithology
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(['ALL', 'LIMESTONE_KARST', 'DOLOMITE', 'BASALT_LAVA_TUBE', 'HARDENED_GRANITE_BUNKER'] as const).map(lith => (
                    <button
                      key={lith}
                      type="button"
                      data-testid={`cave-lith-chip-${lith.toLowerCase()}`}
                      onClick={() => setSelectedLithology(lith)}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono border transition-all ${
                        selectedLithology === lith
                          ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.3)] font-semibold'
                          : 'bg-black/40 border-white/10 text-gray-400 hover:border-emerald-500/40 hover:text-gray-200'
                      }`}
                    >
                      {lith.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grid: Caves List & Selected Detail */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* List Column */}
                <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                  {filteredCaves.map(cave => (
                    <div
                      key={cave.id}
                      onClick={() => setSelectedCave(cave)}
                      className={`p-3 rounded-lg border cursor-pointer transition-all ${
                        selectedCave.id === cave.id
                          ? 'bg-emerald-950/40 border-emerald-500/80 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                          : 'bg-neutral-900/50 border-white/10 hover:border-emerald-500/30'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-white text-xs">{cave.name}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/60 text-emerald-400 border border-emerald-800/40">
                          {cave.state}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] font-mono text-gray-400">
                        <span>Length: <strong className="text-white">{cave.surveyedLengthKm} km</strong></span>
                        <span>Depth: <strong className="text-white">-{cave.verticalDepthMeters} m</strong></span>
                        <span className="text-[10px] text-emerald-300">{cave.lithology.replace(/_/g, ' ')}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Selected Cave Detail Card */}
                <div className="p-4 rounded-xl border border-emerald-500/30 bg-neutral-900/60 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between border-b border-white/10 pb-2">
                      <div>
                        <h3 className="text-sm font-bold text-white">{selectedCave.name}</h3>
                        <p className="text-[11px] font-mono text-emerald-400">{selectedCave.state}, {selectedCave.country}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-900/50 text-emerald-300 border border-emerald-600/50">
                        {selectedCave.surveyGrade}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                      <div className="p-2 rounded bg-black/40 border border-white/5">
                        <span className="text-gray-400 block text-[10px]">COORDINATES</span>
                        <span className="text-white font-bold">{selectedCave.coordinates[1].toFixed(4)}°N, {Math.abs(selectedCave.coordinates[0]).toFixed(4)}°W</span>
                      </div>
                      <div className="p-2 rounded bg-black/40 border border-white/5">
                        <span className="text-gray-400 block text-[10px]">ENTRANCE TYPE</span>
                        <span className="text-white font-bold">{selectedCave.entranceType.replace(/_/g, ' ')}</span>
                      </div>
                      <div className="p-2 rounded bg-black/40 border border-white/5">
                        <span className="text-gray-400 block text-[10px]">SURVEYED LENGTH</span>
                        <span className="text-emerald-300 font-bold">{selectedCave.surveyedLengthKm} km ({(selectedCave.surveyedLengthKm * 0.621371).toFixed(1)} mi)</span>
                      </div>
                      <div className="p-2 rounded bg-black/40 border border-white/5">
                        <span className="text-gray-400 block text-[10px]">MAX VERTICAL DROP</span>
                        <span className="text-amber-300 font-bold">-{selectedCave.verticalDepthMeters} m (-{(selectedCave.verticalDepthMeters * 3.28084).toFixed(0)} ft)</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono text-gray-400 block mb-1">IDENTIFIED HAZARDS</span>
                      <div className="flex flex-wrap gap-1">
                        {selectedCave.hazards.map((h, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-red-950/40 border border-red-800/40 text-red-300 text-[10px] font-mono">
                            ⚠️ {h}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="p-2.5 rounded bg-black/50 border border-white/5 text-[11px] text-gray-300 italic">
                      "{selectedCave.tacticalNotes}"
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex justify-end">
                    <button
                      type="button"
                      data-testid="cave-fly-btn"
                      onClick={() => onFlyToCave && onFlyToCave(selectedCave.coordinates)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold transition-all shadow-[0_0_12px_rgba(16,185,129,0.4)] flex items-center gap-1.5"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>FOCUS CAVE ON MAP</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PROBABLE UNKNOWN CAVES (KSPI) */}
          {activeTab === 'PROBABLE' && (
            <div className="space-y-4">
              {/* Formula and Confidence Threshold Selector */}
              <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-950/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-amber-400 font-bold font-mono text-xs uppercase">
                      Karst Speleogenesis Probability Index (KSPI)
                    </span>
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-black/60 text-amber-300 border border-amber-600/40">
                      Predictive Model
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-300 font-mono">
                    KSPI = 0.30·Lithology + 0.25·Dolines + 0.20·Sinking Streams + 0.15·Fault Fractures + 0.10·Gradient
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-mono text-gray-400">Min Confidence:</span>
                  {[60, 75, 85].map(thresh => (
                    <button
                      key={thresh}
                      type="button"
                      data-testid={`kspi-thresh-chip-${thresh}`}
                      onClick={() => setMinKspiThreshold(thresh)}
                      className={`px-2 py-1 rounded text-[10px] font-mono border transition-all ${
                        minKspiThreshold === thresh
                          ? 'bg-amber-950 border-amber-400 text-amber-200 font-bold shadow-[0_0_8px_rgba(245,158,11,0.3)]'
                          : 'bg-black/40 border-white/10 text-gray-400 hover:text-white'
                      }`}
                    >
                      ≥{thresh}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Probable Candidate Zones Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                  {filteredZones.map(zone => (
                    <div
                      key={zone.id}
                      onClick={() => setSelectedZone(zone)}
                      className={`p-3 rounded-lg border cursor-pointer transition-all ${
                        selectedZone.id === zone.id
                          ? 'bg-amber-950/40 border-amber-500/80 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                          : 'bg-neutral-900/50 border-white/10 hover:border-amber-500/30'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-white text-xs">{zone.name}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/60 text-amber-400 border border-amber-800/40 font-bold">
                          {zone.kspiScore}% KSPI
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-gray-400 mb-1">
                        Region: <span className="text-gray-200">{zone.region}</span>
                      </div>
                      <div className="flex items-center gap-3 text-[10px] font-mono text-amber-300/80">
                        <span>Pred. Depth: ~{zone.predictedDepthMeters}m</span>
                        <span>Potential: ~{zone.predictedPassagePotentialKm} km</span>
                        <span className="text-white">Conf: {zone.confidence}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Selected Probable Zone Detailed Breakdown */}
                <div className="p-4 rounded-xl border border-amber-500/30 bg-neutral-900/60 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between border-b border-white/10 pb-2">
                      <div>
                        <h3 className="text-sm font-bold text-white">{selectedZone.name}</h3>
                        <p className="text-[11px] font-mono text-amber-400">{selectedZone.region}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-amber-950/80 text-amber-300 border border-amber-600/60 font-bold">
                        {selectedZone.kspiScore}% Probability
                      </span>
                    </div>

                    {/* Scientific Factor Breakdown Bars (Rendered with custom styled div bars, 0 sliders) */}
                    <div className="space-y-1.5 font-mono text-[10px]">
                      <div className="flex items-center justify-between text-gray-300">
                        <span>Soluble Lithology Purity</span>
                        <span className="text-amber-300">{selectedZone.lithologyScore}%</span>
                      </div>
                      <div className="h-1.5 bg-black/60 rounded-full overflow-hidden border border-white/5">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${selectedZone.lithologyScore}%` }} />
                      </div>

                      <div className="flex items-center justify-between text-gray-300">
                        <span>Doline Depression Density</span>
                        <span className="text-amber-300">{selectedZone.dolineDensityScore}%</span>
                      </div>
                      <div className="h-1.5 bg-black/60 rounded-full overflow-hidden border border-white/5">
                        <div className="h-full bg-amber-500 rounded-full" style={{ width: `${selectedZone.dolineDensityScore}%` }} />
                      </div>

                      <div className="flex items-center justify-between text-gray-300">
                        <span>Sinking Streams & Resurgences</span>
                        <span className="text-amber-300">{selectedZone.hydroSinkingStreamScore}%</span>
                      </div>
                      <div className="h-1.5 bg-black/60 rounded-full overflow-hidden border border-white/5">
                        <div className="h-full bg-cyan-500 rounded-full" style={{ width: `${selectedZone.hydroSinkingStreamScore}%` }} />
                      </div>

                      <div className="flex items-center justify-between text-gray-300">
                        <span>Fault Fracture Trace Intersections</span>
                        <span className="text-amber-300">{selectedZone.fractureDensityScore}%</span>
                      </div>
                      <div className="h-1.5 bg-black/60 rounded-full overflow-hidden border border-white/5">
                        <div className="h-full bg-purple-500 rounded-full" style={{ width: `${selectedZone.fractureDensityScore}%` }} />
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono text-gray-400 block mb-1">FIELD GEOLOGICAL INDICATORS</span>
                      <ul className="space-y-1 text-[11px] text-gray-300">
                        {selectedZone.indicators.map((ind, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="text-amber-400 mt-0.5">•</span>
                            <span>{ind}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex justify-end">
                    <button
                      type="button"
                      data-testid="probable-zone-fly-btn"
                      onClick={() => onFlyToCave && onFlyToCave(selectedZone.centroidCoordinates)}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-mono text-xs font-bold transition-all shadow-[0_0_12px_rgba(245,158,11,0.4)] flex items-center gap-1.5"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>FOCUS PROBABLE VOID ON MAP</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MICRO-LIDAR SLAM & ATMOSPHERIC TRIAGE */}
          {activeTab === 'SLAM_GAS' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* Micro-LIDAR SLAM Dead Reckoning Controls (Discrete Steppers Only) */}
                <div className="p-4 rounded-xl border border-cyan-500/30 bg-neutral-900/60 space-y-3">
                  <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                    <Navigation className="w-4 h-4 text-cyan-400" />
                    <h3 className="text-xs font-bold text-white uppercase font-mono">
                      Non-GPS Dead Reckoning & INS Drift
                    </h3>
                  </div>

                  <div className="space-y-3 text-xs font-mono">
                    <div>
                      <div className="flex justify-between text-gray-400 mb-1">
                        <span>Distance Traveled Underground:</span>
                        <strong className="text-white">{distanceMeters} meters</strong>
                      </div>
                      <div className="flex gap-2">
                        {[-100, -25, +25, +100].map(delta => (
                          <button
                            key={delta}
                            type="button"
                            onClick={() => setDistanceMeters(prev => Math.max(25, prev + delta))}
                            className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-cyan-500/50 text-cyan-300 font-bold transition-all"
                          >
                            {delta > 0 ? `+${delta}m` : `${delta}m`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-gray-400 mb-1">
                        <span>Subsurface Elapsed Time:</span>
                        <strong className="text-white">{elapsedMinutes} minutes</strong>
                      </div>
                      <div className="flex gap-2">
                        {[-15, -5, +5, +15].map(delta => (
                          <button
                            key={delta}
                            type="button"
                            onClick={() => setElapsedMinutes(prev => Math.max(5, prev + delta))}
                            className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-cyan-500/50 text-cyan-300 font-bold transition-all"
                          >
                            {delta > 0 ? `+${delta}m` : `${delta}m`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-2.5 rounded bg-black/50 border border-cyan-500/30 flex justify-between items-center">
                      <div>
                        <span className="text-[10px] text-gray-400 block">ESTIMATED EKF INS DRIFT</span>
                        <span className="text-sm font-bold text-cyan-300">±{slamDrift} meters</span>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-700/50">
                        LIDAR Point Cloud Aligned
                      </span>
                    </div>

                    <div className="p-2.5 rounded bg-black/50 border border-white/5 space-y-1">
                      <span className="text-[10px] text-gray-400 block">RF MESH THROUGH-THE-EARTH HOP SPACING</span>
                      <div className="flex justify-between text-gray-200">
                        <span>Max Node Distance:</span>
                        <strong className="text-emerald-300">{meshRelaySpecs.maxHopMeters} meters</strong>
                      </div>
                      <div className="flex justify-between text-gray-200">
                        <span>Recommended Protocol:</span>
                        <strong className="text-white">{meshRelaySpecs.recommendedFreq}</strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Atmospheric Gas Sensor Triage */}
                <div className="p-4 rounded-xl border border-white/10 bg-neutral-900/60 space-y-3">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <div className="flex items-center gap-2">
                      <Wind className="w-4 h-4 text-emerald-400" />
                      <h3 className="text-xs font-bold text-white uppercase font-mono">
                        Subterranean Atmospheric Triage
                      </h3>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                      airStatus === 'SAFE'
                        ? 'bg-emerald-950/80 text-emerald-300 border-emerald-600/50'
                        : airStatus === 'VENTILATION_REQUIRED'
                        ? 'bg-amber-950/80 text-amber-300 border-amber-600/50'
                        : 'bg-red-950/80 text-red-300 border-red-600/50'
                    }`}>
                      {airStatus.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                    <div className="p-2 rounded bg-black/40 border border-white/5">
                      <div className="flex justify-between text-gray-400 text-[10px] mb-1">
                        <span>OXYGEN (O2)</span>
                        <span className={o2Pct < 19.5 ? 'text-red-400' : 'text-emerald-300'}>{o2Pct.toFixed(1)}%</span>
                      </div>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => setO2Pct(p => Math.max(14, p - 0.5))} className="flex-1 py-0.5 rounded bg-neutral-800 text-gray-300 hover:text-white">-0.5</button>
                        <button type="button" onClick={() => setO2Pct(p => Math.min(22, p + 0.5))} className="flex-1 py-0.5 rounded bg-neutral-800 text-gray-300 hover:text-white">+0.5</button>
                      </div>
                    </div>

                    <div className="p-2 rounded bg-black/40 border border-white/5">
                      <div className="flex justify-between text-gray-400 text-[10px] mb-1">
                        <span>METHANE (CH4)</span>
                        <span className={ch4Ppm > 2500 ? 'text-amber-400' : 'text-emerald-300'}>{ch4Ppm} ppm</span>
                      </div>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => setCh4Ppm(p => Math.max(0, p - 250))} className="flex-1 py-0.5 rounded bg-neutral-800 text-gray-300 hover:text-white">-250</button>
                        <button type="button" onClick={() => setCh4Ppm(p => p + 250)} className="flex-1 py-0.5 rounded bg-neutral-800 text-gray-300 hover:text-white">+250</button>
                      </div>
                    </div>

                    <div className="p-2 rounded bg-black/40 border border-white/5">
                      <div className="flex justify-between text-gray-400 text-[10px] mb-1">
                        <span>CARBON MONOXIDE</span>
                        <span className={coPpm > 25 ? 'text-red-400' : 'text-emerald-300'}>{coPpm} ppm</span>
                      </div>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => setCoPpm(p => Math.max(0, p - 5))} className="flex-1 py-0.5 rounded bg-neutral-800 text-gray-300 hover:text-white">-5</button>
                        <button type="button" onClick={() => setCoPpm(p => p + 5)} className="flex-1 py-0.5 rounded bg-neutral-800 text-gray-300 hover:text-white">+5</button>
                      </div>
                    </div>

                    <div className="p-2 rounded bg-black/40 border border-white/5">
                      <div className="flex justify-between text-gray-400 text-[10px] mb-1">
                        <span>HYDROGEN SULFIDE</span>
                        <span className={h2sPpm > 5 ? 'text-red-400' : 'text-emerald-300'}>{h2sPpm} ppm</span>
                      </div>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => setH2sPpm(p => Math.max(0, p - 2))} className="flex-1 py-0.5 rounded bg-neutral-800 text-gray-300 hover:text-white">-2</button>
                        <button type="button" onClick={() => setH2sPpm(p => p + 2)} className="flex-1 py-0.5 rounded bg-neutral-800 text-gray-300 hover:text-white">+2</button>
                      </div>
                    </div>
                  </div>

                  <div className="p-2.5 rounded bg-black/50 border border-white/5 text-[11px] text-gray-300">
                    <span className="text-gray-400 font-bold block mb-1">OPERATIONAL RECOMMENDATION:</span>
                    {airStatus === 'SAFE' && (
                      <span className="text-emerald-300">Atmosphere within OSHA/NIOSH permissible exposure limits. Natural ventilation viable.</span>
                    )}
                    {airStatus === 'VENTILATION_REQUIRED' && (
                      <span className="text-amber-300">Elevated combustible or toxic gas levels. Deploy inline axial duct fan blowers before entry.</span>
                    )}
                    {airStatus === 'HAZARDOUS_SCBA' && (
                      <span className="text-red-400 font-bold">CRITICAL IDLH HAZARD: Positive-pressure Self-Contained Breathing Apparatus (SCBA) mandatory!</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-white/10 bg-neutral-900/70 text-xs font-mono">
          <span className="text-gray-400">
            {activeTab === 'KNOWN' ? `Showing ${filteredCaves.length} Surveyed Cave Portals` : activeTab === 'PROBABLE' ? `${filteredZones.length} High-Probability Karst Zones` : 'Micro-LIDAR 3D SLAM Active'}
          </span>
          <button
            type="button"
            data-testid="cave-speleology-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all shadow-md"
          >
            DISMISS
          </button>
        </div>

      </div>
    </div>
  );
};

export default CaveSpeleologyModal;
