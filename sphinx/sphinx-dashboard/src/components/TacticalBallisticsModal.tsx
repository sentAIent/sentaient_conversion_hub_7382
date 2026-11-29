import React, { useState, useEffect } from 'react';
import {
  TacticalBallisticsEngine,
  CaliberPreset,
  ZeroRangeMeters,
  TrajectorySolution,
} from '../lib/ballistics/tacticalBallisticsEngine';

interface TacticalBallisticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPlotStandoffFan?: () => void;
}

export const TacticalBallisticsModal: React.FC<TacticalBallisticsModalProps> = ({
  isOpen,
  onClose,
  onPlotStandoffFan,
}) => {
  const [caliber, setCaliber] = useState<CaliberPreset>('308_WIN');
  const [zeroDistance, setZeroDistance] = useState<ZeroRangeMeters>(100);
  const [targetDistance, setTargetDistance] = useState<number>(600);
  const [firingAzimuth, setFiringAzimuth] = useState<number>(45);
  const [solution, setSolution] = useState<TrajectorySolution>(TacticalBallisticsEngine.solveTrajectory(600));
  const [activeTab, setActiveTab] = useState<'SOLVER' | 'RANGE_CARD'>('SOLVER');
  const [env, setEnv] = useState(TacticalBallisticsEngine.getEnvironment());
  const [copiedSolution, setCopiedSolution] = useState<boolean>(false);

  // Re-solve whenever inputs change
  useEffect(() => {
    if (isOpen) {
      const sol = TacticalBallisticsEngine.solveTrajectory(targetDistance);
      setSolution(sol);
      setEnv(TacticalBallisticsEngine.getEnvironment());
    }
  }, [isOpen, caliber, zeroDistance, targetDistance, firingAzimuth]);

  if (!isOpen) return null;

  const handleCaliberChange = (cal: CaliberPreset) => {
    TacticalBallisticsEngine.setCaliber(cal);
    setCaliber(cal);
  };

  const handleZeroChange = (z: ZeroRangeMeters) => {
    TacticalBallisticsEngine.setZeroDistance(z);
    setZeroDistance(z);
  };

  const handleStepDistance = (delta: number) => {
    const d = TacticalBallisticsEngine.stepTargetDistance(delta);
    setTargetDistance(d);
  };

  const handleDirectDistance = (d: number) => {
    TacticalBallisticsEngine.setTargetDistance(d);
    setTargetDistance(d);
  };

  const handleStepAzimuth = (delta: number) => {
    const newAz = (firingAzimuth + delta + 360) % 360;
    TacticalBallisticsEngine.setFiringAzimuth(newAz);
    setFiringAzimuth(newAz);
  };

  const handleWindDirection = (clock: number) => {
    TacticalBallisticsEngine.setWindDirection(clock);
    setEnv(TacticalBallisticsEngine.getEnvironment());
  };

  const handleStepWindSpeed = (delta: number) => {
    TacticalBallisticsEngine.stepWindSpeed(delta);
    setEnv(TacticalBallisticsEngine.getEnvironment());
  };

  const handleCopySolution = () => {
    const text = `BALLISTICS SOLUTION [${caliber}] Range: ${solution.targetRangeMeters}m | Elev: ${solution.elevationMils} MIL (${solution.elevationMoa} MOA) | Wind: ${solution.windageMils} MIL (${solution.windageMoa} MOA) | Vel: ${solution.velocityMs} m/s | Energy: ${solution.energyJoules} J | TOF: ${solution.timeOfFlightSeconds}s`;
    navigator.clipboard.writeText(text);
    setCopiedSolution(true);
    setTimeout(() => setCopiedSolution(false), 2200);
  };

  const rangeCard = TacticalBallisticsEngine.generateRangeCard();

  return (
    <div
      data-testid="tactical-ballistics-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-zinc-950/95 border border-red-800/80 rounded-xl shadow-[0_0_35px_rgba(239,68,68,0.35)] text-gray-200 overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-red-800/60 bg-gradient-to-r from-zinc-950 via-red-950/40 to-zinc-950">
          <div className="flex items-center gap-3">
            <span className="text-xl">💥</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-wider text-red-300">
                  PRECISION TACTICAL BALLISTICS & STANDOFF
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-700 font-bold">
                  G1 / G7 SOLVER
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Live atmospheric coupling, point-mass exterior ballistics, & 3D danger envelope
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="tactical-ballistics-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-zinc-800/70 border border-transparent hover:border-zinc-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Top Control Bar (100% Zero-Slider Rule: Discrete Chips & Steppers Only) */}
        <div className="px-5 py-3 border-b border-zinc-800/80 bg-zinc-900/60 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Caliber Chips */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-gray-400 uppercase text-[11px]">Caliber:</span>
            {(
              [
                ['308_WIN', '.308 WIN'],
                ['65_CREEDMOOR', '6.5 CM'],
                ['338_LAPUA', '.338 LM'],
                ['556_NATO', '5.56 NATO'],
                ['50_BMG', '.50 BMG'],
              ] as [CaliberPreset, string][]
            ).map(([calKey, label]) => (
              <button
                key={calKey}
                type="button"
                data-testid={`ballistics-caliber-${calKey.toLowerCase()}`}
                onClick={() => handleCaliberChange(calKey)}
                className={`px-2 py-1 rounded text-[11px] font-bold border transition ${
                  caliber === calKey
                    ? 'bg-red-950 text-red-300 border-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]'
                    : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800 hover:text-gray-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Zero Distance Chips */}
          <div className="flex items-center gap-1.5">
            <span className="text-gray-400 uppercase text-[11px]">Zero:</span>
            {([100, 200, 300] as ZeroRangeMeters[]).map((z) => (
              <button
                key={z}
                type="button"
                data-testid={`ballistics-zero-${z}m`}
                onClick={() => handleZeroChange(z)}
                className={`px-2 py-1 rounded text-[11px] font-bold border transition ${
                  zeroDistance === z
                    ? 'bg-red-950 text-red-300 border-red-500'
                    : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                }`}
              >
                {z}m
              </button>
            ))}
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
            <button
              type="button"
              data-testid="ballistics-tab-solver"
              onClick={() => setActiveTab('SOLVER')}
              className={`px-3 py-1 rounded text-xs font-bold transition ${
                activeTab === 'SOLVER'
                  ? 'bg-red-950 text-red-300 border border-red-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              SOLUTION HUD
            </button>
            <button
              type="button"
              data-testid="ballistics-tab-rangecard"
              onClick={() => setActiveTab('RANGE_CARD')}
              className={`px-3 py-1 rounded text-xs font-bold transition ${
                activeTab === 'RANGE_CARD'
                  ? 'bg-red-950 text-red-300 border border-red-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              RANGE CARD
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {activeTab === 'SOLVER' && (
            <div className="space-y-4">
              {/* Primary Solution Elevation/Windage HUD Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-lg border border-red-700/80 bg-red-950/30 flex flex-col justify-between">
                  <span className="text-gray-400 uppercase text-[10px]">Elevation Hold</span>
                  <div className="text-2xl sm:text-3xl font-bold text-red-300 my-1">
                    {solution.elevationMils} <span className="text-xs font-normal">MIL</span>
                  </div>
                  <div className="text-[11px] text-gray-300">
                    {solution.elevationMoa} MOA | Drop: {solution.elevationDropCm} cm
                  </div>
                </div>

                <div className="p-3.5 rounded-lg border border-blue-700/80 bg-blue-950/30 flex flex-col justify-between">
                  <span className="text-gray-400 uppercase text-[10px]">Windage Hold</span>
                  <div className="text-2xl sm:text-3xl font-bold text-blue-300 my-1">
                    {solution.windageMils} <span className="text-xs font-normal">MIL</span>
                  </div>
                  <div className="text-[11px] text-gray-300">
                    {solution.windageMoa} MOA | Drift: {solution.windageDriftCm} cm
                  </div>
                </div>

                <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/50 flex flex-col justify-between">
                  <span className="text-gray-400 uppercase text-[10px]">Impact Velocity</span>
                  <div className="text-xl sm:text-2xl font-bold text-emerald-300 my-1">
                    {solution.velocityMs} <span className="text-xs font-normal">m/s</span>
                  </div>
                  <div className="text-[11px] text-gray-400">
                    {solution.isMachSubsonic ? '⚠️ SUBSONIC' : 'SUPERSONIC (Mach ' + (solution.velocityMs / 340).toFixed(2) + ')'}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/50 flex flex-col justify-between">
                  <span className="text-gray-400 uppercase text-[10px]">Terminal Energy</span>
                  <div className="text-xl sm:text-2xl font-bold text-amber-300 my-1">
                    {solution.energyJoules} <span className="text-xs font-normal">Joules</span>
                  </div>
                  <div className="text-[11px] text-gray-400">
                    TOF: {solution.timeOfFlightSeconds}s
                  </div>
                </div>
              </div>

              {/* Target Distance Controls (100% Zero-Slider: Discrete Steppers & Quick Chips) */}
              <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900/40 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-300 font-bold uppercase">Target Standoff Distance</span>
                  <span className="text-red-400 font-bold text-base">{targetDistance} METERS</span>
                </div>

                {/* Distance Steppers */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-gray-400 text-[11px] uppercase">Steppers:</span>
                  <button
                    type="button"
                    data-testid="ballistics-btn-dist-minus100"
                    onClick={() => handleStepDistance(-100)}
                    className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold text-xs"
                  >
                    -100m
                  </button>
                  <button
                    type="button"
                    data-testid="ballistics-btn-dist-minus25"
                    onClick={() => handleStepDistance(-25)}
                    className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold text-xs"
                  >
                    -25m
                  </button>
                  <button
                    type="button"
                    data-testid="ballistics-btn-dist-plus25"
                    onClick={() => handleStepDistance(25)}
                    className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold text-xs"
                  >
                    +25m
                  </button>
                  <button
                    type="button"
                    data-testid="ballistics-btn-dist-plus100"
                    onClick={() => handleStepDistance(100)}
                    className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold text-xs"
                  >
                    +100m
                  </button>
                </div>

                {/* Quick Range Chips */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-gray-400 text-[11px] uppercase">Quick Ranges:</span>
                  {[100, 300, 500, 600, 800, 1000, 1200, 1500].map((d) => (
                    <button
                      key={d}
                      type="button"
                      data-testid={`ballistics-btn-dist-${d}m`}
                      onClick={() => handleDirectDistance(d)}
                      className={`px-2 py-1 rounded text-[11px] font-bold border transition ${
                        targetDistance === d
                          ? 'bg-red-950 text-red-300 border-red-500'
                          : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                      }`}
                    >
                      {d}m
                    </button>
                  ))}
                </div>
              </div>

              {/* Environmental & Wind Crossfeed */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {/* Wind Controls */}
                <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/40 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300 font-bold uppercase">Crosswind Component</span>
                    <span className="text-blue-300 font-bold">{env.windSpeedMs} m/s @ {env.windClockDirection}:00</span>
                  </div>
                  {/* Wind Direction Clock Chips */}
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-gray-400 text-[11px]">Clock:</span>
                    {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((clk) => (
                      <button
                        key={clk}
                        type="button"
                        data-testid={`ballistics-wind-clock-${clk}`}
                        onClick={() => handleWindDirection(clk)}
                        className={`w-7 h-6 rounded text-[10px] font-bold border transition ${
                          env.windClockDirection === clk
                            ? 'bg-blue-950 text-blue-300 border-blue-500'
                            : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                        }`}
                      >
                        {clk}
                      </button>
                    ))}
                  </div>
                  {/* Wind Speed Steppers */}
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400 text-[11px]">Speed Stepper:</span>
                    <button
                      type="button"
                      data-testid="ballistics-btn-wind-minus1"
                      onClick={() => handleStepWindSpeed(-1)}
                      className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold"
                    >
                      -1 m/s
                    </button>
                    <button
                      type="button"
                      data-testid="ballistics-btn-wind-plus1"
                      onClick={() => handleStepWindSpeed(1)}
                      className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold"
                    >
                      +1 m/s
                    </button>
                  </div>
                </div>

                {/* Live Atmospheric Coupling from Weather Sentinel */}
                <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300 font-bold uppercase">Atmospheric Coupling</span>
                    <span className="text-emerald-400 text-[10px] font-bold">● LIVE SENSORS</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-300">
                    <div>Temp: <strong className="text-gray-100">{env.temperatureC}°C (59°F)</strong></div>
                    <div>Pressure: <strong className="text-gray-100">{env.baroPressureHpa} hPa</strong></div>
                    <div>Humidity: <strong className="text-gray-100">{env.relativeHumidityPercent}%</strong></div>
                    <div>Density Alt: <strong className="text-purple-300">{env.densityAltitudeMeters}m</strong></div>
                  </div>
                  {/* Firing Azimuth Stepper */}
                  <div className="pt-1 flex items-center justify-between border-t border-zinc-800">
                    <span className="text-gray-400 text-[11px]">Firing Azimuth: <strong className="text-red-300">{firingAzimuth}°</strong></span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        data-testid="ballistics-btn-az-minus10"
                        onClick={() => handleStepAzimuth(-10)}
                        className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold text-[10px]"
                      >
                        -10°
                      </button>
                      <button
                        type="button"
                        data-testid="ballistics-btn-az-plus10"
                        onClick={() => handleStepAzimuth(10)}
                        className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold text-[10px]"
                      >
                        +10°
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  data-testid="ballistics-btn-copy-solution"
                  onClick={handleCopySolution}
                  className="px-3 py-1.5 rounded bg-zinc-900 text-gray-300 border border-zinc-700 hover:bg-zinc-800 text-xs font-bold transition"
                >
                  {copiedSolution ? 'COPIED TO CLIPBOARD!' : 'COPY SOLUTION DOSSIER'}
                </button>
                <button
                  type="button"
                  data-testid="ballistics-btn-plot-map"
                  onClick={() => {
                    if (onPlotStandoffFan) onPlotStandoffFan();
                  }}
                  className="px-4 py-1.5 rounded bg-red-950 text-red-300 border border-red-600 hover:bg-red-900 text-xs font-bold transition shadow-[0_0_12px_rgba(239,68,68,0.4)]"
                >
                  PLOT STANDOFF FAN ON MAP
                </button>
              </div>
            </div>
          )}

          {activeTab === 'RANGE_CARD' && (
            <div className="space-y-3">
              <div className="text-xs text-gray-400 mb-1 flex justify-between items-center">
                <span>RANGE CARD FOR {TacticalBallisticsEngine.getActiveCaliber().name}</span>
                <span className="text-red-400 text-[11px]">ZERO: {zeroDistance}m</span>
              </div>
              <div className="overflow-x-auto border border-zinc-800 rounded-lg">
                <table className="w-full text-xs text-left">
                  <thead className="bg-zinc-900 text-gray-400 text-[10px] uppercase font-bold border-b border-zinc-800">
                    <tr>
                      <th className="p-2.5">Range (m)</th>
                      <th className="p-2.5">Drop (cm)</th>
                      <th className="p-2.5">Elev (MIL)</th>
                      <th className="p-2.5">Elev (MOA)</th>
                      <th className="p-2.5">Wind (MIL)</th>
                      <th className="p-2.5">Velocity</th>
                      <th className="p-2.5">Energy (J)</th>
                      <th className="p-2.5">TOF (s)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/80 font-mono text-[11px]">
                    {rangeCard.map((row) => (
                      <tr
                        key={row.targetRangeMeters}
                        className={`hover:bg-zinc-900/60 transition ${
                          row.targetRangeMeters === targetDistance ? 'bg-red-950/40 text-red-200 font-bold' : ''
                        }`}
                      >
                        <td className="p-2.5">{row.targetRangeMeters}m</td>
                        <td className="p-2.5">{row.elevationDropCm}</td>
                        <td className="p-2.5 text-red-300">{row.elevationMils}</td>
                        <td className="p-2.5">{row.elevationMoa}</td>
                        <td className="p-2.5 text-blue-300">{row.windageMils}</td>
                        <td className="p-2.5 text-emerald-300">{row.velocityMs} m/s</td>
                        <td className="p-2.5 text-amber-300">{row.energyJoules}</td>
                        <td className="p-2.5">{row.timeOfFlightSeconds}s</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800/80 bg-zinc-950 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>SOLVER: SPHINX-BALLISTIC-G1</span>
            <span>•</span>
            <span className="text-red-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="tactical-ballistics-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-red-950 text-red-300 border border-red-600 hover:bg-red-900 font-bold transition"
          >
            DISMISS OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
};
