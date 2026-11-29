// src/components/MavlinkGcsModal.tsx
// SPHINX Tactical OS // MAVLink UAV Ground Control Station (GCS) & Drone Autopilot
// 100% ZERO-SLIDER RULE ENFORCED: Discrete mode chips, altitude steppers, speed steppers, and waypoint buttons.

"use client";
import React, { useState, useEffect } from 'react';
import {
  Navigation, Plane, Compass, Battery, Signal, Shield,
  AlertTriangle, X, Check, ArrowUp, ArrowDown, MapPin,
  RefreshCw, Play, Square, Zap, Radio
} from 'lucide-react';
import {
  MavlinkGcsEngine,
  MavlinkDroneTelemetry,
  MavlinkFlightMode,
  MavlinkWaypoint
} from '../lib/drone/mavlinkGcsEngine';

interface MavlinkGcsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPlotFlightPath?: () => void;
}

const FLIGHT_MODES: MavlinkFlightMode[] = ['STABILIZE', 'LOITER', 'AUTO', 'RTL', 'GUIDED', 'LAND'];

export function MavlinkGcsModal({
  isOpen,
  onClose,
  onPlotFlightPath
}: MavlinkGcsModalProps) {
  const [telemetry, setTelemetry] = useState<MavlinkDroneTelemetry>(MavlinkGcsEngine.getTelemetry());
  const [waypoints, setWaypoints] = useState<MavlinkWaypoint[]>(MavlinkGcsEngine.getWaypoints());
  const [flightPathPlotted, setFlightPathPlotted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTelemetry(MavlinkGcsEngine.getTelemetry());
    setWaypoints(MavlinkGcsEngine.getWaypoints());
  }, [isOpen]);

  if (!isOpen) return null;

  const handleModeChange = (mode: MavlinkFlightMode) => {
    MavlinkGcsEngine.setFlightMode(mode);
    setTelemetry(MavlinkGcsEngine.getTelemetry());
  };

  const handleAdjustAlt = (delta: number) => {
    MavlinkGcsEngine.adjustAltitude(delta);
    setTelemetry(MavlinkGcsEngine.getTelemetry());
  };

  const handleAdjustSpeed = (delta: number) => {
    MavlinkGcsEngine.adjustSpeed(delta);
    setTelemetry(MavlinkGcsEngine.getTelemetry());
  };

  const handlePlot = () => {
    if (onPlotFlightPath) onPlotFlightPath();
    setFlightPathPlotted(true);
    setTimeout(() => setFlightPathPlotted(false), 2500);
  };

  // PFD pitch offset calculation (clamp between -40 and +40 pixels)
  const pitchOffset = Math.max(-40, Math.min(40, telemetry.pitchDeg * 3));
  const rollRotation = telemetry.rollDeg;

  return (
    <div
      data-testid="mavlink-gcs-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md font-sans"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[92vh] bg-neutral-950 border border-emerald-500/40 rounded-xl shadow-[0_0_50px_rgba(16,185,129,0.2)] flex flex-col overflow-hidden text-gray-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="px-5 py-3.5 border-b border-emerald-500/30 bg-neutral-900/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.25)]">
              <Plane size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-wider text-white font-mono uppercase">
                  MAVLink UAV Ground Control Station (GCS)
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-500/60">
                  MAVLINK 2.0 PROTOCOL
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-500/60">
                  {telemetry.gpsFixType} ({telemetry.satellitesVisible} SATS)
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono">
                Autopilot Flight Display • Standoff Waypoint Navigation • Fail-Safe RTL • Telemetry Bridge
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="btn-close-gcs-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Flight Mode Selector Bar (100% Zero-Slider Rule) */}
        <div className="p-4 bg-neutral-900/60 border-b border-white/5 space-y-3 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-mono text-gray-400 uppercase font-bold">FLIGHT MODE:</span>
            {FLIGHT_MODES.map(mode => {
              const isSelected = telemetry.flightMode === mode;
              const isRtl = mode === 'RTL';
              return (
                <button
                  key={mode}
                  type="button"
                  data-testid={`gcs-mode-chip-${mode}`}
                  onClick={() => handleModeChange(mode)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-bold border transition-all ${
                    isSelected
                      ? isRtl
                        ? 'bg-red-950 text-red-300 border-red-500 shadow-[0_0_12px_rgba(239,68,68,0.4)]'
                        : 'bg-emerald-950 text-emerald-300 border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                      : 'bg-black/40 text-gray-400 border-white/10 hover:text-white'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>

          {/* Discrete Altitude & Speed Stepper Controls */}
          <div className="flex items-center justify-between flex-wrap gap-4 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="text-gray-400 font-bold uppercase">ALTITUDE (AGL):</span>
              <span className="text-emerald-300 font-bold px-2 py-0.5 rounded bg-black/60 border border-emerald-500/30">
                {telemetry.altitudeAglMeters} M
              </span>
              <button
                type="button"
                data-testid="btn-gcs-alt-down"
                onClick={() => handleAdjustAlt(-10)}
                className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-gray-300 border border-white/10"
              >
                -10m
              </button>
              <button
                type="button"
                data-testid="btn-gcs-alt-up"
                onClick={() => handleAdjustAlt(10)}
                className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-gray-300 border border-white/10"
              >
                +10m
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-gray-400 font-bold uppercase">GROUND SPEED:</span>
              <span className="text-cyan-300 font-bold px-2 py-0.5 rounded bg-black/60 border border-cyan-500/30">
                {telemetry.groundSpeedMps.toFixed(1)} M/S
              </span>
              <button
                type="button"
                data-testid="btn-gcs-speed-down"
                onClick={() => handleAdjustSpeed(-2)}
                className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-gray-300 border border-white/10"
              >
                -2 m/s
              </button>
              <button
                type="button"
                data-testid="btn-gcs-speed-up"
                onClick={() => handleAdjustSpeed(2)}
                className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-gray-300 border border-white/10"
              >
                +2 m/s
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-gray-400 flex items-center gap-1">
                <Battery size={14} className="text-emerald-400" />
                <span>{telemetry.batteryPct}% ({telemetry.batteryVolts}V)</span>
              </span>
              <span className="text-gray-400 flex items-center gap-1">
                <Signal size={14} className="text-cyan-400" />
                <span>LINK {telemetry.linkQualityPct}%</span>
              </span>
            </div>
          </div>
        </div>

        {/* Content Body: Primary Flight Display (PFD) + Waypoints Mission List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Primary Flight Display (PFD) HUD */}
            <div className="bg-black border border-emerald-500/30 rounded-xl p-3 flex flex-col items-center justify-center relative overflow-hidden shadow-[inset_0_0_30px_rgba(0,0,0,0.9)] min-h-[220px]">
              {/* Compass Rose Tape at Top */}
              <div className="w-full flex items-center justify-between text-[10px] text-emerald-400 border-b border-emerald-500/20 pb-1 mb-2">
                <span>HDG <strong>{telemetry.headingDeg}°</strong></span>
                <span className="tracking-widest">N • • • NE • • • E</span>
                <span>PITCH <strong>{telemetry.pitchDeg.toFixed(1)}°</strong></span>
              </div>

              {/* Artificial Horizon SVG Box */}
              <div className="relative w-56 h-36 border border-emerald-500/40 rounded-lg overflow-hidden bg-slate-900 flex items-center justify-center">
                {/* Rotating Sky / Ground Horizon */}
                <div
                  className="absolute inset-[-40px] flex flex-col transition-transform duration-200"
                  style={{
                    transform: `translateY(${pitchOffset}px) rotate(${rollRotation}deg)`
                  }}
                >
                  <div className="flex-1 bg-sky-900/80 border-b-2 border-white" />
                  <div className="flex-1 bg-amber-950/90" />
                </div>

                {/* Fixed Aircraft Reticle Indicator */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-16 h-0.5 bg-yellow-400 relative">
                    <div className="absolute left-1/2 -top-1 w-2 h-2 -translate-x-1/2 rounded-full border border-yellow-400" />
                  </div>
                </div>

                {/* Left Airspeed Tape */}
                <div className="absolute left-1 top-2 bottom-2 w-10 bg-black/70 border border-white/10 rounded flex flex-col justify-between p-1 text-[9px] text-cyan-300">
                  <span>{(telemetry.groundSpeedMps + 5).toFixed(0)}</span>
                  <span className="font-bold text-white bg-cyan-950 px-0.5 rounded">{telemetry.groundSpeedMps.toFixed(1)}</span>
                  <span>{Math.max(0, telemetry.groundSpeedMps - 5).toFixed(0)}</span>
                </div>

                {/* Right Altitude Tape */}
                <div className="absolute right-1 top-2 bottom-2 w-12 bg-black/70 border border-white/10 rounded flex flex-col justify-between p-1 text-[9px] text-emerald-300 text-right">
                  <span>{(telemetry.altitudeAglMeters + 20)}m</span>
                  <span className="font-bold text-white bg-emerald-950 px-0.5 rounded">{telemetry.altitudeAglMeters}m</span>
                  <span>{Math.max(0, telemetry.altitudeAglMeters - 20)}m</span>
                </div>
              </div>

              <span className="text-[10px] text-gray-500 mt-2">
                ATTITUDE SENSOR FUSION // EKF3 INERTIAL NAVIGATION
              </span>
            </div>

            {/* Waypoint Mission Planner with Standoff Buffer */}
            <div className="bg-neutral-900/40 border border-white/10 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Navigation size={16} className="text-emerald-400" />
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    Autonomous Standoff Flight Plan ({waypoints.length} WP)
                  </h4>
                </div>
                <button
                  type="button"
                  data-testid="btn-gcs-plot-map"
                  onClick={handlePlot}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1.5 transition-all shadow-sm"
                >
                  <MapPin size={12} />
                  <span>{flightPathPlotted ? 'PLOTTED TO MAP' : 'PLOT FLIGHT PATH'}</span>
                </button>
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto divide-y divide-white/5">
                {waypoints.map(wp => (
                  <div key={wp.seq} className="pt-1.5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-neutral-800 text-emerald-300 border border-emerald-900">
                        WP {wp.seq}
                      </span>
                      <span className="font-bold text-white">{wp.command}</span>
                      <span className="text-[11px] text-gray-400 truncate max-w-[180px]">{wp.description}</span>
                    </div>
                    <div className="text-[10px] text-gray-500">
                      {wp.altMeters}m • {wp.speedMps}m/s
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
