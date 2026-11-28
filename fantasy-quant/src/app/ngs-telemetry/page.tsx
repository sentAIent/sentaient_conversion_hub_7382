'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import ComplianceDisclaimer from '@/components/ComplianceDisclaimer';
import QuantTooltip from '@/components/common/QuantTooltip';
import { Activity, Gauge, Zap, Compass, Crosshair, ArrowUpRight, Cpu, Play, Pause, RotateCcw } from 'lucide-react';

interface PlayerKinematics {
  playerId: string;
  name: string;
  team: string;
  position: string;
  maxAccelerationMs2: number;
  topSpeedMph: number;
  routeDeviationAngleDeg: number;
  cushionAtSnapYds: number;
  separationAtReleaseYds: number;
  separationAtCatchPointYds: number;
  closingDefenderSpeedYdsSec: number;
  expectedCatchProbabilityPct: number;
  ballVelocityAtCatchPointMph: number;
  tacticalKinematicsVerdict: string;
  telemetryCoordinates: {
    timeStepSec: number;
    playerX: number;
    playerY: number;
    speedMph: number;
  }[];
}

export default function NGSTelemetryPage() {
  const [data, setData] = useState<PlayerKinematics[]>([]);
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerKinematics | null>(null);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/ngs-telemetry')
      .then((res) => res.json())
      .then((json) => {
        if (json.data) {
          setData(json.data);
          setSelectedPlayer(json.data[0]);
          setActiveStepIndex(json.data[0].telemetryCoordinates.length - 1);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Animate playback
  useEffect(() => {
    let interval: any = null;
    if (isPlaying && selectedPlayer) {
      interval = setInterval(() => {
        setActiveStepIndex((prev) => {
          if (prev >= selectedPlayer.telemetryCoordinates.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 500);
    }
    return () => clearInterval(interval);
  }, [isPlaying, selectedPlayer]);

  const currentCoord = selectedPlayer?.telemetryCoordinates[activeStepIndex] || selectedPlayer?.telemetryCoordinates[0];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <GlobalNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 rounded-full text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Cpu size={12} className="animate-pulse" />
                <QuantTooltip termKey="ngs_telemetry">10Hz RFID Telemetry</QuantTooltip>
              </span>
              <span className="text-xs text-slate-500 font-mono">Sportradar / Zebra Sensors</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight mt-2">
              NextGen Player Kinematics & Route Geometry
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Interactive 2D physics replay: scrub sub-second time steps, analyze plant cut angles, burst speedometers, and catch-point cushion.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-mono">Stream:</span>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-950 text-emerald-400 border border-emerald-800/40">
              ● Live 10Hz Feed Active
            </span>
          </div>
        </div>

        {/* Player Selector Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          {data.map((player) => {
            const isSelected = selectedPlayer?.playerId === player.playerId;
            return (
              <button
                key={player.playerId}
                onClick={() => {
                  setSelectedPlayer(player);
                  setActiveStepIndex(player.telemetryCoordinates.length - 1);
                  setIsPlaying(false);
                }}
                className={`p-4 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'bg-cyan-950/40 border-cyan-500 shadow-lg shadow-cyan-950/30'
                    : 'bg-slate-900/60 border-slate-800/80 hover:bg-slate-800/50 hover:border-slate-700'
                }`}
              >
                <div className="flex justify-between items-start">
                  <span className="font-bold text-white text-base">{player.name}</span>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {player.team} · {player.position}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-3 text-xs text-slate-400 font-mono">
                  <span>{player.topSpeedMph} mph</span>
                  <span>·</span>
                  <span className="text-cyan-400">+{player.separationAtCatchPointYds}y sep</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Player Dashboard */}
        {selectedPlayer && currentCoord && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left 2 Cols: Vector Field Canvas & Spatial Telemetry */}
            <div className="lg:col-span-2 space-y-6">
              {/* Field Representation */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <Compass size={16} className="text-cyan-400" />
                    2D Interactive Vector Trajectory
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        if (activeStepIndex >= selectedPlayer.telemetryCoordinates.length - 1) {
                          setActiveStepIndex(0);
                        }
                        setIsPlaying(!isPlaying);
                      }}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-bold transition-colors"
                    >
                      {isPlaying ? <Pause size={12} /> : <Play size={12} />}
                      <span>{isPlaying ? 'Pause' : 'Replay Play'}</span>
                    </button>
                    <button
                      onClick={() => {
                        setActiveStepIndex(0);
                        setIsPlaying(false);
                      }}
                      className="p-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
                      title="Reset"
                    >
                      <RotateCcw size={14} />
                    </button>
                  </div>
                </div>

                {/* Simulated Field Visualizer */}
                <div className="w-full h-72 bg-emerald-950/20 border border-emerald-900/40 rounded-xl relative overflow-hidden flex flex-col justify-between p-4">
                  {/* Field Hash Lines */}
                  <div className="absolute inset-0 flex justify-between pointer-events-none opacity-20">
                    {[...Array(10)].map((_, i) => (
                      <div key={i} className="h-full w-px bg-white border-dashed" />
                    ))}
                  </div>

                  {/* SVG Route Trace */}
                  <svg className="absolute inset-0 w-full h-full pointer-events-none">
                    <polyline
                      fill="none"
                      stroke="#06b6d4"
                      strokeWidth="3"
                      strokeDasharray="4 2"
                      points={selectedPlayer.telemetryCoordinates
                        .map((c) => `${(c.playerX / 60) * 480 + 30},${(c.playerY / 40) * 180 + 20}`)
                        .join(' ')}
                    />
                    {selectedPlayer.telemetryCoordinates.slice(0, activeStepIndex + 1).map((c, idx) => (
                      <circle
                        key={idx}
                        cx={(c.playerX / 60) * 480 + 30}
                        cy={(c.playerY / 40) * 180 + 20}
                        r={idx === activeStepIndex ? 8 : 4}
                        fill={idx === activeStepIndex ? '#38bdf8' : '#0891b2'}
                        className={idx === activeStepIndex ? 'animate-pulse' : ''}
                      />
                    ))}
                  </svg>

                  <div className="relative z-10 flex justify-between text-[11px] font-mono text-emerald-400/70">
                    <span>LOS (Yard {selectedPlayer.telemetryCoordinates[0].playerX})</span>
                    <span>Catch Point (Yard {selectedPlayer.telemetryCoordinates.slice(-1)[0].playerX})</span>
                  </div>

                  {/* Dynamic Speedometer / Status Overlay */}
                  <div className="relative z-10 flex items-center justify-between">
                    <div className="bg-slate-950/90 border border-cyan-500/30 px-3 py-1.5 rounded-lg text-xs font-mono text-cyan-300 shadow">
                      Current Velocity: <strong className="text-white font-bold">{currentCoord.speedMph.toFixed(1)} MPH</strong> · Time: {currentCoord.timeStepSec.toFixed(1)}s
                    </div>
                    <div className="bg-slate-950/90 border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-mono text-slate-300">
                      Plant Angle: {selectedPlayer.routeDeviationAngleDeg}°
                    </div>
                  </div>
                </div>

                {/* Timeline Scrubber */}
                <div className="mt-4 p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2 font-mono text-xs">
                  <div className="flex justify-between items-center text-slate-400 text-[11px]">
                    <span>Play Snap (0.0s)</span>
                    <span className="text-cyan-400 font-bold">Scrub Play Time: {currentCoord.timeStepSec.toFixed(1)}s</span>
                    <span>Arrival (2.5s)</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={selectedPlayer.telemetryCoordinates.length - 1}
                    value={activeStepIndex}
                    onChange={(e) => {
                      setActiveStepIndex(parseInt(e.target.value));
                      setIsPlaying(false);
                    }}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>

                {/* Coordinate Steps Table */}
                <div className="mt-6 overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="pb-2">Time (s)</th>
                        <th className="pb-2">Position (X, Y)</th>
                        <th className="pb-2">Velocity (mph)</th>
                        <th className="pb-2">Acceleration Phase</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40 text-slate-300">
                      {selectedPlayer.telemetryCoordinates.map((coord, idx) => (
                        <tr
                          key={idx}
                          onClick={() => {
                            setActiveStepIndex(idx);
                            setIsPlaying(false);
                          }}
                          className={`cursor-pointer transition-colors ${
                            idx === activeStepIndex ? 'bg-cyan-950/40 text-white font-bold' : 'hover:bg-slate-800/30'
                          }`}
                        >
                          <td className="py-2 text-cyan-400 font-semibold">{coord.timeStepSec.toFixed(1)}s</td>
                          <td className="py-2 text-slate-300">({coord.playerX.toFixed(1)}, {coord.playerY.toFixed(1)})</td>
                          <td className="py-2 font-bold text-white">{coord.speedMph.toFixed(1)} mph</td>
                          <td className="py-2 text-slate-400">
                            {idx === 0 ? 'Burst Off LOS' : coord.speedMph >= selectedPlayer.topSpeedMph * 0.9 ? 'Top Sprint Velocity' : 'Route Break / Plant'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tactical Kinematics Analysis */}
              <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                  <Zap size={14} className="text-amber-400" />
                  Tactical Kinematics Verdict
                </h3>
                <p className="text-sm text-slate-200 leading-relaxed font-sans">
                  {selectedPlayer.tacticalKinematicsVerdict}
                </p>
              </div>
            </div>

            {/* Right 1 Col: Metrics & Sensors */}
            <div className="space-y-6">
              {/* Core Sensor Metrics Card */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Gauge size={16} className="text-cyan-400" />
                  Telemetry Telemetrics
                </h3>

                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                    <span className="text-xs text-slate-400">Max Acceleration</span>
                    <span className="text-base font-bold text-cyan-400 font-mono">
                      {selectedPlayer.maxAccelerationMs2} m/s²
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                    <span className="text-xs text-slate-400">Top Sprint Velocity</span>
                    <span className="text-base font-bold text-emerald-400 font-mono">
                      {selectedPlayer.topSpeedMph} MPH
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                    <span className="text-xs text-slate-400">Cut Angle Deviation</span>
                    <span className="text-base font-bold text-purple-400 font-mono">
                      {selectedPlayer.routeDeviationAngleDeg}°
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                    <span className="text-xs text-slate-400">Snap Cushion</span>
                    <span className="text-base font-bold text-slate-200 font-mono">
                      {selectedPlayer.cushionAtSnapYds} yards
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                    <span className="text-xs text-slate-400">
                      <QuantTooltip termKey="separation_catch">Catch Separation</QuantTooltip>
                    </span>
                    <span className="text-base font-bold text-amber-400 font-mono">
                      +{selectedPlayer.separationAtCatchPointYds} yards
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                    <span className="text-xs text-slate-400">Defender Closing Rate</span>
                    <span className="text-base font-bold text-rose-400 font-mono">
                      {selectedPlayer.closingDefenderSpeedYdsSec} yds/s
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                    <span className="text-xs text-slate-400">Catch Probability</span>
                    <span className="text-base font-bold text-emerald-400 font-mono">
                      {selectedPlayer.expectedCatchProbabilityPct}%
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                    <span className="text-xs text-slate-400">Ball Arrival Velocity</span>
                    <span className="text-base font-bold text-blue-400 font-mono">
                      {selectedPlayer.ballVelocityAtCatchPointMph} MPH
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <ComplianceDisclaimer />
      </main>
    </div>
  );
}
