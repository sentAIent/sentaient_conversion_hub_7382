"use client";

import React, { useState, useEffect } from 'react';
import { Play, Pause, Square, Volume2, VolumeX, Briefcase, Coffee } from 'lucide-react';
import { cn } from "@/lib/utils";

type FocusTimerProps = {
  onSessionComplete?: (type: 'focus' | 'break', durationMinutes: number) => void;
  onSendAccountability?: (message: string) => void;
};

export function FocusTimer({ onSessionComplete, onSendAccountability }: FocusTimerProps) {
  const FOCUS_TIME = 25 * 60; // 25 mins
  const BREAK_TIME = 5 * 60; // 5 mins

  const [mode, setMode] = useState<'focus' | 'break'>('focus');
  const [timeLeft, setTimeLeft] = useState(FOCUS_TIME);
  const [isActive, setIsActive] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Timer logic
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (isActive && timeLeft === 0) {
      // Session Complete
      setIsActive(false);
      
      if (onSessionComplete) {
        onSessionComplete(mode, mode === 'focus' ? 25 : 5);
      }
      
      if (mode === 'focus') {
        if (onSendAccountability) {
          onSendAccountability("[Accountability Check-In] I just completed a 25-minute focus session! Time for a short break.");
        }
        setMode('break');
        setTimeLeft(BREAK_TIME);
      } else {
        if (onSendAccountability) {
          onSendAccountability("[Accountability Check-In] I just finished my 5-minute break. Ready to focus again!");
        }
        setMode('focus');
        setTimeLeft(FOCUS_TIME);
      }
    }

    return () => clearInterval(interval);
  }, [isActive, timeLeft, mode, onSessionComplete, onSendAccountability]);

  // Audio simulation (Mindwave binaural beats)
  useEffect(() => {
    let audioCtx: AudioContext | null = null;
    let oscillators: OscillatorNode[] = [];
    
    if (isActive && soundEnabled && mode === 'focus') {
      try {
        audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        
        // Base frequency 432 Hz, binaural beat 14Hz (Beta waves for focus)
        const leftOsc = audioCtx.createOscillator();
        const rightOsc = audioCtx.createOscillator();
        const merger = audioCtx.createChannelMerger(2);
        
        leftOsc.frequency.value = 432;
        rightOsc.frequency.value = 446; // 14 Hz difference
        
        leftOsc.connect(merger, 0, 0); // Connect to left channel
        rightOsc.connect(merger, 0, 1); // Connect to right channel
        
        const gainNode = audioCtx.createGain();
        gainNode.gain.value = 0.05; // Very soft background volume
        
        merger.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        leftOsc.start();
        rightOsc.start();
        oscillators.push(leftOsc, rightOsc);
      } catch (e) {
        console.warn("AudioContext not supported or blocked");
      }
    }
    
    return () => {
      oscillators.forEach(osc => osc.stop());
      if (audioCtx) audioCtx.close();
    };
  }, [isActive, soundEnabled, mode]);

  const toggleTimer = () => setIsActive(!isActive);

  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(mode === 'focus' ? FOCUS_TIME : BREAK_TIME);
  };

  const switchMode = (newMode: 'focus' | 'break') => {
    setMode(newMode);
    setIsActive(false);
    setTimeLeft(newMode === 'focus' ? FOCUS_TIME : BREAK_TIME);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progress = mode === 'focus' 
    ? ((FOCUS_TIME - timeLeft) / FOCUS_TIME) * 100 
    : ((BREAK_TIME - timeLeft) / BREAK_TIME) * 100;

  return (
    <div className="w-full max-w-sm mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col items-center">
      <div className="flex w-full justify-between items-center mb-6">
        <div className="flex bg-slate-800 rounded-lg p-1">
          <button
            onClick={() => switchMode('focus')}
            className={cn(
              "px-3 py-1 text-xs font-semibold rounded-md transition-all flex items-center gap-1",
              mode === 'focus' ? "bg-cyan-500 text-slate-950 shadow-md" : "text-slate-400 hover:text-slate-200"
            )}
          >
            <Briefcase className="w-3 h-3" /> Focus
          </button>
          <button
            onClick={() => switchMode('break')}
            className={cn(
              "px-3 py-1 text-xs font-semibold rounded-md transition-all flex items-center gap-1",
              mode === 'break' ? "bg-emerald-500 text-slate-950 shadow-md" : "text-slate-400 hover:text-slate-200"
            )}
          >
            <Coffee className="w-3 h-3" /> Break
          </button>
        </div>
        
        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="text-slate-400 hover:text-cyan-400 transition-colors"
          title="Toggle Mindwave Binaural Beats"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      </div>

      <div className="relative flex items-center justify-center w-48 h-48 mb-8">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle
            className="text-slate-800 stroke-current"
            strokeWidth="4"
            cx="50"
            cy="50"
            r="48"
            fill="transparent"
          ></circle>
          <circle
            className={cn(
              "stroke-current transition-all duration-1000 ease-linear",
              mode === 'focus' ? "text-cyan-500" : "text-emerald-500"
            )}
            strokeWidth="4"
            strokeLinecap="round"
            cx="50"
            cy="50"
            r="48"
            fill="transparent"
            strokeDasharray="301.59"
            strokeDashoffset={301.59 - (301.59 * progress) / 100}
          ></circle>
        </svg>
        <div className="absolute text-5xl font-mono font-bold text-slate-100 tracking-tighter">
          {formatTime(timeLeft)}
        </div>
      </div>

      <div className="flex gap-4">
        <button
          onClick={toggleTimer}
          className={cn(
            "w-14 h-14 rounded-full flex items-center justify-center transition-all shadow-lg hover:scale-105 active:scale-95",
            isActive 
              ? "bg-slate-800 text-rose-400 hover:bg-slate-700 hover:text-rose-300"
              : "bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-cyan-500/20"
          )}
        >
          {isActive ? <Pause className="w-6 h-6 ml-0" /> : <Play className="w-6 h-6 ml-1" />}
        </button>
        <button
          onClick={resetTimer}
          className="w-14 h-14 rounded-full flex items-center justify-center bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-all active:scale-95"
        >
          <Square className="w-5 h-5" />
        </button>
      </div>
      
      <p className="mt-6 text-xs text-slate-500 font-mono text-center px-4">
        {mode === 'focus' 
          ? "Beta waves (14Hz) active to enhance concentration."
          : "Relax. Prepare for your next session."}
      </p>
    </div>
  );
}
