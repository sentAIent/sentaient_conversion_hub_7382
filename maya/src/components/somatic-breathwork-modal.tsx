'use client';

import React, { useState, useEffect } from 'react';
import { Heart, Wind, Sparkles, X, Play, Pause, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  BREATH_PROTOCOLS,
  getBreathPhaseAtTime,
  computeSessionStressReduction,
  type BreathProtocol,
} from '@/lib/somatic-breathwork';

interface SomaticBreathworkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSpeak?: (text: string) => void;
}

export default function SomaticBreathworkModal({
  isOpen,
  onClose,
  onSpeak,
}: SomaticBreathworkModalProps) {
  const [selectedProtocol, setSelectedProtocol] = useState<BreathProtocol>(BREATH_PROTOCOLS[0]);
  const [isActive, setIsActive] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [completedCycles, setCompletedCycles] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive) {
      interval = setInterval(() => {
        setElapsedSeconds((prev) => {
          const next = prev + 1;
          if (next % selectedProtocol.cycleDurationSeconds === 0) {
            setCompletedCycles((c) => c + 1);
          }
          return next;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isActive, selectedProtocol]);

  if (!isOpen) return null;

  const currentPhaseData = getBreathPhaseAtTime(selectedProtocol, elapsedSeconds);
  const stressReductionPct = computeSessionStressReduction(completedCycles, selectedProtocol);

  const handleToggle = () => {
    setIsActive(!isActive);
    if (!isActive && onSpeak) {
      onSpeak(`Beginning ${selectedProtocol.name}. Relax your shoulders, follow the visual rhythm, and breathe gently.`);
    }
  };

  const handleReset = () => {
    setIsActive(false);
    setElapsedSeconds(0);
    setCompletedCycles(0);
  };

  // Determine visual scaling factor based on phase
  let circleScale = 'scale-100';
  if (currentPhaseData.phase.name === 'inhale') {
    circleScale = 'scale-125 transition-transform duration-[4000ms] ease-out';
  } else if (currentPhaseData.phase.name === 'hold_full') {
    circleScale = 'scale-125';
  } else if (currentPhaseData.phase.name === 'exhale') {
    circleScale = 'scale-75 transition-transform duration-[4000ms] ease-in-out';
  } else {
    circleScale = 'scale-75';
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div className="relative flex flex-col w-full max-w-3xl max-h-[90vh] bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden text-center">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
              <Wind className="w-5 h-5" />
            </div>
            <div className="text-left">
              <h2 className="text-lg font-semibold text-white">Somatic Breathwork & Autonomic Reset</h2>
              <p className="text-xs text-zinc-400">Visual 3D avatar respiration pacing, bio-aura shifts & cortisol reduction</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-8 flex flex-col items-center justify-between flex-1 space-y-6">
          {/* Protocol Switcher */}
          <div className="grid grid-cols-3 gap-3 w-full max-w-xl">
            {BREATH_PROTOCOLS.map((proto) => (
              <button
                key={proto.id}
                onClick={() => {
                  setSelectedProtocol(proto);
                  handleReset();
                }}
                className={cn(
                  'p-3 rounded-2xl border text-xs font-semibold transition text-left flex flex-col justify-between',
                  selectedProtocol.id === proto.id
                    ? 'bg-cyan-500/10 border-cyan-500/50 text-white'
                    : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                )}
              >
                <span>{proto.name}</span>
                <span className="text-[10px] text-zinc-500 mt-1">{proto.cycleDurationSeconds}s cycle</span>
              </button>
            ))}
          </div>

          {/* Animated Respiration Circle */}
          <div className="relative w-64 h-64 flex items-center justify-center my-4">
            {/* Outer Aura Glow */}
            <div
              className={cn(
                'absolute inset-0 rounded-full blur-2xl opacity-40 transition-all duration-1000',
                isActive ? 'animate-pulse' : 'opacity-10'
              )}
              style={{ backgroundColor: selectedProtocol.auraColorHex }}
            />

            {/* Breathing Orb */}
            <div
              className={cn(
                'w-44 h-44 rounded-full flex flex-col items-center justify-center border-2 border-white/20 shadow-2xl backdrop-blur-md transition-all',
                circleScale
              )}
              style={{
                background: `radial-gradient(circle, ${selectedProtocol.auraColorHex}40 0%, #09090b 80%)`,
              }}
            >
              <Wind className="w-8 h-8 text-white/90 mb-1" />
              <span className="text-xs font-bold uppercase tracking-widest text-white">
                {currentPhaseData.phase.name.replace('_', ' ')}
              </span>
              <span className="text-[11px] font-mono text-zinc-300 mt-0.5">
                {currentPhaseData.phase.durationSeconds}s
              </span>
            </div>
          </div>

          {/* Instruction & Telemetry */}
          <div className="space-y-2 max-w-md">
            <h3 className="text-base font-medium text-white transition-all">
              {currentPhaseData.phase.instruction}
            </h3>
            <div className="flex items-center justify-center gap-6 text-xs text-zinc-400 pt-2">
              <span className="flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-rose-400" /> Completed: {completedCycles} cycles
              </span>
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-cyan-400" /> Stress Reduced: ~{stressReductionPct}%
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-4 pt-2">
            <button
              onClick={handleToggle}
              className="px-8 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-sm rounded-2xl transition flex items-center gap-2 shadow-lg shadow-cyan-900/30"
            >
              {isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isActive ? 'Pause Session' : 'Begin Breathing Session'}
            </button>
            <button
              onClick={handleReset}
              className="p-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white rounded-2xl border border-zinc-800 transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
