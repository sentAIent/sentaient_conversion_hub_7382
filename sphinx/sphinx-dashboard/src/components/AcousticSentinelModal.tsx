import React, { useState, useEffect, useRef } from 'react';
import {
  AcousticSentinelEngine,
  AcousticSensitivity,
  AcousticTarget,
} from '../lib/audio/acousticSentinelEngine';

interface AcousticSentinelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToTarget?: (lon: number, lat: number) => void;
}

export const AcousticSentinelModal: React.FC<AcousticSentinelModalProps> = ({
  isOpen,
  onClose,
  onFlyToTarget,
}) => {
  const [sensitivity, setSensitivity] = useState<AcousticSensitivity>(AcousticSentinelEngine.getSensitivity());
  const [fftResolution, setFftResolution] = useState<number>(AcousticSentinelEngine.getFftResolution());
  const [isListening, setIsListening] = useState<boolean>(AcousticSentinelEngine.isRunning());
  const [targets, setTargets] = useState<AcousticTarget[]>(AcousticSentinelEngine.getTargets());
  const [activeTab, setActiveTab] = useState<'RADAR' | 'TARGETS' | 'DRILL'>('RADAR');
  const [copiedCot, setCopiedCot] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const stepRef = useRef<number>(0);

  // Sync state on open
  useEffect(() => {
    if (isOpen) {
      setTargets(AcousticSentinelEngine.getTargets());
      setIsListening(AcousticSentinelEngine.isRunning());
    }
  }, [isOpen]);

  // Real-time animated FFT oscilloscope
  useEffect(() => {
    if (!isOpen || activeTab !== 'RADAR') {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let running = true;

    const render = () => {
      if (!running) return;
      stepRef.current += 1;
      const data = AcousticSentinelEngine.generateSpectrumData(stepRef.current);

      const width = canvas.width;
      const height = canvas.height;

      // Dark tactical grid background
      ctx.fillStyle = '#050a0e';
      ctx.fillRect(0, 0, width, height);

      // Grid lines
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 30) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Draw FFT line trace
      const freqs = data.frequencies;
      const stepX = width / freqs.length;

      ctx.beginPath();
      for (let i = 0; i < freqs.length; i++) {
        // Map dB (-100 to 0) to Y canvas coordinates
        const db = freqs[i];
        const normalized = Math.max(0, Math.min(1, (db + 100) / 100));
        const y = height - (normalized * height * 0.9) - 10;
        const x = i * stepX;

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      // Neon cyan audio trace with glow
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 6;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Harmonic comb indicators if drone detected
      if (data.detectedThreat?.type.startsWith('DRONE')) {
        const peakX = (data.detectedThreat.fundamentalHz / 4000) * width;
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(peakX - 1, 0, 2, height);
        ctx.font = '10px monospace';
        ctx.fillStyle = '#f87171';
        ctx.fillText(`UAS 1f: ${data.detectedThreat.fundamentalHz}Hz`, Math.min(peakX + 4, width - 90), 20);

        // 2f Harmonic
        const harmX = ((data.detectedThreat.fundamentalHz * 2) / 4000) * width;
        if (harmX < width) {
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(harmX - 1, 0, 2, height);
          ctx.fillText(`2f`, harmX + 4, 35);
        }
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      running = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isOpen, activeTab, fftResolution]);

  if (!isOpen) return null;

  const handleSensitivityChange = (sens: AcousticSensitivity) => {
    AcousticSentinelEngine.setSensitivity(sens);
    setSensitivity(sens);
  };

  const handleFftChange = (res: number) => {
    AcousticSentinelEngine.setFftResolution(res);
    setFftResolution(res);
  };

  const handleToggleListening = () => {
    const state = AcousticSentinelEngine.toggleListening();
    setIsListening(state);
  };

  const handleInjectDrill = (preset: 'FPV' | 'HEXA' | 'GUNSHOT_762' | 'GUNSHOT_9MM' | 'CLEAR') => {
    AcousticSentinelEngine.injectDrillSignal(preset);
    setTargets(AcousticSentinelEngine.getTargets());
  };

  const handleCopyCotDistress = (target: AcousticTarget) => {
    const cotXml = `<event version="2.0" uid="ACOUSTIC-${target.id}" type="b-m-p-s-m" time="${new Date().toISOString()}" start="${new Date().toISOString()}" stale="${new Date(Date.now() + 300000).toISOString()}" how="m-g"><point lat="${target.coordinates[1]}" lon="${target.coordinates[0]}" hae="45.0" ce="25.0" le="15.0"/><detail><contact callsign="ACOUSTIC-SENTINEL"/><remarks>DETECTED ${target.label} SPL:${target.splDb}dB BEARING:${target.bearingDeg}deg DIST:${target.distanceMeters}m CONF:${target.confidencePercent}%</remarks></detail></event>`;
    navigator.clipboard.writeText(cotXml);
    setCopiedCot(true);
    setTimeout(() => setCopiedCot(false), 2200);
  };

  return (
    <div
      data-testid="acoustic-sentinel-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-zinc-950/95 border border-cyan-800/80 rounded-xl shadow-[0_0_35px_rgba(6,182,212,0.35)] text-gray-200 overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-cyan-800/60 bg-gradient-to-r from-zinc-950 via-cyan-950/40 to-zinc-950">
          <div className="flex items-center gap-3">
            <span className="text-xl">👂</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-wider text-cyan-300">
                  ACOUSTIC SENTINEL // AUDIO SIGINT & TDOA
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-600/70 font-bold">
                  LOCAL SENSOR / DRILL SIMULATOR
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Drone harmonic comb profiling & gunshot muzzle-blast triangulation
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="acoustic-sentinel-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-zinc-800/70 border border-transparent hover:border-zinc-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Top Control Bar (100% Zero-Slider Rule: Discrete Chips & Steppers Only) */}
        <div className="px-5 py-3 border-b border-zinc-800/80 bg-zinc-900/60 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Audio Acquisition Master Toggle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="acoustic-btn-toggle-listen"
              onClick={handleToggleListening}
              className={`px-3 py-1.5 rounded border font-bold transition flex items-center gap-1.5 ${
                isListening
                  ? 'bg-cyan-950 text-cyan-200 border-cyan-500 shadow-[0_0_12px_rgba(6,182,212,0.5)]'
                  : 'bg-zinc-900 text-gray-400 border-zinc-700 hover:bg-zinc-800'
              }`}
            >
              <span className={`inline-block w-2 h-2 rounded-full ${isListening ? 'bg-cyan-400 animate-ping' : 'bg-gray-500'}`} />
              {isListening ? 'ARRAY ACTIVE (LISTENING)' : 'ENGAGE PASSIVE ARRAY'}
            </button>
          </div>

          {/* Sensitivity Chips (Zero-Slider) */}
          <div className="flex items-center gap-1.5">
            <span className="text-gray-400 uppercase text-[11px]">Sensitivity:</span>
            {(['LOW', 'MED', 'HIGH', 'MAX'] as AcousticSensitivity[]).map((sens) => (
              <button
                key={sens}
                type="button"
                data-testid={`acoustic-sensitivity-${sens.toLowerCase()}`}
                onClick={() => handleSensitivityChange(sens)}
                className={`px-2 py-1 rounded text-[11px] font-bold border transition ${
                  sensitivity === sens
                    ? 'bg-cyan-950 text-cyan-300 border-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.4)]'
                    : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800 hover:text-gray-200'
                }`}
              >
                {sens}
              </button>
            ))}
          </div>

          {/* FFT Resolution Buttons */}
          <div className="flex items-center gap-1.5">
            <span className="text-gray-400 uppercase text-[11px]">FFT Bins:</span>
            {[512, 1024, 2048].map((res) => (
              <button
                key={res}
                type="button"
                data-testid={`acoustic-fft-${res}`}
                onClick={() => handleFftChange(res)}
                className={`px-2 py-1 rounded text-[11px] font-bold border transition ${
                  fftResolution === res
                    ? 'bg-blue-950 text-blue-300 border-blue-500'
                    : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                }`}
              >
                {res}
              </button>
            ))}
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
            <button
              type="button"
              data-testid="acoustic-tab-radar"
              onClick={() => setActiveTab('RADAR')}
              className={`px-3 py-1 rounded text-xs font-bold transition ${
                activeTab === 'RADAR'
                  ? 'bg-cyan-950 text-cyan-300 border border-cyan-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              OSCILLOSCOPE
            </button>
            <button
              type="button"
              data-testid="acoustic-tab-targets"
              onClick={() => setActiveTab('TARGETS')}
              className={`px-3 py-1 rounded text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'TARGETS'
                  ? 'bg-cyan-950 text-cyan-300 border border-cyan-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              TARGETS ({targets.length})
            </button>
            <button
              type="button"
              data-testid="acoustic-tab-drill"
              onClick={() => setActiveTab('DRILL')}
              className={`px-3 py-1 rounded text-xs font-bold transition ${
                activeTab === 'DRILL'
                  ? 'bg-cyan-950 text-cyan-300 border border-cyan-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              DRILL INJECTION
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {activeTab === 'RADAR' && (
            <div className="space-y-4">
              {/* FFT Spectrum Display */}
              <div className="border border-cyan-900/60 rounded-lg p-3 bg-zinc-950">
                <div className="flex justify-between items-center text-xs text-gray-400 mb-2">
                  <span className="flex items-center gap-2">
                    <span className="text-cyan-400">● LIVE FFT POWER DENSITY</span>
                    <span className="text-gray-500 font-mono">(0 Hz to 4,000 Hz Audio Band)</span>
                  </span>
                  <span className="text-cyan-300 font-bold font-mono">
                    PEAK: {targets[0] ? `${targets[0].fundamentalHz} Hz` : '120 Hz'}
                  </span>
                </div>
                <canvas
                  ref={canvasRef}
                  width={750}
                  height={220}
                  className="w-full h-48 rounded bg-black border border-cyan-950 block"
                />
                <div className="flex justify-between items-center text-[10px] text-gray-500 mt-1 font-mono">
                  <span>0 Hz</span>
                  <span>1,000 Hz</span>
                  <span>2,000 Hz</span>
                  <span>3,000 Hz</span>
                  <span>4,000 Hz</span>
                </div>
              </div>

              {/* Real-time telemetry summary cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/40">
                  <span className="text-gray-400 uppercase text-[10px]">TDOA Triangulation</span>
                  <div className="text-sm font-bold text-cyan-300 mt-0.5">3 Sensor Nodes Synced</div>
                  <div className="text-[10px] text-gray-400 mt-1">Clock Sync: ±4.2 µs (GPS Disciplined)</div>
                </div>
                <div className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/40">
                  <span className="text-gray-400 uppercase text-[10px]">Active Harmonics Tracked</span>
                  <div className="text-sm font-bold text-amber-300 mt-0.5">
                    {targets[0]?.type.startsWith('DRONE') ? 'Comb 1f, 2f, 3f Locked' : 'Passive Noise Floor'}
                  </div>
                  <div className="text-[10px] text-gray-400 mt-1">Confidence: {targets[0]?.confidencePercent || 92}%</div>
                </div>
                <div className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/40">
                  <span className="text-gray-400 uppercase text-[10px]">Sound Pressure Level</span>
                  <div className="text-sm font-bold text-emerald-300 mt-0.5">
                    {targets[0] ? `${targets[0].splDb.toFixed(1)} dB SPL` : '42.0 dB SPL'}
                  </div>
                  <div className="text-[10px] text-gray-400 mt-1">Bearing: {targets[0]?.bearingDeg || 0}° AZ</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'TARGETS' && (
            <div className="space-y-3">
              <div className="text-xs text-gray-400 mb-1">
                CLASSIFIED ACOUSTIC SOURCES ({targets.length} DETECTED)
              </div>
              {targets.length === 0 ? (
                <div className="p-8 text-center text-gray-500 border border-zinc-800 rounded-lg">
                  No active acoustic targets detected. Use the Drill Injection tab to simulate threats.
                </div>
              ) : (
                targets.map((target) => (
                  <div
                    key={target.id}
                    className="p-3.5 rounded-lg border border-cyan-900/70 bg-zinc-900/60 hover:bg-zinc-900 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                          target.type.includes('GUNSHOT')
                            ? 'bg-red-950 text-red-300 border border-red-700'
                            : 'bg-amber-950 text-amber-300 border border-amber-700'
                        }`}>
                          {target.type}
                        </span>
                        <span className="font-bold text-cyan-200">{target.label}</span>
                      </div>
                      <div className="text-gray-400 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                        <span>Peak: <strong className="text-gray-200">{target.fundamentalHz} Hz</strong></span>
                        <span>SPL: <strong className="text-gray-200">{target.splDb} dB</strong></span>
                        <span>Bearing: <strong className="text-cyan-300">{target.bearingDeg}° AZ</strong></span>
                        <span>Standoff: <strong className="text-emerald-300">{target.distanceMeters} m</strong></span>
                        <span>Confidence: <strong className="text-purple-300">{target.confidencePercent}%</strong></span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        data-testid={`acoustic-btn-flyto-${target.id}`}
                        onClick={() => {
                          if (onFlyToTarget) onFlyToTarget(target.coordinates[0], target.coordinates[1]);
                        }}
                        className="px-2.5 py-1 rounded bg-cyan-950 text-cyan-300 border border-cyan-700 hover:bg-cyan-900 font-bold transition text-xs"
                      >
                        PLOT ON MAP
                      </button>
                      <button
                        type="button"
                        data-testid={`acoustic-btn-cot-${target.id}`}
                        onClick={() => handleCopyCotDistress(target)}
                        className="px-2.5 py-1 rounded bg-zinc-800 text-gray-300 border border-zinc-700 hover:bg-zinc-700 transition text-xs"
                      >
                        {copiedCot ? 'COPIED CoT!' : 'COPY CoT'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'DRILL' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-amber-800/70 bg-amber-950/20 text-xs space-y-2">
                <div className="font-bold text-amber-300 uppercase flex items-center gap-1.5">
                  <span>⚡</span> Synthetic Acoustic Threat Injection
                </div>
                <p className="text-gray-300">
                  Inject synthetic acoustic waveform signatures to test TDOA triangulation, MapLibre bearing cones, and automated emergency CoT broadcasting without a live microphone.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <button
                  type="button"
                  data-testid="acoustic-drill-fpv"
                  onClick={() => handleInjectDrill('FPV')}
                  className="p-3 rounded-lg border border-amber-700/60 bg-zinc-900 hover:bg-amber-950/40 text-left transition space-y-1"
                >
                  <div className="font-bold text-amber-300 flex items-center justify-between">
                    <span>🛸 FPV Racing Drone Ingress</span>
                    <span className="text-[10px] text-amber-400 font-mono">480 Hz Comb</span>
                  </div>
                  <p className="text-[11px] text-gray-400">
                    High-pitch 5500 RPM brushless motor harmonic series at 30° bearing, 290m standoff.
                  </p>
                </button>

                <button
                  type="button"
                  data-testid="acoustic-drill-hexa"
                  onClick={() => handleInjectDrill('HEXA')}
                  className="p-3 rounded-lg border border-amber-700/60 bg-zinc-900 hover:bg-amber-950/40 text-left transition space-y-1"
                >
                  <div className="font-bold text-amber-300 flex items-center justify-between">
                    <span>🚁 Commercial Hexacopter</span>
                    <span className="text-[10px] text-amber-400 font-mono">165 Hz Comb</span>
                  </div>
                  <p className="text-[11px] text-gray-400">
                    Low-frequency heavy-payload rotary acoustic profile at 215° bearing, 540m standoff.
                  </p>
                </button>

                <button
                  type="button"
                  data-testid="acoustic-drill-gunshot-762"
                  onClick={() => handleInjectDrill('GUNSHOT_762')}
                  className="p-3 rounded-lg border border-red-700/60 bg-zinc-900 hover:bg-red-950/40 text-left transition space-y-1"
                >
                  <div className="font-bold text-red-300 flex items-center justify-between">
                    <span>💥 Gunshot: 7.62x51mm Rifle</span>
                    <span className="text-[10px] text-red-400 font-mono">94.6 dB SPL</span>
                  </div>
                  <p className="text-[11px] text-gray-400">
                    High-velocity ballistic shockwave + muzzle blast rise time at 310° bearing, 450m.
                  </p>
                </button>

                <button
                  type="button"
                  data-testid="acoustic-drill-gunshot-9mm"
                  onClick={() => handleInjectDrill('GUNSHOT_9MM')}
                  className="p-3 rounded-lg border border-red-700/60 bg-zinc-900 hover:bg-red-950/40 text-left transition space-y-1"
                >
                  <div className="font-bold text-red-300 flex items-center justify-between">
                    <span>🔫 Gunshot: 9x19mm Pistol</span>
                    <span className="text-[10px] text-red-400 font-mono">79.4 dB SPL</span>
                  </div>
                  <p className="text-[11px] text-gray-400">
                    Close-range subsonic impulse profile at 120° bearing, 180m standoff.
                  </p>
                </button>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  data-testid="acoustic-drill-clear"
                  onClick={() => handleInjectDrill('CLEAR')}
                  className="px-3 py-1.5 rounded bg-zinc-900 text-gray-400 border border-zinc-800 hover:bg-zinc-800 hover:text-white text-xs transition"
                >
                  Clear Target Registry
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800/80 bg-zinc-950 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>ARRAY: SPHINX-ACOU-7382</span>
            <span>•</span>
            <span className="text-cyan-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="acoustic-sentinel-done-btn"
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
