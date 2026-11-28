import React, { useState, useEffect, useRef } from 'react';
import {
  SubterraneanNavEngine,
  StrideLengthPreset,
  ChamberCategory,
  SubterraneanWaypoint,
  SubterraneanState,
} from '../lib/geo/subterraneanNavEngine';

interface SubterraneanNavModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToWaypoint?: (lon: number, lat: number) => void;
}

export const SubterraneanNavModal: React.FC<SubterraneanNavModalProps> = ({
  isOpen,
  onClose,
  onFlyToWaypoint,
}) => {
  const [state, setState] = useState<SubterraneanState>(SubterraneanNavEngine.getState());
  const [activeTab, setActiveTab] = useState<'DEPTH_VIEW' | 'WAYPOINTS' | 'CALIBRATION'>('DEPTH_VIEW');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setState(SubterraneanNavEngine.getState());
    }
  }, [isOpen]);

  // Draw 2D/3D depth profile on canvas
  useEffect(() => {
    if (!isOpen || activeTab !== 'DEPTH_VIEW') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Ground rock gradient
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#1c1917');
    grad.addColorStop(1, '#0c0a09');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Surface level line at top
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 24);
    ctx.lineTo(width, 24);
    ctx.stroke();

    ctx.font = '10px monospace';
    ctx.fillStyle = '#22c55e';
    ctx.fillText('SURFACE LEVEL (0m)', 12, 18);

    // Draw depth grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let d = 25; d <= 200; d += 25) {
      const y = 24 + (d / 200) * (height - 30);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
      ctx.fillStyle = '#78716c';
      ctx.fillText(`-${d}m`, 10, y - 4);
    }

    // Draw waypoints path
    const wps = state.waypoints;
    if (wps.length > 0) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();

      wps.forEach((wp, idx) => {
        const x = 50 + (idx / Math.max(1, wps.length - 1)) * (width - 120);
        const y = 24 + (wp.depthMeters / 200) * (height - 30);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Draw node circles & labels
      wps.forEach((wp, idx) => {
        const x = 50 + (idx / Math.max(1, wps.length - 1)) * (width - 120);
        const y = 24 + (wp.depthMeters / 200) * (height - 30);

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#e7e5e4';
        ctx.fillText(`[${wp.depthMeters}m] ${wp.category}`, x - 20, y + 16);
      });
    }

    // Current location cursor
    const curY = 24 + (state.currentDepthMeters / 200) * (height - 30);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(width - 30, curY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#f87171';
    ctx.fillText(`OPERATOR: -${state.currentDepthMeters}m`, width - 110, curY - 10);
  }, [isOpen, activeTab, state]);

  if (!isOpen) return null;

  const handleStepDepth = (delta: number) => {
    SubterraneanNavEngine.stepDepth(delta);
    setState(SubterraneanNavEngine.getState());
  };

  const handleDirectDepth = (d: number) => {
    SubterraneanNavEngine.setDepth(d);
    setState(SubterraneanNavEngine.getState());
  };

  const handleStridePreset = (p: StrideLengthPreset) => {
    SubterraneanNavEngine.setStridePreset(p);
    setState(SubterraneanNavEngine.getState());
  };

  const handleStepHeading = (delta: number) => {
    SubterraneanNavEngine.stepHeading(delta);
    setState(SubterraneanNavEngine.getState());
  };

  const handleMarkWaypoint = (category: ChamberCategory) => {
    SubterraneanNavEngine.addWaypoint(category);
    setState(SubterraneanNavEngine.getState());
  };

  return (
    <div
      data-testid="subterranean-nav-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-zinc-950/95 border border-amber-800/80 rounded-xl shadow-[0_0_35px_rgba(245,158,11,0.35)] text-gray-200 overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-amber-800/60 bg-gradient-to-r from-zinc-950 via-amber-950/40 to-zinc-950">
          <div className="flex items-center gap-3">
            <span className="text-xl">⛏️</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-wider text-amber-300">
                  SUBTERRANEAN & DEEP-TERRAIN INERTIAL NAV
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-700 font-bold">
                  ZERO-GPS UDR
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Underground dead reckoning, vertical depth profile, barometric altimetry, & chamber tagging
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="sub-nav-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-zinc-800/70 border border-transparent hover:border-zinc-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Top Control Bar: Discrete Steppers & Quick Chips (100% Zero-Slider Rule) */}
        <div className="px-5 py-3 border-b border-zinc-800/80 bg-zinc-900/60 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Depth Steppers */}
          <div className="flex items-center gap-1.5">
            <span className="text-gray-400 uppercase text-[11px]">Depth Steppers:</span>
            <button
              type="button"
              data-testid="sub-depth-minus20"
              onClick={() => handleStepDepth(-20)}
              className="px-2.5 py-1 rounded bg-zinc-900 text-gray-300 border border-zinc-700 hover:bg-zinc-800 font-bold"
            >
              -20m
            </button>
            <button
              type="button"
              data-testid="sub-depth-minus5"
              onClick={() => handleStepDepth(-5)}
              className="px-2 py-1 rounded bg-zinc-900 text-gray-300 border border-zinc-700 hover:bg-zinc-800 font-bold"
            >
              -5m
            </button>
            <button
              type="button"
              data-testid="sub-depth-plus5"
              onClick={() => handleStepDepth(5)}
              className="px-2 py-1 rounded bg-zinc-900 text-gray-300 border border-zinc-700 hover:bg-zinc-800 font-bold"
            >
              +5m
            </button>
            <button
              type="button"
              data-testid="sub-depth-plus20"
              onClick={() => handleStepDepth(20)}
              className="px-2.5 py-1 rounded bg-zinc-900 text-gray-300 border border-zinc-700 hover:bg-zinc-800 font-bold"
            >
              +20m
            </button>
          </div>

          {/* Quick Depth Chips */}
          <div className="flex items-center gap-1">
            <span className="text-gray-400 uppercase text-[11px]">Presets:</span>
            {[0, 15, 35, 75, 120].map((d) => (
              <button
                key={d}
                type="button"
                data-testid={`sub-quick-depth-${d}m`}
                onClick={() => handleDirectDepth(d)}
                className={`px-2 py-1 rounded text-[11px] font-bold border transition ${
                  state.currentDepthMeters === d
                    ? 'bg-amber-950 text-amber-300 border-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                    : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                }`}
              >
                {d === 0 ? 'SURFACE' : `-${d}m`}
              </button>
            ))}
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
            <button
              type="button"
              data-testid="sub-tab-depth"
              onClick={() => setActiveTab('DEPTH_VIEW')}
              className={`px-3 py-1 rounded text-xs font-bold transition ${
                activeTab === 'DEPTH_VIEW'
                  ? 'bg-amber-950 text-amber-300 border border-amber-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              PROFILE
            </button>
            <button
              type="button"
              data-testid="sub-tab-waypoints"
              onClick={() => setActiveTab('WAYPOINTS')}
              className={`px-3 py-1 rounded text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'WAYPOINTS'
                  ? 'bg-amber-950 text-amber-300 border border-amber-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              CHAMBERS ({state.waypoints.length})
            </button>
            <button
              type="button"
              data-testid="sub-tab-calibration"
              onClick={() => setActiveTab('CALIBRATION')}
              className={`px-3 py-1 rounded text-xs font-bold transition ${
                activeTab === 'CALIBRATION'
                  ? 'bg-amber-950 text-amber-300 border border-amber-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              IMU CALIB
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {activeTab === 'DEPTH_VIEW' && (
            <div className="space-y-4">
              {/* Telemetry Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg border border-amber-700/80 bg-amber-950/30 flex flex-col justify-between">
                  <span className="text-gray-400 uppercase text-[10px]">Current Depth</span>
                  <div className="text-2xl font-bold text-amber-300 my-1">
                    -{state.currentDepthMeters} <span className="text-xs font-normal">meters</span>
                  </div>
                  <div className="text-[11px] text-gray-300">
                    Below Ground Datum
                  </div>
                </div>

                <div className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/50 flex flex-col justify-between">
                  <span className="text-gray-400 uppercase text-[10px]">Ambient Pressure</span>
                  <div className="text-2xl font-bold text-cyan-300 my-1">
                    {state.ambientPressureHpa} <span className="text-xs font-normal">hPa</span>
                  </div>
                  <div className="text-[11px] text-gray-400">
                    ΔP: +{(state.ambientPressureHpa - 1013.25).toFixed(2)} hPa
                  </div>
                </div>

                <div className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/50 flex flex-col justify-between">
                  <span className="text-gray-400 uppercase text-[10px]">Dead Reckoning Trail</span>
                  <div className="text-2xl font-bold text-emerald-300 my-1">
                    {state.totalDistanceMeters} <span className="text-xs font-normal">meters</span>
                  </div>
                  <div className="text-[11px] text-gray-400">
                    {state.stepCount} Steps Tracked
                  </div>
                </div>

                <div className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/50 flex flex-col justify-between">
                  <span className="text-gray-400 uppercase text-[10px]">Air Circulation</span>
                  <div className="text-lg font-bold text-emerald-400 my-1">
                    {state.airQualityStatus}
                  </div>
                  <div className="text-[11px] text-gray-400">
                    Heading: {state.currentHeadingDeg}° AZ
                  </div>
                </div>
              </div>

              {/* 3D Vertical Depth Profile Canvas */}
              <div className="border border-amber-900/60 rounded-lg p-2 bg-black flex flex-col items-center">
                <canvas
                  ref={canvasRef}
                  width={720}
                  height={240}
                  className="w-full h-56 rounded bg-stone-950 block border border-zinc-900"
                />
              </div>

              {/* Waypoint Tagging Action Chips */}
              <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/40 space-y-2">
                <div className="text-xs text-gray-300 font-bold uppercase">
                  Mark Waypoint / Chamber at Current Depth (-{state.currentDepthMeters}m)
                </div>
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <button
                    type="button"
                    data-testid="sub-mark-entrance"
                    onClick={() => handleMarkWaypoint('ENTRANCE')}
                    className="px-2.5 py-1 rounded bg-zinc-800 text-gray-200 border border-zinc-700 hover:bg-zinc-700 font-bold"
                  >
                    + ENTRANCE PORTAL
                  </button>
                  <button
                    type="button"
                    data-testid="sub-mark-shaft"
                    onClick={() => handleMarkWaypoint('VERTICAL_SHAFT')}
                    className="px-2.5 py-1 rounded bg-zinc-800 text-gray-200 border border-zinc-700 hover:bg-zinc-700 font-bold"
                  >
                    + VERTICAL SHAFT
                  </button>
                  <button
                    type="button"
                    data-testid="sub-mark-bivouac"
                    onClick={() => handleMarkWaypoint('BIVOUAC_CHAMBER')}
                    className="px-2.5 py-1 rounded bg-zinc-800 text-gray-200 border border-zinc-700 hover:bg-zinc-700 font-bold"
                  >
                    + BIVOUAC CAVERN
                  </button>
                  <button
                    type="button"
                    data-testid="sub-mark-exit"
                    onClick={() => handleMarkWaypoint('EXTRACTION_EXIT')}
                    className="px-2.5 py-1 rounded bg-amber-950 text-amber-300 border border-amber-700 hover:bg-amber-900 font-bold"
                  >
                    + EXTRACTION HATCH
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'WAYPOINTS' && (
            <div className="space-y-3">
              <div className="text-xs text-gray-400 mb-1">
                TAGGED SUBTERRANEAN CHAMBERS & PASSAGES ({state.waypoints.length})
              </div>

              <div className="space-y-2.5">
                {state.waypoints.map((wp) => (
                  <div
                    key={wp.id}
                    className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/50 hover:bg-zinc-900 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-700 font-bold">
                          {wp.category}
                        </span>
                        <span className="font-bold text-gray-200">{wp.label}</span>
                      </div>
                      <div className="text-[11px] text-gray-400 flex gap-4">
                        <span>Depth: <strong className="text-amber-300">-{wp.depthMeters}m</strong></span>
                        <span>Baro: <strong>{wp.baroPressureHpa} hPa</strong></span>
                        <span>Relative: <strong>N:{wp.relativeNorthingM}m, E:{wp.relativeEastingM}m</strong></span>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`sub-btn-flyto-${wp.id}`}
                      onClick={() => {
                        if (onFlyToWaypoint) onFlyToWaypoint(wp.coordinates[0], wp.coordinates[1]);
                      }}
                      className="px-3 py-1 rounded bg-amber-950 text-amber-300 border border-amber-700 hover:bg-amber-900 font-bold transition text-xs shrink-0"
                    >
                      MAP
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'CALIBRATION' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-amber-800/70 bg-amber-950/20 text-xs space-y-2">
                <div className="font-bold text-amber-300 uppercase flex items-center gap-1.5">
                  <span>⚙️</span> Inertial Dead Reckoning Stride Calibration
                </div>
                <p className="text-gray-300">
                  Calibrate operator stride length and heading compass gyro for confined tunnel traversing and crawl spaces where step length is constrained.
                </p>
              </div>

              <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900/50 space-y-3 text-xs">
                <div className="text-xs text-gray-300 font-bold uppercase">Stride Calibration Presets</div>
                <div className="flex items-center gap-2 flex-wrap">
                  {(
                    [
                      ['SHORT', 'SHORT CRAWL (0.65m)'],
                      ['NORMAL', 'NORMAL CADENCE (0.75m)'],
                      ['LONG', 'LONG MARCH (0.85m)'],
                      ['RUN', 'TACTICAL RUN (1.10m)'],
                    ] as [StrideLengthPreset, string][]
                  ).map(([presetKey, label]) => (
                    <button
                      key={presetKey}
                      type="button"
                      data-testid={`sub-stride-${presetKey.toLowerCase()}`}
                      onClick={() => handleStridePreset(presetKey)}
                      className={`px-3 py-1.5 rounded font-bold border transition ${
                        state.strideLengthPreset === presetKey
                          ? 'bg-amber-950 text-amber-300 border-amber-500'
                          : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="pt-2 border-t border-zinc-800 flex items-center justify-between">
                  <span className="text-gray-400">Heading Gyro Trim: <strong className="text-amber-300">{state.currentHeadingDeg}° AZ</strong></span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      data-testid="sub-btn-heading-minus15"
                      onClick={() => handleStepHeading(-15)}
                      className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold text-[11px]"
                    >
                      -15°
                    </button>
                    <button
                      type="button"
                      data-testid="sub-btn-heading-plus15"
                      onClick={() => handleStepHeading(15)}
                      className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold text-[11px]"
                    >
                      +15°
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800/80 bg-zinc-950 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>UDR SENSOR: 3-AXIS IMU + BARO</span>
            <span>•</span>
            <span className="text-amber-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="sub-nav-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-amber-950 text-amber-300 border border-amber-600 hover:bg-amber-900 font-bold transition"
          >
            DISMISS OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
};
