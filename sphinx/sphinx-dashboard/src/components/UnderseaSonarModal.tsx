"use client";
import React, { useState } from 'react';
import {
  X,
  Compass,
  Radio,
  Waves,
  ShieldAlert,
  AlertTriangle,
  MapPin,
  CheckCircle2,
  Navigation,
  Anchor
} from 'lucide-react';
import {
  UnderseaSonarEngine,
  SUBMARINE_CATALOG,
  SubmarineClass,
  SonarLinkBudget
} from '../lib/maritime/underseaSonarEngine';
import { isDefaultUnsetHomeLocation } from '../lib/alerts/alertDispatchEngine';

interface UnderseaSonarModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToSonar?: (coords: [number, number]) => void;
  subCoords?: [number, number];
}

export const UnderseaSonarModal: React.FC<UnderseaSonarModalProps> = ({
  isOpen,
  onClose,
  onFlyToSonar,
  subCoords
}) => {
  const [selectedSubKey, setSelectedSubKey] = useState<SubmarineClass>('TYPE_094_SSBN');
  const [depthMeters, setDepthMeters] = useState<number>(250);
  const [tempCelsius, setTempCelsius] = useState<number>(12);
  const [salinityPsu, setSalinityPsu] = useState<number>(35);
  const [rangeNm, setRangeNm] = useState<number>(18);

  if (!isOpen) return null;

  const hasValidSubCoords = Boolean(
    subCoords &&
      Number.isFinite(subCoords[0]) &&
      Number.isFinite(subCoords[1]) &&
      !isDefaultUnsetHomeLocation({ lat: subCoords[1], lon: subCoords[0] })
  );

  const currentSub = SUBMARINE_CATALOG[selectedSubKey];

  const solution: SonarLinkBudget = UnderseaSonarEngine.calculateSonarBudget(
    currentSub,
    depthMeters,
    tempCelsius,
    salinityPsu,
    rangeNm
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl max-h-[92vh] bg-neutral-950 border border-cyan-500/40 rounded-xl shadow-[0_0_30px_rgba(6,182,212,0.25)] flex flex-col overflow-hidden text-gray-200 font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-neutral-900/70">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              <Waves className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wide">
                  UNDERSEA ACOUSTIC WARFARE & SUBMARINE SONAR STANDOFF
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-950/80 text-cyan-300 border border-cyan-700/60 font-semibold">
                  MACKENZIE SSP / SOFAR
                </span>
              </div>
              <p className="text-[11px] font-mono text-cyan-400/80">
                Acoustic Ray-Tracing • Passive/Active Sonar Equation • Convergence Zones (CZ) • Sonobuoy Barriers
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
          
          {/* Submarine Target Selection Chips */}
          <div>
            <label className="text-[11px] font-mono text-gray-400 block mb-1.5 uppercase tracking-wider">
              1. Undersea Submersible Contact / Threat Profile
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(SUBMARINE_CATALOG) as SubmarineClass[]).map(key => {
                const sub = SUBMARINE_CATALOG[key];
                return (
                  <button
                    key={key}
                    type="button"
                    data-testid={`sonar-sub-chip-${key.toLowerCase()}`}
                    onClick={() => setSelectedSubKey(key)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-mono border transition-all flex items-center gap-1.5 ${
                      selectedSubKey === key
                        ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.3)] font-bold'
                        : 'bg-black/40 border-white/10 text-gray-400 hover:border-cyan-500/40 hover:text-gray-200'
                    }`}
                  >
                    <Anchor className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{sub.name}</span>
                    <span className="text-[9px] opacity-75">[{sub.country}]</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Steppers: Depth & Range Standoff (Zero-Slider) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
            <div className="p-3 rounded-xl bg-neutral-900/60 border border-white/10 space-y-1.5">
              <div className="flex justify-between text-gray-400">
                <span>Submersible Operating Depth:</span>
                <strong className="text-white">-{depthMeters} meters</strong>
              </div>
              <div className="flex gap-1.5">
                {[-100, -25, +25, +100].map(delta => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => setDepthMeters(p => Math.max(25, Math.min(currentSub.testDepthMeters + 100, p + delta)))}
                    className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-cyan-500/50 text-cyan-300 font-bold transition-all"
                  >
                    {delta > 0 ? `+${delta}m` : `${delta}m`}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-neutral-900/60 border border-white/10 space-y-1.5">
              <div className="flex justify-between text-gray-400">
                <span>Sensor Standoff Range:</span>
                <strong className="text-white">{rangeNm} NM ({(rangeNm * 1.852).toFixed(1)} km)</strong>
              </div>
              <div className="flex gap-1.5">
                {[-10, -5, +5, +10].map(delta => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => setRangeNm(p => Math.max(2, Math.min(60, p + delta)))}
                    className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-cyan-500/50 text-cyan-300 font-bold transition-all"
                  >
                    {delta > 0 ? `+${delta}NM` : `${delta}NM`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Ocean Salinity & Temperature Environment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
            <div className="p-3 rounded-xl bg-neutral-900/60 border border-white/10 space-y-1.5">
              <span className="text-[11px] text-gray-400 block uppercase">Water Salinity Profile</span>
              <div className="flex gap-1.5">
                {[
                  { label: 'Brackish (28 PSU)', val: 28 },
                  { label: 'Pacific (35 PSU)', val: 35 },
                  { label: 'Med Sea (38 PSU)', val: 38 }
                ].map(sal => (
                  <button
                    key={sal.val}
                    type="button"
                    onClick={() => setSalinityPsu(sal.val)}
                    className={`flex-1 py-1 rounded text-[10px] border transition-all ${
                      salinityPsu === sal.val
                        ? 'bg-cyan-950 border-cyan-400 text-cyan-200 font-bold'
                        : 'bg-black/40 border-white/10 text-gray-400 hover:text-white'
                    }`}
                  >
                    {sal.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-neutral-900/60 border border-white/10 space-y-1.5">
              <div className="flex justify-between text-gray-400">
                <span>Water Column Temperature:</span>
                <strong className="text-white">{tempCelsius}°C</strong>
              </div>
              <div className="flex gap-1.5">
                {[-5, -1, +1, +5].map(delta => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => setTempCelsius(p => Math.max(1, Math.min(30, p + delta)))}
                    className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-cyan-500/50 text-cyan-300 font-bold transition-all"
                  >
                    {delta > 0 ? `+${delta}°C` : `${delta}°C`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sonar Acoustic Link Budget HUD */}
          <div className="p-4 rounded-xl border border-cyan-500/30 bg-neutral-900/70 space-y-3 font-mono">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-cyan-400" />
                <h3 className="text-xs font-bold text-white uppercase">
                  Acoustic Ray-Tracing & Sonar Equation Link Budget
                </h3>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                solution.detectionStatus === 'SOLID_TRACK'
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                  : solution.detectionStatus === 'INTERMITTENT_CONTACT'
                  ? 'bg-amber-950 text-amber-300 border-amber-600'
                  : 'bg-red-950 text-red-300 border-red-600'
              }`}>
                {solution.detectionStatus.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">SOUND SPEED (MACKENZIE)</span>
                <span className="text-cyan-300 font-bold">{solution.soundSpeedMs} m/s</span>
                <span className="text-[9px] text-gray-500 block">Duct: {solution.surfaceDuctThicknessMeters}m layer</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">PASSIVE SIGNAL EXCESS</span>
                <span className={`font-bold ${solution.passiveSignalExcessDb > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {solution.passiveSignalExcessDb > 0 ? `+${solution.passiveSignalExcessDb}` : solution.passiveSignalExcessDb} dB
                </span>
                <span className="text-[9px] text-gray-500 block">Source: {currentSub.radiatedNoiseSourceLevelDb} dB</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">ACTIVE SIGNAL EXCESS</span>
                <span className={`font-bold ${solution.activeSignalExcessDb > 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {solution.activeSignalExcessDb > 0 ? `+${solution.activeSignalExcessDb}` : solution.activeSignalExcessDb} dB
                </span>
                <span className="text-[9px] text-gray-500 block">Target Strength: +{currentSub.targetStrengthDb} dB</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">1ST CONVERGENCE ZONE</span>
                <span className="text-sky-300 font-bold">{solution.convergenceZoneNm} NM</span>
                <span className="text-[9px] text-gray-500 block">Deep Sound Channel</span>
              </div>
            </div>

            {/* Target Acoustic Signature & Recommended Sonobuoy */}
            <div className="p-3 rounded-lg bg-black/60 border border-cyan-800/40 space-y-1 text-[11px]">
              <div className="flex justify-between text-gray-300">
                <span className="text-gray-400">Acoustic Signature:</span>
                <span className="text-white italic">{currentSub.primaryAcousticSignature}</span>
              </div>
              <div className="flex justify-between text-gray-300">
                <span className="text-gray-400">Recommended Sonobuoy:</span>
                <strong className="text-cyan-300">{solution.recommendedBuoy}</strong>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-white/10 bg-neutral-900/70 text-xs font-mono">
          <button
            type="button"
            data-testid="sonar-fly-btn"
            disabled={!hasValidSubCoords}
            title={
              hasValidSubCoords
                ? 'Center map on sonar contact'
                : 'Set Home Location or pan the map to a real area first'
            }
            onClick={() => hasValidSubCoords && subCoords && onFlyToSonar && onFlyToSonar(subCoords)}
            className="px-3 py-1.5 rounded-lg bg-cyan-900/60 hover:bg-cyan-800 text-cyan-200 border border-cyan-600/40 font-bold transition-all flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>CENTER SONAR CONTACT ON MAP</span>
          </button>

          <button
            type="button"
            data-testid="sonar-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold transition-all shadow-md"
          >
            DISMISS
          </button>
        </div>

      </div>
    </div>
  );
};

export default UnderseaSonarModal;
