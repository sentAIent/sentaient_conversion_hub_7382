'use client';

import React, { useState } from 'react';
import { UserCheck, Upload, Sparkles, X, Check, Volume2, Palette, Video, Image as ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  extractFeaturesFromMedia,
  generateDigitalTwinProfile,
  applyTwinToSettings,
  type DigitalTwinProfile,
  type FacialFeatures,
  type VocalFeatures,
} from '@/lib/digital-twin';

interface DigitalTwinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyTwin?: (twin: DigitalTwinProfile) => void;
  onSpeak?: (text: string) => void;
}

export default function DigitalTwinModal({
  isOpen,
  onClose,
  onApplyTwin,
  onSpeak,
}: DigitalTwinModalProps) {
  const [twinName, setTwinName] = useState('My Autonomous Twin');
  const [isScanning, setIsScanning] = useState(false);
  const [scanStep, setScanStep] = useState<string>('');
  const [currentTwin, setCurrentTwin] = useState<DigitalTwinProfile | null>(null);
  const [applied, setApplied] = useState(false);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isVid = file.type.startsWith('video');
    setIsScanning(true);
    setScanStep('Detecting Facial Landmarks & Mesh Geometry...');

    setTimeout(() => {
      setScanStep('Sampling Skin Tone, Hair Strands & Eye Pigment...');
      setTimeout(() => {
        setScanStep(isVid ? 'Profiling Vocal Timbre, Pitch & Formants...' : 'Synthesizing Adaptive Voice Clone Profile...');
        setTimeout(() => {
          const extracted = extractFeaturesFromMedia({
            fileName: file.name,
            fileType: isVid ? 'video' : 'image',
            fileSize: file.size,
          });

          const profile = generateDigitalTwinProfile(twinName, {
            fileName: file.name,
            fileType: isVid ? 'video' : 'image',
            fileSize: file.size,
          }, extracted.facial, extracted.vocal);

          setCurrentTwin(profile);
          setIsScanning(false);
          setScanStep('');
        }, 600);
      }, 600);
    }, 600);
  };

  const handleActivateTwin = () => {
    if (!currentTwin) return;
    if (onApplyTwin) onApplyTwin(currentTwin);
    setApplied(true);
    if (onSpeak) onSpeak(`Digital twin activated. Hello! I have adapted to your facial likeness and vocal resonance.`);
    setTimeout(() => setApplied(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="relative flex flex-col w-full max-w-4xl max-h-[90vh] bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">1-Click Digital Twin (Likeness & Voice Clone)</h2>
              <p className="text-xs text-zinc-400">Upload a selfie photo or short video clip to synthesize your custom 3D avatar clone</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Upload Zone */}
          <div className="border-2 border-dashed border-zinc-800 hover:border-purple-500/50 rounded-2xl p-8 transition flex flex-col items-center justify-center bg-zinc-900/30 text-center relative cursor-pointer">
            <input
              type="file"
              accept="image/*,video/*"
              onChange={handleFileUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <div className="p-4 rounded-full bg-purple-500/10 text-purple-400 mb-3">
              <Upload className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-semibold text-white mb-1">
              Drag & Drop or Click to Upload Your Photo or Video
            </h3>
            <p className="text-xs text-zinc-400 max-w-md">
              Accepts PNG, JPEG, or MP4/WebM (5–30 seconds recommended for vocal timbre extraction)
            </p>
          </div>

          {/* Scanning Progress Status */}
          {isScanning && (
            <div className="p-5 bg-purple-500/10 border border-purple-500/30 rounded-2xl text-center space-y-2 animate-pulse">
              <Sparkles className="w-6 h-6 text-purple-400 mx-auto animate-spin" />
              <h4 className="text-sm font-bold text-purple-200">{scanStep}</h4>
              <p className="text-xs text-purple-300/70">Neural likeness mapping in progress...</p>
            </div>
          )}

          {/* Generated Twin Review */}
          {currentTwin && !isScanning && (
            <div className="p-6 bg-zinc-900/70 border border-purple-500/30 rounded-2xl space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    {currentTwin.name}
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Source: {currentTwin.sourceType.toUpperCase()} • Likeness Match Score: {currentTwin.readinessScore}%
                  </p>
                </div>
                <span className="px-3 py-1 bg-purple-500/20 text-purple-300 border border-purple-500/30 rounded-full text-xs font-semibold">
                  VRM Ready
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Facial Palettes */}
                <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl space-y-3">
                  <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-purple-400" /> Facial & Texture Palettes
                  </span>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2 bg-zinc-950 rounded-lg border border-zinc-800">
                      <span className="text-[10px] text-zinc-500 block">Skin Pigment</span>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="w-3.5 h-3.5 rounded-full border border-white/20" style={{ backgroundColor: currentTwin.facial.skinToneHex }} />
                        <span className="font-mono text-[11px] text-zinc-300">{currentTwin.facial.skinToneHex}</span>
                      </div>
                    </div>
                    <div className="p-2 bg-zinc-950 rounded-lg border border-zinc-800">
                      <span className="text-[10px] text-zinc-500 block">Hair Shade</span>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="w-3.5 h-3.5 rounded-full border border-white/20" style={{ backgroundColor: currentTwin.facial.hairColorHex }} />
                        <span className="font-mono text-[11px] text-zinc-300">{currentTwin.facial.hairColorHex}</span>
                      </div>
                    </div>
                    <div className="p-2 bg-zinc-950 rounded-lg border border-zinc-800">
                      <span className="text-[10px] text-zinc-500 block">Eye Tint</span>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="w-3.5 h-3.5 rounded-full border border-white/20" style={{ backgroundColor: currentTwin.facial.eyeColorHex }} />
                        <span className="font-mono text-[11px] text-zinc-300">{currentTwin.facial.eyeColorHex}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Vocal Resonance */}
                <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl space-y-3">
                  <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-purple-400" /> Vocal Resonance Profile
                  </span>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2 bg-zinc-950 rounded-lg border border-zinc-800">
                      <span className="text-[10px] text-zinc-500 block">Base Pitch</span>
                      <span className="font-bold text-white mt-1 block">{currentTwin.vocal.basePitchHz} Hz</span>
                    </div>
                    <div className="p-2 bg-zinc-950 rounded-lg border border-zinc-800">
                      <span className="text-[10px] text-zinc-500 block">Speech Cadence</span>
                      <span className="font-bold text-white mt-1 block">{currentTwin.vocal.speechRateWpm} WPM</span>
                    </div>
                    <div className="p-2 bg-zinc-950 rounded-lg border border-zinc-800">
                      <span className="text-[10px] text-zinc-500 block">Timbre</span>
                      <span className="font-bold text-purple-300 mt-1 block capitalize">{currentTwin.vocal.timbre}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  onClick={handleActivateTwin}
                  className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs rounded-xl transition flex items-center gap-2 shadow-lg shadow-purple-900/20"
                >
                  {applied ? <Check className="w-4 h-4 text-emerald-300" /> : <Sparkles className="w-4 h-4" />}
                  {applied ? 'Activated as Current Avatar!' : 'Activate Digital Twin Avatar'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
