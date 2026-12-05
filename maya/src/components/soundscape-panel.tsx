"use client";

import React, { useState } from "react";
import { 
  mindwaveEngine, 
  type BinauralPreset, 
  type NaturePreset 
} from "@/lib/mindwave-audio";
import { Volume2, VolumeX, Headphones, CloudRain, Waves, Wind, Activity, X } from "lucide-react";
import { cn } from "@/lib/utils";

type SoundscapePanelProps = {
  onClose?: () => void;
};

export const SoundscapePanel: React.FC<SoundscapePanelProps> = ({ onClose }) => {
  const [binauralPreset, setBinauralPreset] = useState<BinauralPreset>('off');
  const [naturePreset, setNaturePreset] = useState<NaturePreset>('off');
  const [volume, setVolume] = useState(0.4);
  const [isMuted, setIsMuted] = useState(false);

  const handleBinauralChange = (preset: BinauralPreset) => {
    setBinauralPreset(preset);
    mindwaveEngine.setBinauralBeat(preset);
  };

  const handleNatureChange = (preset: NaturePreset) => {
    setNaturePreset(preset);
    mindwaveEngine.setNatureSound(preset);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (!isMuted) {
      mindwaveEngine.setMasterVolume(val);
    }
  };

  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      mindwaveEngine.setMasterVolume(volume);
    } else {
      setIsMuted(true);
      mindwaveEngine.setMasterVolume(0);
    }
  };

  return (
    <div className="bg-slate-950/90 backdrop-blur-xl border border-cyan-400/30 rounded-2xl p-4 shadow-2xl w-80 text-white font-sans space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cyan-400/20 pb-2">
        <div className="flex items-center gap-2">
          <Headphones className="w-4 h-4 text-cyan-400 animate-pulse" />
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-300">
            Mindwave Soundscapes
          </span>
        </div>
        {onClose && (
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Binaural Beats Frequencies */}
      <div>
        <label className="text-[11px] font-mono text-cyan-300/80 mb-2 block uppercase tracking-wider flex items-center gap-1.5">
          <Activity className="w-3 h-3 text-purple-400" />
          Binaural Brainwave Frequencies
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { id: 'alpha', label: 'Alpha (10Hz)', desc: 'Focus & Calm' },
            { id: 'theta', label: 'Theta (6Hz)', desc: 'Meditation' },
            { id: 'delta', label: 'Delta (2Hz)', desc: 'Deep Sleep' },
            { id: 'gamma', label: 'Gamma (40Hz)', desc: 'Flow State' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => handleBinauralChange(binauralPreset === item.id ? 'off' : (item.id as BinauralPreset))}
              className={cn(
                "p-2 rounded-xl text-left border transition-all duration-300",
                binauralPreset === item.id
                  ? "bg-purple-500/20 border-purple-400 text-purple-200 shadow-lg shadow-purple-500/20"
                  : "bg-slate-900/60 border-cyan-400/20 text-slate-300 hover:bg-slate-800/80"
              )}
            >
              <div className="text-xs font-bold font-mono">{item.label}</div>
              <div className="text-[10px] text-cyan-300/60">{item.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Nature Soundscapes */}
      <div>
        <label className="text-[11px] font-mono text-cyan-300/80 mb-2 block uppercase tracking-wider flex items-center gap-1.5">
          <CloudRain className="w-3 h-3 text-cyan-400" />
          Procedural Nature Layers
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { id: 'rain', label: 'Rainfall', icon: CloudRain },
            { id: 'waves', label: 'Ocean Waves', icon: Waves },
            { id: 'wind', label: 'Forest Breeze', icon: Wind },
            { id: 'pink_noise', label: 'Pink Noise', icon: Headphones },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => handleNatureChange(naturePreset === item.id ? 'off' : (item.id as NaturePreset))}
                className={cn(
                  "p-2 rounded-xl text-left border transition-all duration-300 flex items-center gap-2",
                  naturePreset === item.id
                    ? "bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-lg shadow-cyan-500/20"
                    : "bg-slate-900/60 border-cyan-400/20 text-slate-300 hover:bg-slate-800/80"
                )}
              >
                <Icon className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                <span className="text-xs font-mono">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Master Volume Slider */}
      <div className="flex items-center gap-3 border-t border-cyan-400/20 pt-3">
        <button 
          onClick={toggleMute}
          className="text-cyan-300 hover:text-white transition-colors"
        >
          {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
        </button>
        <input
          type="range"
          min="0"
          max="1.0"
          step="0.05"
          value={isMuted ? 0 : volume}
          onChange={handleVolumeChange}
          className="w-full accent-cyan-400 bg-slate-800 h-1.5 rounded-lg appearance-none cursor-pointer"
        />
        <span className="text-xs font-mono text-cyan-300/80 w-8 text-right">
          {Math.round((isMuted ? 0 : volume) * 100)}%
        </span>
      </div>
    </div>
  );
};
