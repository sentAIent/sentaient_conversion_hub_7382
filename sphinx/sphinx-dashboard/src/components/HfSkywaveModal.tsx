'use client';

import React, { useState, useMemo } from 'react';
import {
  HfBand,
  SolarCondition,
  AntennaType,
  HF_BAND_CONFIGS,
  hfSkywaveEngine
} from '../lib/comms/hfSkywaveEngine';

interface HfSkywaveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToStation?: (coords: [number, number]) => void;
  stationCoords?: [number, number];
}

const SOLAR_CONDITIONS: { id: SolarCondition; label: string; desc: string }[] = [
  { id: 'QUIET', label: 'SOLAR QUIET', desc: 'Kp=1 • SFI=75 • Low Absorption' },
  { id: 'MODERATE', label: 'MODERATE', desc: 'Kp=3 • SFI=125 • Stable F2' },
  { id: 'DISTURBED_STORM', label: 'GEOMAG STORM', desc: 'Kp=6 • SFI=210 • High MUF / Aurora' },
];

const ANTENNA_TYPES: { id: AntennaType; label: string; desc: string }[] = [
  { id: 'NVIS_DIPOLE', label: 'NVIS DIPOLE', desc: '0.15λ Height • 85° High Angle (0-400km)' },
  { id: 'INVERTED_VEE', label: 'INVERTED-V', desc: 'Center Mast • 60° Regional & BLOS' },
  { id: 'VERTICAL_WHIP', label: 'VERTICAL WHIP', desc: 'Manpack/Vehicle • 20° Low Angle Skip' },
];

const POWER_WATTS_OPTIONS = [5, 20, 50, 100];

export default function HfSkywaveModal({
  isOpen,
  onClose,
  onFlyToStation,
  stationCoords = [-122.3321, 47.6062]
}: HfSkywaveModalProps) {
  const [selectedBand, setSelectedBand] = useState<HfBand>('40M_7_1MHZ');
  const [solarCondition, setSolarCondition] = useState<SolarCondition>('MODERATE');
  const [antenna, setAntenna] = useState<AntennaType>('NVIS_DIPOLE');
  const [txPower, setTxPower] = useState<number>(20);

  const result = useMemo(() => {
    return hfSkywaveEngine.calculatePropagation({
      bandId: selectedBand,
      solarCondition,
      antenna,
      txPowerWatts: txPower
    });
  }, [selectedBand, solarCondition, antenna, txPower]);

  if (!isOpen) return null;

  return (
    <div
      data-testid="hf-skywave-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
    >
      <div className="relative w-full max-w-4xl bg-gray-950 border border-blue-500/50 rounded-xl shadow-[0_0_50px_rgba(59,130,246,0.35)] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-blue-500/30 bg-blue-950/20">
          <div className="flex items-center gap-3">
            <span className="text-2xl animate-pulse">📻</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black tracking-wider text-blue-100 uppercase font-mono">
                  Tactical HF Skywave // NVIS Ionospheric Predictor
                </h2>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-bold ${
                    result.linkStatus === 'EXCELLENT_NVIS'
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                      : result.linkStatus === 'MARGINAL_SKIP'
                      ? 'bg-amber-950 text-amber-300 border-amber-600'
                      : 'bg-rose-950 text-rose-300 border-rose-600'
                  }`}
                >
                  {result.linkStatus.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-blue-400 font-mono">
                Near-Vertical Incidence Skywave (NVIS), critical frequency (foF2), and skip-zone analysis
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="hf-modal-close-btn"
            onClick={onClose}
            className="text-gray-400 hover:text-white transition text-xl font-mono p-1"
            title="Close"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 font-mono text-xs">
          {/* 1. Tactical HF Band Selection Chips */}
          <div>
            <label className="text-gray-400 text-[11px] uppercase tracking-wider block mb-2 font-bold">
              HF Operating Band / Wavelength:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.keys(HF_BAND_CONFIGS) as HfBand[]).map((bandKey) => {
                const conf = HF_BAND_CONFIGS[bandKey];
                const isSelected = selectedBand === bandKey;
                return (
                  <button
                    key={bandKey}
                    type="button"
                    onClick={() => setSelectedBand(bandKey)}
                    className={`p-2.5 rounded-lg border text-left transition flex flex-col justify-between ${
                      isSelected
                        ? 'bg-blue-900/60 border-blue-400 text-white shadow-[0_0_12px_rgba(59,130,246,0.5)]'
                        : 'bg-gray-900/60 border-gray-800 text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                    }`}
                  >
                    <span className="font-bold text-[11px]">{conf.name}</span>
                    <span className="text-[10px] text-gray-500 mt-1 truncate">{conf.tacticalRole}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Solar Weather & Antenna Radiation Profiles */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Solar Ionospheric Conditions */}
            <div className="bg-gray-900/50 p-3.5 rounded-lg border border-gray-800">
              <span className="text-gray-400 text-[11px] uppercase block mb-2 font-bold">
                Space Weather & Ionospheric Activity:
              </span>
              <div className="space-y-1.5">
                {SOLAR_CONDITIONS.map((sc) => {
                  const isSelected = solarCondition === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setSolarCondition(sc.id)}
                      className={`w-full p-2 rounded border text-left transition flex items-center justify-between ${
                        isSelected
                          ? 'bg-blue-950/80 border-blue-400 text-blue-200 shadow-[0_0_8px_rgba(59,130,246,0.3)]'
                          : 'bg-gray-800/80 border-gray-700 text-gray-400 hover:text-white'
                      }`}
                    >
                      <span className="font-bold text-[11px]">{sc.label}</span>
                      <span className="text-[10px] text-gray-400">{sc.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tactical Antenna Type */}
            <div className="bg-gray-900/50 p-3.5 rounded-lg border border-gray-800">
              <span className="text-gray-400 text-[11px] uppercase block mb-2 font-bold">
                Antenna Configuration & Takeoff Angle:
              </span>
              <div className="space-y-1.5">
                {ANTENNA_TYPES.map((ant) => {
                  const isSelected = antenna === ant.id;
                  return (
                    <button
                      key={ant.id}
                      type="button"
                      onClick={() => setAntenna(ant.id)}
                      className={`w-full p-2 rounded border text-left transition flex items-center justify-between ${
                        isSelected
                          ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200 shadow-[0_0_8px_rgba(6,182,212,0.3)]'
                          : 'bg-gray-800/80 border-gray-700 text-gray-400 hover:text-white'
                      }`}
                    >
                      <span className="font-bold text-[11px]">{ant.label}</span>
                      <span className="text-[10px] text-gray-400">{ant.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Transmitter Output Power Chips */}
          <div className="bg-gray-900/50 p-3.5 rounded-lg border border-gray-800 flex items-center justify-between">
            <span className="text-gray-400 text-[11px] uppercase font-bold">RF Transmitter Power:</span>
            <div className="flex gap-2">
              {POWER_WATTS_OPTIONS.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setTxPower(w)}
                  className={`py-1 px-3 rounded text-center text-xs font-bold border transition ${
                    txPower === w
                      ? 'bg-blue-900/70 border-blue-400 text-white shadow-[0_0_8px_rgba(59,130,246,0.4)]'
                      : 'bg-gray-800/80 border-gray-700 text-gray-400 hover:text-white'
                  }`}
                >
                  {w}W {w <= 20 ? '(Manpack)' : '(Base)'}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Ionospheric Telemetry & Link Budget HUD */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-blue-950/40 via-cyan-950/20 to-gray-900/60 border border-blue-500/40">
            <div className="flex items-center justify-between mb-3">
              <span className="text-blue-300 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
                <span>📡</span> IONOSPHERIC PROPAGATION TELEMETRY (F2 LAYER)
              </span>
              <span className="text-[10px] text-gray-400">
                NVIS RELIABILITY: <strong className="text-emerald-400">{result.nvisReliabilityPct}%</strong> | SNR: +{result.snrEstimateDb} dB
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-black/50 p-2.5 rounded border border-blue-800/80">
                <div className="text-blue-400 text-[10px] uppercase">CRITICAL foF2</div>
                <div className="text-blue-300 text-lg font-bold">{result.foF2Mhz} MHz</div>
                <div className="text-gray-500 text-[10px]">Vertical Incident Cutoff</div>
              </div>

              <div className="bg-black/50 p-2.5 rounded border border-cyan-800/80">
                <div className="text-cyan-400 text-[10px] uppercase">OPTIMUM FREQ (OWF)</div>
                <div className="text-cyan-300 text-lg font-bold">{result.owfMhz} MHz</div>
                <div className="text-gray-500 text-[10px]">MUF: {result.mufMhz} MHz (Max)</div>
              </div>

              <div className="bg-black/50 p-2.5 rounded border border-emerald-800/80">
                <div className="text-emerald-400 text-[10px] uppercase">GROUND WAVE</div>
                <div className="text-emerald-300 text-lg font-bold">{result.groundWaveRadiusKm} km</div>
                <div className="text-gray-500 text-[10px]">Direct Surface Range</div>
              </div>

              <div className="bg-black/50 p-2.5 rounded border border-amber-800/80">
                <div className="text-amber-400 text-[10px] uppercase">SKIP ZONE DEAD BAND</div>
                <div className="text-amber-300 text-lg font-bold">
                  {result.skipZoneInnerKm === result.skipZoneOuterKm ? '0 km (NO SKIP)' : `${result.skipZoneInnerKm}-${result.skipZoneOuterKm} km`}
                </div>
                <div className="text-gray-500 text-[10px]">
                  {result.antenna === 'NVIS_DIPOLE' ? 'Full Umbrella Fill' : 'Terrestrial Blind Spot'}
                </div>
              </div>
            </div>

            {/* Quick Action Fly-To */}
            {onFlyToStation && (
              <div className="mt-4 flex items-center justify-between pt-3 border-t border-blue-900/40">
                <div className="text-gray-400 text-[11px]">
                  <span>Lowest Usable Freq (LUF): </span>
                  <span className="text-amber-300 font-bold">{result.lufMhz} MHz</span>
                  <span className="text-gray-600 mx-2">|</span>
                  <span>Operating Freq: </span>
                  <span className="text-white font-bold">{result.band.freqMhz} MHz</span>
                </div>
                <button
                  type="button"
                  onClick={() => onFlyToStation(stationCoords)}
                  className="px-3 py-1.5 rounded bg-blue-900/60 border border-blue-500 text-blue-200 hover:bg-blue-800 text-[11px] font-bold transition flex items-center gap-1.5"
                >
                  <span>📍</span> CENTER HF NODE ON MAP →
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-gray-800 bg-gray-950 flex items-center justify-between">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>IONO STANDARD: CCIR / ITU-R P.533</span>
            <span>•</span>
            <span className="text-blue-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="hf-modal-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-blue-950 text-blue-300 border border-blue-600 hover:bg-blue-900 font-bold transition"
          >
            DISMISS OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
}
