"use client";

import React, { useEffect, useRef, useState } from "react";
import { getAvatarPresetById } from "@/lib/avatar-presets";
import {
  createLiveAvatarSession,
  loadLiveAvatarConfig,
  type LiveAvatarSessionResponse,
} from "@/lib/photorealistic-avatar-engine";
import { cn } from "@/lib/utils";
import { Sparkles, Video, Box, Loader2, ShieldCheck } from "lucide-react";

export interface PhotorealisticAvatarStageProps {
  mayaUrl: string;
  isSpeaking: boolean;
  audioAnalyser?: AnalyserNode | null;
  onSwitchTo3D?: () => void;
  onOpenSettings?: () => void;
}

export default function PhotorealisticAvatarStage({
  mayaUrl,
  isSpeaking,
  audioAnalyser,
  onSwitchTo3D,
  onOpenSettings,
}: PhotorealisticAvatarStageProps) {
  const preset = getAvatarPresetById(mayaUrl);
  const [session, setSession] = useState<LiveAvatarSessionResponse | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [energy, setEnergy] = useState(0);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);
  const fftRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  useEffect(() => {
    const cfg = loadLiveAvatarConfig();
    let mounted = true;
    setConnecting(true);
    createLiveAvatarSession({
      provider: cfg.provider,
      avatarId: preset?.id || mayaUrl,
      faceId: cfg.faceId,
      voiceId: preset?.defaultVoice,
      byokApiKey: cfg.byokApiKey,
    })
      .then((res) => {
        if (mounted) setSession(res);
      })
      .finally(() => {
        if (mounted) setConnecting(false);
      });
    return () => {
      mounted = false;
    };
  }, [mayaUrl, preset?.id, preset?.defaultVoice]);

  useEffect(() => {
    let active = true;
    const tick = () => {
      if (!active) return;
      if (isSpeaking && audioAnalyser) {
        if (!fftRef.current || fftRef.current.length !== audioAnalyser.frequencyBinCount) {
          fftRef.current = new Uint8Array(audioAnalyser.frequencyBinCount);
        }
        audioAnalyser.getByteFrequencyData(fftRef.current);
        let sum = 0;
        const limit = Math.max(8, Math.floor(fftRef.current.length * 0.5));
        for (let i = 1; i < limit; i++) sum += fftRef.current[i];
        const avg = sum / Math.max(1, limit - 1);
        setEnergy(Math.min(1, avg / 58));
      } else if (isSpeaking) {
        const t = performance.now() / 1000;
        setEnergy(0.28 + Math.abs(Math.sin(t * 7.5)) * 0.36);
      } else {
        setEnergy(0);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      active = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isSpeaking, audioAnalyser]);

  if (session?.mode === "live_stream" && session.sessionUrl) {
    return (
      <div className="relative w-full h-full flex-1 bg-slate-950 flex flex-col items-center justify-center overflow-hidden">
        <iframe
          src={session.sessionUrl}
          title={preset?.name || "Enterprise Live Avatar"}
          allow="camera; microphone; autoplay; encrypted-media"
          className="w-full h-full border-none"
        />
        {onSwitchTo3D && (
          <button
            type="button"
            onClick={onSwitchTo3D}
            className="absolute top-4 left-4 z-20 px-3 py-1.5 rounded-full bg-slate-900/85 border border-cyan-400/40 text-xs font-bold text-cyan-300 flex items-center gap-1.5 hover:bg-slate-800 cursor-pointer"
          >
            <Box className="w-3.5 h-3.5" /> Interactive 3D
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 14;
        const y = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 10;
        setPointerOffset({ x, y });
      }}
      onMouseLeave={() => setPointerOffset({ x: 0, y: 0 })}
      className="relative w-full h-full flex-1 flex flex-col items-center justify-center bg-gradient-to-b from-slate-900 via-slate-950 to-black overflow-hidden p-6 select-none"
    >
      {/* Subtle architectural boardroom light halo */}
      <div
        className="absolute w-[420px] h-[420px] rounded-full blur-[95px] transition-all duration-300 pointer-events-none"
        style={{
          background: isSpeaking
            ? `radial-gradient(circle, rgba(251,191,36,${0.18 + energy * 0.2}) 0%, rgba(15,23,42,0) 70%)`
            : "radial-gradient(circle, rgba(148,163,184,0.12) 0%, rgba(15,23,42,0) 70%)",
        }}
      />

      {/* Top Mode Actions */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2 z-20">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/80 border border-amber-400/30 text-[11px] font-mono text-amber-200">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
          <span>
            {session?.provider && session.provider !== "studio_portrait"
              ? `${session.provider.toUpperCase()} • STUDIO PORTRAIT`
              : "ENTERPRISE STUDIO PORTRAIT"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="px-3 py-1.5 rounded-full bg-slate-900/85 hover:bg-slate-800 border border-amber-400/35 text-[11px] font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer"
            >
              <Video className="w-3.5 h-3.5" /> Configure Live Video
            </button>
          )}
          {onSwitchTo3D && (
            <button
              type="button"
              onClick={onSwitchTo3D}
              className="px-3 py-1.5 rounded-full bg-slate-900/85 hover:bg-slate-800 border border-cyan-400/40 text-[11px] font-bold text-cyan-300 flex items-center gap-1.5 cursor-pointer"
            >
              <Box className="w-3.5 h-3.5" /> Interactive 3D
            </button>
          )}
        </div>
      </div>

      {/* Executive Portrait Frame */}
      <div
        className="relative z-10 flex flex-col items-center gap-4 transition-transform duration-200 ease-out"
        style={{
          transform: `translate3d(${pointerOffset.x * 0.5}px, ${pointerOffset.y * 0.5}px, 0) scale(${
            isSpeaking ? 1 + energy * 0.035 : 1
          })`,
        }}
      >
        <div
          className={cn(
            "relative w-52 h-52 sm:w-64 sm:h-64 rounded-full p-1 transition-all duration-150",
            isSpeaking
              ? "bg-gradient-to-tr from-amber-400 via-cyan-300 to-amber-500 shadow-[0_0_45px_rgba(251,191,36,0.35)]"
              : "bg-gradient-to-tr from-amber-500/40 via-slate-600 to-cyan-500/40 shadow-2xl"
          )}
        >
          <div className="w-full h-full rounded-full overflow-hidden bg-slate-950 flex items-center justify-center relative">
            {preset?.thumbnailUrl ? (
              <img
                src={preset.thumbnailUrl}
                alt={preset.name}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-amber-300 gap-2 p-6 text-center">
                <Sparkles className="w-12 h-12" />
                <span className="text-xs font-mono uppercase tracking-wider">
                  {preset?.name || "Executive AI"}
                </span>
              </div>
            )}
            {connecting && (
              <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-amber-300" />
              </div>
            )}
          </div>
        </div>

        {/* Executive Nameplate & Acoustic Voice Visualizer */}
        <div className="text-center space-y-1.5 max-w-md">
          <div className="text-base sm:text-lg font-bold text-white tracking-tight">
            {preset?.name || "Maya Executive"}
          </div>
          <div className="text-xs text-amber-300/90 font-medium">
            {preset?.enterpriseDomain ? `${preset.enterpriseDomain} • ` : ""}
            {preset?.subtitle}
          </div>

          <div className="flex items-center justify-center gap-1 h-5 pt-1">
            {Array.from({ length: 12 }).map((_, i) => {
              const barH = isSpeaking
                ? 4 + Math.round(energy * (8 + ((i * 7) % 10)))
                : 3;
              return (
                <span
                  key={i}
                  className={cn(
                    "w-1 rounded-full transition-all duration-100",
                    isSpeaking ? "bg-amber-400" : "bg-slate-600"
                  )}
                  style={{ height: `${barH}px` }}
                />
              );
            })}
          </div>

          {session?.message && (
            <p className="text-[11px] text-slate-400 pt-1">{session.message}</p>
          )}
        </div>
      </div>
    </div>
  );
}
