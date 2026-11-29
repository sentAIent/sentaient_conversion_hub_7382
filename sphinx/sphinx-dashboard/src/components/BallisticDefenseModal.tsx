"use client";
import React, { useState } from 'react';
import {
  X,
  Shield,
  Crosshair,
  AlertOctagon,
  Radar,
  Radio,
  Clock,
  Compass,
  MapPin,
  CheckCircle2,
  Zap
} from 'lucide-react';
import {
  BallisticDefenseEngine,
  THREAT_CATALOG,
  DEFENSE_CATALOG,
  ThreatClassification,
  DefenseSystemType,
  InterceptSolution
} from '../lib/defense/ballisticDefenseEngine';

interface BallisticDefenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToBattery?: (coords: [number, number]) => void;
  batteryCoords?: [number, number];
}

export const BallisticDefenseModal: React.FC<BallisticDefenseModalProps> = ({
  isOpen,
  onClose,
  onFlyToBattery,
  batteryCoords = [-104.9903, 39.7392]
}) => {
  const [selectedThreatKey, setSelectedThreatKey] = useState<ThreatClassification>('SCUD_B_BALLISTIC');
  const [selectedBatteryKey, setSelectedBatteryKey] = useState<DefenseSystemType>('PATRIOT_PAC3_MSE');
  const [threatDistanceKm, setThreatDistanceKm] = useState<number>(75);
  const [inboundBearingDeg, setInboundBearingDeg] = useState<number>(55);

  if (!isOpen) return null;

  const currentThreat = THREAT_CATALOG[selectedThreatKey];
  const currentBattery = DEFENSE_CATALOG[selectedBatteryKey];

  const solution: InterceptSolution = BallisticDefenseEngine.calculateSolution(
    currentThreat,
    currentBattery,
    batteryCoords,
    inboundBearingDeg,
    threatDistanceKm
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl max-h-[92vh] bg-neutral-950 border border-emerald-500/40 rounded-xl shadow-[0_0_30px_rgba(16,185,129,0.25)] flex flex-col overflow-hidden text-gray-200 font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-neutral-900/70">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <Shield className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wide">
                  BALLISTIC MISSILE DEFENSE & C-RAM INTERCEPT SUITE
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 font-semibold">
                  RCS / POO TRIANGULATION
                </span>
              </div>
              <p className="text-[11px] font-mono text-emerald-400/80">
                Point-of-Origin (POO) Back-Azimuth • Kinetic Intercept Envelopes • Debris Footprint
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

        {/* Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
          
          {/* Threat Classification Selector Chips */}
          <div>
            <label className="text-[11px] font-mono text-gray-400 block mb-1.5 uppercase tracking-wider">
              1. Inbound Incursion Target / Ballistic Threat Profile
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(THREAT_CATALOG) as ThreatClassification[]).map(key => {
                const threat = THREAT_CATALOG[key];
                return (
                  <button
                    key={key}
                    type="button"
                    data-testid={`bmd-threat-chip-${key.toLowerCase()}`}
                    onClick={() => setSelectedThreatKey(key)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono border transition-all flex items-center gap-1.5 ${
                      selectedThreatKey === key
                        ? 'bg-red-950/80 border-red-500 text-red-200 shadow-[0_0_12px_rgba(239,68,68,0.3)] font-bold'
                        : 'bg-black/40 border-white/10 text-gray-400 hover:border-red-500/40 hover:text-gray-200'
                    }`}
                  >
                    <AlertOctagon className="w-3.5 h-3.5 text-red-400" />
                    <span>{threat.name}</span>
                    <span className="text-[9px] opacity-75">(Mach {threat.burnoutVelocityMach})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Defense Battery Profile Selector Chips */}
          <div>
            <label className="text-[11px] font-mono text-gray-400 block mb-1.5 uppercase tracking-wider">
              2. Active Defensive Interceptor Battery System
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(DEFENSE_CATALOG) as DefenseSystemType[]).map(key => {
                const battery = DEFENSE_CATALOG[key];
                return (
                  <button
                    key={key}
                    type="button"
                    data-testid={`bmd-battery-chip-${key.toLowerCase()}`}
                    onClick={() => setSelectedBatteryKey(key)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-mono border transition-all flex items-center gap-1.5 ${
                      selectedBatteryKey === key
                        ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.3)] font-bold'
                        : 'bg-black/40 border-white/10 text-gray-400 hover:border-emerald-500/40 hover:text-gray-200'
                    }`}
                  >
                    <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{battery.name}</span>
                    <span className="text-[9px] opacity-75">[{battery.maxEngagementRadiusKm}km Dome]</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Steppers: Standoff Distance & Inbound Bearing (Zero-Slider) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
            <div className="p-3 rounded-xl bg-neutral-900/60 border border-white/10 space-y-1.5">
              <div className="flex justify-between text-gray-400">
                <span>Threat Standoff Distance:</span>
                <strong className="text-white">{threatDistanceKm} km</strong>
              </div>
              <div className="flex gap-1.5">
                {[-25, -5, +5, +25].map(delta => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => setThreatDistanceKm(p => Math.max(5, Math.min(currentThreat.maxRangeKm, p + delta)))}
                    className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-emerald-500/50 text-emerald-300 font-bold transition-all"
                  >
                    {delta > 0 ? `+${delta}km` : `${delta}km`}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-neutral-900/60 border border-white/10 space-y-1.5">
              <div className="flex justify-between text-gray-400">
                <span>Inbound Azimuth Angle:</span>
                <strong className="text-white">{inboundBearingDeg}°</strong>
              </div>
              <div className="flex gap-1.5">
                {[-30, -10, +10, +30].map(delta => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => setInboundBearingDeg(p => (p + delta + 360) % 360)}
                    className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-emerald-500/50 text-emerald-300 font-bold transition-all"
                  >
                    {delta > 0 ? `+${delta}°` : `${delta}°`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Intercept Solution Telemetry HUD */}
          <div className="p-4 rounded-xl border border-emerald-500/30 bg-neutral-900/70 space-y-3 font-mono">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <Radar className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-white uppercase">
                  Kinetic Intercept & Radar Tracking Telemetry
                </h3>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                solution.interceptStatus === 'OPTIMAL_INTERCEPT'
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                  : solution.interceptStatus === 'MARGINAL_BURNOUT'
                  ? 'bg-amber-950 text-amber-300 border-amber-600'
                  : 'bg-red-950 text-red-300 border-red-600'
              }`}>
                {solution.interceptStatus.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">RCS DETECTION RANGE</span>
                <span className="text-emerald-300 font-bold">{solution.rcsDetectionRangeKm} km</span>
                <span className="text-[9px] text-gray-500 block">RCS: {currentThreat.rcsM2} m²</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">TIME TO INTERCEPT</span>
                <span className="text-amber-300 font-bold">{solution.timeToInterceptSec} seconds</span>
                <span className="text-[9px] text-gray-500 block">Impact: {solution.timeToImpactSec}s</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">INTERCEPT ALTITUDE</span>
                <span className="text-sky-300 font-bold">{solution.interceptAltitudeKm} km</span>
                <span className="text-[9px] text-gray-500 block">Apogee: {currentThreat.apogeeKm} km</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">DUAL SALVO P(KILL)</span>
                <span className="text-emerald-400 font-bold">{solution.overallKillProbability}%</span>
                <span className="text-[9px] text-gray-500 block">{currentBattery.salvoDoctrine}</span>
              </div>
            </div>

            {/* Point-of-Origin (POO) & Debris Hazard Footprint */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
              <div className="p-2.5 rounded bg-black/60 border border-red-800/40">
                <span className="text-[10px] text-red-400 font-bold block mb-0.5">
                  POINT-OF-ORIGIN (POO) LAUNCH COORDINATES
                </span>
                <div className="text-white font-bold">
                  {solution.pooCoordinates[1].toFixed(4)}°N, {Math.abs(solution.pooCoordinates[0]).toFixed(4)}°W
                </div>
                <span className="text-[10px] text-gray-400">
                  Back-azimuth: {((inboundBearingDeg + 180) % 360)}° at distance of {threatDistanceKm + 15} km
                </span>
              </div>

              <div className="p-2.5 rounded bg-black/60 border border-amber-800/40">
                <span className="text-[10px] text-amber-400 font-bold block mb-0.5">
                  DEBRIS FALLOUT HAZARD FOOTPRINT
                </span>
                <div className="text-white font-bold">
                  {solution.debrisEllipseMajorKm} km × {solution.debrisEllipseMinorKm} km
                </div>
                <span className="text-[10px] text-gray-400">
                  Kinetic warhead fragmentation dispersal ellipse centered at intercept midpoint
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-white/10 bg-neutral-900/70 text-xs font-mono">
          <button
            type="button"
            data-testid="bmd-fly-btn"
            onClick={() => onFlyToBattery && onFlyToBattery(batteryCoords)}
            className="px-3 py-1.5 rounded-lg bg-emerald-900/60 hover:bg-emerald-800 text-emerald-200 border border-emerald-600/40 font-bold transition-all flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>CENTER DEFENSE BATTERY ON MAP</span>
          </button>

          <button
            type="button"
            data-testid="bmd-done-btn"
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

export default BallisticDefenseModal;
