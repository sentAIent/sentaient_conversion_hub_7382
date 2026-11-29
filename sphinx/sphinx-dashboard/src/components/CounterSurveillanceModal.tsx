// src/components/CounterSurveillanceModal.tsx
"use client";
import React, { useState, useEffect } from 'react';
import {
  ShieldAlert, Radio, Volume2, Mic, MicOff, AlertOctagon,
  EyeOff, Crosshair, X, Check, Zap, Gauge
} from 'lucide-react';
import {
  CounterSurveillanceEngine, DroneTarget, AcousticEvent
} from '../lib/sigint/counterSurveillanceEngine';

interface CounterSurveillanceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CounterSurveillanceModal({ isOpen, onClose }: CounterSurveillanceModalProps) {
  const [isPassiveRecon, setIsPassiveRecon] = useState(CounterSurveillanceEngine.isPassiveRecon());
  const [isListening, setIsListening] = useState(CounterSurveillanceEngine.isListeningAcoustic());
  const [droneTargets, setDroneTargets] = useState<DroneTarget[]>(CounterSurveillanceEngine.getDroneTargets());
  const [acousticEvents, setAcousticEvents] = useState<AcousticEvent[]>(CounterSurveillanceEngine.getAcousticEvents());
  const [micThresholdDb, setMicThresholdDb] = useState<number>(95);

  useEffect(() => {
    if (!isOpen) return;
    setIsPassiveRecon(CounterSurveillanceEngine.isPassiveRecon());
    setIsListening(CounterSurveillanceEngine.isListeningAcoustic());
    setDroneTargets(CounterSurveillanceEngine.getDroneTargets());
    setAcousticEvents(CounterSurveillanceEngine.getAcousticEvents());
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTogglePassiveRecon = () => {
    const next = !isPassiveRecon;
    setIsPassiveRecon(next);
    CounterSurveillanceEngine.setPassiveReconMode(next);
  };

  const handleToggleAcoustic = () => {
    const next = !isListening;
    setIsListening(next);
    CounterSurveillanceEngine.setAcousticListening(next);
  };

  const handleSimulateImpulse = (type: AcousticEvent['type']) => {
    CounterSurveillanceEngine.triggerManualImpulseCalibration(type);
    setAcousticEvents(CounterSurveillanceEngine.getAcousticEvents());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-4xl max-h-[92vh] bg-neutral-950 border border-red-500/30 rounded-xl shadow-[0_0_50px_rgba(239,68,68,0.2)] flex flex-col overflow-hidden text-gray-200 font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-red-500/20 bg-neutral-900/80 shrink-0">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-lg bg-red-500/10 text-red-400 border border-red-500/30 shadow-[0_0_12px_rgba(239,68,68,0.2)]">
              <ShieldAlert className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-wider text-white font-mono uppercase">
                  Counter-Surveillance & Electronic Warfare
                </h2>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                  isPassiveRecon 
                    ? 'bg-amber-950 text-amber-300 border border-amber-500/50 shadow-[0_0_10px_rgba(245,158,11,0.3)] animate-pulse' 
                    : 'bg-neutral-800 text-gray-400 border border-gray-700'
                }`}>
                  {isPassiveRecon ? 'RADIO SILENCE ACTIVE' : 'STANDARD EMISSIONS'}
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono">
                RF Egress Interlock • Drone RemoteID Sniffer • Acoustic Impulse Triage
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

        {/* Master Interlock: Radio Silence / Passive Recon Mode */}
        <div className="p-4 bg-black/60 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 font-mono">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-white uppercase">
              <EyeOff className={`w-4 h-4 ${isPassiveRecon ? 'text-amber-400' : 'text-gray-400'}`} />
              <span>Passive Recon Mode (Radio Silence)</span>
            </div>
            <p className="text-xs text-gray-400">
              Disables all telemetry pings, halts outbound polling, and kills RF transmissions to defeat Direction Finding (DF).
            </p>
          </div>
          <button
            type="button"
            data-testid="btn-toggle-passive-recon"
            onClick={handleTogglePassiveRecon}
            className={`px-4 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all border shrink-0 ${
              isPassiveRecon
                ? 'bg-amber-500 hover:bg-amber-400 text-black border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.4)]'
                : 'bg-neutral-800 hover:bg-neutral-700 text-gray-300 border-gray-700'
            }`}
          >
            {isPassiveRecon ? 'Disengage Radio Silence' : 'Engage Radio Silence'}
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">

          {/* SECTION 1: DRONE REMOTEID SNIFFER */}
          <div className="space-y-3 font-mono">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-red-300 uppercase flex items-center gap-1.5">
                <Crosshair className="w-4 h-4 text-red-400" />
                Airborne Drone RemoteID Sniffer ({droneTargets.length} In Range)
              </span>
              <span className="text-[10px] text-gray-400">OpenDroneID / BLE 5.0 Listener</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {droneTargets.map(drone => (
                <div key={drone.id} className="p-3.5 rounded-xl bg-black/50 border border-white/10 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{drone.model}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-950 text-red-300 border border-red-500/40">
                      {drone.manufacturer}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[10px] text-gray-400">
                    <div>
                      <div className="text-gray-500">Altitude</div>
                      <div className="text-white font-bold">{drone.altitudeMeters}m AGL</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Groundspeed</div>
                      <div className="text-white font-bold">{drone.speedMps} m/s</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Distance</div>
                      <div className="text-red-300 font-bold">{drone.distanceMeters}m</div>
                    </div>
                  </div>

                  <div className="pt-1.5 border-t border-white/5 text-[10px] space-y-0.5 text-gray-400">
                    <div><span className="text-gray-500">Drone Pos:</span> {drone.latitude.toFixed(4)}°N, {drone.longitude.toFixed(4)}°W</div>
                    {drone.pilotLatitude && (
                      <div className="text-amber-300 font-bold">
                        <span className="text-gray-500">Pilot Pos:</span> {drone.pilotLatitude.toFixed(4)}°N, {drone.pilotLongitude?.toFixed(4)}°W
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 2: ACOUSTIC IMPULSE & GUNFIRE DETECTOR */}
          <div className="space-y-3 font-mono">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300 uppercase flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-amber-400" />
                Acoustic Impulse & Gunfire Detector
              </span>
              <button
                type="button"
                onClick={handleToggleAcoustic}
                className={`px-2.5 py-1 rounded text-[10px] font-bold border transition-colors flex items-center gap-1 ${
                  isListening
                    ? 'bg-red-950 border-red-500 text-red-300'
                    : 'bg-neutral-800 border-gray-700 text-gray-400'
                }`}
              >
                {isListening ? <Mic className="w-3 h-3 text-red-400" /> : <MicOff className="w-3 h-3" />}
                <span>{isListening ? 'Listening Ambient Mic' : 'Mic Off'}</span>
              </button>
            </div>

            {/* Sensitivity Stepper (100% Zero-Slider Rule) */}
            <div className="p-3.5 rounded-xl bg-neutral-900/40 border border-white/10 flex items-center justify-between text-xs">
              <div>
                <div className="text-gray-300 font-bold uppercase text-[11px]">Impulse Threshold Stepper:</div>
                <div className="text-[10px] text-gray-500">Filters normal conversation and ambient traffic.</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMicThresholdDb(prev => Math.max(70, prev - 5))}
                  className="px-3 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-white font-bold border border-white/10"
                >
                  -5 dB
                </button>
                <span className="w-16 text-center font-bold text-amber-300">{micThresholdDb} dB</span>
                <button
                  type="button"
                  onClick={() => setMicThresholdDb(prev => Math.min(130, prev + 5))}
                  className="px-3 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-white font-bold border border-white/10"
                >
                  +5 dB
                </button>
              </div>
            </div>

            {/* Calibration Simulator Chips */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-gray-500 uppercase">Test Ingest:</span>
              <button
                type="button"
                onClick={() => handleSimulateImpulse('Gunfire / Supersonic Crack')}
                className="px-2.5 py-1 rounded bg-red-950/60 border border-red-600/40 hover:bg-red-900 text-red-200 text-[10px] font-bold"
              >
                + Test Gunfire Impulse
              </button>
              <button
                type="button"
                onClick={() => handleSimulateImpulse('Explosive Blast / Transient')}
                className="px-2.5 py-1 rounded bg-amber-950/60 border border-amber-600/40 hover:bg-amber-900 text-amber-200 text-[10px] font-bold"
              >
                + Test Blast Impulse
              </button>
            </div>

            {/* Acoustic Log */}
            <div className="p-2 rounded-xl bg-black/40 border border-white/5 space-y-1.5 text-xs">
              {acousticEvents.slice(0, 4).map(evt => (
                <div key={evt.id} className="p-2 rounded bg-neutral-900/60 border border-white/5 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-white">{evt.type}</span>
                    <span className="text-[10px] text-gray-500 ml-2">({evt.confidencePercent}% confidence • {evt.decibelsPeak} dB)</span>
                  </div>
                  <div className="text-[10px] text-gray-400">
                    Est. ~{evt.estimatedRangeMeters}m • {evt.timestamp}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/10 bg-neutral-900/60 flex items-center justify-between shrink-0 font-mono text-xs">
          <span className="text-gray-400 text-[11px]">
            Passive Signal Analysis • Zero Cloud Egress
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
