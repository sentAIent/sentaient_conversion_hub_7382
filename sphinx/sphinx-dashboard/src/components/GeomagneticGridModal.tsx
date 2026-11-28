"use client";
import React, { useState } from 'react';
import {
  X,
  Zap,
  Activity,
  AlertTriangle,
  Flame,
  Sun,
  ShieldAlert,
  MapPin,
  CheckCircle2,
  Sliders
} from 'lucide-react';
import {
  GeomagneticGridEngine,
  SUBSTATION_NETWORK,
  GridSubstation,
  CmeStormIntensity,
  LithosphericGeology,
  GicTelemetrySolution
} from '../lib/space/geomagneticGridEngine';

interface GeomagneticGridModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToSubstation?: (coords: [number, number]) => void;
}

export const GeomagneticGridModal: React.FC<GeomagneticGridModalProps> = ({
  isOpen,
  onClose,
  onFlyToSubstation
}) => {
  const [selectedSubstation, setSelectedSubstation] = useState<GridSubstation>(SUBSTATION_NETWORK[0]);
  const [stormIntensity, setStormIntensity] = useState<CmeStormIntensity>('G4_SEVERE');
  const [geology, setGeology] = useState<LithosphericGeology>('APPALACHIAN_GRANITE');
  const [groundResistanceOhms, setGroundResistanceOhms] = useState<number>(0.22);

  if (!isOpen) return null;

  const modifiedSubstation: GridSubstation = {
    ...selectedSubstation,
    groundResistanceOhms
  };

  const solution: GicTelemetrySolution = GeomagneticGridEngine.calculateGicTelemetry(
    modifiedSubstation,
    stormIntensity,
    geology
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl max-h-[92vh] bg-neutral-950 border border-amber-500/40 rounded-xl shadow-[0_0_30px_rgba(245,158,11,0.25)] flex flex-col overflow-hidden text-gray-200 font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-neutral-900/70">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/30">
              <Zap className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wide">
                  GEOMAGNETIC CURRENT (GIC) & POWER GRID VULNERABILITY
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-950/80 text-amber-300 border border-amber-700/60 font-semibold">
                  FARADAY INDUCTION MODEL
                </span>
              </div>
              <p className="text-[11px] font-mono text-amber-400/80">
                Solar CME Shockwave Coupling • Geoelectric E-Field • Transformer Core Saturation Triage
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
          
          {/* Substation Selection Chips */}
          <div>
            <label className="text-[11px] font-mono text-gray-400 block mb-1.5 uppercase tracking-wider">
              1. High-Voltage Transmission Substation Node
            </label>
            <div className="flex flex-wrap gap-1.5">
              {SUBSTATION_NETWORK.map(sub => (
                <button
                  key={sub.id}
                  type="button"
                  data-testid={`gic-sub-chip-${sub.id}`}
                  onClick={() => {
                    setSelectedSubstation(sub);
                    setGroundResistanceOhms(sub.groundResistanceOhms);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-mono border transition-all flex items-center gap-1.5 ${
                    selectedSubstation.id === sub.id
                      ? 'bg-amber-950/80 border-amber-400 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.3)] font-bold'
                      : 'bg-black/40 border-white/10 text-gray-400 hover:border-amber-500/40 hover:text-gray-200'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5 text-amber-400" />
                  <span>{sub.name}</span>
                  <span className="text-[9px] opacity-75">[{sub.state}]</span>
                </button>
              ))}
            </div>
          </div>

          {/* CME Storm Intensity Chips */}
          <div>
            <label className="text-[11px] font-mono text-gray-400 block mb-1.5 uppercase tracking-wider">
              2. Solar CME Coronal Mass Ejection Shockwave Class
            </label>
            <div className="flex flex-wrap gap-1.5 font-mono">
              {[
                { id: 'G1_MINOR', label: 'G1 Minor (750 km/s, Dst -90 nT)' },
                { id: 'G3_STRONG', label: 'G3 Strong (1,250 km/s, Dst -220 nT)' },
                { id: 'G4_SEVERE', label: 'G4 Severe (1,750 km/s, Dst -410 nT)' },
                { id: 'G5_CARRINGTON_EXTREME', label: 'G5 Carrington Extreme (2,400 km/s, Dst -850 nT)' }
              ].map(st => (
                <button
                  key={st.id}
                  type="button"
                  data-testid={`gic-storm-chip-${st.id.toLowerCase()}`}
                  onClick={() => setStormIntensity(st.id as CmeStormIntensity)}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] border transition-all ${
                    stormIntensity === st.id
                      ? 'bg-amber-900/80 border-amber-400 text-amber-200 font-bold'
                      : 'bg-black/40 border-white/10 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Geology Lithospheric Resistivity Chips */}
          <div>
            <label className="text-[11px] font-mono text-gray-400 block mb-1.5 uppercase tracking-wider">
              3. Deep Lithospheric Geology Resistivity Profile
            </label>
            <div className="flex flex-wrap gap-1.5 font-mono">
              {[
                { id: 'APPALACHIAN_GRANITE', label: 'Appalachian Granite (10,000 Ω·m - High GIC)' },
                { id: 'CANADIAN_SHIELD', label: 'Canadian Shield (20,000 Ω·m - Extreme GIC)' },
                { id: 'INTERIOR_PLAINS_BASIN', label: 'Interior Plains (500 Ω·m - Moderate)' },
                { id: 'COASTAL_PLAIN_SEDIMENT', label: 'Coastal Sediment (100 Ω·m - Low GIC)' }
              ].map(geo => (
                <button
                  key={geo.id}
                  type="button"
                  data-testid={`gic-geo-chip-${geo.id.toLowerCase()}`}
                  onClick={() => setGeology(geo.id as LithosphericGeology)}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] border transition-all ${
                    geology === geo.id
                      ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200 font-bold'
                      : 'bg-black/40 border-white/10 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {geo.label}
                </button>
              ))}
            </div>
          </div>

          {/* Steppers: Grounding Resistance (Zero-Slider) */}
          <div className="p-3 rounded-xl bg-neutral-900/60 border border-white/10 font-mono text-xs space-y-1.5">
            <div className="flex justify-between text-gray-400">
              <span>Substation Grounding Grid Resistance (Rsub):</span>
              <strong className="text-white">{groundResistanceOhms.toFixed(2)} Ohms</strong>
            </div>
            <div className="flex gap-1.5">
              {[-0.05, -0.01, +0.01, +0.05].map(delta => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => setGroundResistanceOhms(p => Math.max(0.05, Math.min(0.80, Math.round((p + delta) * 100) / 100)))}
                  className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-amber-500/50 text-amber-300 font-bold transition-all"
                >
                  {delta > 0 ? `+${delta}Ω` : `${delta}Ω`}
                </button>
              ))}
            </div>
          </div>

          {/* GIC Telemetry & Core Saturation HUD */}
          <div className="p-4 rounded-xl border border-amber-500/30 bg-neutral-900/70 space-y-3 font-mono">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-bold text-white uppercase">
                  Substation Current & Core Saturation Status
                </h3>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                solution.transformerCoreSaturation === 'NOMINAL'
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                  : solution.transformerCoreSaturation === 'HALF_CYCLE_SATURATION'
                  ? 'bg-amber-950 text-amber-300 border-amber-600'
                  : 'bg-red-950 text-red-300 border-red-600 animate-pulse'
              }`}>
                {solution.transformerCoreSaturation.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">GEOELECTRIC E-FIELD</span>
                <span className="text-amber-300 font-bold">{solution.inducedElectricFieldVKm} V/km</span>
                <span className="text-[9px] text-gray-500 block">Faraday Induction</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">SUBSTATION GIC CURRENT</span>
                <span className={`font-bold ${solution.substationGicAmps > selectedSubstation.criticalThresholdAmps ? 'text-red-400' : 'text-amber-300'}`}>
                  {solution.substationGicAmps} Amps DC
                </span>
                <span className="text-[9px] text-gray-500 block">Limit: {selectedSubstation.criticalThresholdAmps} A</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">REACTIVE POWER DEFICIT</span>
                <span className="text-sky-300 font-bold">{solution.reactivePowerDeficitMvar} MVAR</span>
                <span className="text-[9px] text-gray-500 block">Voltage Drop Hazard</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">BLACKOUT CASCADE RADIUS</span>
                <span className="text-red-400 font-bold">~{solution.blackoutRiskRadiusKm} km</span>
                <span className="text-[9px] text-gray-500 block">Multi-County Grid Loss</span>
              </div>
            </div>

            {/* Protective Action Alert */}
            <div className={`p-3 rounded-lg border flex items-start gap-2.5 ${
              solution.gridStatus === 'CASCADE_COLLAPSE_WARNING'
                ? 'bg-red-950/60 border-red-500/50 text-red-200'
                : solution.gridStatus === 'VOLTAGE_INSTABILITY'
                ? 'bg-amber-950/60 border-amber-500/50 text-amber-200'
                : 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
            }`}>
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-bold uppercase block mb-0.5">
                  OPERATIONAL GRID MITIGATION DOCTRINE
                </span>
                <p className="text-[11px]">{solution.protectiveAction}</p>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-white/10 bg-neutral-900/70 text-xs font-mono">
          <button
            type="button"
            data-testid="gic-fly-btn"
            onClick={() => onFlyToSubstation && onFlyToSubstation(selectedSubstation.coordinates)}
            className="px-3 py-1.5 rounded-lg bg-amber-900/60 hover:bg-amber-800 text-amber-200 border border-amber-600/40 font-bold transition-all flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>CENTER SUBSTATION ON MAP</span>
          </button>

          <button
            type="button"
            data-testid="gic-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold transition-all shadow-md"
          >
            DISMISS
          </button>
        </div>

      </div>
    </div>
  );
};

export default GeomagneticGridModal;
