"use client";

import React, { useEffect } from "react";
import { Check, ChevronLeft, ChevronRight, Sparkles, Volume2, X } from "lucide-react";
import type { AvatarPresetOption } from "@/lib/avatar-presets";
import { cn } from "@/lib/utils";

interface AvatarPreviewLightboxProps {
  presets: AvatarPresetOption[];
  previewId: string | null;
  activeId?: string;
  onChangePreviewId: (id: string | null) => void;
  onSelectAvatar: (preset: AvatarPresetOption) => void;
}

export function AvatarPreviewLightbox({
  presets,
  previewId,
  activeId,
  onChangePreviewId,
  onSelectAvatar,
}: AvatarPreviewLightboxProps) {
  const index = previewId ? presets.findIndex((p) => p.id === previewId) : -1;
  const preset = index >= 0 ? presets[index] : null;

  useEffect(() => {
    if (!preset) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onChangePreviewId(null);
      } else if (e.key === "ArrowLeft" && presets.length > 1) {
        e.preventDefault();
        const prevIdx = (index - 1 + presets.length) % presets.length;
        onChangePreviewId(presets[prevIdx].id);
      } else if (e.key === "ArrowRight" && presets.length > 1) {
        e.preventDefault();
        const nextIdx = (index + 1) % presets.length;
        onChangePreviewId(presets[nextIdx].id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [preset, index, presets, onChangePreviewId]);

  if (!preset) return null;

  const isSelected =
    activeId === preset.id ||
    (activeId === "/avatars/companion.vrm" && preset.id === "/avatars/avatar-sample-a.vrm");

  const goPrev = () => {
    if (presets.length <= 1) return;
    const prevIdx = (index - 1 + presets.length) % presets.length;
    onChangePreviewId(presets[prevIdx].id);
  };

  const goNext = () => {
    if (presets.length <= 1) return;
    const nextIdx = (index + 1) % presets.length;
    onChangePreviewId(presets[nextIdx].id);
  };

  return (
    <div
      data-testid="avatar-preview-lightbox"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4"
      onClick={() => onChangePreviewId(null)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Preview ${preset.name}`}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-2xl border border-cyan-400/35 bg-[#070f24] shadow-2xl shadow-cyan-500/20 overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border bg-cyan-500/15 text-cyan-200 border-cyan-400/35">
              {preset.badge}
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              {index + 1} / {presets.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onChangePreviewId(null)}
            aria-label="Close avatar preview"
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Enlarged Portrait */}
        <div className="relative bg-gradient-to-b from-slate-900 via-[#0d1736] to-[#050814] flex items-center justify-center h-72 sm:h-80 px-12">
          {presets.length > 1 && (
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous avatar"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-950/75 border border-white/20 text-white hover:border-cyan-300 hover:bg-cyan-500/25 flex items-center justify-center transition cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          <div
            className="w-56 h-56 sm:w-64 sm:h-64 rounded-2xl overflow-hidden border-2 border-cyan-400/45 shadow-2xl flex items-center justify-center bg-slate-900"
          >
            {preset.thumbnailUrl ? (
              <img
                src={preset.thumbnailUrl}
                alt={preset.name}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center"
                style={{ background: `linear-gradient(135deg, ${preset.swatchHex}, #0f172a)` }}
              >
                <Sparkles className="w-16 h-16 text-white/85" />
              </div>
            )}
          </div>

          {presets.length > 1 && (
            <button
              type="button"
              onClick={goNext}
              aria-label="Next avatar"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-950/75 border border-white/20 text-white hover:border-cyan-300 hover:bg-cyan-500/25 flex items-center justify-center transition cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Details & CTA */}
        <div className="p-4 space-y-3">
          <div>
            <h3 className="text-base font-bold text-white leading-snug">{preset.name}</h3>
            <p className="text-xs text-cyan-200/85 mt-0.5">
              {preset.enterpriseDomain ? `${preset.enterpriseDomain} • ${preset.subtitle}` : preset.subtitle}
            </p>
            <p className="text-[11px] text-slate-400 leading-relaxed mt-1.5">{preset.description}</p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 font-mono">
              <Volume2 className="w-3.5 h-3.5 text-cyan-300" />
              Voice: <strong className="text-white">{preset.defaultVoice}</strong>
              <span className="text-slate-500">({preset.gender})</span>
            </span>

            <button
              type="button"
              data-testid="avatar-lightbox-select-btn"
              onClick={() => {
                onSelectAvatar(preset);
                onChangePreviewId(null);
              }}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer shadow-lg",
                isSelected
                  ? "bg-emerald-500/25 text-emerald-200 border border-emerald-400/50"
                  : "bg-cyan-400 hover:bg-cyan-300 text-slate-950"
              )}
            >
              {isSelected ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Currently Active
                </>
              ) : (
                <>Use This Avatar</>
              )}
            </button>
          </div>

          <div className="text-[10px] text-center text-slate-500 font-mono">
            Use ← / → arrows to browse without loading 3D models • Esc to close
          </div>
        </div>
      </div>
    </div>
  );
}
