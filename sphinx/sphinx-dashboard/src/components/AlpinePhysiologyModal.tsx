"use client";
import React, { useState } from 'react';
import {
  X,
  Mountain,
  HeartPulse,
  Wind,
  ShieldAlert,
  AlertTriangle,
  MapPin,
  CheckCircle2,
  Activity,
  Flame
} from 'lucide-react';
import {
  AlpinePhysiologyEngine,
  OXYGEN_CYLINDERS,
  AscentProfile,
  OxygenCylinderType,
  AlpinePhysiologySolution
} from '../lib/survival/alpinePhysiologyEngine';

interface AlpinePhysiologyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToAlpine?: (coords: [number, number]) => void;
  baseCoords?: [number, number];
}

export const AlpinePhysiologyModal: React.FC<AlpinePhysiologyModalProps> = ({
  isOpen,
  onClose,
  onFlyToAlpine,
  baseCoords = [-121.7603, 46.8523] // Default Mount Rainier Summit, WA
}) => {
  const [elevationFt, setElevationFt] = useState<number>(14411);
  const [selectedProfile, setSelectedProfile] = useState<AscentProfile>('FAST_TACTICAL_MARCH');
  const [selectedCylinder, setSelectedCylinder] = useState<OxygenCylinderType>('ALUMINUM_D_TANK');
  const [flowRateLpm, setFlowRateLpm] = useState<number>(2.0);

  if (!isOpen) return null;

  const solution: AlpinePhysiologySolution = AlpinePhysiologyEngine.calculatePhysiology(
    elevationFt,
    selectedProfile,
    selectedCylinder,
    flowRateLpm
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl max-h-[92vh] bg-neutral-950 border border-sky-500/40 rounded-xl shadow-[0_0_30px_rgba(56,189,248,0.25)] flex flex-col overflow-hidden text-gray-200 font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-neutral-900/70">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/30">
              <Mountain className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wide">
                  ALPINE PHYSIOLOGY & HIGH-ALTITUDE AMS ACCLIMATIZATION
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-sky-950/80 text-sky-300 border border-sky-700/60 font-semibold">
                  LAKE LOUISE AMS / PAO2
                </span>
              </div>
              <p className="text-[11px] font-mono text-sky-400/80">
                Alveolar Oxygen Equation • Arterial SpO2 Saturation • HAPE/HACE Triage • O2 Bottle Duration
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
          
          {/* Elevation Steppers (Zero-Slider) */}
          <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-white/10 font-mono text-xs space-y-1.5">
            <div className="flex justify-between text-gray-300">
              <span>Operating Elevation:</span>
              <strong className="text-sky-300 text-sm">{elevationFt.toLocaleString()} ft ({solution.elevationMeters.toLocaleString()} m)</strong>
            </div>
            <div className="flex gap-1.5">
              {[-2500, -500, +500, +2500].map(delta => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => setElevationFt(p => Math.max(1000, Math.min(29029, p + delta)))}
                  className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-sky-500/50 text-sky-300 font-bold transition-all"
                >
                  {delta > 0 ? `+${delta.toLocaleString()}ft` : `${delta.toLocaleString()}ft`}
                </button>
              ))}
            </div>
          </div>

          {/* Ascent Velocity Profile Chips */}
          <div>
            <label className="text-[11px] font-mono text-gray-400 block mb-1.5 uppercase tracking-wider">
              1. Tactical Ascent Velocity & Acclimatization Profile
            </label>
            <div className="flex flex-wrap gap-1.5 font-mono">
              {[
                { id: 'RAPID_AIRBORNE_DROP', label: 'Airborne Drop / Heli Insert (Zero Acclimatization)' },
                { id: 'FAST_TACTICAL_MARCH', label: 'Fast Tactical March (>600m/day)' },
                { id: 'STAGED_EXPEDITION_ACCLIMATIZED', label: 'Staged Alpine Acclimatized (<300m/day)' }
              ].map(pr => (
                <button
                  key={pr.id}
                  type="button"
                  data-testid={`alpine-prof-chip-${pr.id.toLowerCase()}`}
                  onClick={() => setSelectedProfile(pr.id as AscentProfile)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] border transition-all ${
                    selectedProfile === pr.id
                      ? 'bg-sky-950/80 border-sky-400 text-sky-200 shadow-[0_0_12px_rgba(56,189,248,0.3)] font-bold'
                      : 'bg-black/40 border-white/10 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {pr.label}
                </button>
              ))}
            </div>
          </div>

          {/* Supplemental Oxygen Cylinder & Flow Rate Steppers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
            <div className="p-3 rounded-xl bg-neutral-900/60 border border-white/10 space-y-1.5">
              <span className="text-[11px] text-gray-400 block uppercase">Oxygen Cylinder Tank Model</span>
              <div className="flex flex-col gap-1">
                {(Object.keys(OXYGEN_CYLINDERS) as OxygenCylinderType[]).map(key => {
                  const cyl = OXYGEN_CYLINDERS[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedCylinder(key)}
                      className={`px-2.5 py-1 rounded text-[10px] text-left border transition-all ${
                        selectedCylinder === key
                          ? 'bg-sky-950 border-sky-400 text-sky-200 font-bold'
                          : 'bg-black/40 border-white/10 text-gray-400 hover:text-white'
                      }`}
                    >
                      {cyl.name} ({cyl.weightLbs} lbs)
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-neutral-900/60 border border-white/10 space-y-1.5 flex flex-col justify-between">
              <div>
                <div className="flex justify-between text-gray-400 mb-1">
                  <span>Cannula Flow Rate:</span>
                  <strong className="text-white">{flowRateLpm.toFixed(1)} Liters/min</strong>
                </div>
                <div className="flex gap-1.5">
                  {[-1.0, -0.5, +0.5, +1.0].map(delta => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() => setFlowRateLpm(p => Math.max(0.5, Math.min(6.0, Math.round((p + delta) * 10) / 10)))}
                      className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-sky-500/50 text-sky-300 font-bold transition-all"
                    >
                      {delta > 0 ? `+${delta}` : `${delta}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-2 rounded bg-black/50 border border-sky-500/30 flex justify-between items-center text-[11px]">
                <span className="text-gray-400">Continuous O2 Runtime:</span>
                <strong className="text-sky-300 font-bold">{solution.oxygenDurationHours} Hours</strong>
              </div>
            </div>
          </div>

          {/* Alpine Hypoxia & AMS Telemetry HUD */}
          <div className="p-4 rounded-xl border border-sky-500/30 bg-neutral-900/70 space-y-3 font-mono">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <HeartPulse className="w-4 h-4 text-sky-400" />
                <h3 className="text-xs font-bold text-white uppercase">
                  Alveolar Hypoxia & Lake Louise Clinical Triage
                </h3>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                solution.amsRiskLevel === 'NOMINAL_NORMAL'
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                  : solution.amsRiskLevel === 'MILD_AMS'
                  ? 'bg-amber-950 text-amber-300 border-amber-600'
                  : 'bg-red-950 text-red-300 border-red-600 animate-pulse'
              }`}>
                {solution.amsRiskLevel.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">BAROMETRIC PRESSURE</span>
                <span className="text-sky-300 font-bold">{solution.barometricPressureMmHg} mmHg</span>
                <span className="text-[9px] text-gray-500 block">Sea level: 760 mmHg</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">ALVEOLAR PAO2</span>
                <span className="text-sky-300 font-bold">{solution.alveolarPaO2MmHg} mmHg</span>
                <span className="text-[9px] text-gray-500 block">FiO2: 20.9%</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">ESTIMATED SPO2</span>
                <span className={`font-bold ${solution.estimatedSpO2Pct < 75 ? 'text-red-400' : solution.estimatedSpO2Pct < 88 ? 'text-amber-300' : 'text-emerald-400'}`}>
                  {solution.estimatedSpO2Pct}% SpO2
                </span>
                <span className="text-[9px] text-gray-500 block">Arterial Saturation</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">LAKE LOUISE SCORE</span>
                <span className={`font-bold ${solution.lakeLouiseAmsScore >= 6 ? 'text-red-400' : solution.lakeLouiseAmsScore >= 3 ? 'text-amber-300' : 'text-emerald-400'}`}>
                  {solution.lakeLouiseAmsScore} / 12
                </span>
                <span className="text-[9px] text-gray-500 block">Clinical AMS Index</span>
              </div>
            </div>

            {/* Medical Triage Advisory Card */}
            <div className={`p-3 rounded-lg border flex items-start gap-2.5 ${
              solution.amsRiskLevel === 'SEVERE_HAPE_HACE_RISK'
                ? 'bg-red-950/60 border-red-500/50 text-red-200'
                : solution.amsRiskLevel === 'MILD_AMS'
                ? 'bg-amber-950/60 border-amber-500/50 text-amber-200'
                : 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
            }`}>
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-bold uppercase block mb-0.5">
                  EXPEDITIONARY MEDICAL & TACTICAL CLIMB PROTOCOL
                </span>
                <p className="text-[11px]">{solution.clinicalTriageAdvice}</p>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-white/10 bg-neutral-900/70 text-xs font-mono">
          <button
            type="button"
            data-testid="alpine-fly-btn"
            onClick={() => onFlyToAlpine && onFlyToAlpine(baseCoords)}
            className="px-3 py-1.5 rounded-lg bg-sky-900/60 hover:bg-sky-800 text-sky-200 border border-sky-600/40 font-bold transition-all flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>CENTER ALPINE TRACK & SHELTERS ON MAP</span>
          </button>

          <button
            type="button"
            data-testid="alpine-done-btn"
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

export default AlpinePhysiologyModal;
