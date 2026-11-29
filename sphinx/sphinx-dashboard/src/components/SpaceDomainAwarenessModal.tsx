"use client";
import React, { useState } from 'react';
import {
  X,
  Satellite,
  ShieldAlert,
  AlertTriangle,
  Eye,
  Radio,
  Clock,
  Navigation,
  MapPin,
  CheckCircle2,
  Zap
} from 'lucide-react';
import {
  SpaceDomainAwarenessEngine,
  SDA_SATELLITE_CATALOG,
  SatelliteTarget,
  OverflightPassResult,
  ConjunctionAssessment
} from '../lib/space/spaceDomainAwarenessEngine';

interface SpaceDomainAwarenessModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToOrbit?: (coords: [number, number]) => void;
  groundCoords?: [number, number];
}

export const SpaceDomainAwarenessModal: React.FC<SpaceDomainAwarenessModalProps> = ({
  isOpen,
  onClose,
  onFlyToOrbit,
  groundCoords = [-104.9903, 39.7392] // Default Denver, CO
}) => {
  const [selectedSat, setSelectedSat] = useState<SatelliteTarget>(SDA_SATELLITE_CATALOG[0]);
  const [elevationMaskDeg, setElevationMaskDeg] = useState<number>(15);
  const [conjunctionMissDistMeters, setConjunctionMissDistMeters] = useState<number>(320);

  if (!isOpen) return null;

  const passResult: OverflightPassResult = SpaceDomainAwarenessEngine.calculatePass(
    selectedSat,
    groundCoords,
    elevationMaskDeg
  );

  const conjunction: ConjunctionAssessment = SpaceDomainAwarenessEngine.assessConjunction(
    selectedSat,
    'Cosmos-1408 Kinetic Fragment #842',
    conjunctionMissDistMeters
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl max-h-[92vh] bg-neutral-950 border border-sky-500/40 rounded-xl shadow-[0_0_30px_rgba(56,189,248,0.25)] flex flex-col overflow-hidden text-gray-200 font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-neutral-900/70">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/30">
              <Satellite className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wide">
                  SPACE DOMAIN AWARENESS & ORBITAL CONJUNCTION (SDA/COLA)
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-sky-950/80 text-sky-300 border border-sky-700/60 font-semibold">
                  SGP4 / TLE ENGINE
                </span>
              </div>
              <p className="text-[11px] font-mono text-sky-400/80">
                Adversary Optical/SAR Recon Blackout Predictor • Foster 2D Collision Probability • ASAT Standoff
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
          
          {/* Target Satellite Selection Chips */}
          <div>
            <label className="text-[11px] font-mono text-gray-400 block mb-1.5 uppercase tracking-wider">
              Select Orbital Space Target / Threat Asset
            </label>
            <div className="flex flex-wrap gap-1.5">
              {SDA_SATELLITE_CATALOG.map(sat => (
                <button
                  key={sat.id}
                  type="button"
                  data-testid={`sda-sat-chip-${sat.id}`}
                  onClick={() => setSelectedSat(sat)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono border transition-all flex items-center gap-1.5 ${
                    selectedSat.id === sat.id
                      ? 'bg-sky-950/80 border-sky-400 text-sky-200 shadow-[0_0_12px_rgba(56,189,248,0.3)] font-bold'
                      : 'bg-black/40 border-white/10 text-gray-400 hover:border-sky-500/40 hover:text-gray-200'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${sat.tacticalThreatRating === 'CRITICAL' ? 'bg-red-500' : 'bg-sky-400'}`} />
                  <span>{sat.name}</span>
                  <span className="text-[9px] opacity-75">[{sat.country}]</span>
                </button>
              ))}
            </div>
          </div>

          {/* Satellite Telemetry Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px]">
            <div className="p-2.5 rounded-lg bg-neutral-900/60 border border-white/10">
              <span className="text-gray-400 block text-[10px]">NORAD CATALOG ID</span>
              <span className="text-white font-bold">#{selectedSat.noradId}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-neutral-900/60 border border-white/10">
              <span className="text-gray-400 block text-[10px]">ORBIT ALTITUDE</span>
              <span className="text-sky-300 font-bold">{selectedSat.altitudeKm} km LEO</span>
            </div>
            <div className="p-2.5 rounded-lg bg-neutral-900/60 border border-white/10">
              <span className="text-gray-400 block text-[10px]">ORBIT INCLINATION</span>
              <span className="text-amber-300 font-bold">{selectedSat.inclinationDeg}°</span>
            </div>
            <div className="p-2.5 rounded-lg bg-neutral-900/60 border border-white/10">
              <span className="text-gray-400 block text-[10px]">VELOCITY / PERIOD</span>
              <span className="text-emerald-300 font-bold">{selectedSat.velocityKmS} km/s ({selectedSat.periodMinutes}m)</span>
            </div>
          </div>

          {/* Overflight Pass Predictor & Ground Recon Blackout Countdown */}
          <div className="p-4 rounded-xl border border-sky-500/30 bg-neutral-900/70 space-y-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-sky-400" />
                <h3 className="text-xs font-bold text-white uppercase font-mono">
                  Ground Tactical Position Overflight Pass Prediction
                </h3>
              </div>

              {/* Elevation Mask Steppers (Zero-Slider) */}
              <div className="flex items-center gap-1.5 font-mono text-[10px]">
                <span className="text-gray-400">Elevation Mask:</span>
                {[10, 15, 25, 35].map(mask => (
                  <button
                    key={mask}
                    type="button"
                    data-testid={`sda-mask-chip-${mask}`}
                    onClick={() => setElevationMaskDeg(mask)}
                    className={`px-2 py-0.5 rounded border ${
                      elevationMaskDeg === mask
                        ? 'bg-sky-900 border-sky-400 text-sky-200 font-bold'
                        : 'bg-black/40 border-white/10 text-gray-400 hover:text-white'
                    }`}
                  >
                    {mask}°
                  </button>
                ))}
              </div>
            </div>

            {/* Overflight Pass Telemetry HUD */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono">
              <div className="p-3 rounded-lg bg-black/50 border border-white/10 flex flex-col justify-between">
                <span className="text-gray-400 text-[10px]">NEXT FLYOVER IN</span>
                <span className="text-lg font-bold text-sky-300">T-{passResult.nextPassMinutes} min</span>
                <span className="text-[10px] text-gray-400">Duration: ~{passResult.passDurationMinutes} min window</span>
              </div>

              <div className="p-3 rounded-lg bg-black/50 border border-white/10 flex flex-col justify-between">
                <span className="text-gray-400 text-[10px]">MAX ELEVATION & SLANT RANGE</span>
                <span className="text-base font-bold text-amber-300">{passResult.maxElevationDeg}° Look Angle</span>
                <span className="text-[10px] text-gray-400">Slant Range: {passResult.slantRangeKm} km</span>
              </div>

              <div className={`p-3 rounded-lg border flex flex-col justify-between ${
                passResult.exposureRisk === 'IMMINENT_SURVEILLANCE'
                  ? 'bg-red-950/40 border-red-500/60 text-red-200'
                  : passResult.exposureRisk === 'MONITORED'
                  ? 'bg-amber-950/40 border-amber-500/60 text-amber-200'
                  : 'bg-emerald-950/40 border-emerald-500/60 text-emerald-200'
              }`}>
                <span className="text-[10px] uppercase font-bold tracking-wider">Surveillance Exposure Risk</span>
                <span className="text-sm font-bold">{passResult.exposureRisk.replace(/_/g, ' ')}</span>
                <span className="text-[10px] opacity-80">{selectedSat.sensorType}</span>
              </div>
            </div>

            {/* Operational Tactical Countermeasure */}
            <div className="p-3 rounded-lg bg-black/60 border border-sky-500/30 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-mono font-bold text-sky-300 uppercase block mb-0.5">
                  MANDATORY TACTICAL RECONNAISSANCE COUNTERMEASURE
                </span>
                <p className="text-[11px] text-gray-200">{passResult.countermeasure}</p>
              </div>
            </div>
          </div>

          {/* Orbital Conjunction & ASAT Kinetic Threat Assessment (COLA) */}
          <div className="p-4 rounded-xl border border-white/10 bg-neutral-900/70 space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-bold text-white uppercase font-mono">
                  Conjunction Assessment & Foster 2D Collision Risk (COLA)
                </h3>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                conjunction.riskLevel === 'RED_EVASION_MANDATORY'
                  ? 'bg-red-950 text-red-300 border-red-600'
                  : conjunction.riskLevel === 'YELLOW_CONJUNCTION_ALERT'
                  ? 'bg-amber-950 text-amber-300 border-amber-600'
                  : 'bg-emerald-950 text-emerald-300 border-emerald-600'
              }`}>
                {conjunction.riskLevel.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
              <div className="space-y-2">
                <div className="flex justify-between text-gray-400">
                  <span>Conjunction Target:</span>
                  <strong className="text-white">{conjunction.chaserSatOrDebris}</strong>
                </div>

                {/* Standoff Distance Steppers (Zero-Slider) */}
                <div>
                  <div className="flex justify-between text-gray-400 mb-1">
                    <span>Miss-Distance Standoff:</span>
                    <strong className="text-sky-300">{conjunctionMissDistMeters} meters</strong>
                  </div>
                  <div className="flex gap-1.5">
                    {[-100, -25, +25, +100].map(delta => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => setConjunctionMissDistMeters(p => Math.max(25, p + delta))}
                        className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-sky-500/50 text-sky-300 font-bold transition-all"
                      >
                        {delta > 0 ? `+${delta}m` : `${delta}m`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-black/50 border border-white/10 space-y-1.5">
                <div className="flex justify-between text-gray-300">
                  <span>Relative Closing Velocity:</span>
                  <strong className="text-red-400">{conjunction.relativeVelocityKmS} km/s (Mach 22+)</strong>
                </div>
                <div className="flex justify-between text-gray-300">
                  <span>Time to Closest Approach (TCA):</span>
                  <strong className="text-amber-300">T-{conjunction.timeToClosestApproachMin} min</strong>
                </div>
                <div className="flex justify-between text-gray-300">
                  <span>Foster 2D Collision Probability (Pc):</span>
                  <strong className="text-rose-400">{conjunction.collisionProbabilityPc.toExponential(2)}</strong>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-white/10 bg-neutral-900/70 text-xs font-mono">
          <button
            type="button"
            data-testid="sda-fly-btn"
            onClick={() => onFlyToOrbit && onFlyToOrbit(groundCoords)}
            className="px-3 py-1.5 rounded-lg bg-sky-900/60 hover:bg-sky-800 text-sky-200 border border-sky-600/40 font-bold transition-all flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>CENTER ORBIT TRACK ON MAP</span>
          </button>

          <button
            type="button"
            data-testid="sda-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold transition-all shadow-md"
          >
            DISMISS
          </button>
        </div>

      </div>
    </div>
  );
};

export default SpaceDomainAwarenessModal;
