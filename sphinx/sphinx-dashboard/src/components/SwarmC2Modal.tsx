import React, { useState, useEffect } from 'react';
import {
  SwarmC2Engine,
  SwarmFormationType,
  SwarmSearchPattern,
  SwarmFleetSize,
  FormationRadiusMeters,
  SwarmC2State,
} from '../lib/drone/swarmC2Engine';

interface SwarmC2ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFocusDrone?: (coords: [number, number]) => void;
}

export const SwarmC2Modal: React.FC<SwarmC2ModalProps> = ({
  isOpen,
  onClose,
  onFocusDrone,
}) => {
  const [state, setState] = useState<SwarmC2State>(SwarmC2Engine.getState());
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const refreshState = () => {
    setState(SwarmC2Engine.getState());
  };

  useEffect(() => {
    if (isOpen) {
      refreshState();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFleetSize = (size: SwarmFleetSize) => {
    SwarmC2Engine.setFleetSize(size);
    refreshState();
    setStatusNotice(`Swarm scaled to ${size} active drone agents`);
    setTimeout(() => setStatusNotice(null), 2000);
  };

  const handleFormation = (f: SwarmFormationType) => {
    SwarmC2Engine.setFormation(f);
    refreshState();
    setStatusNotice(`Formation geometry updated: ${f}`);
    setTimeout(() => setStatusNotice(null), 2000);
  };

  const handleRadius = (r: FormationRadiusMeters) => {
    SwarmC2Engine.setFormationRadius(r);
    refreshState();
    setStatusNotice(`Formation separation radius: ${r} meters`);
    setTimeout(() => setStatusNotice(null), 2000);
  };

  const handleSearchPattern = (p: SwarmSearchPattern) => {
    SwarmC2Engine.setSearchPattern(p);
    refreshState();
    setStatusNotice(`Autonomous search vector: ${p.replace('_', ' ')}`);
    setTimeout(() => setStatusNotice(null), 2000);
  };

  const handleAltAdjust = (deltaM: number) => {
    const newAlt = SwarmC2Engine.adjustAltitude(deltaM);
    refreshState();
    setStatusNotice(`Swarm ceiling set to ${newAlt}m AGL`);
    setTimeout(() => setStatusNotice(null), 2000);
  };

  const handleToggleRtl = () => {
    const isRtl = SwarmC2Engine.toggleRtl();
    refreshState();
    setStatusNotice(isRtl ? 'EMERGENCY RTL BROADCAST: All drones returning to base' : 'RTL Cancelled: Normal swarm operations resumed');
    setTimeout(() => setStatusNotice(null), 2500);
  };

  return (
    <div
      data-testid="swarm-c2-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-zinc-950/95 border border-cyan-800/80 rounded-xl shadow-[0_0_35px_rgba(6,182,212,0.35)] text-gray-200 overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-cyan-800/60 bg-gradient-to-r from-zinc-950 via-cyan-950/40 to-zinc-950">
          <div className="flex items-center gap-3">
            <span className="text-xl">🛸</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-wider text-cyan-300">
                  AUTONOMOUS SWARM C2 // MULTI-AGENT FLEET
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-700 font-bold">
                  {state.fleetSize} AGENTS SYNCD
                </span>
                {state.isRtlActive && (
                  <span className="animate-pulse text-[10px] px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-500 font-bold">
                    ⚡ RTL ACTIVE
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-400">
                Heterogeneous UAV/UGV coordinated formation flight, search grids, and failsafe mesh
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="swarm-modal-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-zinc-800/70 border border-transparent hover:border-zinc-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Status Toast */}
        {statusNotice && (
          <div className="px-5 py-2 bg-cyan-950/60 border-b border-cyan-800/40 text-xs text-cyan-300">
            ℹ {statusNotice}
          </div>
        )}

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Controls Bar 1: Fleet Size & Formation Geometry */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Fleet Size Chips */}
            <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/60 flex flex-col gap-2">
              <span className="text-[11px] text-gray-400 uppercase">Swarm Fleet Size:</span>
              <div className="grid grid-cols-4 gap-1.5">
                {([2, 3, 5, 8] as SwarmFleetSize[]).map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => handleFleetSize(size)}
                    className={`py-1.5 px-1 text-xs font-bold rounded border transition ${
                      state.fleetSize === size
                        ? 'bg-cyan-950 text-cyan-300 border-cyan-500 shadow-md shadow-cyan-950'
                        : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:border-zinc-700 hover:text-gray-200'
                    }`}
                  >
                    {size} DRONES
                  </button>
                ))}
              </div>
            </div>

            {/* Formation Geometry Chips */}
            <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/60 flex flex-col gap-2">
              <span className="text-[11px] text-gray-400 uppercase">Flight Formation Geometry:</span>
              <div className="grid grid-cols-5 gap-1">
                {(
                  [
                    { id: 'VEE', label: 'VEE' },
                    { id: 'ECHELON_LEFT', label: 'ECHELON' },
                    { id: 'LINE_ABREAST', label: 'LINE' },
                    { id: 'TRAIL', label: 'TRAIL' },
                    { id: 'ORBIT_360', label: 'ORBIT' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handleFormation(f.id)}
                    className={`py-1.5 px-1 text-[11px] font-bold rounded border transition truncate ${
                      state.activeFormation === f.id
                        ? 'bg-cyan-950 text-cyan-300 border-cyan-500 shadow-md shadow-cyan-950'
                        : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:border-zinc-700 hover:text-gray-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Controls Bar 2: Radius, Pattern & Altitude Steppers (Zero-Slider) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Formation Radius Chips */}
            <div className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/40 flex flex-col gap-1.5">
              <span className="text-[11px] text-gray-400 uppercase">Separation Radius:</span>
              <div className="grid grid-cols-4 gap-1">
                {([50, 150, 300, 500] as FormationRadiusMeters[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRadius(r)}
                    className={`py-1 text-xs font-bold rounded border transition ${
                      state.formationRadiusM === r
                        ? 'bg-cyan-950 text-cyan-300 border-cyan-500'
                        : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                    }`}
                  >
                    {r}m
                  </button>
                ))}
              </div>
            </div>

            {/* Search Pattern Chips */}
            <div className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/40 flex flex-col gap-1.5">
              <span className="text-[11px] text-gray-400 uppercase">Coordinated Search:</span>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'PARALLEL_TRACK', label: 'PARALLEL' },
                    { id: 'EXPANDING_SQUARE', label: 'EXPAND' },
                    { id: 'PERIMETER_PICKET', label: 'PICKET' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSearchPattern(p.id)}
                    className={`py-1 text-[11px] font-bold rounded border transition truncate ${
                      state.searchPattern === p.id
                        ? 'bg-cyan-950 text-cyan-300 border-cyan-500'
                        : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Global Altitude Steppers */}
            <div className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/40 flex flex-col gap-1.5">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-gray-400 uppercase">Swarm Altitude:</span>
                <span className="text-cyan-300 font-bold">{state.globalAltitudeM}m AGL</span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {[-20, -5, 5, 20].map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => handleAltAdjust(delta)}
                    className="py-1 text-xs font-bold rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 transition"
                  >
                    {delta > 0 ? `+${delta}m` : `${delta}m`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RTL Failsafe Emergency Toggle */}
          <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/50 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-gray-200 uppercase">
                Return-To-Launch (RTL) Failsafe Trigger
              </span>
              <p className="text-[11px] text-gray-400">
                Override active swarm mission and recall all agents to home rally coordinates immediately
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleRtl}
              className={`px-4 py-2 rounded text-xs font-bold border transition ${
                state.isRtlActive
                  ? 'bg-red-950 text-red-300 border-red-500 animate-pulse'
                  : 'bg-zinc-900 text-gray-300 border-zinc-700 hover:bg-zinc-800'
              }`}
            >
              {state.isRtlActive ? '⚡ ABORT RTL / RESUME' : 'INITIATE SWARM RTL'}
            </button>
          </div>

          {/* Active Fleet Telemetry Cards */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span className="uppercase font-bold text-cyan-300">
                Active Drone Telemetry & Mission Tasks ({state.drones.length} Units)
              </span>
              <span>Mesh Rate: 10 Hz • Autonomous P2P Protocol</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {state.drones.map((drone) => (
                <div
                  key={drone.id}
                  className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/60 space-y-2 text-xs hover:border-cyan-700/60 transition"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-bold text-gray-100">{drone.callsign}</span>
                      <span className="block text-[10px] text-gray-400">{drone.role}</span>
                    </div>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                      drone.batterySoc > 70
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                        : 'bg-amber-950 text-amber-300 border border-amber-700'
                    }`}>
                      {drone.batterySoc}% SOC
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 text-[11px] text-gray-300">
                    <div className="bg-zinc-950/80 p-1.5 rounded border border-zinc-900">
                      <span className="text-[10px] text-gray-500 block">ALTITUDE</span>
                      <span className="font-bold text-cyan-300">{drone.altitudeMeters}m</span>
                    </div>
                    <div className="bg-zinc-950/80 p-1.5 rounded border border-zinc-900">
                      <span className="text-[10px] text-gray-500 block">AIRSPEED</span>
                      <span className="font-bold text-gray-200">{drone.airspeedKmh} km/h</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-zinc-800 text-[11px]">
                    <span className="text-gray-400">
                      RSSI: <strong className="text-gray-200">{drone.linkQualityRssi} dBm</strong>
                    </span>
                    {onFocusDrone && (
                      <button
                        type="button"
                        onClick={() => onFocusDrone(drone.coordinates)}
                        className="text-cyan-400 hover:text-cyan-300 font-bold hover:underline"
                      >
                        FLY TO →
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800/80 bg-zinc-950 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>C2 PROTOCOL: MAVLINK V2 + DDM MESH</span>
            <span>•</span>
            <span className="text-cyan-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="swarm-modal-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-600 hover:bg-cyan-900 font-bold transition"
          >
            DISMISS OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
};
export default SwarmC2Modal;
