"use client";
import React, { useState } from 'react';
import {
  X,
  BatteryCharging,
  Sun,
  Fuel,
  Zap,
  ShieldCheck,
  AlertTriangle,
  MapPin,
  CheckCircle2,
  Power,
  Sliders
} from 'lucide-react';
import {
  TacticalMicrogridEngine,
  BessCapacityPreset,
  MicrogridSolution
} from '../lib/survival/tacticalMicrogridEngine';

interface TacticalMicrogridModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToMicrogrid?: (coords: [number, number]) => void;
  hubCoords?: [number, number];
}

export const TacticalMicrogridModal: React.FC<TacticalMicrogridModalProps> = ({
  isOpen,
  onClose,
  onFlyToMicrogrid,
  hubCoords = [-104.9903, 39.7392]
}) => {
  const [selectedPreset, setSelectedPreset] = useState<BessCapacityPreset>('TACTICAL_TRAILER_50KWH');
  const [batterySocPct, setBatterySocPct] = useState<number>(65);
  const [dieselFuelGallons, setDieselFuelGallons] = useState<number>(45);
  const [isGensetRunning, setIsGensetRunning] = useState<boolean>(true);
  const [solarIrradianceWM2, setSolarIrradianceWM2] = useState<number>(850);

  if (!isOpen) return null;

  const solution: MicrogridSolution = TacticalMicrogridEngine.calculateDispatch(
    selectedPreset,
    batterySocPct,
    dieselFuelGallons,
    isGensetRunning,
    solarIrradianceWM2
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl max-h-[92vh] bg-neutral-950 border border-emerald-500/40 rounded-xl shadow-[0_0_30px_rgba(16,185,129,0.25)] flex flex-col overflow-hidden text-gray-200 font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-neutral-900/70">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <BatteryCharging className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wide">
                  EXPEDITIONARY MICROGRID & BESS POWER DISPATCH
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 font-semibold">
                  3-TIER LOAD SHEDDING
                </span>
              </div>
              <p className="text-[11px] font-mono text-emerald-400/80">
                PV Solar Yield • LiFePO4 SoC Degradation • Diesel Genset Reserve • Automated Shedding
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
          
          {/* Microgrid Scale Preset Chips */}
          <div>
            <label className="text-[11px] font-mono text-gray-400 block mb-1.5 uppercase tracking-wider">
              1. Tactical Microgrid Scale & BESS Battery Storage Configuration
            </label>
            <div className="flex flex-wrap gap-1.5 font-mono">
              {[
                { id: 'PORTABLE_MANPACK_10KWH', label: 'Portable Manpack (10 kWh BESS, 3.5 kW Solar)' },
                { id: 'TACTICAL_TRAILER_50KWH', label: 'Tactical Trailer (50 kWh BESS, 18 kW Solar)' },
                { id: 'BASE_CONTAINER_250KWH', label: 'Base Camp Container (250 kWh BESS, 85 kW Solar)' }
              ].map(p => (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`microgrid-preset-chip-${p.id.toLowerCase()}`}
                  onClick={() => setSelectedPreset(p.id as BessCapacityPreset)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] border transition-all ${
                    selectedPreset === p.id
                      ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.3)] font-bold'
                      : 'bg-black/40 border-white/10 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Steppers: Battery SoC & Diesel Fuel (Zero-Slider) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
            <div className="p-3 rounded-xl bg-neutral-900/60 border border-white/10 space-y-1.5">
              <div className="flex justify-between text-gray-400">
                <span>LiFePO4 Battery State-of-Charge:</span>
                <strong className="text-white">{batterySocPct}% SoC</strong>
              </div>
              <div className="flex gap-1.5">
                {[-15, -5, +5, +15].map(delta => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => setBatterySocPct(p => Math.max(5, Math.min(100, p + delta)))}
                    className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-emerald-500/50 text-emerald-300 font-bold transition-all"
                  >
                    {delta > 0 ? `+${delta}%` : `${delta}%`}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-neutral-900/60 border border-white/10 space-y-1.5">
              <div className="flex justify-between text-gray-400">
                <span>Diesel Fuel Supply:</span>
                <strong className="text-white">{dieselFuelGallons} Gallons</strong>
              </div>
              <div className="flex gap-1.5">
                {[-20, -10, +10, +20].map(delta => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => setDieselFuelGallons(p => Math.max(0, p + delta))}
                    className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-emerald-500/50 text-emerald-300 font-bold transition-all"
                  >
                    {delta > 0 ? `+${delta}gal` : `${delta}gal`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Genset Running Toggle & Solar Irradiance */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-xl bg-neutral-900/60 border border-white/10 font-mono text-xs">
            <div className="flex items-center gap-2">
              <span className="text-gray-400">Diesel Generator Auxiliary State:</span>
              <button
                type="button"
                data-testid="microgrid-genset-toggle"
                onClick={() => setIsGensetRunning(!isGensetRunning)}
                className={`px-3 py-1 rounded-lg border font-bold transition-all flex items-center gap-1.5 ${
                  isGensetRunning
                    ? 'bg-blue-950 border-blue-400 text-blue-200'
                    : 'bg-neutral-800 border-white/10 text-gray-400'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                <span>{isGensetRunning ? 'GENSET ACTIVE (75% LOAD)' : 'GENSET STANDBY / OFF'}</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-gray-400 text-[10px]">Solar Irradiance:</span>
              {[400, 800, 1000].map(irr => (
                <button
                  key={irr}
                  type="button"
                  onClick={() => setSolarIrradianceWM2(irr)}
                  className={`px-2 py-0.5 rounded text-[10px] border transition-all ${
                    solarIrradianceWM2 === irr
                      ? 'bg-amber-950 border-amber-400 text-amber-200 font-bold'
                      : 'bg-black/40 border-white/10 text-gray-400 hover:text-white'
                  }`}
                >
                  {irr} W/m²
                </button>
              ))}
            </div>
          </div>

          {/* Microgrid Telemetry HUD */}
          <div className="p-4 rounded-xl border border-emerald-500/30 bg-neutral-900/70 space-y-3 font-mono">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-white uppercase">
                  Real-Time Microgrid Generation & Load Dispatch
                </h3>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                solution.microgridStatus === 'MICROGRID_STABLE'
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                  : solution.microgridStatus === 'LOAD_SHEDDING_TIER3'
                  ? 'bg-amber-950 text-amber-300 border-amber-600'
                  : 'bg-red-950 text-red-300 border-red-600'
              }`}>
                {solution.microgridStatus.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">SOLAR PV GENERATION</span>
                <span className="text-amber-300 font-bold">+{solution.solarGenerationKw} kW</span>
                <span className="text-[9px] text-gray-500 block">Derated at 28°C</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">DIESEL GENSET OUTPUT</span>
                <span className="text-blue-300 font-bold">+{solution.dieselGenerationKw} kW</span>
                <span className="text-[9px] text-gray-500 block">{solution.dieselRunTimeHours} hrs fuel run</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">SERVED LOAD DEMAND</span>
                <span className="text-red-300 font-bold">-{solution.servedLoadKw} kW</span>
                <span className="text-[9px] text-gray-500 block">Total Demand: {solution.totalLoadDemandKw} kW</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">NET POWER BALANCE</span>
                <span className={`font-bold ${solution.netPowerBalanceKw >= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {solution.netPowerBalanceKw >= 0 ? `+${solution.netPowerBalanceKw}` : solution.netPowerBalanceKw} kW
                </span>
                <span className="text-[9px] text-gray-500 block">Runtime: {solution.batteryRuntimeHours} hrs</span>
              </div>
            </div>

            {/* 3-Tier Load Shedding Breaker Indicator Badges */}
            <div className="grid grid-cols-3 gap-2 text-[10px]">
              <div className={`p-2 rounded border flex items-center justify-between ${
                solution.activeTiers.tier1
                  ? 'bg-emerald-950/60 border-emerald-600/50 text-emerald-200'
                  : 'bg-red-950/60 border-red-600/50 text-red-200'
              }`}>
                <span>TIER 1 (C4ISR COMMS/RADAR)</span>
                <strong>{solution.activeTiers.tier1 ? 'ONLINE' : 'TRIPPED'}</strong>
              </div>

              <div className={`p-2 rounded border flex items-center justify-between ${
                solution.activeTiers.tier2
                  ? 'bg-emerald-950/60 border-emerald-600/50 text-emerald-200'
                  : 'bg-neutral-900 border-white/10 text-gray-500'
              }`}>
                <span>TIER 2 (WATER/MEDICINE)</span>
                <strong>{solution.activeTiers.tier2 ? 'ONLINE' : 'SHED'}</strong>
              </div>

              <div className={`p-2 rounded border flex items-center justify-between ${
                solution.activeTiers.tier3
                  ? 'bg-emerald-950/60 border-emerald-600/50 text-emerald-200'
                  : 'bg-neutral-900 border-white/10 text-gray-500'
              }`}>
                <span>TIER 3 (HVAC/UTILITY)</span>
                <strong>{solution.activeTiers.tier3 ? 'ONLINE' : 'SHED'}</strong>
              </div>
            </div>

            {/* Dispatch Recommendation Alert */}
            <div className="p-3 rounded-lg bg-black/60 border border-emerald-800/40 text-[11px] text-gray-200">
              <span className="text-emerald-400 font-bold block mb-0.5">DISPATCH CONTROLLER ADVISORY</span>
              <p>{solution.dispatchRecommendation}</p>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-white/10 bg-neutral-900/70 text-xs font-mono">
          <button
            type="button"
            data-testid="microgrid-fly-btn"
            onClick={() => onFlyToMicrogrid && onFlyToMicrogrid(hubCoords)}
            className="px-3 py-1.5 rounded-lg bg-emerald-900/60 hover:bg-emerald-800 text-emerald-200 border border-emerald-600/40 font-bold transition-all flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>CENTER MICROGRID ON MAP</span>
          </button>

          <button
            type="button"
            data-testid="microgrid-done-btn"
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

export default TacticalMicrogridModal;
