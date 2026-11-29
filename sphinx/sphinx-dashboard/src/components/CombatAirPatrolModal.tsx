"use client";
import React, { useState } from 'react';
import {
  X,
  Plane,
  Fuel,
  Compass,
  Clock,
  Navigation,
  AlertTriangle,
  MapPin,
  CheckCircle2,
  Zap,
  ShieldCheck
} from 'lucide-react';
import {
  CombatAirPatrolEngine,
  AIRFRAME_CATALOG,
  AirframeType,
  FuelStateMode,
  CapMissionSolution
} from '../lib/aviation/combatAirPatrolEngine';

interface CombatAirPatrolModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToOrbit?: (coords: [number, number]) => void;
  capCenterCoords?: [number, number];
}

export const CombatAirPatrolModal: React.FC<CombatAirPatrolModalProps> = ({
  isOpen,
  onClose,
  onFlyToOrbit,
  capCenterCoords = [-104.9903, 39.7392]
}) => {
  const [selectedAirframeKey, setSelectedAirframeKey] = useState<AirframeType>('F35A_LIGHTNING');
  const [fuelMode, setFuelMode] = useState<FuelStateMode>('MAX_INTERNAL');
  const [divertDistanceNm, setDivertDistanceNm] = useState<number>(180);
  const [loiterOffsetMinutes, setLoiterOffsetMinutes] = useState<number>(0);

  if (!isOpen) return null;

  const currentAirframe = AIRFRAME_CATALOG[selectedAirframeKey];

  const solution: CapMissionSolution = CombatAirPatrolEngine.calculateMission(
    currentAirframe,
    fuelMode,
    divertDistanceNm,
    loiterOffsetMinutes
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl max-h-[92vh] bg-neutral-950 border border-cyan-500/40 rounded-xl shadow-[0_0_30px_rgba(6,182,212,0.25)] flex flex-col overflow-hidden text-gray-200 font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-neutral-900/70">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              <Plane className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wide">
                  COMBAT AIR PATROL (CAP) & AAR TANKER ORBIT PLANNER
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-950/80 text-cyan-300 border border-cyan-700/60 font-semibold">
                  BREGUET FUEL BURN
                </span>
              </div>
              <p className="text-[11px] font-mono text-cyan-400/80">
                Time-on-Station (TOS) • Bingo Fuel Divert Perimeter • KC-46/KC-135 Refueling Hookup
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
          
          {/* Airframe Selector Chips */}
          <div>
            <label className="text-[11px] font-mono text-gray-400 block mb-1.5 uppercase tracking-wider">
              1. Tactical Airframe & Propulsion Profile
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(AIRFRAME_CATALOG) as AirframeType[]).map(key => {
                const airframe = AIRFRAME_CATALOG[key];
                return (
                  <button
                    key={key}
                    type="button"
                    data-testid={`cap-airframe-chip-${key.toLowerCase()}`}
                    onClick={() => setSelectedAirframeKey(key)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-mono border transition-all flex items-center gap-1.5 ${
                      selectedAirframeKey === key
                        ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.3)] font-bold'
                        : 'bg-black/40 border-white/10 text-gray-400 hover:border-cyan-500/40 hover:text-gray-200'
                    }`}
                  >
                    <Plane className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{airframe.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fuel State Mode Chips */}
          <div>
            <label className="text-[11px] font-mono text-gray-400 block mb-1.5 uppercase tracking-wider">
              2. Aircraft Fuel Load & Configuration
            </label>
            <div className="flex flex-wrap gap-1.5 font-mono">
              {[
                { id: 'MAX_INTERNAL', label: 'Max Internal Fuel (100%)' },
                { id: 'WITH_EXTERNAL_TANKS', label: 'External Drop Tanks Fitted' },
                { id: 'TACTICAL_RESERVE', label: 'Patrol Reserve (55%)' },
                { id: 'BINGO_DIVERT_EMERGENCY', label: 'Near Bingo Fuel (28%)' }
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  data-testid={`cap-fuel-chip-${f.id.toLowerCase()}`}
                  onClick={() => setFuelMode(f.id as FuelStateMode)}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] border transition-all ${
                    fuelMode === f.id
                      ? 'bg-cyan-900/70 border-cyan-400 text-cyan-200 font-bold'
                      : 'bg-black/40 border-white/10 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Steppers: Divert Runway Distance & Loiter Offset (Zero-Slider) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
            <div className="p-3 rounded-xl bg-neutral-900/60 border border-white/10 space-y-1.5">
              <div className="flex justify-between text-gray-400">
                <span>Divert Runway Standoff Distance:</span>
                <strong className="text-white">{divertDistanceNm} NM</strong>
              </div>
              <div className="flex gap-1.5">
                {[-50, -10, +10, +50].map(delta => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => setDivertDistanceNm(p => Math.max(30, Math.min(600, p + delta)))}
                    className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-cyan-500/50 text-cyan-300 font-bold transition-all"
                  >
                    {delta > 0 ? `+${delta}NM` : `${delta}NM`}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-neutral-900/60 border border-white/10 space-y-1.5">
              <div className="flex justify-between text-gray-400">
                <span>Loiter Adjustment Offset:</span>
                <strong className="text-white">{loiterOffsetMinutes > 0 ? `+${loiterOffsetMinutes}` : loiterOffsetMinutes} min</strong>
              </div>
              <div className="flex gap-1.5">
                {[-30, -15, +15, +30].map(delta => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => setLoiterOffsetMinutes(p => Math.max(-60, Math.min(120, p + delta)))}
                    className="flex-1 py-1 rounded bg-black/50 border border-white/10 hover:border-cyan-500/50 text-cyan-300 font-bold transition-all"
                  >
                    {delta > 0 ? `+${delta}m` : `${delta}m`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mission & Fuel Telemetry HUD */}
          <div className="p-4 rounded-xl border border-cyan-500/30 bg-neutral-900/70 space-y-3 font-mono">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <Fuel className="w-4 h-4 text-cyan-400" />
                <h3 className="text-xs font-bold text-white uppercase">
                  Station Endurance & Refueling Telemetry
                </h3>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                solution.stationStatus === 'STATION_OPTIMAL'
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                  : solution.stationStatus === 'APPROACHING_BINGO'
                  ? 'bg-amber-950 text-amber-300 border-amber-600'
                  : 'bg-red-950 text-red-300 border-red-600'
              }`}>
                {solution.stationStatus.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">CURRENT FUEL LOAD</span>
                <span className="text-cyan-300 font-bold">{solution.currentFuelLbs.toLocaleString()} lbs</span>
                <span className="text-[9px] text-gray-500 block">{solution.fuelMarginPct}% Capacity</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">BINGO FUEL LIMIT</span>
                <span className="text-amber-300 font-bold">{solution.bingoFuelLbs.toLocaleString()} lbs</span>
                <span className="text-[9px] text-gray-500 block">Divert + 20m Reserve</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">TIME ON STATION (TOS)</span>
                <span className="text-emerald-400 font-bold">{solution.timeOnStationHours} Hours</span>
                <span className="text-[9px] text-gray-500 block">@ FL{Math.round(currentAirframe.patrolAltitudeFt / 100)}</span>
              </div>

              <div className="p-2.5 rounded bg-black/50 border border-white/5">
                <span className="text-gray-400 block text-[10px]">COMBAT RADIUS</span>
                <span className="text-sky-300 font-bold">{solution.combatRadiusNm} NM</span>
                <span className="text-[9px] text-gray-500 block">Cruise {currentAirframe.cruiseSpeedKts} kts</span>
              </div>
            </div>

            {/* AAR Tanker Offload Hookup Details */}
            <div className="p-3 rounded-lg bg-black/60 border border-cyan-800/40 space-y-1">
              <div className="flex items-center justify-between text-cyan-300 font-bold text-[11px]">
                <span>AAR TANKER HOOKUP (KC-46A PEGASUS / KC-135)</span>
                <span>{currentAirframe.aarMethod.replace(/_/g, ' ')}</span>
              </div>
              <div className="flex justify-between text-gray-300 text-[11px]">
                <span>Fuel Offload Needed for 100% Top-Off:</span>
                <strong className="text-white">{solution.tankerOffloadNeededLbs.toLocaleString()} lbs</strong>
              </div>
              <div className="flex justify-between text-gray-300 text-[11px]">
                <span>Contact Boom Hookup Duration Required:</span>
                <strong className="text-emerald-300">{solution.aarTransferMinutes} minutes (@ {currentAirframe.maxOffloadRateLbsMin.toLocaleString()} lbs/min)</strong>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-white/10 bg-neutral-900/70 text-xs font-mono">
          <button
            type="button"
            data-testid="cap-fly-btn"
            onClick={() => onFlyToOrbit && onFlyToOrbit(capCenterCoords)}
            className="px-3 py-1.5 rounded-lg bg-cyan-900/60 hover:bg-cyan-800 text-cyan-200 border border-cyan-600/40 font-bold transition-all flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>CENTER CAP & TANKER ORBIT ON MAP</span>
          </button>

          <button
            type="button"
            data-testid="cap-done-btn"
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

export default CombatAirPatrolModal;
