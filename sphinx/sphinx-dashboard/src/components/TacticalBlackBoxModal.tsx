import React, { useState, useEffect, useRef } from 'react';
import {
  TacticalBlackBoxEngine,
  PlaybackStatus,
  PlaybackSpeed,
  MissionEvent,
  ReplayFrameState,
} from '../lib/mission/tacticalBlackBoxEngine';

interface TacticalBlackBoxModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToEvent?: (lon: number, lat: number) => void;
}

export const TacticalBlackBoxModal: React.FC<TacticalBlackBoxModalProps> = ({
  isOpen,
  onClose,
  onFlyToEvent,
}) => {
  const [frameState, setFrameState] = useState<ReplayFrameState>(TacticalBlackBoxEngine.getFrameState());
  const [speed, setSpeed] = useState<PlaybackSpeed>(TacticalBlackBoxEngine.getSpeed());
  const [status, setStatus] = useState<PlaybackStatus>(TacticalBlackBoxEngine.getStatus());
  const events = TacticalBlackBoxEngine.getEvents();

  // Playback timer interval
  useEffect(() => {
    if (!isOpen) return;

    const interval = setInterval(() => {
      const state = TacticalBlackBoxEngine.tick(0.25);
      setFrameState({ ...state });
      setStatus(state.status);
    }, 250);

    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTogglePlay = () => {
    const s = TacticalBlackBoxEngine.togglePlayPause();
    setStatus(s);
    setFrameState(TacticalBlackBoxEngine.getFrameState());
  };

  const handleReset = () => {
    TacticalBlackBoxEngine.reset();
    setStatus('STOPPED');
    setFrameState(TacticalBlackBoxEngine.getFrameState());
  };

  const handleStep = (delta: number) => {
    TacticalBlackBoxEngine.stepSeconds(delta);
    setFrameState(TacticalBlackBoxEngine.getFrameState());
  };

  const handleSpeedChange = (sp: PlaybackSpeed) => {
    TacticalBlackBoxEngine.setSpeed(sp);
    setSpeed(sp);
  };

  const handleJumpToEvent = (evt: MissionEvent) => {
    TacticalBlackBoxEngine.jumpToEvent(evt);
    setFrameState(TacticalBlackBoxEngine.getFrameState());
    if (onFlyToEvent) {
      onFlyToEvent(evt.coordinates[0], evt.coordinates[1]);
    }
  };

  return (
    <div
      data-testid="tactical-blackbox-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-zinc-950/95 border border-amber-800/80 rounded-xl shadow-[0_0_35px_rgba(245,158,11,0.35)] text-gray-200 overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-amber-800/60 bg-gradient-to-r from-zinc-950 via-amber-950/40 to-zinc-950">
          <div className="flex items-center gap-3">
            <span className="text-xl">📼</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-wider text-amber-300">
                  MISSION BLACK BOX // 4D AFTER-ACTION REVIEW
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-700 font-bold">
                  AAR REPLAY
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Synchronized forensic timeline scrubbing, telemetry playback, & kinetic replay
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="tactical-blackbox-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-zinc-800/70 border border-transparent hover:border-zinc-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Top Control Bar: VCR Transport Console (100% Zero-Slider Rule) */}
        <div className="px-5 py-3 border-b border-zinc-800/80 bg-zinc-900/60 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* VCR Playback Stepper Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="blackbox-btn-reset"
              onClick={handleReset}
              title="Reset to T+00:00"
              className="px-2.5 py-1.5 rounded bg-zinc-900 text-gray-300 border border-zinc-700 hover:bg-zinc-800 font-bold"
            >
              ⏮ RESET
            </button>
            <button
              type="button"
              data-testid="blackbox-btn-step-minus30"
              onClick={() => handleStep(-30)}
              className="px-2 py-1.5 rounded bg-zinc-900 text-gray-300 border border-zinc-700 hover:bg-zinc-800 font-bold"
            >
              -30s
            </button>
            <button
              type="button"
              data-testid="blackbox-btn-step-minus10"
              onClick={() => handleStep(-10)}
              className="px-2 py-1.5 rounded bg-zinc-900 text-gray-300 border border-zinc-700 hover:bg-zinc-800 font-bold"
            >
              -10s
            </button>
            <button
              type="button"
              data-testid="blackbox-btn-play-pause"
              onClick={handleTogglePlay}
              className={`px-4 py-1.5 rounded font-bold border transition flex items-center gap-1.5 ${
                status === 'PLAYING'
                  ? 'bg-amber-950 text-amber-300 border-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.5)]'
                  : 'bg-zinc-900 text-gray-200 border-zinc-700 hover:bg-zinc-800'
              }`}
            >
              {status === 'PLAYING' ? '⏸ PAUSE' : '▶ PLAY REPLAY'}
            </button>
            <button
              type="button"
              data-testid="blackbox-btn-step-plus10"
              onClick={() => handleStep(10)}
              className="px-2 py-1.5 rounded bg-zinc-900 text-gray-300 border border-zinc-700 hover:bg-zinc-800 font-bold"
            >
              +10s
            </button>
            <button
              type="button"
              data-testid="blackbox-btn-step-plus30"
              onClick={() => handleStep(30)}
              className="px-2 py-1.5 rounded bg-zinc-900 text-gray-300 border border-zinc-700 hover:bg-zinc-800 font-bold"
            >
              +30s
            </button>
          </div>

          {/* Speed Multiplier Chips */}
          <div className="flex items-center gap-1.5">
            <span className="text-gray-400 uppercase text-[11px]">Speed:</span>
            {([1, 2, 5, 10] as PlaybackSpeed[]).map((sp) => (
              <button
                key={sp}
                type="button"
                data-testid={`blackbox-speed-${sp}x`}
                onClick={() => handleSpeedChange(sp)}
                className={`px-2 py-1 rounded text-[11px] font-bold border transition ${
                  speed === sp
                    ? 'bg-amber-950 text-amber-300 border-amber-500'
                    : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>

          {/* Timecode Readout */}
          <div className="flex items-center gap-2 bg-black/60 px-3 py-1.5 rounded-lg border border-amber-900/60">
            <span className="text-gray-400 text-[10px]">TIMECODE:</span>
            <span className="text-amber-400 font-bold text-sm">
              {TacticalBlackBoxEngine.formatTimecode(frameState.currentSeconds)} / T+12:00
            </span>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {/* Active Event Callout Card */}
          <div className="p-4 rounded-lg border border-amber-900/70 bg-zinc-900/50 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-400 uppercase font-bold flex items-center gap-2">
                <span>📍 CURRENT MISSION INCIDENT</span>
                <span className="text-[10px] text-amber-400 font-mono">
                  {frameState.activeEvent ? frameState.activeEvent.timecodeString : 'T+00:00'}
                </span>
              </span>
              <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                frameState.activeEvent?.severity === 'CRITICAL'
                  ? 'bg-red-950 text-red-300 border border-red-700 animate-pulse'
                  : frameState.activeEvent?.severity === 'WARNING'
                  ? 'bg-amber-950 text-amber-300 border border-amber-700'
                  : 'bg-cyan-950 text-cyan-300 border border-cyan-700'
              }`}>
                {frameState.activeEvent?.category || 'STANDBY'}
              </span>
            </div>

            <div className="text-base font-bold text-gray-100">
              {frameState.activeEvent ? frameState.activeEvent.title : 'Operation Apex Watch: Ready for Playback'}
            </div>
            <p className="text-xs text-gray-300">
              {frameState.activeEvent
                ? frameState.activeEvent.description
                : 'Scrub through the mission using the VCR transport steppers or click an event chip below to jump to critical tactical milestones.'}
            </p>
          </div>

          {/* Synchronized Replay Coordinates & Telemetry */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/40 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-400">🛩️ REPLAY UAV POSITION</span>
                <span className="text-[10px] text-gray-400">120m AGL • 22 m/s</span>
              </div>
              <div className="text-[11px] text-gray-300 font-mono">
                Lat: {frameState.uavCoordinates[1].toFixed(4)}°N | Lon: {frameState.uavCoordinates[0].toFixed(4)}°W
              </div>
              <div className="text-[10px] text-gray-500">
                Mode: AUTO WAYPOINT • Link: 98% MAVLink 2.0
              </div>
            </div>

            <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/40 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-cyan-400">👥 REPLAY SQUAD EGRESS</span>
                <span className="text-[10px] text-gray-400">Team Viper-1 • 4 Operators</span>
              </div>
              <div className="text-[11px] text-gray-300 font-mono">
                Lat: {frameState.squadCoordinates[1].toFixed(4)}°N | Lon: {frameState.squadCoordinates[0].toFixed(4)}°W
              </div>
              <div className="text-[10px] text-gray-500">
                Corridor: BRAVO (Max Standoff) • Status: NOMINAL
              </div>
            </div>
          </div>

          {/* Chronological Event Milestone Jumping Chips (100% Zero-Slider Rule) */}
          <div className="space-y-2">
            <div className="text-xs text-gray-400 flex items-center justify-between">
              <span>MISSION EVENT MILESTONES (CLICK TO JUMP)</span>
              <span className="text-amber-400 text-[11px]">7 CRITICAL INCIDENTS INDEXED</span>
            </div>

            <div className="space-y-2">
              {events.map((evt) => {
                const isPassed = frameState.currentSeconds >= evt.timestampSeconds;
                const isCurrent = frameState.activeEvent?.title === evt.title;

                return (
                  <button
                    key={evt.timecodeString}
                    type="button"
                    data-testid={`blackbox-event-${evt.timecodeString.replace(':', '')}`}
                    onClick={() => handleJumpToEvent(evt)}
                    className={`w-full p-2.5 rounded-lg border text-left transition flex items-center justify-between gap-3 text-xs ${
                      isCurrent
                        ? 'bg-amber-950/60 border-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.3)]'
                        : isPassed
                        ? 'bg-zinc-900/60 border-zinc-800 hover:bg-zinc-900'
                        : 'bg-zinc-950/40 border-zinc-900 text-gray-500'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded ${
                        isCurrent
                          ? 'bg-amber-900 text-amber-200'
                          : 'bg-zinc-800 text-gray-300'
                      }`}>
                        {evt.timecodeString}
                      </span>
                      <span className="font-bold text-gray-200">{evt.title}</span>
                      <span className="text-[10px] text-gray-400 hidden sm:inline">
                        — {evt.description.slice(0, 55)}...
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                        evt.severity === 'CRITICAL'
                          ? 'bg-red-950 text-red-300 border border-red-700'
                          : evt.severity === 'WARNING'
                          ? 'bg-amber-950 text-amber-300 border border-amber-700'
                          : 'bg-zinc-800 text-gray-400'
                      }`}>
                        {evt.category}
                      </span>
                      <span className="text-amber-400 text-xs">JUMP ➔</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800/80 bg-zinc-950 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>JOURNAL: OP-APEX-WATCH-7382</span>
            <span>•</span>
            <span className="text-amber-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="tactical-blackbox-done-btn"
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
