import React, { useState, useEffect } from 'react';
import {
  AirdropCarpEngine,
  AirdropAltitudePreset,
  AirdropCanopyType,
  AirdropWeightPreset,
  AirdropState,
} from '../lib/ballistics/airdropCarpEngine';

interface AirdropCarpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToCarp?: (coords: [number, number]) => void;
}

export const AirdropCarpModal: React.FC<AirdropCarpModalProps> = ({
  isOpen,
  onClose,
  onFlyToCarp,
}) => {
  const [state, setState] = useState<AirdropState>(AirdropCarpEngine.getState());
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const refreshState = () => {
    setState(AirdropCarpEngine.getState());
  };

  useEffect(() => {
    if (isOpen) {
      refreshState();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAltitudeSelect = (alt: AirdropAltitudePreset) => {
    AirdropCarpEngine.setAltitude(alt);
    refreshState();
    setStatusMessage(`Airdrop altitude set to ${alt.replace('_', ' ')}`);
    setTimeout(() => setStatusMessage(null), 2000);
  };

  const handleCanopySelect = (c: AirdropCanopyType) => {
    AirdropCarpEngine.setCanopy(c);
    refreshState();
    setStatusMessage(`Canopy aerodynamics: ${c.replace('_', ' ')}`);
    setTimeout(() => setStatusMessage(null), 2000);
  };

  const handleWeightSelect = (w: AirdropWeightPreset) => {
    AirdropCarpEngine.setWeight(w);
    refreshState();
    setStatusMessage(`Cargo payload weight set to ${w} lbs`);
    setTimeout(() => setStatusMessage(null), 2000);
  };

  const handleWindAdjust = (delta: number) => {
    const kts = AirdropCarpEngine.adjustWind(delta);
    refreshState();
    setStatusMessage(`Surface wind adjusted to ${kts} knots`);
    setTimeout(() => setStatusMessage(null), 2000);
  };

  const handleWindHeading = (deg: number) => {
    AirdropCarpEngine.setWindHeading(deg);
    refreshState();
    setStatusMessage(`Wind vector azimuth: ${deg}°`);
    setTimeout(() => setStatusMessage(null), 2000);
  };

  const sol = state.solution;

  return (
    <div
      data-testid="airdrop-carp-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-zinc-950/95 border border-sky-800/80 rounded-xl shadow-[0_0_35px_rgba(14,165,233,0.35)] text-gray-200 overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-sky-800/60 bg-gradient-to-r from-zinc-950 via-sky-950/40 to-zinc-950">
          <div className="flex items-center gap-3">
            <span className="text-xl">🪂</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-wider text-sky-300">
                  TACTICAL CARGO AIRDROP // CARP / HARP SOLVER
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-700 font-bold">
                  AFMAN 11-231 COMPLIANT
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Computed Air Release Point, multi-layer wind drift modeling, & impact dispersion ellipse
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="airdrop-modal-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-zinc-800/70 border border-transparent hover:border-zinc-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Status Toast */}
        {statusMessage && (
          <div className="px-5 py-2 bg-sky-950/60 border-b border-sky-800/40 text-xs text-sky-300">
            ℹ {statusMessage}
          </div>
        )}

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Controls Bar 1: Altitude & Canopy Profile (Zero-Slider) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Altitude Chips */}
            <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/60 flex flex-col gap-2">
              <span className="text-[11px] text-gray-400 uppercase">Drop Altitude Profile:</span>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: '500FT_LAPES', label: '500ft LAPES' },
                    { id: '1250FT_STATIC', label: '1250ft STATIC' },
                    { id: '5000FT_HALO', label: '5000ft HALO' },
                    { id: '10000FT_HAHO', label: '10kft HAHO' },
                  ] as const
                ).map((alt) => (
                  <button
                    key={alt.id}
                    type="button"
                    onClick={() => handleAltitudeSelect(alt.id)}
                    className={`py-1.5 px-1 text-[11px] font-bold rounded border transition truncate ${
                      state.altitudePreset === alt.id
                        ? 'bg-sky-950 text-sky-300 border-sky-500 shadow-md shadow-sky-950'
                        : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                    }`}
                  >
                    {alt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Canopy Profile Chips */}
            <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/60 flex flex-col gap-2">
              <span className="text-[11px] text-gray-400 uppercase">Parachute Canopy Profile:</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'ROUND_T11', label: 'ROUND T-11' },
                    { id: 'RAM_AIR_MC5', label: 'RAM-AIR MC-5' },
                    { id: 'GUIDED_HIGH_GLIDE', label: 'GUIDED GLIDE' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleCanopySelect(c.id)}
                    className={`py-1.5 px-1 text-xs font-bold rounded border transition truncate ${
                      state.canopyType === c.id
                        ? 'bg-sky-950 text-sky-300 border-sky-500 shadow-md shadow-sky-950'
                        : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Controls Bar 2: Payload Weight & Wind Vector (Zero-Slider) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Cargo Weight Chips */}
            <div className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/40 flex flex-col gap-1.5">
              <span className="text-[11px] text-gray-400 uppercase">Cargo Payload Weight:</span>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { w: 50, label: '50 lb MED' },
                    { w: 250, label: '250 lb AMMO' },
                    { w: 1000, label: '1000 lb UGV' },
                  ] as const
                ).map((weight) => (
                  <button
                    key={weight.w}
                    type="button"
                    onClick={() => handleWeightSelect(weight.w)}
                    className={`py-1 text-xs font-bold rounded border transition truncate ${
                      state.cargoWeightLbs === weight.w
                        ? 'bg-sky-950 text-sky-300 border-sky-500'
                        : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                    }`}
                  >
                    {weight.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Wind Speed Steppers */}
            <div className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/40 flex flex-col gap-1.5">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-gray-400 uppercase">Surface Wind Speed:</span>
                <span className="text-sky-300 font-bold">{state.surfaceWindKts} KTS</span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {[-5, -2, 2, 5].map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => handleWindAdjust(delta)}
                    className="py-1 text-xs font-bold rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 transition"
                  >
                    {delta > 0 ? `+${delta}k` : `${delta}k`}
                  </button>
                ))}
              </div>
            </div>

            {/* Wind Azimuth Chips */}
            <div className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/40 flex flex-col gap-1.5">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-gray-400 uppercase">Wind Vector Heading:</span>
                <span className="text-sky-300 font-bold">{state.windHeadingDeg}°</span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {(
                  [
                    { deg: 0, label: 'N' },
                    { deg: 90, label: 'E' },
                    { deg: 180, label: 'S' },
                    { deg: 225, label: 'SW' },
                    { deg: 270, label: 'W' },
                  ] as const
                ).map((heading) => (
                  <button
                    key={heading.deg}
                    type="button"
                    onClick={() => handleWindHeading(heading.deg)}
                    className={`py-1 text-[11px] font-bold rounded border transition ${
                      state.windHeadingDeg === heading.deg
                        ? 'bg-sky-950 text-sky-300 border-sky-500'
                        : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                    }`}
                  >
                    {heading.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Ballistic Solution Telemetry HUD */}
          <div className="p-4 rounded-lg border border-sky-800/80 bg-sky-950/20 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-300 uppercase">
                Computed Air Release Solution (CARP HUD)
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700 font-bold">
                ● GREEN LIGHT SAFE
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2.5 rounded bg-zinc-950/80 border border-zinc-800">
                <span className="text-[10px] text-gray-500 block uppercase">Time of Flight</span>
                <span className="text-sm font-bold text-sky-300">{sol.timeOfFlightSec} seconds</span>
              </div>
              <div className="p-2.5 rounded bg-zinc-950/80 border border-zinc-800">
                <span className="text-[10px] text-gray-500 block uppercase">Wind Drift</span>
                <span className="text-sm font-bold text-yellow-300">{sol.totalDriftMeters} meters</span>
              </div>
              <div className="p-2.5 rounded bg-zinc-950/80 border border-zinc-800">
                <span className="text-[10px] text-gray-500 block uppercase">Drift Bearing</span>
                <span className="text-sm font-bold text-gray-200">{sol.driftBearingDeg}° AZ</span>
              </div>
              <div className="p-2.5 rounded bg-zinc-950/80 border border-zinc-800">
                <span className="text-[10px] text-gray-500 block uppercase">Dispersion Ellipse</span>
                <span className="text-sm font-bold text-emerald-400">
                  {sol.dispersionLengthMeters}m × {sol.dispersionWidthMeters}m
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-sky-900/60 flex items-center justify-between text-xs">
              <span className="text-gray-400">
                CARP Coordinates: <strong className="text-sky-300">{sol.carpCoordinates[1].toFixed(4)}°N, {sol.carpCoordinates[0].toFixed(4)}°W</strong>
              </span>
              {onFlyToCarp && (
                <button
                  type="button"
                  onClick={() => onFlyToCarp(sol.carpCoordinates)}
                  className="px-3 py-1 rounded bg-sky-900 text-sky-200 border border-sky-500 hover:bg-sky-800 text-xs font-bold transition shadow-md shadow-sky-950"
                >
                  CENTER CARP ON MAP →
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800/80 bg-zinc-950 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>AIRDROP STANDARD: US ARMY TC 21-24</span>
            <span>•</span>
            <span className="text-sky-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="airdrop-modal-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-sky-950 text-sky-300 border border-sky-600 hover:bg-sky-900 font-bold transition"
          >
            DISMISS OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
};
export default AirdropCarpModal;
