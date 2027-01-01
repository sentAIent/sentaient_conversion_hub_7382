'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Focus, RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  PERSPECTIVE_DEFINITIONS,
  PERSPECTIVE_PRESETS,
  getPerspectiveMeta,
  type AnalyticalPerspectiveId,
  type AnalyticalPerspectivesConfig,
} from '@/lib/quant/analyticalPerspectivesEngine';

export interface AnalyticalPerspectivesMenuProps {
  config: AnalyticalPerspectivesConfig;
  activeIds: AnalyticalPerspectiveId[];
  disabledIds: AnalyticalPerspectiveId[];
  soloId: AnalyticalPerspectiveId | null;
  summaryLabel: string;
  onToggle: (id: AnalyticalPerspectiveId) => void;
  onSolo: (id: AnalyticalPerspectiveId) => void;
  onApplyPreset: (presetConfig: AnalyticalPerspectivesConfig) => void;
  onResetAll: () => void;
  showActivePills?: boolean;
  compact?: boolean;
}

export function AnalyticalPerspectivesMenu({
  config,
  activeIds,
  disabledIds,
  soloId,
  summaryLabel,
  onToggle,
  onSolo,
  onApplyPreset,
  onResetAll,
  showActivePills = false,
  compact = false,
}: AnalyticalPerspectivesMenuProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (ev: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const isCustom = disabledIds.length > 0;

  return (
    <div ref={wrapRef} className="relative inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        data-testid="analytical-perspectives-menu-btn"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 rounded-lg border font-bold transition-all ${
          compact ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-xs'
        } ${
          soloId
            ? 'border-purple-400/70 bg-purple-500/20 text-purple-100 hover:bg-purple-500/30'
            : isCustom
              ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/30'
              : 'border-slate-700 bg-slate-900/90 text-slate-200 hover:border-cyan-400/60 hover:text-white'
        }`}
      >
        <SlidersHorizontal className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        <span>Lenses: {summaryLabel}</span>
      </button>

      {showActivePills && isCustom && (
        <div className="flex flex-wrap items-center gap-1">
          {soloId ? (
            <span className="px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/50 text-[10px] font-mono font-bold text-purple-200">
              SOLO · {getPerspectiveMeta(soloId).shortLabel}
            </span>
          ) : (
            disabledIds.map((id) => (
              <span
                key={id}
                className="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-400 line-through"
              >
                {getPerspectiveMeta(id).shortLabel}
              </span>
            ))
          )}
        </div>
      )}

      {open && (
        <div
          data-testid="analytical-perspectives-popover"
          role="menu"
          className="absolute right-0 sm:left-0 top-full mt-2 z-[90] w-[340px] sm:w-[410px] rounded-2xl border border-cyan-500/35 bg-[#090f1d] shadow-2xl p-3.5 space-y-3"
        >
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-white/10">
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-cyan-300">
                Analytical Perspectives Menu
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Toggle individual lenses ON/OFF or hit <span className="text-purple-300 font-semibold">Solo</span> to focus strictly on one perspective.
              </p>
            </div>
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-700 bg-slate-900 text-[10px] font-mono font-bold text-slate-300 hover:text-white hover:border-cyan-400/50"
            >
              <RotateCcw className="w-3 h-3" />
              All On
            </button>
          </div>

          {/* Quick Focus Presets */}
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
              Quick Focus Presets
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PERSPECTIVE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`perspective-preset-${preset.id}`}
                  onClick={() => onApplyPreset(preset.config)}
                  title={preset.description}
                  className="px-2 py-1 rounded-lg border border-slate-700/80 bg-slate-900/90 text-[10px] font-bold text-slate-200 hover:border-cyan-400/60 hover:bg-cyan-500/15 hover:text-cyan-100 transition"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* 7 Individual Perspective Controls */}
          <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-0.5">
            {PERSPECTIVE_DEFINITIONS.map((def) => {
              const enabled = config[def.id];
              const isOnlyOne = soloId === def.id;
              return (
                <div
                  key={def.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 transition ${
                    isOnlyOne
                      ? 'border-purple-400/60 bg-purple-950/25'
                      : enabled
                        ? 'border-slate-700/80 bg-slate-900/80'
                        : 'border-slate-800/70 bg-slate-950/60 opacity-60'
                  }`}
                >
                  <button
                    type="button"
                    data-testid={`perspective-toggle-${def.id}`}
                    onClick={() => onToggle(def.id)}
                    className="flex items-start gap-2.5 text-left flex-1 min-w-0"
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                        enabled
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                          : 'bg-slate-900 border-slate-700 text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: def.accent }}
                        />
                        <span className="text-xs font-bold text-white truncate">
                          {def.label}
                        </span>
                      </span>
                      <span className="block text-[10px] text-slate-400 leading-snug mt-0.5">
                        {def.description}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid={`perspective-solo-${def.id}`}
                    onClick={() => onSolo(def.id)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-mono font-bold shrink-0 transition ${
                      isOnlyOne
                        ? 'bg-purple-500/30 border-purple-400 text-purple-100'
                        : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-purple-400/60 hover:text-purple-200'
                    }`}
                    title={`Focus exclusively on ${def.label}`}
                  >
                    <Focus className="w-3 h-3" />
                    Solo
                  </button>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-slate-400">
            <span>
              Active: <span className="text-emerald-300 font-bold">{activeIds.length}/7</span>
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-2.5 py-1 rounded bg-white/10 text-white font-bold hover:bg-white/20"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default AnalyticalPerspectivesMenu;
