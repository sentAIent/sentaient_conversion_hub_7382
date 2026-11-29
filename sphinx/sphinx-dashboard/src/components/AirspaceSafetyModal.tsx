import React, { useState, useEffect } from 'react';
import {
  AirspaceSafetyEngine,
  TrackedAircraft,
  ProximityBufferKm,
  AltitudeFilterCeiling,
} from '../lib/sigint/airspaceSafetyEngine';

interface AirspaceSafetyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFocusAircraft?: (coords: [number, number]) => void;
}

export const AirspaceSafetyModal: React.FC<AirspaceSafetyModalProps> = ({
  isOpen,
  onClose,
  onFocusAircraft,
}) => {
  const [bufferKm, setBufferKm] = useState<ProximityBufferKm>(AirspaceSafetyEngine.getBufferKm());
  const [altitudeFilter, setAltitudeFilter] = useState<AltitudeFilterCeiling>(AirspaceSafetyEngine.getAltitudeFilter());
  const [tfrActive, setTfrActive] = useState<boolean>(true);
  const [aircraftList, setAircraftList] = useState<TrackedAircraft[]>([]);
  const [hasConflict, setHasConflict] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const refreshState = () => {
    const state = AirspaceSafetyEngine.getState();
    setBufferKm(state.proximityBufferKm);
    setAltitudeFilter(state.altitudeFilter);
    setTfrActive(state.tfrActive);
    setAircraftList(state.aircraftList);
    setHasConflict(state.hasAirspaceConflict);
  };

  useEffect(() => {
    if (isOpen) {
      refreshState();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSetBuffer = (dist: ProximityBufferKm) => {
    AirspaceSafetyEngine.setBufferKm(dist);
    refreshState();
    setStatusMessage(`Buffer ring set to ${dist} km`);
    setTimeout(() => setStatusMessage(null), 2000);
  };

  const handleSetAltitudeFilter = (filter: AltitudeFilterCeiling) => {
    AirspaceSafetyEngine.setAltitudeFilter(filter);
    refreshState();
  };

  const handleToggleTfr = () => {
    const nextVal = AirspaceSafetyEngine.toggleTfr();
    setTfrActive(nextVal);
    setStatusMessage(nextVal ? 'TFR Airspace Restriction Active' : 'TFR Airspace Restriction Deactivated');
    setTimeout(() => setStatusMessage(null), 2500);
  };

  const emergencyCount = aircraftList.filter(a => a.isEmergencySquawk).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-xl border border-sky-500/30 bg-slate-950/95 p-6 shadow-2xl text-slate-100 flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sky-500/20 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-950 border border-sky-500/40 text-sky-400 font-mono text-lg font-bold">
              ✈
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold tracking-wider text-sky-400 font-mono uppercase">
                  Airspace Sentinel & ADS-B Deconfliction
                </h2>
                <span className="rounded bg-sky-900/40 border border-sky-500/40 px-2 py-0.5 text-xs font-mono text-sky-300">
                  1090MHz Mode-S / 978MHz UAT
                </span>
                {hasConflict && (
                  <span className="animate-pulse rounded bg-red-950/80 border border-red-500 px-2 py-0.5 text-xs font-mono font-bold text-red-400">
                    ⚠ PROXIMITY CONFLICT DETECTED
                  </span>
                )}
                {emergencyCount > 0 && (
                  <span className="animate-pulse rounded bg-amber-950/80 border border-amber-500 px-2 py-0.5 text-xs font-mono font-bold text-amber-300">
                    ⚡ {emergencyCount} EMERGENCY SQUAWK
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-mono">
                Real-Time Drone-to-Aircraft Separation Rings & Emergency Transponder Intercept
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="airspace-close-btn"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-mono text-slate-300 hover:border-slate-500 hover:bg-slate-800 transition"
          >
            ✕ CLOSE
          </button>
        </div>

        {statusMessage && (
          <div className="rounded border border-sky-500/40 bg-sky-950/50 px-4 py-2 text-xs font-mono text-sky-300 animate-fadeIn">
            ℹ {statusMessage}
          </div>
        )}

        {/* Tactical Controls (Strictly Zero-Slider compliant) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Buffer Ring Distance Chips */}
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 flex flex-col gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Drone Separation Buffer Ring
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {([1, 3, 5, 10] as ProximityBufferKm[]).map((dist) => (
                <button
                  key={dist}
                  onClick={() => handleSetBuffer(dist)}
                  className={`py-2 px-1 text-xs font-mono font-bold rounded border transition ${
                    bufferKm === dist
                      ? 'bg-sky-600 text-white border-sky-400 shadow-md shadow-sky-900/50'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {dist} km
                </button>
              ))}
            </div>
            <p className="text-[11px] font-mono text-slate-500 mt-1">
              Active buffer: <span className="text-sky-300 font-bold">{bufferKm} km</span> separation zone
            </p>
          </div>

          {/* Altitude Ceiling Chips */}
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 flex flex-col gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Radar Altitude Filter
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'LOW_1000M', label: '< 1000m' },
                  { id: 'MID_3000M', label: '< 3000m' },
                  { id: 'ALL_ALTITUDES', label: 'All Alt' },
                ] as const
              ).map((flt) => (
                <button
                  key={flt.id}
                  onClick={() => handleSetAltitudeFilter(flt.id)}
                  className={`py-2 px-1 text-xs font-mono font-bold rounded border transition ${
                    altitudeFilter === flt.id
                      ? 'bg-sky-600 text-white border-sky-400 shadow-md shadow-sky-900/50'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {flt.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] font-mono text-slate-500 mt-1">
              Ceiling: <span className="text-sky-300 font-bold">{altitudeFilter}</span>
            </p>
          </div>

          {/* TFR Boundary Toggle & Squawk Status */}
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 flex flex-col justify-between">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Airspace Boundary Enforcement
              </span>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs font-mono text-slate-300">TFR Exclusion Zone:</span>
                <button
                  onClick={handleToggleTfr}
                  className={`px-3 py-1 rounded text-xs font-mono font-bold border transition ${
                    tfrActive
                      ? 'bg-amber-600/30 text-amber-300 border-amber-500'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  {tfrActive ? 'ACTIVE (RESTRICTED)' : 'INACTIVE'}
                </button>
              </div>
            </div>
            <div className="text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800 mt-2">
              FAA Part 107 / ICAO Annex 2 Collision Avoidance Sentinel
            </div>
          </div>
        </div>

        {/* Tracked Aircraft List */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-mono font-bold text-sky-300 uppercase tracking-wider">
              Intercepted Airborne Traffic ({aircraftList.length} Targets)
            </h3>
            <span className="text-xs font-mono text-slate-400">
              Scan Rate: 1.2s • Mode S DF17 / DF18
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {aircraftList.map((ac) => {
              const isClose = ac.distanceKmFromBase <= bufferKm;
              return (
                <div
                  key={ac.icaoAddress}
                  className={`rounded-lg border p-3 flex flex-col justify-between transition ${
                    ac.isEmergencySquawk
                      ? 'border-red-500/80 bg-red-950/20'
                      : isClose
                      ? 'border-amber-500/60 bg-amber-950/20'
                      : 'border-slate-800 bg-slate-900/70 hover:border-sky-500/40'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-slate-100 text-sm">
                          {ac.callsign}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          [{ac.icaoAddress}]
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400 block truncate">
                        {ac.aircraftType}
                      </span>
                    </div>
                    {ac.isEmergencySquawk ? (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-red-600 text-white animate-pulse">
                        EMERGENCY 7700
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300">
                        SQK {ac.squawkCode}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 my-2 text-xs font-mono">
                    <div className="bg-slate-950/60 p-1.5 rounded border border-slate-800/80">
                      <span className="text-[10px] text-slate-500 block">ALTITUDE</span>
                      <span className="font-bold text-sky-300">{ac.altitudeMeters} m</span>
                      <span className="text-[10px] text-slate-400 ml-1">
                        ({Math.round(ac.altitudeMeters * 3.28084)} ft)
                      </span>
                    </div>
                    <div className="bg-slate-950/60 p-1.5 rounded border border-slate-800/80">
                      <span className="text-[10px] text-slate-500 block">DISTANCE</span>
                      <span className={`font-bold ${isClose ? 'text-amber-400' : 'text-slate-200'}`}>
                        {ac.distanceKmFromBase.toFixed(1)} km
                      </span>
                    </div>
                    <div className="bg-slate-950/60 p-1.5 rounded border border-slate-800/80">
                      <span className="text-[10px] text-slate-500 block">GROUNDSPEED</span>
                      <span className="font-bold text-slate-200">{ac.groundspeedKmh} km/h</span>
                    </div>
                    <div className="bg-slate-950/60 p-1.5 rounded border border-slate-800/80">
                      <span className="text-[10px] text-slate-500 block">CLIMB RATE</span>
                      <span className="font-bold text-slate-200">
                        {ac.climbRateFpm > 0 ? `+${ac.climbRateFpm}` : ac.climbRateFpm} fpm
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-800/60">
                    <span className="text-[11px] font-mono text-slate-400">
                      HDG: {ac.headingDeg}°
                    </span>
                    {onFocusAircraft && (
                      <button
                        onClick={() => onFocusAircraft(ac.coordinates)}
                        className="text-[10px] font-mono font-bold text-sky-400 hover:text-sky-300 hover:underline"
                      >
                        FOCUS TARGET →
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-4">
          <div className="text-xs font-mono text-slate-400">
            Emergency Squawk Guide: 7500 (Hijack) • 7600 (Radio Loss) • 7700 (General Emergency)
          </div>
          <button
            onClick={onClose}
            className="rounded bg-sky-600 px-4 py-2 text-xs font-mono font-bold text-white hover:bg-sky-500 transition shadow-lg shadow-sky-950"
          >
            DISMISS AIRSPACE OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
};
export default AirspaceSafetyModal;
