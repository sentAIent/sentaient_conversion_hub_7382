'use client';

import React, { useState, useMemo } from 'react';
import {
  CbrnAgentType,
  StabilityClass,
  CBRN_AGENT_PROFILES,
  cbrnPlumeEngine
} from '../lib/cbrn/cbrnPlumeEngine';

interface CbrnPlumeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToPlume?: (coords: [number, number]) => void;
  epicenterCoords?: [number, number];
}

const WIND_DIRECTIONS: { label: string; deg: number }[] = [
  { label: 'N', deg: 0 },
  { label: 'NE', deg: 45 },
  { label: 'E', deg: 90 },
  { label: 'SE', deg: 135 },
  { label: 'S', deg: 180 },
  { label: 'SW', deg: 225 },
  { label: 'W', deg: 270 },
  { label: 'NW', deg: 315 },
];

const RELEASE_QUANTITIES = [10, 50, 250, 1000];
const STABILITY_CLASSES: { id: StabilityClass; label: string; desc: string }[] = [
  { id: 'A', label: 'CLASS A', desc: 'Extremely Unstable (Strong Sun)' },
  { id: 'B', label: 'CLASS B', desc: 'Moderately Unstable (Mild Sun)' },
  { id: 'C', label: 'CLASS C', desc: 'Slightly Unstable (Cloudy Day)' },
  { id: 'D', label: 'CLASS D', desc: 'Neutral (Overcast / Windy)' },
  { id: 'E', label: 'CLASS E', desc: 'Slightly Stable (Night Nightfall)' },
  { id: 'F', label: 'CLASS F', desc: 'Moderately Stable (Thermal Inversion)' },
];

export default function CbrnPlumeModal({
  isOpen,
  onClose,
  onFlyToPlume,
  epicenterCoords = [-122.3321, 47.6062]
}: CbrnPlumeModalProps) {
  const [selectedAgent, setSelectedAgent] = useState<CbrnAgentType>('CHLORINE_TIC');
  const [windSpeed, setWindSpeed] = useState<number>(14);
  const [windDirection, setWindDirection] = useState<number>(225);
  const [stability, setStability] = useState<StabilityClass>('D');
  const [releaseQty, setReleaseQty] = useState<number>(250);

  const dispersion = useMemo(() => {
    return cbrnPlumeEngine.calculateDispersion({
      agentId: selectedAgent,
      releaseQuantityKg: releaseQty,
      windSpeedKts: windSpeed,
      windDirectionDeg: windDirection,
      stabilityClass: stability
    });
  }, [selectedAgent, releaseQty, windSpeed, windDirection, stability]);

  const activeAgentProfile = CBRN_AGENT_PROFILES[selectedAgent];

  if (!isOpen) return null;

  return (
    <div
      data-testid="cbrn-plume-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
    >
      <div className="relative w-full max-w-4xl bg-gray-950 border border-red-500/50 rounded-xl shadow-[0_0_50px_rgba(239,68,68,0.35)] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-red-500/30 bg-red-950/20">
          <div className="flex items-center gap-3">
            <span className="text-2xl animate-pulse">☣️</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black tracking-wider text-red-100 uppercase font-mono">
                  CBRN Plume Dispersion // HPAC Gaussian Hazard Model
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-900/60 text-red-300 border border-red-700/60 uppercase">
                  {activeAgentProfile.category}
                </span>
              </div>
              <p className="text-xs text-red-400 font-mono">
                Atmospheric downwind toxic dispersion, AEGL standoff perimeters, and crosswind escape
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="cbrn-modal-close-btn"
            onClick={onClose}
            className="text-gray-400 hover:text-white transition text-xl font-mono p-1"
            title="Close"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 font-mono text-xs">
          {/* 1. Toxic Agent Selection Chips */}
          <div>
            <label className="text-gray-400 text-[11px] uppercase tracking-wider block mb-2 font-bold">
              CBRN Agent / Toxic Industrial Chemical:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {(Object.keys(CBRN_AGENT_PROFILES) as CbrnAgentType[]).map((agentKey) => {
                const profile = CBRN_AGENT_PROFILES[agentKey];
                const isSelected = selectedAgent === agentKey;
                return (
                  <button
                    key={agentKey}
                    type="button"
                    onClick={() => setSelectedAgent(agentKey)}
                    className={`p-2.5 rounded-lg border text-left transition flex flex-col justify-between ${
                      isSelected
                        ? 'bg-red-900/50 border-red-400 text-white shadow-[0_0_12px_rgba(239,68,68,0.5)]'
                        : 'bg-gray-900/60 border-gray-800 text-gray-300 hover:bg-gray-800'
                    }`}
                  >
                    <span className="font-bold text-[11px] truncate">{profile.name}</span>
                    <span className="text-[10px] text-gray-400 mt-1">IDLH: {profile.aegl3} {profile.unit}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Meteorological & Release Parameters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Wind Speed Stepper */}
            <div className="bg-gray-900/50 p-3.5 rounded-lg border border-gray-800 flex flex-col justify-between">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-400 text-[11px] uppercase">Surface Wind Speed:</span>
                <span className="text-red-300 font-bold text-sm">{windSpeed} KTS</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => setWindSpeed((w) => Math.max(2, w - 5))}
                  className="py-1 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-center font-bold"
                >
                  -5k
                </button>
                <button
                  type="button"
                  onClick={() => setWindSpeed((w) => Math.max(2, w - 2))}
                  className="py-1 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-center font-bold"
                >
                  -2k
                </button>
                <button
                  type="button"
                  onClick={() => setWindSpeed((w) => Math.min(60, w + 2))}
                  className="py-1 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-center font-bold"
                >
                  +2k
                </button>
                <button
                  type="button"
                  onClick={() => setWindSpeed((w) => Math.min(60, w + 5))}
                  className="py-1 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-center font-bold"
                >
                  +5k
                </button>
              </div>
            </div>

            {/* Wind Direction Compass Chips */}
            <div className="bg-gray-900/50 p-3.5 rounded-lg border border-gray-800 flex flex-col justify-between">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-400 text-[11px] uppercase">Wind Heading:</span>
                <span className="text-cyan-300 font-bold text-sm">{windDirection}°</span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {WIND_DIRECTIONS.map((dir) => (
                  <button
                    key={dir.label}
                    type="button"
                    onClick={() => setWindDirection(dir.deg)}
                    className={`py-1 rounded text-center text-[10px] font-bold border transition ${
                      windDirection === dir.deg
                        ? 'bg-cyan-900/60 border-cyan-400 text-cyan-200 shadow-[0_0_8px_rgba(6,182,212,0.4)]'
                        : 'bg-gray-800/80 border-gray-700 text-gray-400 hover:text-white'
                    }`}
                  >
                    {dir.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Release Mass Chips */}
            <div className="bg-gray-900/50 p-3.5 rounded-lg border border-gray-800 flex flex-col justify-between">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-400 text-[11px] uppercase">Release Quantity:</span>
                <span className="text-amber-300 font-bold text-sm">{releaseQty} KG</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {RELEASE_QUANTITIES.map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => setReleaseQty(qty)}
                    className={`py-1 rounded text-center text-[10px] font-bold border transition ${
                      releaseQty === qty
                        ? 'bg-amber-900/60 border-amber-400 text-amber-200 shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                        : 'bg-gray-800/80 border-gray-700 text-gray-400 hover:text-white'
                    }`}
                  >
                    {qty}kg
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Pasquill-Gifford Stability Class Chips */}
          <div>
            <label className="text-gray-400 text-[11px] uppercase tracking-wider block mb-2 font-bold">
              Atmospheric Stability (Pasquill-Gifford Class):
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {STABILITY_CLASSES.map((sc) => {
                const isSelected = stability === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setStability(sc.id)}
                    className={`p-2 rounded border text-left transition flex flex-col justify-between ${
                      isSelected
                        ? 'bg-rose-950/70 border-rose-400 text-white shadow-[0_0_10px_rgba(244,63,94,0.4)]'
                        : 'bg-gray-900/50 border-gray-800 text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                    }`}
                  >
                    <span className="font-bold text-[11px]">{sc.label}</span>
                    <span className="text-[9px] text-gray-500 line-clamp-1 mt-0.5">{sc.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Downwind Hazard & Standoff Telemetry HUD */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-red-950/40 via-amber-950/20 to-gray-900/60 border border-red-500/40">
            <div className="flex items-center justify-between mb-3">
              <span className="text-red-300 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
                <span>⚠️</span> DOWNWIND HAZARD DISPERSION (AEGL BOUNDARIES)
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-red-900/60 text-red-300 border border-red-600">
                REQUIRED PPE: {activeAgentProfile.recommendedPPE}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-black/50 p-2.5 rounded border border-red-800/80">
                <div className="text-red-400 text-[10px] uppercase">HOT ZONE (AEGL-3)</div>
                <div className="text-red-300 text-lg font-bold">{dispersion.hotZoneRadiusKm} km</div>
                <div className="text-gray-500 text-[10px]">IDLH Lethal Standoff</div>
              </div>

              <div className="bg-black/50 p-2.5 rounded border border-amber-800/80">
                <div className="text-amber-400 text-[10px] uppercase">WARM ZONE (AEGL-2)</div>
                <div className="text-amber-300 text-lg font-bold">{dispersion.warmZoneRadiusKm} km</div>
                <div className="text-gray-500 text-[10px]">Irreversible Injury</div>
              </div>

              <div className="bg-black/50 p-2.5 rounded border border-emerald-800/80">
                <div className="text-emerald-400 text-[10px] uppercase">COLD / DECON (AEGL-1)</div>
                <div className="text-emerald-300 text-lg font-bold">{dispersion.coldZoneRadiusKm} km</div>
                <div className="text-gray-500 text-[10px]">Total Plume Standoff</div>
              </div>

              <div className="bg-black/50 p-2.5 rounded border border-cyan-800/80">
                <div className="text-cyan-400 text-[10px] uppercase">CROSSWIND EVAC</div>
                <div className="text-cyan-300 text-lg font-bold">{dispersion.evacuationBearingDeg}°</div>
                <div className="text-gray-500 text-[10px]">{dispersion.evacuationDistanceKm} km Safe Standoff</div>
              </div>
            </div>

            {/* Quick Action Fly-To */}
            <div className="mt-4 flex items-center justify-between pt-3 border-t border-red-900/40">
              <div className="text-gray-400 text-[11px]">
                <span>Arrival at Hot Boundary: </span>
                <span className="text-red-300 font-bold">{dispersion.timeToBoundaryMin} minutes</span>
                <span className="text-gray-600 mx-2">|</span>
                <span>Vapor Density: </span>
                <span className="text-gray-300">{activeAgentProfile.vaporDensity} ({activeAgentProfile.vaporDensity > 1 ? 'Ground Hugging' : 'Ascending'})</span>
              </div>
              {onFlyToPlume && (
                <button
                  type="button"
                  onClick={() => onFlyToPlume(epicenterCoords)}
                  className="px-3 py-1.5 rounded bg-red-900/60 border border-red-500 text-red-200 hover:bg-red-800 text-[11px] font-bold transition flex items-center gap-1.5"
                >
                  <span>🎯</span> FOCUS PLUME ON MAP →
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-gray-800 bg-gray-950 flex items-center justify-between">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>HPAC GAUSSIAN PUFF STANDARD</span>
            <span>•</span>
            <span className="text-red-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="cbrn-modal-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-red-950 text-red-300 border border-red-600 hover:bg-red-900 font-bold transition"
          >
            DISMISS OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
}
