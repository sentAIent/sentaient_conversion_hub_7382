"use client";
import React, { useState } from 'react';
import {
  X,
  Flame,
  Wind,
  Compass,
  AlertTriangle,
  ShieldAlert,
  MapPin,
  CheckCircle2,
  Navigation,
  Zap,
  Thermometer
} from 'lucide-react';
import {
  WuiFirestormEngine,
  FUEL_MODELS,
  WuiFuelClass,
  WuiFirestormSolution
} from '../lib/survival/wuiFirestormEngine';

interface WuiFirestormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToFire?: (coords: [number, number]) => void;
  fireCoords?: [number, number];
}

export const WuiFirestormModal: React.FC<WuiFirestormModalProps> = ({
  isOpen,
  onClose,
  onFlyToFire,
  fireCoords = [-120.4194, 39.2749] // Default Sierra Nevada Foothills, CA
}) => {
  const [selectedFuelKey, setSelectedFuelKey] = useState<WuiFuelClass>('CHAPARRAL_SHRUB');
  const [windSpeedKts, setWindSpeedKts] = useState<number>(35);
  const [windHeadingDeg, setWindHeadingDeg] = useState<number>(225);
  const [flameLengthFt, setFlameLengthFt] = useState<number>(60);
  const [relativeHumidityPct, setRelativeHumidityPct] = useState<number>(10);

  if (!isOpen) return null;

  const currentFuel = FUEL_MODELS[selectedFuelKey];

  const solution: WuiFirestormSolution = WuiFirestormEngine.calculateFirestorm(
    currentFuel,
    windSpeedKts,
    windHeadingDeg,
    flameLengthFt,
    relativeHumidityPct
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl max-h-[92vh] bg-neutral-950 border border-orange-500/40 rounded-xl shadow-[0_0_30px_rgba(249,115,22,0.25)] flex flex-col overflow-hidden text-gray-200 font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-neutral-900/70">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-orange-500/10 text-orange-400 border border-orange-500/30">
              <Flame className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wide">
                  WUI FIRESTORM EVACUATION & PYROCB PLUME DYNAMICS
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-orange-950/80 text-orange-300 border border-orange-700/60 font-semibold">
                  ALBINI SPOTTING SOLVER
                </span>
              </div>
              <p className="text-[11px] font-mono text-orange-400/80">
                Long-Distance Firebrand Ember Spotting • Radiant Heat Safety Separation (SSD) • PyroCb Convection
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
          
          {/* Fuel Model Selector Chips */}
          <div>
            <label className="text-[11px] font-mono text-gray-400 block mb-1.5 uppercase tracking-wider">
              1. Vegetative Fuel Model & Canopy Loading
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(FUEL_MODELS) as WuiFuelClass[]).map(key => {
                const fuel = FUEL_MODELS[key];
                return (
                  <button
                    key={key}
                    type="button"
                    data-testid={`wui-fuel-chip-${key.toLowerCase()}`}
                    onClick={() => setSelectedFuelKey(key)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-mono border transition-all flex items-center gap-1.5 ${
                      selectedFuelKey === key
                        ? 'bg-orange-950/80 border-orange-400 text-orange-200 shadow-[0_0_12px_rgba(249,115,22,0.3)] font-bold'
                        : 'bg-black/40 border-white/10 text-gray-400 hover:border-orange-500/40 hover:text-gray-200'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5 text-orange-400" />
                    <span>{fuel.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Steppers: Wind Speed & Flame Length (Zero-Slider) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
            <div className="p-3 rounded-xl bg-neutral-900/60 border border-white/10 space-y-1.5">
              <div className="flex justify-between text-gray-400">
                <span>Gust Wind Speed:</span>
                <strong className="text-white">{windSpeedKts} kts ({(windSpeedKts * 1.15078).toFixed(1)} mph)</strong>
              </div>
              <div className="flex gap-1.5">
                {[-15, -5, +5, +15].map(delta => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => setWindSpeedKts(p => Math.max(5, Math.min(80, p + delta)))}
                    className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-orange-500/50 text-orange-300 font-bold transition-all"
                  >
                    {delta > 0 ? `+${delta}kt` : `${delta}kt`}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-neutral-900/60 border border-white/10 space-y-1.5">
              <div className="flex justify-between text-gray-400">
                <span>Observed Flame Length:</span>
                <strong className="text-white">{flameLengthFt} ft ({(flameLengthFt * 0.3048).toFixed(1)} m)</strong>
              </div>
              <div className="flex gap-1.5">
                {[-20, -10, +10, +20].map(delta => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => setFlameLengthFt(p => Math.max(10, Math.min(180, p + delta)))}
                    className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-orange-500/50 text-orange-300 font-bold transition-all"
                  >
                    {delta > 0 ? `+${delta}ft` : `${delta}ft`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Wind Direction Chips */}
          <div>
            <label className="text-[11px] font-mono text-gray-400 block mb-1.5 uppercase tracking-wider">
              2. Wind Direction Blowing Toward (Heading Vector)
            </label>
            <div className="flex flex-wrap gap-1.5 font-mono">
              {[
                { label: 'N (0°)', deg: 0 },
                { label: 'NE (45°)', deg: 45 },
                { label: 'E (90°)', deg: 90 },
                { label: 'SE (135°)', deg: 135 },
                { label: 'S (180°)', deg: 180 },
                { label: 'SW (225°)', deg: 225 },
                { label: 'W (270°)', deg: 270 },
                { label: 'NW (315°)', deg: 315 }
              ].map(w => (
                <button
                  key={w.deg}
                  type="button"
                  data-testid={`wui-wind-chip-${w.deg}`}
                  onClick={() => setWindHeadingDeg(w.deg)}
                  className={`px-2.5 py-1 rounded text-[10px] border transition-all ${
                    windHeadingDeg === w.deg
                      ? 'bg-orange-950 border-orange-400 text-orange-200 font-bold'
                      : 'bg-black/40 border-white/10 text-gray-400 hover:text-white'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          {/* Firestorm Simulation Telemetry HUD */}
          <div className="p-4 rounded-xl border border-orange-500/30 bg-neutral-900/70 space-y-3 font-mono">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-400" />
                <h3 className="text-xs font-bold text-white uppercase">
                  Behavior & Evacuation Standoff Telemetry
                </h3>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                solution.evacuationStatus === 'IMMEDIATE_LIFE_SAFETY_EVAC'
                  ? 'bg-red-950 text-red-300 border-red-600 animate-pulse'
                  : solution.evacuationStatus === 'PREPARE_TO_DEPLOY_SHELTER'
                  ? 'bg-amber-950 text-amber-300 border-amber-600'
                  : 'bg-emerald-950 text-emerald-300 border-emerald-600'
              }`}>
                {solution.evacuationStatus.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">EMBER SPOTTING DISTANCE</span>
                <span className="text-orange-400 font-bold">{solution.emberSpottingDistanceKm} km Downwind</span>
                <span className="text-[9px] text-gray-500 block">Albini Long-Range Model</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">RADIANT HEAT SAFE BUFFER</span>
                <span className="text-red-300 font-bold">{solution.radiantHeatSafeDistanceMeters} meters (SSD)</span>
                <span className="text-[9px] text-gray-500 block">4× Flame Height Rule</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">FORWARD SPREAD RATE</span>
                <span className="text-amber-300 font-bold">{solution.fireSpreadRateMph} mph</span>
                <span className="text-[9px] text-gray-500 block">{solution.byramFirelineIntensityKwM.toLocaleString()} kW/m</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">PYROCB PLUME ALTITUDE</span>
                <span className="text-sky-300 font-bold">FL{Math.round(solution.pyroCbPlumeTopFt / 100)} ({solution.pyroCbPlumeTopFt} ft)</span>
                <span className="text-[9px] text-gray-500 block">{solution.dryLightningRisk.replace(/_/g, ' ')}</span>
              </div>
            </div>

            {/* Operational Directive Card */}
            <div className={`p-3 rounded-lg border flex items-start gap-2.5 ${
              solution.evacuationStatus === 'IMMEDIATE_LIFE_SAFETY_EVAC'
                ? 'bg-red-950/60 border-red-500/50 text-red-200'
                : 'bg-amber-950/60 border-amber-500/50 text-amber-200'
            }`}>
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-bold uppercase block mb-0.5">
                  CRITICAL CIVILIAN & FIRST-RESPONDER LIFE SAFETY DIRECTIVE
                </span>
                <p className="text-[11px]">{solution.recommendedShelterAction}</p>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-white/10 bg-neutral-900/70 text-xs font-mono">
          <button
            type="button"
            data-testid="wui-fly-btn"
            onClick={() => onFlyToFire && onFlyToFire(fireCoords)}
            className="px-3 py-1.5 rounded-lg bg-orange-900/60 hover:bg-orange-800 text-orange-200 border border-orange-600/40 font-bold transition-all flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>CENTER FIRESTORM & ESCAPE CORRIDOR ON MAP</span>
          </button>

          <button
            type="button"
            data-testid="wui-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold transition-all shadow-md"
          >
            DISMISS
          </button>
        </div>

      </div>
    </div>
  );
};

export default WuiFirestormModal;
