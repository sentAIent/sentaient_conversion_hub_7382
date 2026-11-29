import React, { useState, useEffect, useRef } from 'react';
import {
  SeismicInfrasoundEngine,
  SeismicSensitivityPreset,
  InfrasoundThresholdPreset,
  SeismicTargetType,
  SeismicInfrasoundState,
} from '../lib/sigint/seismicInfrasoundEngine';

interface SeismicInfrasoundModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFocusSensor?: (coords: [number, number]) => void;
}

export const SeismicInfrasoundModal: React.FC<SeismicInfrasoundModalProps> = ({
  isOpen,
  onClose,
  onFocusSensor,
}) => {
  const [state, setState] = useState<SeismicInfrasoundState>(SeismicInfrasoundEngine.getState());
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const refreshState = () => {
    setState(SeismicInfrasoundEngine.getState());
  };

  useEffect(() => {
    if (isOpen) {
      refreshState();
    }
  }, [isOpen]);

  // Animated seismic waveform canvas
  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let phase = 0;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;

      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, width, height);

      // Grid lines
      ctx.strokeStyle = '#27272a';
      ctx.lineWidth = 1;
      for (let y = 15; y < height; y += 20) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Center baseline
      ctx.strokeStyle = '#3f3f46';
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      // Seismic Waveform
      const isAlarm = state.hasActiveIntrusion;
      ctx.strokeStyle = isAlarm ? '#ef4444' : '#06b6d4';
      ctx.lineWidth = 2;
      ctx.beginPath();

      const freqMultiplier = isAlarm ? 3.5 : 1.2;
      const amp = isAlarm ? height * 0.38 : height * 0.12;

      for (let x = 0; x < width; x++) {
        const rad = (x / width) * Math.PI * 8 * freqMultiplier + phase;
        const harm = Math.sin(rad * 2.5) * 0.3;
        const y = height / 2 + Math.sin(rad) * amp + harm * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      phase += isAlarm ? 0.08 : 0.03;
      animFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isOpen, state.hasActiveIntrusion]);

  if (!isOpen) return null;

  const handleSensitivity = (s: SeismicSensitivityPreset) => {
    SeismicInfrasoundEngine.setSensitivity(s);
    refreshState();
    setStatusMessage(`Sensitivity range adjusted: ${s.replace('_', ' ')}`);
    setTimeout(() => setStatusMessage(null), 2000);
  };

  const handleInfrasoundThreshold = (th: InfrasoundThresholdPreset) => {
    SeismicInfrasoundEngine.setInfrasoundThreshold(th);
    refreshState();
    setStatusMessage(`Infrasound threshold set to ${th.replace('_', ' ')}`);
    setTimeout(() => setStatusMessage(null), 2000);
  };

  const handleDrill = (type: SeismicTargetType) => {
    SeismicInfrasoundEngine.triggerSimulation(type);
    refreshState();
    setStatusMessage(`Tactical simulation injected: ${type.replace('_', ' ')}`);
    setTimeout(() => setStatusMessage(null), 2500);
  };

  return (
    <div
      data-testid="seismic-infrasound-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-zinc-950/95 border border-cyan-800/80 rounded-xl shadow-[0_0_35px_rgba(6,182,212,0.35)] text-gray-200 overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-cyan-800/60 bg-gradient-to-r from-zinc-950 via-cyan-950/40 to-zinc-950">
          <div className="flex items-center gap-3">
            <span className="text-xl">〰️</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-wider text-cyan-300">
                  SEISMIC & INFRASOUND ARRAY // GROUND SENTINEL
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-700 font-bold">
                  GEOPHONE + &lt;20Hz BARO
                </span>
                {state.hasActiveIntrusion && (
                  <span className="animate-pulse text-[10px] px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-500 font-bold">
                    ⚠️ INTRUSION DETECTED
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-400">
                Ground vibration footstep classification, wheeled/tracked armor detection, & atmospheric blast infrasound
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="seismic-modal-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-zinc-800/70 border border-transparent hover:border-zinc-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Status Toast */}
        {statusMessage && (
          <div className="px-5 py-2 bg-cyan-950/60 border-b border-cyan-800/40 text-xs text-cyan-300">
            ℹ {statusMessage}
          </div>
        )}

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Real-Time Seismic Waveform Canvas */}
          <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/60 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="uppercase text-gray-400">
                Live Geophone Sub-Surface Accelerometer Trace (Z-Axis)
              </span>
              <span className={`text-[11px] font-bold ${state.hasActiveIntrusion ? 'text-red-400 animate-pulse' : 'text-cyan-400'}`}>
                {state.hasActiveIntrusion ? '● ELEVATED PEAK KINETIC ENERGY' : '● NOMINAL GROUND AMBIENT'}
              </span>
            </div>
            <canvas
              ref={canvasRef}
              width={640}
              height={90}
              className="w-full h-24 rounded border border-zinc-800 bg-black"
            />
          </div>

          {/* Controls Bar: Sensitivity, Infrasound & Drill Chips (Zero-Slider) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Sensitivity Chips */}
            <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/60 flex flex-col gap-2">
              <span className="text-[11px] text-gray-400 uppercase">Geophone Sensitivity Range:</span>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'LOW_10M', label: 'LOW 10m' },
                    { id: 'TACTICAL_30M', label: 'TAC 30m' },
                    { id: 'HIGH_100M', label: 'HIGH 100m' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSensitivity(s.id)}
                    className={`py-1.5 px-1 text-xs font-bold rounded border transition truncate ${
                      state.sensitivity === s.id
                        ? 'bg-cyan-950 text-cyan-300 border-cyan-500 shadow-md shadow-cyan-950'
                        : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Infrasound Threshold Chips */}
            <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/60 flex flex-col gap-2">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-gray-400 uppercase">Infrasound Threshold:</span>
                <span className="text-cyan-300 font-bold">{state.infrasoundPressurePa.toFixed(1)} Pa</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: '1_PA', label: '1.0 Pa' },
                    { id: '5_PA', label: '5.0 Pa' },
                    { id: '20_PA', label: '20.0 Pa' },
                  ] as const
                ).map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => handleInfrasoundThreshold(th.id)}
                    className={`py-1.5 px-1 text-xs font-bold rounded border transition ${
                      state.infrasoundThreshold === th.id
                        ? 'bg-cyan-950 text-cyan-300 border-cyan-500'
                        : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                    }`}
                  >
                    {th.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tactical Simulation Drills */}
            <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/60 flex flex-col gap-2">
              <span className="text-[11px] text-gray-400 uppercase">Perimeter Intrusion Drill:</span>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => handleDrill('HEAVY_ARMOR_TRACKED')}
                  className="py-1.5 px-1 text-[11px] font-bold rounded bg-zinc-900 text-yellow-300 border border-zinc-700 hover:bg-zinc-800 truncate"
                >
                  ARMOR
                </button>
                <button
                  type="button"
                  onClick={() => handleDrill('INFRASOUND_BLAST')}
                  className="py-1.5 px-1 text-[11px] font-bold rounded bg-zinc-900 text-red-300 border border-zinc-700 hover:bg-zinc-800 truncate"
                >
                  BLAST
                </button>
                <button
                  type="button"
                  onClick={() => handleDrill('QUIET')}
                  className="py-1.5 px-1 text-[11px] font-bold rounded bg-zinc-900 text-gray-400 border border-zinc-800 hover:bg-zinc-800 truncate"
                >
                  RESET
                </button>
              </div>
            </div>
          </div>

          {/* Active Intrusion Events Log */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span className="uppercase font-bold text-cyan-300">
                Seismic Intrusion Vectors & Target Classifications ({state.activeEvents.length} Events)
              </span>
              <span>TDOA Triangulation Active</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {state.activeEvents.map((evt) => (
                <div
                  key={evt.id}
                  className={`p-3.5 rounded-lg border space-y-2 text-xs transition ${
                    evt.targetType === 'HEAVY_ARMOR_TRACKED'
                      ? 'border-yellow-600 bg-yellow-950/20'
                      : evt.targetType === 'INFRASOUND_BLAST'
                      ? 'border-red-600 bg-red-950/20'
                      : 'border-zinc-800 bg-zinc-900/50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-bold text-gray-100">
                        {evt.targetType.replace('_', ' ')}
                      </span>
                      <span className="block text-[11px] text-gray-400">
                        Confidence: {evt.confidencePercent}% • Speed: ~{evt.estimatedSpeedKmh} km/h
                      </span>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-cyan-300 font-bold">
                      {evt.distanceMeters}m @ {evt.bearingDeg}° AZ
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-300">
                    <div className="bg-zinc-950/80 p-1.5 rounded border border-zinc-900">
                      <span className="text-[10px] text-gray-500 block">TIME TO BOUNDARY</span>
                      <span className="font-bold text-yellow-300">
                        {evt.timeToBoundarySec > 0 ? `${evt.timeToBoundarySec}s` : 'CONTACT'}
                      </span>
                    </div>
                    <div className="bg-zinc-950/80 p-1.5 rounded border border-zinc-900">
                      <span className="text-[10px] text-gray-500 block">DETECTION TIME</span>
                      <span className="font-bold text-gray-200">{evt.timestamp}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sensor Node Health */}
          <div className="space-y-2">
            <span className="text-xs uppercase font-bold text-gray-400 block">
              Geophone Sensor Pickets ({state.sensors.length} Nodes Online)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {state.sensors.map((node) => (
                <div
                  key={node.id}
                  className={`p-2.5 rounded-lg border space-y-1 ${
                    node.status === 'TRIGGERED'
                      ? 'border-red-500 bg-red-950/20'
                      : 'border-zinc-800 bg-zinc-900/40'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-gray-200 truncate">{node.name}</span>
                    <span className={`text-[10px] font-bold ${node.status === 'TRIGGERED' ? 'text-red-400 animate-pulse' : 'text-emerald-400'}`}>
                      {node.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-400">
                    <div>Velocity: <strong className="text-gray-200">{node.groundVelocityNmS} nm/s</strong></div>
                    <div>Cadence: <strong className="text-cyan-300">{node.frequencyHz} Hz</strong></div>
                  </div>
                  {onFocusSensor && (
                    <button
                      type="button"
                      onClick={() => onFocusSensor(node.coordinates)}
                      className="text-[10px] text-cyan-400 hover:text-cyan-300 font-bold block pt-1 hover:underline"
                    >
                      FLY TO SENSOR →
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800/80 bg-zinc-950 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>SEISMIC PROTOCOL: 3-AXIS VELOCITY SEED</span>
            <span>•</span>
            <span className="text-cyan-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="seismic-modal-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-600 hover:bg-cyan-900 font-bold transition"
          >
            DISMISS OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
};
export default SeismicInfrasoundModal;
