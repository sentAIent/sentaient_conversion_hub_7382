// src/components/DeadReckoningModal.tsx
"use client";
import React, { useState, useEffect } from 'react';
import {
  Compass, Navigation2, Footprints, Mountain, Sun, RotateCcw,
  ShieldCheck, AlertTriangle, X, Check, ArrowUpRight, Gauge
} from 'lucide-react';
import {
  DeadReckoningEngine, PDRState, BarometricAltitudeState, SolarAzimuthResult
} from '../lib/geo/deadReckoningEngine';
import { isDefaultUnsetHomeLocation } from '../lib/alerts/alertDispatchEngine';

interface DeadReckoningModalProps {
  isOpen: boolean;
  onClose: () => void;
  mapCenter?: { lat: number; lon: number };
}

export function DeadReckoningModal({ isOpen, onClose, mapCenter }: DeadReckoningModalProps) {
  const [activeTab, setActiveTab] = useState<'PDR' | 'ALTIMETER' | 'SOLAR'>('PDR');
  const [pdr, setPdr] = useState<PDRState>(DeadReckoningEngine.getPDRState());
  const [baro, setBaro] = useState<BarometricAltitudeState>(DeadReckoningEngine.getBaroState());
  const [solar, setSolar] = useState<SolarAzimuthResult | null>(null);
  
  // Custom calibration parameters using discrete steppers (100% Zero-Slider Rule)
  const [strideCm, setStrideCm] = useState<number>(78);
  const [simulatedHeading, setSimulatedHeading] = useState<number>(45);
  const [pressureHpa, setPressureHpa] = useState<number>(1013.25);
  const [qnhHpa, setQnhHpa] = useState<number>(1013.25);

  useEffect(() => {
    if (!isOpen) return;
    if (!mapCenter || isDefaultUnsetHomeLocation(mapCenter)) {
      setSolar(null);
    } else {
      const sol = DeadReckoningEngine.computeSolarAzimuth(mapCenter.lat, mapCenter.lon);
      setSolar(sol);
    }
    setPdr(DeadReckoningEngine.getPDRState());
    setBaro(DeadReckoningEngine.getBaroState());
  }, [isOpen, mapCenter]);

  if (!isOpen) return null;

  const handleStep = (headingDelta: number = 0) => {
    const newHeading = (simulatedHeading + headingDelta + 360) % 360;
    setSimulatedHeading(newHeading);
    const updated = DeadReckoningEngine.registerStep(newHeading, strideCm / 100);
    setPdr(updated);
  };

  const handlePressureChange = (delta: number) => {
    const nextP = Math.round((pressureHpa + delta) * 10) / 10;
    setPressureHpa(nextP);
    const updated = DeadReckoningEngine.updatePressure(nextP, qnhHpa);
    setBaro(updated);
  };

  const handleQnhChange = (delta: number) => {
    const nextQ = Math.round((qnhHpa + delta) * 10) / 10;
    setQnhHpa(nextQ);
    const updated = DeadReckoningEngine.updatePressure(pressureHpa, nextQ);
    setBaro(updated);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-4xl max-h-[92vh] bg-neutral-950 border border-cyan-500/30 rounded-xl shadow-[0_0_50px_rgba(6,182,212,0.2)] flex flex-col overflow-hidden text-gray-200 font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-cyan-500/20 bg-neutral-900/80 shrink-0">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shadow-[0_0_12px_rgba(6,182,212,0.2)]">
              <Compass className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-wider text-white font-mono uppercase">
                  Dead Reckoning & Sensor Fusion
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase bg-cyan-950 text-cyan-300 border border-cyan-500/40">
                  Anti-Spoofing
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono">
                PDR Step Tracking • Barometric Altimetry • Solar Ephemeris Azimuth
              </p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Controls (100% Zero-Slider Compliant) */}
        <div className="px-5 py-2.5 bg-neutral-900/40 border-b border-white/5 flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('PDR')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold font-mono transition-all flex items-center gap-1.5 ${
              activeTab === 'PDR'
                ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <Footprints className="w-3.5 h-3.5 text-cyan-400" />
            <span>PDR Step Reckoning</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ALTIMETER')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold font-mono transition-all flex items-center gap-1.5 ${
              activeTab === 'ALTIMETER'
                ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <Mountain className="w-3.5 h-3.5 text-emerald-400" />
            <span>Barometric Altitude</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('SOLAR')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold font-mono transition-all flex items-center gap-1.5 ${
              activeTab === 'SOLAR'
                ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <Sun className="w-3.5 h-3.5 text-amber-400" />
            <span>Solar Compass Verification</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">

          {/* TAB 1: PDR STEP RECKONING */}
          {activeTab === 'PDR' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 font-mono">
                  <div className="text-[10px] text-gray-500 uppercase">Estimated Steps</div>
                  <div className="text-2xl font-black text-cyan-300">{pdr.stepCount}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 font-mono">
                  <div className="text-[10px] text-gray-500 uppercase">Distance Walked</div>
                  <div className="text-2xl font-black text-white">
                    {pdr.estimatedDistanceMeters >= 1000 
                      ? `${(pdr.estimatedDistanceMeters / 1000).toFixed(2)} km` 
                      : `${pdr.estimatedDistanceMeters.toFixed(1)} m`}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 font-mono">
                  <div className="text-[10px] text-gray-500 uppercase">Bearing Heading</div>
                  <div className="text-2xl font-black text-amber-300">{simulatedHeading}°</div>
                </div>
                <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 font-mono">
                  <div className="text-[10px] text-gray-500 uppercase">Stride Calibration</div>
                  <div className="text-2xl font-black text-emerald-400">{strideCm} cm</div>
                </div>
              </div>

              {/* Discrete Steppers for Stride & Heading (100% Zero-Slider Rule) */}
              <div className="p-4 rounded-xl bg-neutral-900/40 border border-white/10 space-y-3 font-mono text-xs">
                <div className="text-gray-300 font-bold uppercase text-[11px] flex items-center justify-between">
                  <span>Stride Calibration & Steering Steppers (0 Sliders)</span>
                  <button 
                    type="button" 
                    onClick={() => DeadReckoningEngine.resetPDR()} 
                    className="text-[10px] text-gray-400 hover:text-white flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset Track
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Stride Stepper */}
                  <div className="p-3 rounded-lg bg-black/40 border border-white/5 space-y-2">
                    <div className="text-[10px] text-gray-400 uppercase">Adjust Stride Length:</div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setStrideCm(prev => Math.max(40, prev - 2))}
                        className="px-3 py-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-white font-bold border border-white/10"
                      >
                        -2 cm
                      </button>
                      <span className="flex-1 text-center font-bold text-cyan-300">{strideCm} cm</span>
                      <button
                        type="button"
                        onClick={() => setStrideCm(prev => Math.min(120, prev + 2))}
                        className="px-3 py-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-white font-bold border border-white/10"
                      >
                        +2 cm
                      </button>
                    </div>
                  </div>

                  {/* Heading Stepper */}
                  <div className="p-3 rounded-lg bg-black/40 border border-white/5 space-y-2">
                    <div className="text-[10px] text-gray-400 uppercase">Adjust Heading Azimuth:</div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSimulatedHeading(h => (h - 15 + 360) % 360)}
                        className="px-2.5 py-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-white font-bold border border-white/10"
                      >
                        -15°
                      </button>
                      <span className="flex-1 text-center font-bold text-amber-300">{simulatedHeading}°</span>
                      <button
                        type="button"
                        onClick={() => setSimulatedHeading(h => (h + 15) % 360)}
                        className="px-2.5 py-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-white font-bold border border-white/10"
                      >
                        +15°
                      </button>
                    </div>
                  </div>
                </div>

                {/* Tactical Step Advance Buttons */}
                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleStep(0)}
                    className="flex-1 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-black font-black uppercase text-xs tracking-wider flex items-center justify-center gap-2 transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)]"
                  >
                    <Footprints className="w-4 h-4" />
                    <span>Advance 1 Step Ahead</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { for (let i = 0; i < 10; i++) handleStep(0); }}
                    className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-bold uppercase text-xs tracking-wider border border-white/10 transition-all"
                  >
                    +10 Steps (Pace Count)
                  </button>
                </div>
              </div>

              {/* Dead Reckoning Coordinates */}
              <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 font-mono text-xs flex items-center justify-between">
                <div>
                  <span className="text-gray-500 text-[10px] uppercase">PDR Coordinates: </span>
                  <span className="text-white font-bold">{pdr.currentLatitude.toFixed(6)}°N, {pdr.currentLongitude.toFixed(6)}°W</span>
                </div>
                <span className="text-cyan-400 text-[10px] uppercase">GPS Independence: 100%</span>
              </div>
            </div>
          )}

          {/* TAB 2: BAROMETRIC ALTIMETRY */}
          {activeTab === 'ALTIMETER' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 font-mono">
                  <div className="text-[10px] text-gray-500 uppercase">Station Pressure</div>
                  <div className="text-2xl font-black text-cyan-300">{pressureHpa} hPa</div>
                </div>
                <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 font-mono">
                  <div className="text-[10px] text-gray-500 uppercase">Calculated Altitude</div>
                  <div className="text-2xl font-black text-emerald-400">
                    {baro.calculatedAltitudeMeters !== null ? `${baro.calculatedAltitudeMeters} m` : '--'}
                  </div>
                  <div className="text-[10px] text-gray-400">
                    {baro.calculatedAltitudeMeters !== null ? `${Math.round(baro.calculatedAltitudeMeters * 3.28084)} ft AMSL` : ''}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 font-mono">
                  <div className="text-[10px] text-gray-500 uppercase">NOAA QNH Baseline</div>
                  <div className="text-2xl font-black text-white">{qnhHpa} hPa</div>
                </div>
              </div>

              {/* Pressure & QNH Calibration Steppers (0 Sliders) */}
              <div className="p-4 rounded-xl bg-neutral-900/40 border border-white/10 space-y-3 font-mono text-xs">
                <div className="text-gray-300 font-bold uppercase text-[11px]">
                  Barometric Sensor Calibration Steppers
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Station Pressure */}
                  <div className="p-3 rounded-lg bg-black/40 border border-white/5 space-y-2">
                    <div className="text-[10px] text-gray-400 uppercase">Sensor Barometric Delta:</div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePressureChange(-1)}
                        className="px-3 py-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-white font-bold border border-white/10"
                      >
                        -1.0 hPa
                      </button>
                      <span className="flex-1 text-center font-bold text-cyan-300">{pressureHpa}</span>
                      <button
                        type="button"
                        onClick={() => handlePressureChange(1)}
                        className="px-3 py-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-white font-bold border border-white/10"
                      >
                        +1.0 hPa
                      </button>
                    </div>
                  </div>

                  {/* Sea Level QNH */}
                  <div className="p-3 rounded-lg bg-black/40 border border-white/5 space-y-2">
                    <div className="text-[10px] text-gray-400 uppercase">Altimeter Setting (QNH):</div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQnhChange(-0.5)}
                        className="px-3 py-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-white font-bold border border-white/10"
                      >
                        -0.5 hPa
                      </button>
                      <span className="flex-1 text-center font-bold text-white">{qnhHpa}</span>
                      <button
                        type="button"
                        onClick={() => handleQnhChange(0.5)}
                        className="px-3 py-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-white font-bold border border-white/10"
                      >
                        +0.5 hPa
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SOLAR COMPASS VERIFICATION */}
          {activeTab === 'SOLAR' && !solar && (
            <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/60 text-amber-200 text-xs font-mono">
              Set your Home Location or pan the map to a real location for accurate solar azimuth and dead-reckoning anchor calibration.
            </div>
          )}

          {activeTab === 'SOLAR' && solar && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 font-mono">
                  <div className="text-[10px] text-gray-500 uppercase">Solar Azimuth</div>
                  <div className="text-2xl font-black text-amber-400">{solar.solarAzimuthDegrees}°</div>
                </div>
                <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 font-mono">
                  <div className="text-[10px] text-gray-500 uppercase">Solar Elevation</div>
                  <div className="text-2xl font-black text-white">{solar.solarElevationDegrees}°</div>
                </div>
                <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 font-mono">
                  <div className="text-[10px] text-gray-500 uppercase">Magnetic Declination</div>
                  <div className="text-2xl font-black text-cyan-300">{solar.magneticDeclinationDegrees}°</div>
                </div>
                <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 font-mono">
                  <div className="text-[10px] text-gray-500 uppercase">True North Offset</div>
                  <div className="text-2xl font-black text-emerald-400">{solar.trueNorthOffsetDegrees}°</div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-black/40 border border-white/10 font-mono text-xs space-y-2">
                <div className="text-amber-300 font-bold uppercase text-[11px] flex items-center gap-1.5">
                  <Sun className="w-4 h-4 text-amber-400" />
                  Celestial Shadow-Stick / Sight Calibration Protocol
                </div>
                <p className="text-gray-300 leading-relaxed">
                  In environments where GPS is spoofed or strong electromagnetic interference disturbs magnetic compass needles,
                  orient the device toward the Sun. The Sun currently rests at azimuth <span className="text-amber-400 font-bold">{solar.solarAzimuthDegrees}°</span> (Elevation {solar.solarElevationDegrees}°).
                </p>
                <div className="pt-2 text-[11px] text-gray-400 border-t border-white/5">
                  Calculated via Spencer Astronomical Ephemeris & Equation of Time (EoT) formula.
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/10 bg-neutral-900/60 flex items-center justify-between shrink-0 font-mono text-xs">
          <span className="text-emerald-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>Autonomous Mode: Air-Gapped Math Engaged</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold transition-colors"
          >
            Acknowledge & Close
          </button>
        </div>

      </div>
    </div>
  );
}
