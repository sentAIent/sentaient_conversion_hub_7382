"use client";
import React, { useState } from 'react';
import {
  X,
  Zap,
  Shield,
  ShieldAlert,
  AlertTriangle,
  Radio,
  Cpu,
  MapPin,
  CheckCircle2,
  Box,
  Sliders
} from 'lucide-react';
import {
  HempShieldingEngine,
  DEVICE_CATALOG,
  EnclosureMaterial,
  TacticalDevice,
  WeaponYield,
  HempSolution
} from '../lib/defense/hempShieldingEngine';

interface HempShieldingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToEpicenter?: (coords: [number, number]) => void;
  epicenterCoords?: [number, number];
}

export const HempShieldingModal: React.FC<HempShieldingModalProps> = ({
  isOpen,
  onClose,
  onFlyToEpicenter,
  epicenterCoords = [-104.9903, 39.7392]
}) => {
  const [burstAltitudeKm, setBurstAltitudeKm] = useState<number>(120);
  const [selectedMaterial, setSelectedMaterial] = useState<EnclosureMaterial>('SOLID_COPPER_2MM');
  const [selectedDevice, setSelectedDevice] = useState<TacticalDevice>('TACTICAL_SDR_RADIO');
  const [selectedYield, setSelectedYield] = useState<WeaponYield>('100_KT_STRATEGIC');

  if (!isOpen) return null;

  const solution: HempSolution = HempShieldingEngine.calculateHemp(
    burstAltitudeKm,
    selectedYield,
    selectedMaterial,
    selectedDevice
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl max-h-[92vh] bg-neutral-950 border border-rose-500/40 rounded-xl shadow-[0_0_30px_rgba(244,63,94,0.25)] flex flex-col overflow-hidden text-gray-200 font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-neutral-900/70">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/30">
              <Zap className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wide">
                  HEMP E1/E2/E3 HARDENING & FARADAY ENCLOSURE ANALYZER
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-rose-950/80 text-rose-300 border border-rose-700/60 font-semibold">
                  MIL-STD-188-125
                </span>
              </div>
              <p className="text-[11px] font-mono text-rose-400/80">
                E1 Fast Prompt Gamma (50 kV/m) • Tangent Horizon Standoff • Faraday Enclosure SE (R+A+B)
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
          
          {/* Faraday Enclosure Material Selection Chips */}
          <div>
            <label className="text-[11px] font-mono text-gray-400 block mb-1.5 uppercase tracking-wider">
              1. Tactical Faraday Enclosure Shielding Material
            </label>
            <div className="flex flex-wrap gap-1.5 font-mono">
              {[
                { id: 'SOLID_COPPER_2MM', label: 'Solid Copper 2mm (95 dB SE)' },
                { id: 'ALUMINUM_3MM', label: 'Welded Aluminum 3mm (82 dB SE)' },
                { id: 'GALVANIZED_STEEL_MESH', label: 'Steel Wire Mesh 1/4" (58 dB SE)' },
                { id: 'PELICAN_CASE_FOIL', label: 'Pelican Case + Copper Tape (42 dB)' },
                { id: 'UNSHIELDED_PLASTIC', label: 'Unshielded Plastic (0 dB)' }
              ].map(m => (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`hemp-mat-chip-${m.id.toLowerCase()}`}
                  onClick={() => setSelectedMaterial(m.id as EnclosureMaterial)}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] border transition-all ${
                    selectedMaterial === m.id
                      ? 'bg-rose-950/80 border-rose-400 text-rose-200 shadow-[0_0_12px_rgba(244,63,94,0.3)] font-bold'
                      : 'bg-black/40 border-white/10 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Protected Tactical Device Selector Chips */}
          <div>
            <label className="text-[11px] font-mono text-gray-400 block mb-1.5 uppercase tracking-wider">
              2. Protected Electronic Payload / Mission Equipment
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(DEVICE_CATALOG) as TacticalDevice[]).map(key => {
                const dev = DEVICE_CATALOG[key];
                return (
                  <button
                    key={key}
                    type="button"
                    data-testid={`hemp-dev-chip-${key.toLowerCase()}`}
                    onClick={() => setSelectedDevice(key)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-mono border transition-all flex items-center gap-1.5 ${
                      selectedDevice === key
                        ? 'bg-rose-950/80 border-rose-400 text-rose-200 font-bold shadow-sm'
                        : 'bg-black/40 border-white/10 text-gray-400 hover:border-rose-500/40 hover:text-gray-200'
                    }`}
                  >
                    <Cpu className="w-3.5 h-3.5 text-rose-400" />
                    <span>{dev.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Steppers: Detonation Burst Altitude (Zero-Slider) */}
          <div className="p-3 rounded-xl bg-neutral-900/60 border border-white/10 font-mono text-xs space-y-1.5">
            <div className="flex justify-between text-gray-400">
              <span>Exo-Atmospheric Detonation Altitude:</span>
              <strong className="text-white">{burstAltitudeKm} km ({Math.round(burstAltitudeKm * 0.621371)} miles)</strong>
            </div>
            <div className="flex gap-1.5">
              {[-50, -20, +20, +50].map(delta => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => setBurstAltitudeKm(p => Math.max(30, Math.min(450, p + delta)))}
                  className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-rose-500/50 text-rose-300 font-bold transition-all"
                >
                  {delta > 0 ? `+${delta}km` : `${delta}km`}
                </button>
              ))}
            </div>
          </div>

          {/* HEMP & Faraday Telemetry HUD */}
          <div className="p-4 rounded-xl border border-rose-500/30 bg-neutral-900/70 space-y-3 font-mono">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-rose-400" />
                <h3 className="text-xs font-bold text-white uppercase">
                  HEMP Field Attenuation & Junction Burnout Status
                </h3>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                solution.deviceSurvivalStatus === 'HARDENED_SURVIVES'
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                  : solution.deviceSurvivalStatus === 'DEGRADED_PERFORMANCE'
                  ? 'bg-amber-950 text-amber-300 border-amber-600'
                  : 'bg-red-950 text-red-300 border-red-600 animate-pulse'
              }`}>
                {solution.deviceSurvivalStatus.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">TANGENT HORIZON RADIUS</span>
                <span className="text-rose-300 font-bold">{solution.horizonTangentRadiusKm} km</span>
                <span className="text-[9px] text-gray-500 block">Line-of-Sight Coverage</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">PEAK E1 FAST PULSE</span>
                <span className="text-red-400 font-bold">{solution.peakE1FieldKVm} kV/m</span>
                <span className="text-[9px] text-gray-500 block">&lt;2.5ns Compton Rise</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">FARADAY SHIELDING (SE)</span>
                <span className="text-emerald-400 font-bold">{solution.shieldingEffectivenessDb} dB</span>
                <span className="text-[9px] text-gray-500 block">Absorption + Reflection</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">RESIDUAL COUPLED VOLTAGE</span>
                <span className={`font-bold ${solution.residualInducedVoltage <= solution.device.damageThresholdVolts ? 'text-emerald-300' : 'text-red-400'}`}>
                  {solution.residualInducedVoltage} V
                </span>
                <span className="text-[9px] text-gray-500 block">Limit: {solution.device.damageThresholdVolts} V</span>
              </div>
            </div>

            {/* Protective Action Recommendation Card */}
            <div className={`p-3 rounded-lg border flex items-start gap-2.5 ${
              solution.deviceSurvivalStatus === 'CATASTROPHIC_JUNCTION_BURNOUT'
                ? 'bg-red-950/60 border-red-500/50 text-red-200'
                : solution.deviceSurvivalStatus === 'DEGRADED_PERFORMANCE'
                ? 'bg-amber-950/60 border-amber-500/50 text-amber-200'
                : 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
            }`}>
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-bold uppercase block mb-0.5">
                  ELECTRONIC HARDENING & MITIGATION DIRECTIVE
                </span>
                <p className="text-[11px]">{solution.protectiveRecommendation}</p>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-white/10 bg-neutral-900/70 text-xs font-mono">
          <button
            type="button"
            data-testid="hemp-fly-btn"
            onClick={() => onFlyToEpicenter && onFlyToEpicenter(epicenterCoords)}
            className="px-3 py-1.5 rounded-lg bg-rose-900/60 hover:bg-rose-800 text-rose-200 border border-rose-600/40 font-bold transition-all flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>CENTER HEMP HORIZON ON MAP</span>
          </button>

          <button
            type="button"
            data-testid="hemp-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold transition-all shadow-md"
          >
            DISMISS
          </button>
        </div>

      </div>
    </div>
  );
};

export default HempShieldingModal;
