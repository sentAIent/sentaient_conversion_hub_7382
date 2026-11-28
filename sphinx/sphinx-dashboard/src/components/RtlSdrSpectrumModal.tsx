// src/components/RtlSdrSpectrumModal.tsx
// SPHINX Tactical OS // Live RTL-SDR Spectrum Waterfall & Signal Intelligence (SIGINT)
// 100% ZERO-SLIDER RULE ENFORCED: Discrete gain chips, FFT bin chips, and band presets.

"use client";
import React, { useState, useEffect, useRef } from 'react';
import {
  Radio, Wifi, Shield, AlertTriangle, Zap, Plane,
  Anchor, Activity, X, Check, RefreshCw, Volume2
} from 'lucide-react';
import {
  RtlSdrSpectrumEngine,
  SDR_BANDS,
  SdrFrequencyBand,
  AdsbAircraftTarget
} from '../lib/sigint/rtlSdrSpectrumEngine';

interface RtlSdrSpectrumModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToTarget?: (lon: number, lat: number) => void;
}

const GAIN_OPTIONS = ['AUTO', 0, 14.4, 28.0, 42.1, 49.6] as const;
const FFT_OPTIONS = [256, 512, 1024] as const;

export function RtlSdrSpectrumModal({
  isOpen,
  onClose,
  onFlyToTarget
}: RtlSdrSpectrumModalProps) {
  const [selectedBand, setSelectedBand] = useState<SdrFrequencyBand>(RtlSdrSpectrumEngine.getActiveBand());
  const [selectedGain, setSelectedGain] = useState<number | 'AUTO'>('AUTO');
  const [selectedBins, setSelectedBins] = useState<256 | 512 | 1024>(512);
  const [status, setStatus] = useState(RtlSdrSpectrumEngine.getStatus());
  const [targets, setTargets] = useState<AdsbAircraftTarget[]>([]);
  const [hasWebUsb, setHasWebUsb] = useState(false);

  const spectrumCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const waterfallCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    setHasWebUsb(RtlSdrSpectrumEngine.checkWebUsbSupport());
    setTargets(RtlSdrSpectrumEngine.getAircraftTargets());
  }, []);

  const handleBandChange = (band: SdrFrequencyBand) => {
    setSelectedBand(band);
    RtlSdrSpectrumEngine.setBand(band);
    setStatus(RtlSdrSpectrumEngine.getStatus());
  };

  const handleGainChange = (gain: number | 'AUTO') => {
    setSelectedGain(gain);
    RtlSdrSpectrumEngine.setRfGain(gain);
    setStatus(RtlSdrSpectrumEngine.getStatus());
  };

  const handleBinsChange = (bins: 256 | 512 | 1024) => {
    setSelectedBins(bins);
    RtlSdrSpectrumEngine.setFftBins(bins);
  };

  // Spectrum & Waterfall Animation Loop
  useEffect(() => {
    if (!isOpen) return;

    const spectrumCanvas = spectrumCanvasRef.current;
    const waterfallCanvas = waterfallCanvasRef.current;
    if (!spectrumCanvas || !waterfallCanvas) return;

    const sCtx = spectrumCanvas.getContext('2d');
    const wCtx = waterfallCanvas.getContext('2d');
    if (!sCtx || !wCtx) return;

    let isRunning = true;

    const renderFrame = () => {
      if (!isRunning) return;

      const fftData = RtlSdrSpectrumEngine.generateFftFrame();
      const width = spectrumCanvas.width;
      const height = spectrumCanvas.height;

      // 1. Render Real-Time Spectrum (Line trace)
      sCtx.fillStyle = '#0a0a0a';
      sCtx.fillRect(0, 0, width, height);

      // Grid Lines
      sCtx.strokeStyle = 'rgba(255,255,255,0.08)';
      sCtx.lineWidth = 1;
      for (let y = 0; y < height; y += height / 4) {
        sCtx.beginPath();
        sCtx.moveTo(0, y);
        sCtx.lineTo(width, y);
        sCtx.stroke();
      }

      sCtx.strokeStyle = '#06b6d4'; // Cyan trace
      sCtx.lineWidth = 1.5;
      sCtx.beginPath();

      const numBins = fftData.length;
      const binWidth = width / numBins;

      for (let i = 0; i < numBins; i++) {
        // Map dBFS (-100 to 0) to canvas height
        const dbfs = fftData[i];
        const normalized = Math.max(0, Math.min(1, (dbfs + 100) / 100));
        const y = height - (normalized * height);

        if (i === 0) sCtx.moveTo(0, y);
        else sCtx.lineTo(i * binWidth, y);
      }
      sCtx.stroke();

      // 2. Render Waterfall (Scroll down by 1px)
      const wWidth = waterfallCanvas.width;
      const wHeight = waterfallCanvas.height;

      // Shift existing image down
      wCtx.drawImage(waterfallCanvas, 0, 0, wWidth, wHeight - 1, 0, 1, wWidth, wHeight - 1);

      // Draw top new line
      const imgData = wCtx.createImageData(wWidth, 1);
      for (let x = 0; x < wWidth; x++) {
        const binIdx = Math.floor((x / wWidth) * numBins);
        const val = Math.max(0, Math.min(1, (fftData[binIdx] + 90) / 80));

        // Color gradient: Dark Blue -> Cyan -> Yellow -> Red
        let r = 0, g = 0, b = 0;
        if (val < 0.25) {
          b = Math.floor(val * 4 * 180);
        } else if (val < 0.5) {
          g = Math.floor((val - 0.25) * 4 * 220);
          b = 200;
        } else if (val < 0.75) {
          r = Math.floor((val - 0.5) * 4 * 255);
          g = 255;
          b = 0;
        } else {
          r = 255;
          g = Math.floor((1 - (val - 0.75) * 4) * 255);
          b = 0;
        }

        const idx = x * 4;
        imgData.data[idx] = r;
        imgData.data[idx + 1] = g;
        imgData.data[idx + 2] = b;
        imgData.data[idx + 3] = 255;
      }
      wCtx.putImageData(imgData, 0, 0);

      animationFrameRef.current = requestAnimationFrame(renderFrame);
    };

    renderFrame();

    return () => {
      isRunning = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isOpen, selectedBand, selectedBins]);

  if (!isOpen) return null;

  const bandConfig = SDR_BANDS[selectedBand];

  return (
    <div
      data-testid="rtl-sdr-spectrum-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md font-sans"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[92vh] bg-neutral-950 border border-cyan-500/40 rounded-xl shadow-[0_0_50px_rgba(6,182,212,0.2)] flex flex-col overflow-hidden text-gray-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="px-5 py-3.5 border-b border-cyan-500/30 bg-neutral-900/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.25)]">
              <Radio size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-wider text-white font-mono uppercase">
                  RTL-SDR Tactical Spectrum // Waterfall SIGINT
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-500/60">
                  {hasWebUsb ? 'WEBUSB DRIVER READY' : 'SIMULATED FRONTEND'}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-500/60">
                  AIR-GAPPED RF
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono">
                Hardware RF Tuning • ADS-B Aviation Radar • AIS Maritime Tracking • Jamming Detector
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="btn-close-sdr-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tactical Control Bar: Band, Gain, FFT Bins (100% Zero-Slider Rule) */}
        <div className="p-4 bg-neutral-900/60 border-b border-white/5 space-y-3 shrink-0">
          {/* Target Frequency Bands */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-mono text-gray-400 uppercase font-bold">BAND PRESET:</span>
            {(Object.keys(SDR_BANDS) as SdrFrequencyBand[]).map(band => {
              const cfg = SDR_BANDS[band];
              const isSelected = selectedBand === band;
              return (
                <button
                  key={band}
                  type="button"
                  data-testid={`sdr-band-chip-${band}`}
                  onClick={() => handleBandChange(band)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-all ${
                    isSelected
                      ? 'bg-cyan-950 text-cyan-300 border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.35)]'
                      : 'bg-black/40 text-gray-400 border-white/10 hover:text-white'
                  }`}
                >
                  {cfg.name} ({cfg.centerFreqMhz.toFixed(3)} MHz)
                </button>
              );
            })}
          </div>

          {/* RF Gain Chips & FFT Resolution */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono text-gray-400 uppercase font-bold">RF GAIN:</span>
              {GAIN_OPTIONS.map(g => (
                <button
                  key={String(g)}
                  type="button"
                  data-testid={`sdr-gain-chip-${g}`}
                  onClick={() => handleGainChange(g)}
                  className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold border transition-all ${
                    selectedGain === g
                      ? 'bg-amber-950 text-amber-300 border-amber-500'
                      : 'bg-black/40 text-gray-400 border-white/10 hover:text-white'
                  }`}
                >
                  {g === 'AUTO' ? 'AUTO' : `${g} dB`}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-gray-400 uppercase font-bold">FFT RESOLUTION:</span>
              {FFT_OPTIONS.map(bins => (
                <button
                  key={bins}
                  type="button"
                  data-testid={`sdr-bins-chip-${bins}`}
                  onClick={() => handleBinsChange(bins)}
                  className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold border transition-all ${
                    selectedBins === bins
                      ? 'bg-cyan-950 text-cyan-300 border-cyan-500'
                      : 'bg-black/40 text-gray-400 border-white/10 hover:text-white'
                  }`}
                >
                  {bins} BINS
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Content Body: Dual Spectrum & Waterfall Display + Target Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono">
          {/* Signal Spectrum Trace Canvas */}
          <div className="bg-black border border-cyan-500/30 rounded-xl overflow-hidden p-2.5 space-y-1.5 shadow-[inset_0_0_20px_rgba(0,0,0,0.9)]">
            <div className="flex items-center justify-between text-xs text-cyan-300 px-1">
              <span className="font-bold">POWER SPECTRAL DENSITY // FFT TRACE</span>
              <span>CENTER: <strong>{bandConfig.centerFreqMhz.toFixed(3)} MHz</strong></span>
              <span>MOD: <strong>{bandConfig.modulation}</strong></span>
            </div>
            <canvas
              ref={spectrumCanvasRef}
              data-testid="canvas-sdr-spectrum"
              width={640}
              height={120}
              className="w-full h-28 bg-black rounded border border-white/10"
            />
          </div>

          {/* Continuous Waterfall Canvas */}
          <div className="bg-black border border-cyan-500/30 rounded-xl overflow-hidden p-2.5 space-y-1.5 shadow-[inset_0_0_20px_rgba(0,0,0,0.9)]">
            <div className="flex items-center justify-between text-xs text-cyan-300 px-1">
              <span className="font-bold">TIME-SERIES SPECTROGRAM WATERFALL</span>
              <span>NOISE FLOOR: <strong>{status.noiseFloorDbfs.toFixed(1)} dBFS</strong></span>
              <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                status.isJammingDetected
                  ? 'bg-red-950 text-red-300 border border-red-500 animate-pulse'
                  : 'bg-neutral-800 text-gray-400'
              }`}>
                {status.isJammingDetected ? '⚠ JAMMING DETECTED' : 'CLEAR SPECTRUM'}
              </span>
            </div>
            <canvas
              ref={waterfallCanvasRef}
              data-testid="canvas-sdr-waterfall"
              width={640}
              height={120}
              className="w-full h-28 bg-black rounded border border-white/10"
            />
          </div>

          {/* Demodulated Target Feeds (ADS-B / AIS) */}
          <div className="bg-neutral-900/40 border border-white/10 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Plane size={16} className="text-cyan-400" />
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Decoded Signals & Target Radar ({targets.length} Tracked)
                </h4>
              </div>
              <span className="text-[10px] text-gray-400">DEMODULATED FROM 1090 MHz MODE S SQUITTERS</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {targets.map(target => (
                <div
                  key={target.icao24}
                  className="p-2.5 rounded-lg bg-black/60 border border-white/10 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-cyan-300">{target.callsign}</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-neutral-800 text-gray-300 border border-gray-700">
                      SQ {target.squawk}
                    </span>
                  </div>
                  <div className="text-[10px] text-gray-400 flex items-center justify-between">
                    <span>ALT: {target.altitudeFt.toLocaleString()} FT</span>
                    <span>SPD: {target.speedKnots} KTS</span>
                  </div>
                  <div className="text-[9px] text-gray-500 flex items-center justify-between pt-1">
                    <span>HDG: {target.headingDeg}°</span>
                    {onFlyToTarget && (
                      <button
                        type="button"
                        onClick={() => onFlyToTarget(target.coordinates[0], target.coordinates[1])}
                        className="text-[9px] text-cyan-400 hover:text-cyan-300 hover:underline"
                      >
                        Fly Here
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
