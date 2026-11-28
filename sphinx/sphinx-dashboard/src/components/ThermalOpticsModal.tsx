import React, { useState, useEffect, useRef } from 'react';
import {
  ThermalOpticsEngine,
  OpticalPalette,
  VisualTrackTarget,
} from '../lib/vision/thermalOpticsEngine';

interface ThermalOpticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToTarget?: (lon: number, lat: number) => void;
}

export const ThermalOpticsModal: React.FC<ThermalOpticsModalProps> = ({
  isOpen,
  onClose,
  onFlyToTarget,
}) => {
  const [palette, setPalette] = useState<OpticalPalette>(ThermalOpticsEngine.getPalette());
  const [zoom, setZoom] = useState<number>(ThermalOpticsEngine.getZoom());
  const [edgeEnhance, setEdgeEnhance] = useState<boolean>(ThermalOpticsEngine.isEdgeEnhanceActive());
  const [osdOn, setOsdOn] = useState<boolean>(ThermalOpticsEngine.isOsdActive());
  const [targets, setTargets] = useState<VisualTrackTarget[]>(ThermalOpticsEngine.getTargets());
  const [activeTab, setActiveTab] = useState<'VIEWFINDER' | 'TRACKS'>('VIEWFINDER');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const frameTickRef = useRef<number>(0);

  useEffect(() => {
    if (isOpen) {
      setTargets(ThermalOpticsEngine.getTargets());
      setPalette(ThermalOpticsEngine.getPalette());
      setZoom(ThermalOpticsEngine.getZoom());
    }
  }, [isOpen]);

  // Real-time canvas render loop
  useEffect(() => {
    if (!isOpen || activeTab !== 'VIEWFINDER') {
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
      frameTickRef.current += 1;
      const t = frameTickRef.current;

      const width = canvas.width;
      const height = canvas.height;

      // 1. Draw base synthetic thermal scene
      const imgData = ctx.createImageData(width, height);
      const data = imgData.data;

      // Procedural terrain / road / structure background
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const idx = (y * width + x) * 4;

          // Road strip in center
          const isRoad = Math.abs(x - (width * 0.48) - Math.sin(y * 0.02) * 20) < 35;
          // Sky vs Ground
          const isSky = y < height * 0.28;

          let baseHeat = 40;
          if (isSky) {
            baseHeat = 15 + (y / height) * 20; // Cold sky
          } else if (isRoad) {
            baseHeat = 90 + Math.sin(x * 0.1) * 8; // Heated asphalt
          } else {
            // Vegetation noise
            baseHeat = 45 + Math.sin(x * 0.05) * 15 + Math.cos(y * 0.05) * 15;
          }

          // Inject heat for targets
          // Vehicle (engine block hot)
          const vx = width * (0.38 + Math.sin(t * 0.01) * 0.02);
          const vy = height * 0.44;
          const distV = Math.hypot(x - vx, y - vy);
          if (distV < 28) {
            baseHeat = Math.max(baseHeat, 230 - distV * 5); // 230 = white-hot engine
          }

          // Personnel (body heat signature)
          const px = width * 0.62;
          const py = height * 0.52;
          const distP = Math.hypot(x - px, y - py);
          if (distP < 16) {
            baseHeat = Math.max(baseHeat, 210 - distP * 8); // 210 = human 98.6°F
          }

          // UAV (battery / motor hot)
          const ux = width * (0.22 + Math.cos(t * 0.02) * 0.05);
          const uy = height * 0.18;
          const distU = Math.hypot(x - ux, y - uy);
          if (distU < 14) {
            baseHeat = Math.max(baseHeat, 240 - distU * 10);
          }

          // Pack as greyscale before palette shader
          const heatVal = Math.min(255, Math.max(0, baseHeat));
          data[idx] = heatVal;
          data[idx + 1] = heatVal;
          data[idx + 2] = heatVal;
          data[idx + 3] = 255;
        }
      }

      // Apply military LUT palette shader
      ThermalOpticsEngine.applyPaletteFilter(imgData);
      ctx.putImageData(imgData, 0, 0);

      // 2. Draw HUD reticle and target tracking bounding boxes
      if (osdOn) {
        // Crosshair reticle
        const cx = width / 2;
        const cy = height / 2;
        ctx.strokeStyle = palette === 'WHITE_HOT' ? '#000000' : '#22c55e';
        ctx.lineWidth = 1.5;

        // Reticle ticks
        ctx.beginPath();
        ctx.moveTo(cx - 20, cy); ctx.lineTo(cx - 6, cy);
        ctx.moveTo(cx + 6, cy); ctx.lineTo(cx + 20, cy);
        ctx.moveTo(cx, cy - 20); ctx.lineTo(cx, cy - 6);
        ctx.moveTo(cx, cy + 6); ctx.lineTo(cx, cy + 20);
        ctx.stroke();

        // Standoff range stadia lines
        ctx.strokeRect(cx - 40, cy - 30, 80, 60);

        // Bounding boxes for targets
        targets.forEach((tgt) => {
          let bx = tgt.bbox[0] * width;
          let by = tgt.bbox[1] * height;
          let bw = tgt.bbox[2] * width;
          let bh = tgt.bbox[3] * height;

          // Slight jitter/movement simulation
          if (tgt.classification === 'UAV') {
            bx += Math.cos(t * 0.02) * 20;
          }

          ctx.strokeStyle = tgt.isLocked ? '#ef4444' : '#06b6d4';
          ctx.lineWidth = tgt.isLocked ? 2 : 1;
          ctx.strokeRect(bx, by, bw, bh);

          // Corner bracket accents
          const blen = 6;
          ctx.beginPath();
          ctx.moveTo(bx, by + blen); ctx.lineTo(bx, by); ctx.lineTo(bx + blen, by);
          ctx.moveTo(bx + bw - blen, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + blen);
          ctx.moveTo(bx, by + bh - blen); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + blen, by + bh);
          ctx.moveTo(bx + bw - blen, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by + bh - blen);
          ctx.stroke();

          // Target callout label
          ctx.fillStyle = tgt.isLocked ? '#ef4444' : '#06b6d4';
          ctx.font = '10px monospace';
          ctx.fillText(
            `${tgt.isLocked ? '🔒 ' : ''}${tgt.callsign} [${tgt.estimatedRangeMeters}m]`,
            bx,
            by - 6
          );
        });

        // Top OSD info overlay
        ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
        ctx.fillRect(8, 8, 200, 36);
        ctx.fillStyle = '#22c55e';
        ctx.font = '10px monospace';
        ctx.fillText(`EO/IR PALETTE: ${palette}`, 14, 22);
        ctx.fillText(`ZOOM: ${zoom}x | FOV: ${(45 / zoom).toFixed(1)}° | AZ: 052°`, 14, 36);
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      running = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isOpen, activeTab, palette, zoom, edgeEnhance, osdOn, targets]);

  if (!isOpen) return null;

  const handlePaletteChange = (pal: OpticalPalette) => {
    ThermalOpticsEngine.setPalette(pal);
    setPalette(pal);
  };

  const handleZoomStep = (dir: 'IN' | 'OUT') => {
    const newZ = ThermalOpticsEngine.stepZoom(dir);
    setZoom(newZ);
  };

  const handleDirectZoom = (z: number) => {
    ThermalOpticsEngine.setZoomDirect(z);
    setZoom(z);
  };

  const handleToggleEdge = () => {
    const state = ThermalOpticsEngine.toggleEdgeEnhance();
    setEdgeEnhance(state);
  };

  const handleToggleOsd = () => {
    const state = ThermalOpticsEngine.toggleOsd();
    setOsdOn(state);
  };

  const handleToggleLock = (tgtId: string) => {
    ThermalOpticsEngine.toggleTargetLock(tgtId);
    setTargets(ThermalOpticsEngine.getTargets());
  };

  return (
    <div
      data-testid="thermal-optics-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-zinc-950/95 border border-emerald-800/80 rounded-xl shadow-[0_0_35px_rgba(16,185,129,0.35)] text-gray-200 overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-emerald-800/60 bg-gradient-to-r from-zinc-950 via-emerald-950/40 to-zinc-950">
          <div className="flex items-center gap-3">
            <span className="text-xl">🎯</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-wider text-emerald-300">
                  EDGE VISION & EO/IR THERMAL RECON
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700 font-bold">
                  MIL-LUT OPTICS
                </span>
              </div>
              <p className="text-xs text-gray-400">
                FLIR thermography shaders, Gen 3 NVG phosphor, & AI bounding-box track lock
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="thermal-optics-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-zinc-800/70 border border-transparent hover:border-zinc-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Top Control Bar (100% Zero-Slider Rule: Discrete Chips & Steppers Only) */}
        <div className="px-5 py-3 border-b border-zinc-800/80 bg-zinc-900/60 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Optical Palette Chips (Zero-Slider) */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-gray-400 uppercase text-[11px]">LUT Palette:</span>
            {(
              [
                ['IRONBOW', 'IRONBOW'],
                ['WHITE_HOT', 'WHITE HOT'],
                ['BLACK_HOT', 'BLACK HOT'],
                ['RAINBOW_HC', 'RAINBOW'],
                ['NVG_GREEN', 'NVG GREEN'],
                ['AMBER_STANDOFF', 'AMBER'],
              ] as [OpticalPalette, string][]
            ).map(([palKey, label]) => (
              <button
                key={palKey}
                type="button"
                data-testid={`thermal-palette-${palKey.toLowerCase()}`}
                onClick={() => handlePaletteChange(palKey)}
                className={`px-2 py-1 rounded text-[11px] font-bold border transition ${
                  palette === palKey
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]'
                    : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800 hover:text-gray-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Discrete Zoom Steppers & Quick Chips */}
          <div className="flex items-center gap-1.5">
            <span className="text-gray-400 uppercase text-[11px]">Zoom:</span>
            <button
              type="button"
              data-testid="thermal-zoom-out"
              onClick={() => handleZoomStep('OUT')}
              disabled={zoom <= 1}
              className="px-2 py-1 rounded bg-zinc-900 text-gray-300 border border-zinc-700 hover:bg-zinc-800 disabled:opacity-40 font-bold"
            >
              -
            </button>
            {[1, 2, 4, 8].map((z) => (
              <button
                key={z}
                type="button"
                data-testid={`thermal-zoom-${z}x`}
                onClick={() => handleDirectZoom(z)}
                className={`px-2 py-1 rounded text-[11px] font-bold border transition ${
                  zoom === z
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
                    : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                }`}
              >
                {z}x
              </button>
            ))}
            <button
              type="button"
              data-testid="thermal-zoom-in"
              onClick={() => handleZoomStep('IN')}
              disabled={zoom >= 8}
              className="px-2 py-1 rounded bg-zinc-900 text-gray-300 border border-zinc-700 hover:bg-zinc-800 disabled:opacity-40 font-bold"
            >
              +
            </button>
          </div>

          {/* Filter Toggles & Navigation Tabs */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="thermal-btn-edge"
              onClick={handleToggleEdge}
              className={`px-2.5 py-1 rounded text-xs font-bold border transition ${
                edgeEnhance
                  ? 'bg-amber-950 text-amber-300 border-amber-500'
                  : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
              }`}
            >
              {edgeEnhance ? 'SOBEL EDGE: ON' : 'SOBEL EDGE: OFF'}
            </button>
            <button
              type="button"
              data-testid="thermal-btn-osd"
              onClick={handleToggleOsd}
              className={`px-2.5 py-1 rounded text-xs font-bold border transition ${
                osdOn
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
                  : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
              }`}
            >
              {osdOn ? 'RETICLE: ON' : 'RETICLE: OFF'}
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {/* Main EO/IR Viewfinder Canvas */}
          <div className="relative border border-emerald-900/60 rounded-lg p-2 bg-black overflow-hidden flex flex-col items-center">
            <canvas
              ref={canvasRef}
              width={700}
              height={320}
              className="w-full max-w-3xl h-64 sm:h-72 rounded bg-black block border border-zinc-900"
            />
            {/* Viewfinder Bottom Status Line */}
            <div className="w-full flex justify-between items-center text-[10px] text-gray-400 px-3 py-1 font-mono">
              <span className="text-emerald-400">SENSOR: FLIR BOSON 640 CORE (LWIR 8-14µm)</span>
              <span>FRAME RATE: 30 FPS • NETD: &lt;40 mK</span>
              <span className="text-cyan-400">TARGETS LOCKED: {targets.filter(t => t.isLocked).length}</span>
            </div>
          </div>

          {/* Tracked Target Radar List */}
          <div className="space-y-2">
            <div className="text-xs text-gray-400 flex items-center justify-between">
              <span>ACTIVE CLASSIFIED TARGETS ({targets.length})</span>
              <span className="text-emerald-400 text-[11px]">ALL TARGETS SYNCHRONIZED WITH MAPLIBRE</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {targets.map((tgt) => (
                <div
                  key={tgt.id}
                  className={`p-3 rounded-lg border transition flex flex-col justify-between gap-2 ${
                    tgt.isLocked
                      ? 'bg-red-950/40 border-red-600/80 shadow-[0_0_12px_rgba(239,68,68,0.3)]'
                      : 'bg-zinc-900/50 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-200">{tgt.callsign}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                        tgt.isLocked
                          ? 'bg-red-900 text-red-200 border border-red-500'
                          : 'bg-zinc-800 text-gray-400'
                      }`}>
                        {tgt.classification}
                      </span>
                    </div>
                    <div className="text-[11px] text-gray-400 space-y-0.5">
                      <div>Range: <strong className="text-emerald-300">{tgt.estimatedRangeMeters}m</strong></div>
                      <div>Azimuth: <strong className="text-cyan-300">{tgt.bearingDeg}°</strong> | Elev: <strong>{tgt.elevationMils} mil</strong></div>
                      <div>Confidence: <strong className="text-purple-300">{tgt.confidencePercent}%</strong></div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1 border-t border-zinc-800/80">
                    <button
                      type="button"
                      data-testid={`thermal-btn-lock-${tgt.id}`}
                      onClick={() => handleToggleLock(tgt.id)}
                      className={`flex-1 py-1 rounded text-[11px] font-bold border transition ${
                        tgt.isLocked
                          ? 'bg-red-900 text-white border-red-500'
                          : 'bg-zinc-800 text-gray-300 border-zinc-700 hover:bg-zinc-700'
                      }`}
                    >
                      {tgt.isLocked ? '🔒 LOCKED' : 'LOCK TARGET'}
                    </button>
                    <button
                      type="button"
                      data-testid={`thermal-btn-flyto-${tgt.id}`}
                      onClick={() => {
                        if (onFlyToTarget) onFlyToTarget(tgt.coordinates[0], tgt.coordinates[1]);
                      }}
                      className="px-2.5 py-1 rounded bg-emerald-950 text-emerald-300 border border-emerald-700 hover:bg-emerald-900 font-bold transition text-[11px]"
                    >
                      MAP
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800/80 bg-zinc-950 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>OPTICS: SPHINX-LWIR-640</span>
            <span>•</span>
            <span className="text-emerald-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="thermal-optics-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-600 hover:bg-emerald-900 font-bold transition"
          >
            DISMISS OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
};
