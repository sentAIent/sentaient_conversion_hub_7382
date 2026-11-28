'use client';

import React, { useState, useMemo } from 'react';
import {
  SatcomTerminalType,
  SatcomConstellation,
  WeatherAttenuation,
  TERMINAL_PROFILES,
  satcomLinkBudgetEngine
} from '../lib/satellite/satcomLinkBudgetEngine';

interface SatcomLinkBudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToTerminal?: (coords: [number, number]) => void;
  terminalCoords?: [number, number];
}

const CONSTELLATIONS: { id: SatcomConstellation; label: string; desc: string }[] = [
  { id: 'LEO_STARLINK_KU', label: 'STARLINK LEO', desc: '550km Orbit • 12 GHz Ku-Band' },
  { id: 'GEO_MILSATCOM_X', label: 'WGS MILSATCOM', desc: '35,786km GEO • 7.5 GHz X-Band' },
  { id: 'LEO_IRIDIUM_L', label: 'IRIDIUM CERTUS', desc: '780km LEO • 1.6 GHz L-Band' },
];

const WEATHER_OPTIONS: { id: WeatherAttenuation; label: string; desc: string }[] = [
  { id: 'CLEAR_SKY', label: 'CLEAR SKY', desc: '0.2 dB Rain Fade' },
  { id: 'MILD_RAIN', label: 'MILD RAIN', desc: '1.8 dB Rain Fade' },
  { id: 'HEAVY_DOWNPOUR', label: 'DOWNPOUR', desc: '7.2 dB Ka/Ku Fade' },
  { id: 'WET_SNOW', label: 'WET SNOW', desc: '4.5 dB Snow Attenuation' },
];

export default function SatcomLinkBudgetModal({
  isOpen,
  onClose,
  onFlyToTerminal,
  terminalCoords = [-122.3321, 47.6062]
}: SatcomLinkBudgetModalProps) {
  const [selectedTerminal, setSelectedTerminal] = useState<SatcomTerminalType>('STARLINK_MINI');
  const [constellation, setConstellation] = useState<SatcomConstellation>('LEO_STARLINK_KU');
  const [weather, setWeather] = useState<WeatherAttenuation>('CLEAR_SKY');
  const [elevationDeg, setElevationDeg] = useState<number>(42);
  const [azimuthDeg, setAzimuthDeg] = useState<number>(165);

  const result = useMemo(() => {
    return satcomLinkBudgetEngine.calculateLink({
      terminalId: selectedTerminal,
      constellation,
      weather,
      elevationDeg,
      azimuthDeg
    });
  }, [selectedTerminal, constellation, weather, elevationDeg, azimuthDeg]);

  const activeProfile = TERMINAL_PROFILES[selectedTerminal];

  if (!isOpen) return null;

  return (
    <div
      data-testid="satcom-link-budget-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
    >
      <div className="relative w-full max-w-4xl bg-gray-950 border border-sky-500/50 rounded-xl shadow-[0_0_50px_rgba(14,165,233,0.35)] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-sky-500/30 bg-sky-950/20">
          <div className="flex items-center gap-3">
            <span className="text-2xl animate-pulse">🛰️</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black tracking-wider text-sky-100 uppercase font-mono">
                  MilSatcom & Starlink // Phased-Array Link Budget
                </h2>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-bold ${
                    result.lockStatus === 'CARRIER_LOCK_OPTIMAL'
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                      : result.lockStatus === 'DEGRADED_RAIN_FADE'
                      ? 'bg-amber-950 text-amber-300 border-amber-600'
                      : 'bg-rose-950 text-rose-300 border-rose-600'
                  }`}
                >
                  {result.lockStatus.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="text-xs text-sky-400 font-mono">
                C/N0 carrier density, ITU-R rain fade, G/T figure of merit, and horizon elevation masking
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="satcom-modal-close-btn"
            onClick={onClose}
            className="text-gray-400 hover:text-white transition text-xl font-mono p-1"
            title="Close"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 font-mono text-xs">
          {/* 1. Terminal Model Selection Chips */}
          <div>
            <label className="text-gray-400 text-[11px] uppercase tracking-wider block mb-2 font-bold">
              SATCOM Terminal Hardware Profile:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.keys(TERMINAL_PROFILES) as SatcomTerminalType[]).map((termKey) => {
                const term = TERMINAL_PROFILES[termKey];
                const isSelected = selectedTerminal === termKey;
                return (
                  <button
                    key={termKey}
                    type="button"
                    onClick={() => setSelectedTerminal(termKey)}
                    className={`p-2.5 rounded-lg border text-left transition flex flex-col justify-between ${
                      isSelected
                        ? 'bg-sky-900/60 border-sky-400 text-white shadow-[0_0_12px_rgba(14,165,233,0.5)]'
                        : 'bg-gray-900/60 border-gray-800 text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                    }`}
                  >
                    <span className="font-bold text-[11px]">{term.name}</span>
                    <span className="text-[10px] text-gray-500 mt-1">
                      {term.powerDrawWatts}W • {term.antennaType.replace(/_/g, ' ')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Constellation & Weather Attenuation */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Constellation */}
            <div className="bg-gray-900/50 p-3.5 rounded-lg border border-gray-800">
              <span className="text-gray-400 text-[11px] uppercase block mb-2 font-bold">
                Target Satellite Constellation:
              </span>
              <div className="space-y-1.5">
                {CONSTELLATIONS.map((c) => {
                  const isSelected = constellation === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setConstellation(c.id)}
                      className={`w-full p-2 rounded border text-left transition flex items-center justify-between ${
                        isSelected
                          ? 'bg-sky-950/80 border-sky-400 text-sky-200 shadow-[0_0_8px_rgba(14,165,233,0.3)]'
                          : 'bg-gray-800/80 border-gray-700 text-gray-400 hover:text-white'
                      }`}
                    >
                      <span className="font-bold text-[11px]">{c.label}</span>
                      <span className="text-[10px] text-gray-400">{c.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Weather Rain Fade */}
            <div className="bg-gray-900/50 p-3.5 rounded-lg border border-gray-800">
              <span className="text-gray-400 text-[11px] uppercase block mb-2 font-bold">
                Atmospheric Precipitation & Rain Fade (ITU-R P.838):
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {WEATHER_OPTIONS.map((w) => {
                  const isSelected = weather === w.id;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setWeather(w.id)}
                      className={`p-2 rounded border text-left transition flex flex-col justify-between ${
                        isSelected
                          ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200 shadow-[0_0_8px_rgba(6,182,212,0.3)]'
                          : 'bg-gray-800/80 border-gray-700 text-gray-400 hover:text-white'
                      }`}
                    >
                      <span className="font-bold text-[10px]">{w.label}</span>
                      <span className="text-[9px] text-gray-500 mt-0.5">{w.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Phased Array Look Angles (Elevation & Azimuth Steppers) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Elevation Angle Stepper */}
            <div className="bg-gray-900/50 p-3.5 rounded-lg border border-gray-800 flex flex-col justify-between">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-400 text-[11px] uppercase">
                  Antenna Elevation Angle:
                </span>
                <span className="text-sky-300 font-bold text-sm">{elevationDeg}° ELEVATION</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => setElevationDeg((e) => Math.max(5, e - 5))}
                  className="py-1 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-center font-bold"
                >
                  -5°
                </button>
                <button
                  type="button"
                  onClick={() => setElevationDeg((e) => Math.max(5, e - 1))}
                  className="py-1 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-center font-bold"
                >
                  -1°
                </button>
                <button
                  type="button"
                  onClick={() => setElevationDeg((e) => Math.min(90, e + 1))}
                  className="py-1 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-center font-bold"
                >
                  +1°
                </button>
                <button
                  type="button"
                  onClick={() => setElevationDeg((e) => Math.min(90, e + 5))}
                  className="py-1 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-center font-bold"
                >
                  +5°
                </button>
              </div>
            </div>

            {/* Azimuth Bearing Stepper */}
            <div className="bg-gray-900/50 p-3.5 rounded-lg border border-gray-800 flex flex-col justify-between">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-400 text-[11px] uppercase">Azimuth Bore-Sight:</span>
                <span className="text-cyan-300 font-bold text-sm">{azimuthDeg}° AZIMUTH</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => setAzimuthDeg((a) => (a - 15 + 360) % 360)}
                  className="py-1 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-center font-bold"
                >
                  -15°
                </button>
                <button
                  type="button"
                  onClick={() => setAzimuthDeg((a) => (a - 5 + 360) % 360)}
                  className="py-1 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-center font-bold"
                >
                  -5°
                </button>
                <button
                  type="button"
                  onClick={() => setAzimuthDeg((a) => (a + 5) % 360)}
                  className="py-1 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-center font-bold"
                >
                  +5°
                </button>
                <button
                  type="button"
                  onClick={() => setAzimuthDeg((a) => (a + 15) % 360)}
                  className="py-1 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-center font-bold"
                >
                  +15°
                </button>
              </div>
            </div>
          </div>

          {/* 4. Link Budget Telemetry HUD */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-sky-950/40 via-blue-950/20 to-gray-900/60 border border-sky-500/40">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sky-300 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
                <span>📡</span> RF LINK BUDGET TELEMETRY & THROUGHPUT
              </span>
              <span className="text-[10px] text-gray-400">
                G/T FIGURE OF MERIT: <strong className="text-cyan-400">{activeProfile.gtDbK} dB/K</strong> | FSPL: {result.fsplDb} dB
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-black/50 p-2.5 rounded border border-sky-800/80">
                <div className="text-sky-400 text-[10px] uppercase">CARRIER DENSITY C/N0</div>
                <div className="text-sky-300 text-lg font-bold">{result.cn0DbHz} dB-Hz</div>
                <div className="text-gray-500 text-[10px]">Demod Lock Safe</div>
              </div>

              <div className="bg-black/50 p-2.5 rounded border border-cyan-800/80">
                <div className="text-cyan-400 text-[10px] uppercase">LINK MARGIN</div>
                <div className="text-cyan-300 text-lg font-bold">+{result.linkMarginDb} dB</div>
                <div className="text-gray-500 text-[10px]">Fade Margin Buffer</div>
              </div>

              <div className="bg-black/50 p-2.5 rounded border border-emerald-800/80">
                <div className="text-emerald-400 text-[10px] uppercase">DOWNLOAD SPEED</div>
                <div className="text-emerald-300 text-lg font-bold">{result.downloadRateMbps} Mbps</div>
                <div className="text-gray-500 text-[10px]">TCP Payload Downlink</div>
              </div>

              <div className="bg-black/50 p-2.5 rounded border border-amber-800/80">
                <div className="text-amber-400 text-[10px] uppercase">UPLOAD SPEED</div>
                <div className="text-amber-300 text-lg font-bold">{result.uploadRateMbps} Mbps</div>
                <div className="text-gray-500 text-[10px]">Telemetry / C2 Uplink</div>
              </div>
            </div>

            {/* Quick Action Fly-To */}
            {onFlyToTerminal && (
              <div className="mt-4 flex items-center justify-between pt-3 border-t border-sky-900/40">
                <div className="text-gray-400 text-[11px]">
                  <span>Rain Fade Loss: </span>
                  <span className="text-amber-300 font-bold">{result.rainFadeDb} dB</span>
                  <span className="text-gray-600 mx-2">|</span>
                  <span>Terminal Power Draw: </span>
                  <span className="text-white font-bold">{activeProfile.powerDrawWatts}W</span>
                </div>
                <button
                  type="button"
                  onClick={() => onFlyToTerminal(terminalCoords)}
                  className="px-3 py-1.5 rounded bg-sky-900/60 border border-sky-500 text-sky-200 hover:bg-sky-800 text-[11px] font-bold transition flex items-center gap-1.5"
                >
                  <span>📍</span> CENTER TERMINAL ON MAP →
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-gray-800 bg-gray-950 flex items-center justify-between">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>SATCOM DOCTRINE: ITU-R S.1062 / P.838</span>
            <span>•</span>
            <span className="text-sky-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="satcom-modal-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-sky-950 text-sky-300 border border-sky-600 hover:bg-sky-900 font-bold transition"
          >
            DISMISS OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
}
