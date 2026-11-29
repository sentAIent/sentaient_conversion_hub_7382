'use client';

import React, { useState, useMemo } from 'react';
import {
  EwBand,
  JammingMode,
  EW_BAND_PROFILES,
  electronicWarfareEngine
} from '../lib/defense/electronicWarfareEngine';

interface ElectronicWarfareModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToTarget?: (coords: [number, number]) => void;
  jammerCoords?: [number, number];
}

const POWER_WATTS_OPTIONS = [5, 20, 50, 100];
const JAMMING_MODES: { id: JammingMode; label: string; desc: string }[] = [
  { id: 'SMART_SWEPT_DIR', label: 'DIR SWEPT', desc: '45° High-Gain Horn' },
  { id: 'BARRAGE_OMNI', label: 'OMNI BARRAGE', desc: '360° Wideband Noise' },
  { id: 'PROTOCOL_TAKEOVER', label: 'PROTOCOL SPOOF', desc: '90° De-Auth Packets' },
  { id: 'GNSS_DENIAL', label: 'GNSS DENY', desc: '120° GPS L1/L2 Block' },
];

export default function ElectronicWarfareModal({
  isOpen,
  onClose,
  onFlyToTarget,
  jammerCoords = [-122.3321, 47.6062]
}: ElectronicWarfareModalProps) {
  const [selectedBand, setSelectedBand] = useState<EwBand>('2_4_GHZ');
  const [selectedMode, setSelectedMode] = useState<JammingMode>('SMART_SWEPT_DIR');
  const [powerWatts, setPowerWatts] = useState<number>(50);
  const [azimuthDeg, setAzimuthDeg] = useState<number>(45);
  const [isArmed, setIsArmed] = useState<boolean>(true);

  const solution = useMemo(() => {
    return electronicWarfareEngine.calculateEwSolution({
      bandId: selectedBand,
      mode: selectedMode,
      powerWatts,
      azimuthDeg,
      isArmed
    });
  }, [selectedBand, selectedMode, powerWatts, azimuthDeg, isArmed]);

  const activeBandProfile = EW_BAND_PROFILES[selectedBand];

  if (!isOpen) return null;

  return (
    <div
      data-testid="electronic-warfare-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
    >
      <div className="relative w-full max-w-4xl bg-gray-950 border border-rose-500/50 rounded-xl shadow-[0_0_50px_rgba(244,63,94,0.35)] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-rose-500/30 bg-rose-950/20">
          <div className="flex items-center gap-3">
            <span className="text-2xl animate-pulse">📡</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black tracking-wider text-rose-100 uppercase font-mono">
                  Electronic Warfare // Counter-UAS Directional Interceptor
                </h2>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-bold ${
                    isArmed
                      ? 'bg-rose-900/70 text-rose-200 border-rose-600 animate-pulse'
                      : 'bg-gray-800 text-gray-400 border-gray-700'
                  }`}
                >
                  {isArmed ? '⚡ TRANSMITTER ARMED' : 'STANDBY / PASSIVE'}
                </span>
              </div>
              <p className="text-xs text-rose-400 font-mono">
                C-UAS electronic attack, protocol disruption, RF power budgeting, and drone denial
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="ew-modal-close-btn"
            onClick={onClose}
            className="text-gray-400 hover:text-white transition text-xl font-mono p-1"
            title="Close"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 font-mono text-xs">
          {/* 1. Target Frequency Band Chips */}
          <div>
            <label className="text-gray-400 text-[11px] uppercase tracking-wider block mb-2 font-bold">
              Target Frequency Band:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {(Object.keys(EW_BAND_PROFILES) as EwBand[]).map((bandKey) => {
                const profile = EW_BAND_PROFILES[bandKey];
                const isSelected = selectedBand === bandKey;
                return (
                  <button
                    key={bandKey}
                    type="button"
                    onClick={() => setSelectedBand(bandKey)}
                    className={`p-2.5 rounded-lg border text-left transition flex flex-col justify-between ${
                      isSelected
                        ? 'bg-rose-900/60 border-rose-400 text-white shadow-[0_0_12px_rgba(244,63,94,0.5)]'
                        : 'bg-gray-900/60 border-gray-800 text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                    }`}
                  >
                    <span className="font-bold text-[11px]">{profile.name}</span>
                    <span className="text-[10px] text-gray-500 mt-1 truncate">{profile.targetLink}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Jamming Mode & Transmitter Power */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Jamming Mode Chips */}
            <div className="md:col-span-2 bg-gray-900/50 p-3.5 rounded-lg border border-gray-800">
              <span className="text-gray-400 text-[11px] uppercase block mb-2 font-bold">
                Jamming Attack Vector / Radiation Pattern:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {JAMMING_MODES.map((jm) => {
                  const isSelected = selectedMode === jm.id;
                  return (
                    <button
                      key={jm.id}
                      type="button"
                      onClick={() => setSelectedMode(jm.id)}
                      className={`p-2 rounded border text-left transition flex flex-col justify-between ${
                        isSelected
                          ? 'bg-rose-950/80 border-rose-400 text-rose-200 shadow-[0_0_10px_rgba(244,63,94,0.4)]'
                          : 'bg-gray-800/80 border-gray-700 text-gray-400 hover:text-white'
                      }`}
                    >
                      <span className="font-bold text-[10px]">{jm.label}</span>
                      <span className="text-[9px] text-gray-500 mt-0.5 truncate">{jm.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Power Selection Chips */}
            <div className="bg-gray-900/50 p-3.5 rounded-lg border border-gray-800 flex flex-col justify-between">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-400 text-[11px] uppercase">RF Output Power:</span>
                <span className="text-rose-300 font-bold text-sm">{powerWatts}W ({solution.eirpDbm} dBm)</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {POWER_WATTS_OPTIONS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setPowerWatts(w)}
                    className={`py-1 rounded text-center text-[10px] font-bold border transition ${
                      powerWatts === w
                        ? 'bg-rose-900/70 border-rose-400 text-white shadow-[0_0_8px_rgba(244,63,94,0.4)]'
                        : 'bg-gray-800/80 border-gray-700 text-gray-400 hover:text-white'
                    }`}
                  >
                    {w}W
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Directional Azimuth Steppers & Safety Toggle */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Azimuth Steppers */}
            <div className="md:col-span-2 bg-gray-900/50 p-3.5 rounded-lg border border-gray-800 flex flex-col justify-between">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-400 text-[11px] uppercase">
                  Directional Beam Azimuth ({solution.beamwidthDeg}° Beamwidth):
                </span>
                <span className="text-cyan-300 font-bold text-sm">{azimuthDeg}° AZIMUTH</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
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

            {/* Arm / Disarm Safety Switch */}
            <div className="bg-gray-900/50 p-3.5 rounded-lg border border-gray-800 flex flex-col justify-between">
              <span className="text-gray-400 text-[11px] uppercase block mb-1">Transmitter Safety Interlock:</span>
              <button
                type="button"
                onClick={() => setIsArmed(!isArmed)}
                className={`w-full py-2 rounded font-black text-xs border tracking-wider transition ${
                  isArmed
                    ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.6)]'
                    : 'bg-gray-800 hover:bg-gray-700 text-gray-300 border-gray-600'
                }`}
              >
                {isArmed ? '🔴 TRANSMITTING (ARMED)' : '⚪ STANDBY (DISARMED)'}
              </button>
            </div>
          </div>

          {/* 4. Intercepted Target Drones List */}
          <div>
            <label className="text-gray-400 text-[11px] uppercase tracking-wider block mb-2 font-bold">
              Detected Air Incursions & Intercept Status ({solution.targets.length} Targets):
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {solution.targets.map((tgt) => (
                <div
                  key={tgt.id}
                  className={`p-3 rounded-lg border transition flex flex-col justify-between ${
                    tgt.neutralized
                      ? 'bg-emerald-950/40 border-emerald-500/70 shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                      : 'bg-black/60 border-rose-900/70'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-white text-xs">{tgt.callsign}</span>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                        tgt.neutralized
                          ? 'bg-emerald-900 text-emerald-200 border border-emerald-600'
                          : 'bg-rose-900/80 text-rose-200 border border-rose-700 animate-pulse'
                      }`}
                    >
                      {tgt.neutralized ? '✓ LINK SEVERED' : '⚠️ INTRUSION'}
                    </span>
                  </div>
                  <div className="text-[10px] text-gray-400 space-y-0.5 mb-2">
                    <div>Threat: {tgt.threatType}</div>
                    <div>
                      Bearing: <span className="text-cyan-300">{tgt.bearingDeg}° AZ</span> | Range: <span className="text-amber-300">{tgt.rangeMeters}m</span>
                    </div>
                    <div>Freq: {tgt.freqMhz} MHz | RSSI: {tgt.rssiDb} dBm</div>
                  </div>
                  {onFlyToTarget && (
                    <button
                      type="button"
                      onClick={() => onFlyToTarget(jammerCoords)}
                      className="w-full py-1 rounded bg-gray-800 hover:bg-gray-700 text-cyan-300 border border-gray-700 text-[10px] font-bold transition text-center"
                    >
                      FLY TO INTRUSION →
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 5. EW Solution Telemetry HUD */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-rose-950/40 via-purple-950/20 to-gray-900/60 border border-rose-500/40">
            <div className="flex items-center justify-between mb-3">
              <span className="text-rose-300 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
                <span>⚡</span> ELECTRONIC ATTACK LINK BUDGET HUD
              </span>
              <span className="text-[10px] text-gray-400">
                BATTERY RUNTIME: <strong className="text-emerald-400">{solution.batteryMinutesLeft} MIN</strong> @ {powerWatts}W
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-black/50 p-2.5 rounded border border-rose-800/80">
                <div className="text-rose-400 text-[10px] uppercase">CUTOFF STANDOFF</div>
                <div className="text-rose-300 text-lg font-bold">{solution.effectiveCutoffRangeM}m</div>
                <div className="text-gray-500 text-[10px]">C2 Disruption Envelope</div>
              </div>

              <div className="bg-black/50 p-2.5 rounded border border-cyan-800/80">
                <div className="text-cyan-400 text-[10px] uppercase">J/S MARGIN</div>
                <div className="text-cyan-300 text-lg font-bold">+{solution.jsRatioDb} dB</div>
                <div className="text-gray-500 text-[10px]">Jamming-to-Signal</div>
              </div>

              <div className="bg-black/50 p-2.5 rounded border border-purple-800/80">
                <div className="text-purple-400 text-[10px] uppercase">EIRP DENSITY</div>
                <div className="text-purple-300 text-lg font-bold">{solution.eirpDbm} dBm</div>
                <div className="text-gray-500 text-[10px]">Effective Radiated</div>
              </div>

              <div className="bg-black/50 p-2.5 rounded border border-amber-800/80">
                <div className="text-amber-400 text-[10px] uppercase">TARGET STATUS</div>
                <div className="text-amber-300 text-lg font-bold">
                  {solution.targets.filter((t) => t.neutralized).length} / {solution.targets.length} JAMMED
                </div>
                <div className="text-gray-500 text-[10px]">
                  {isArmed ? 'RF Field Active' : 'Transmitter Standby'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-gray-800 bg-gray-950 flex items-center justify-between">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>EW DOCTRINE: IEEE / MIL-STD-461</span>
            <span>•</span>
            <span className="text-rose-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="ew-modal-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-rose-950 text-rose-300 border border-rose-600 hover:bg-rose-900 font-bold transition"
          >
            DISMISS OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
}
