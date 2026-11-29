// src/components/TacticalEgressModal.tsx
// SPHINX Tactical OS // Multi-Hazard Evacuation & Corridor Route Optimizer Modal
// 100% ZERO-SLIDER RULE ENFORCED: Discrete standoff chips, origin/destination presets, and vehicle profiles.

"use client";
import React, { useState, useMemo } from 'react';
import {
  Navigation, Shield, Flame, Zap, CloudSnow, AlertTriangle,
  X, Check, ArrowRight, Compass, Truck, Car, Bike, Sparkles
} from 'lucide-react';
import {
  TacticalEgressEngine,
  EGRESS_PRESETS,
  VEHICLE_PROFILES,
  TacticalEgressCorridor
} from '../lib/routing/tacticalEgressEngine';

interface TacticalEgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPlotCorridor?: (corridor: TacticalEgressCorridor) => void;
}

const STANDOFF_OPTIONS = [5, 10, 15, 25] as const;

export function TacticalEgressModal({
  isOpen,
  onClose,
  onPlotCorridor
}: TacticalEgressModalProps) {
  const [selectedOriginId, setSelectedOriginId] = useState(EGRESS_PRESETS.origin[0].id);
  const [selectedDestId, setSelectedDestId] = useState(EGRESS_PRESETS.destination[0].id);
  const [selectedVehicle, setSelectedVehicle] = useState<string>('overland-4x4');
  const [standoffMiles, setStandoffMiles] = useState<number>(15);
  const [activeCorridorId, setActiveCorridorId] = useState<'alpha' | 'bravo'>('bravo');

  const origin = useMemo(() => {
    return EGRESS_PRESETS.origin.find(o => o.id === selectedOriginId) || EGRESS_PRESETS.origin[0];
  }, [selectedOriginId]);

  const destination = useMemo(() => {
    return EGRESS_PRESETS.destination.find(d => d.id === selectedDestId) || EGRESS_PRESETS.destination[0];
  }, [selectedDestId]);

  const corridors = useMemo(() => {
    return TacticalEgressEngine.calculateEgressCorridors(
      origin.coordinates,
      destination.coordinates,
      selectedVehicle,
      standoffMiles
    );
  }, [origin, destination, selectedVehicle, standoffMiles]);

  if (!isOpen) return null;

  const handleSelectPair = (index: number) => {
    if (EGRESS_PRESETS.origin[index] && EGRESS_PRESETS.destination[index]) {
      setSelectedOriginId(EGRESS_PRESETS.origin[index].id);
      setSelectedDestId(EGRESS_PRESETS.destination[index].id);
    }
  };

  const handlePlot = (corridor: TacticalEgressCorridor) => {
    if (onPlotCorridor) {
      onPlotCorridor(corridor);
    }
    // Also dispatch event for global map listeners
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sphinx:plot-egress-corridor', {
        detail: { corridor }
      }));
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="w-full max-w-4xl max-h-[92vh] bg-black/95 border border-emerald-500/40 rounded-2xl shadow-[0_0_50px_rgba(16,185,129,0.25)] flex flex-col overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="px-5 py-4 border-b border-emerald-500/30 bg-neutral-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <Navigation size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-wide">
                  Multi-Hazard Evacuation & Corridor Route Optimizer
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-600/50 font-mono">
                  ALPHA / BRAVO DUAL ROUTING
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                Standoff navigation bypassing active wildfire fronts, flood closures, blizzard whiteouts, and blackout grids.
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="btn-close-egress-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tactical Control Bar: Discrete Hubs, Standoff & Vehicle Profile (100% Zero-Slider Rule) */}
        <div className="p-4 bg-neutral-900/70 border-b border-white/5 space-y-3 shrink-0">
          {/* Quick Scenario Hub Presets */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-mono text-gray-400 uppercase font-bold">THEATERS:</span>
            {EGRESS_PRESETS.origin.map((orig, idx) => {
              const dest = EGRESS_PRESETS.destination[idx];
              const isSelected = selectedOriginId === orig.id && selectedDestId === dest.id;
              return (
                <button
                  key={orig.id}
                  type="button"
                  onClick={() => handleSelectPair(idx)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-bold border transition-all ${
                    isSelected
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                      : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                  }`}
                >
                  {orig.region}: {orig.name.split(' ')[0]} → {dest.name.split(' ')[0]}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            {/* Standoff Margin Stepper Chips */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-gray-400 uppercase font-bold">STANDOFF BUFFER:</span>
              <div className="flex gap-1.5">
                {STANDOFF_OPTIONS.map(dist => (
                  <button
                    key={dist}
                    type="button"
                    onClick={() => setStandoffMiles(dist)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold border transition-all ${
                      standoffMiles === dist
                        ? 'bg-cyan-500 text-black border-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.4)]'
                        : 'bg-black/60 text-gray-400 border-white/10 hover:text-white'
                    }`}
                  >
                    {dist} mi
                  </button>
                ))}
              </div>
            </div>

            {/* Vehicle Profile Selector Chips */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-gray-400 uppercase font-bold">PLATFORM:</span>
              <div className="flex gap-1.5">
                {VEHICLE_PROFILES.map(veh => (
                  <button
                    key={veh.id}
                    type="button"
                    onClick={() => setSelectedVehicle(veh.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold border transition-all flex items-center gap-1.5 ${
                      selectedVehicle === veh.id
                        ? 'bg-emerald-500 text-black border-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.4)]'
                        : 'bg-black/60 text-gray-400 border-white/10 hover:text-white'
                    }`}
                  >
                    {veh.id === 'overland-4x4' && <Truck size={12} />}
                    {veh.id === 'civilian-car' && <Car size={12} />}
                    {veh.id === 'tactical-moto' && <Bike size={12} />}
                    <span>{veh.label.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Dual Corridor Comparison Cards */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Corridor Alpha Card */}
            <div
              className={`p-4 rounded-xl border transition-all space-y-3 cursor-pointer ${
                activeCorridorId === 'alpha'
                  ? 'bg-black/80 border-emerald-500/70 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                  : 'bg-black/40 border-white/10 hover:border-white/20'
              }`}
              onClick={() => setActiveCorridorId('alpha')}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-400 font-bold text-sm">CORRIDOR ALPHA</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-700 font-mono font-bold">
                      {corridors.alpha.codeName}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">Direct Safe Egress • Speed-Prioritized</p>
                </div>
                <div className="text-right font-mono">
                  <div className="text-emerald-300 font-bold text-base">{corridors.alpha.distanceMiles} mi</div>
                  <div className="text-[10px] text-gray-400">~{corridors.alpha.estimatedMinutes} mins</div>
                </div>
              </div>

              {/* Clearance Score */}
              <div className="p-2.5 rounded-lg bg-neutral-900/60 border border-white/5 space-y-1 font-mono">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-400">Threat Clearance:</span>
                  <strong className="text-emerald-400 font-bold">{corridors.alpha.clearanceScorePct}%</strong>
                </div>
                <div className="w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500" style={{ width: `${corridors.alpha.clearanceScorePct}%` }} />
                </div>
              </div>

              {/* Hazards Bypassed & Chokepoints Avoided */}
              <div className="space-y-1.5 text-xs">
                <span className="text-[10px] font-mono text-gray-400 uppercase font-bold block">HAZARDS BYPASSED:</span>
                <div className="flex flex-wrap gap-1">
                  {corridors.alpha.activeHazardsBypassed.map((h, i) => (
                    <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-neutral-900 text-gray-300 border border-white/5">
                      ✓ {h}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between">
                <span className="text-[11px] text-gray-400 font-mono">
                  {corridors.alpha.safeStagingWaypoints.length} Staging Waypoints
                </span>
                <button
                  type="button"
                  data-testid="btn-plot-alpha"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePlot(corridors.alpha);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all"
                >
                  <Navigation size={12} />
                  <span>Plot Corridor Alpha</span>
                </button>
              </div>
            </div>

            {/* Corridor Bravo Card */}
            <div
              className={`p-4 rounded-xl border transition-all space-y-3 cursor-pointer ${
                activeCorridorId === 'bravo'
                  ? 'bg-black/80 border-cyan-500/70 shadow-[0_0_20px_rgba(6,182,212,0.2)]'
                  : 'bg-black/40 border-white/10 hover:border-white/20'
              }`}
              onClick={() => setActiveCorridorId('bravo')}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-cyan-400 font-bold text-sm">CORRIDOR BRAVO</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-300 border border-cyan-700 font-mono font-bold">
                      {corridors.bravo.codeName}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">Maximum Standoff • Total Hazard Clearance</p>
                </div>
                <div className="text-right font-mono">
                  <div className="text-cyan-300 font-bold text-base">{corridors.bravo.distanceMiles} mi</div>
                  <div className="text-[10px] text-gray-400">~{corridors.bravo.estimatedMinutes} mins</div>
                </div>
              </div>

              {/* Clearance Score */}
              <div className="p-2.5 rounded-lg bg-neutral-900/60 border border-white/5 space-y-1 font-mono">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-400">Threat Clearance:</span>
                  <strong className="text-cyan-400 font-bold">{corridors.bravo.clearanceScorePct}%</strong>
                </div>
                <div className="w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                  <div className="h-full bg-cyan-500" style={{ width: `${corridors.bravo.clearanceScorePct}%` }} />
                </div>
              </div>

              {/* Hazards Bypassed & Chokepoints Avoided */}
              <div className="space-y-1.5 text-xs">
                <span className="text-[10px] font-mono text-gray-400 uppercase font-bold block">HAZARDS BYPASSED:</span>
                <div className="flex flex-wrap gap-1">
                  {corridors.bravo.activeHazardsBypassed.map((h, i) => (
                    <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-neutral-900 text-gray-300 border border-white/5">
                      ✓ {h}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between">
                <span className="text-[11px] text-gray-400 font-mono">
                  {corridors.bravo.safeStagingWaypoints.length} Staging Waypoints
                </span>
                <button
                  type="button"
                  data-testid="btn-plot-bravo"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePlot(corridors.bravo);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-mono font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all"
                >
                  <Navigation size={12} />
                  <span>Plot Corridor Bravo</span>
                </button>
              </div>
            </div>
          </div>

          {/* Staging Waypoints Timeline */}
          <div className="bg-neutral-900/40 border border-white/10 rounded-xl p-3.5 space-y-2">
            <span className="text-[11px] font-mono text-gray-400 uppercase font-bold tracking-wider block">
              STAGING DEPOTS & EVACUATION TOUCHPOINTS:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {corridors[activeCorridorId].safeStagingWaypoints.map((wp, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-black/60 border border-white/5 font-mono text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-white font-bold">{wp.name}</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-neutral-800 text-amber-300">
                      {wp.type}
                    </span>
                  </div>
                  <div className="text-[10px] text-gray-500">
                    [{wp.coordinates[0].toFixed(3)}, {wp.coordinates[1].toFixed(3)}]
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-black/90 border-t border-white/10 flex items-center justify-between text-[11px] text-gray-400 font-mono">
          <span>Active Origin: <strong className="text-white">{origin.name}</strong></span>
          <span>Destination: <strong className="text-white">{destination.name}</strong></span>
        </div>
      </div>
    </div>
  );
}
