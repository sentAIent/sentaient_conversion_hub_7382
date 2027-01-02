import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Droplet, Palette, RotateCcw, X } from 'lucide-react';
import { PAGE_TINT_SWATCHES, RAINBOW_SWATCH_BG } from '../../services/userPreferences';
import { WIDGET_TINT_META } from '../../services/widgetTint';
import { useWidgetTint } from '../../hooks/useWidgetTint';

const TINT_BLEND_OPTIONS = [
  { id: 'ambient', label: 'Atmospheric' },
  { id: 'color', label: 'Color Grade' },
  { id: 'soft-light', label: 'Soft Glow' },
];

const SURFACE_OPTIONS = [
  { id: 'button', label: 'Button' },
  { id: 'window', label: 'Window' },
  { id: 'both', label: 'Both' },
];

const MODE_OPTIONS = [
  { id: 'off', label: 'Off' },
  { id: 'match-page', label: 'Match Page' },
  { id: 'custom', label: 'Custom' },
];

export default function WidgetTintControls({
  widgetId,
  initialSurface = 'both',
  onPersistAccount = null,
}) {
  const { widgetTint, updateTint, resetTint, pageTint } = useWidgetTint(widgetId);
  const [surface, setSurface] = useState(initialSurface);
  const meta = WIDGET_TINT_META[widgetId] || { label: widgetId, defaultColor: '#60A9FF' };

  const activeConfig =
    surface === 'window'
      ? widgetTint.window
      : widgetTint.button;

  const isMixedMode = surface === 'both' && widgetTint.button.mode !== widgetTint.window.mode;

  const applyPatch = (patch) => {
    const nextAll = updateTint(surface, patch);
    onPersistAccount?.(nextAll);
  };

  const handleReset = () => {
    const nextAll = resetTint();
    onPersistAccount?.(nextAll);
  };

  const swatchPreview =
    activeConfig.mode === 'off'
      ? 'rgba(255,255,255,0.16)'
      : activeConfig.mode === 'match-page'
        ? pageTint?.rainbow
          ? RAINBOW_SWATCH_BG
          : pageTint?.color || '#60A9FF'
        : activeConfig.rainbow
          ? RAINBOW_SWATCH_BG
          : activeConfig.color;

  return (
    <div className="space-y-3 text-white" data-testid={`widget-tint-controls-${widgetId}`}>
      {/* Surface selector */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-300 font-medium">Apply To</span>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-slate-300">
            <span
              className="w-2.5 h-2.5 rounded-full border border-white/40"
              style={{ background: swatchPreview }}
            />
            {isMixedMode ? 'Mixed' : activeConfig.mode === 'match-page' ? 'Match Page' : activeConfig.mode === 'custom' ? (activeConfig.rainbow ? 'Rainbow' : activeConfig.color) : 'Off'}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {SURFACE_OPTIONS.map((opt) => {
            const active = surface === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`widget-tint-surface-${opt.id}`}
                onClick={() => setSurface(opt.id)}
                className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer truncate ${
                  active
                    ? 'bg-[#60A9FF]/20 border-[#60A9FF] text-white'
                    : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode selector */}
      <div className="space-y-1.5">
        <span className="text-[11px] text-slate-300 font-medium block">Tint Mode</span>
        <div className="grid grid-cols-3 gap-1.5">
          {MODE_OPTIONS.map((opt) => {
            const active = !isMixedMode && activeConfig.mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`widget-tint-mode-${opt.id}`}
                onClick={() => applyPatch({ mode: opt.id })}
                className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer truncate ${
                  active
                    ? 'bg-[#60A9FF]/20 border-[#60A9FF] text-white'
                    : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Color Picker + Swatches (clicking auto-switches to custom) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-slate-300">Color</span>
          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label={`Choose ${meta.label} ${surface} tint color`}
              value={activeConfig.color}
              onChange={(e) => applyPatch({ mode: 'custom', color: e.target.value, rainbow: false })}
              className="w-7 h-7 rounded-lg border border-white/20 bg-transparent cursor-pointer p-0"
            />
            <span className="text-[11px] font-mono text-[#B8D9FF]">
              {activeConfig.rainbow ? 'RAINBOW' : activeConfig.color}
            </span>
          </div>
        </div>
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          {PAGE_TINT_SWATCHES.map((hex) => {
            const active =
              activeConfig.mode === 'custom' &&
              !activeConfig.rainbow &&
              activeConfig.color.toUpperCase() === hex.toUpperCase();
            return (
              <button
                key={hex}
                type="button"
                data-testid={`widget-tint-swatch-${hex.slice(1).toLowerCase()}`}
                onClick={() => applyPatch({ mode: 'custom', color: hex, rainbow: false })}
                aria-label={`Select ${meta.label} ${surface} tint color ${hex}`}
                title={hex}
                style={{ backgroundColor: hex }}
                className={`w-5 h-5 rounded-full border transition-transform hover:scale-125 cursor-pointer ${
                  active ? 'ring-2 ring-white scale-110 border-white' : 'border-white/25'
                }`}
              />
            );
          })}
          <button
            type="button"
            data-testid="widget-tint-swatch-rainbow"
            onClick={() => applyPatch({ mode: 'custom', rainbow: true })}
            aria-label={`Select Rainbow tint for ${meta.label} ${surface}`}
            title="Rainbow Cycle"
            style={{ background: RAINBOW_SWATCH_BG }}
            className={`w-5 h-5 rounded-full border transition-transform hover:scale-125 cursor-pointer ${
              activeConfig.mode === 'custom' && activeConfig.rainbow
                ? 'ring-2 ring-white scale-110 border-white'
                : 'border-white/25'
            }`}
          />
        </div>
      </div>

      {/* Intensity & Blend (shown when custom) */}
      {activeConfig.mode === 'custom' && (
        <>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-300 font-medium">Intensity</span>
              <span className="px-1.5 py-0.5 rounded bg-[#60A9FF]/15 border border-[#60A9FF]/30 font-mono text-[#B8D9FF]">
                {Math.round(activeConfig.intensity * 100)}%
              </span>
            </div>
            <input
              type="range"
              aria-label={`${meta.label} ${surface} tint intensity`}
              min={0.05}
              max={1.0}
              step={0.01}
              value={activeConfig.intensity}
              onChange={(e) => applyPatch({ mode: 'custom', intensity: Number(e.target.value) })}
              className="w-full accent-[#60A9FF] cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] text-slate-300 font-medium block">Blend Style</span>
            <div className="grid grid-cols-3 gap-1.5">
              {TINT_BLEND_OPTIONS.map((opt) => {
                const active = activeConfig.blend === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`widget-tint-blend-${opt.id}`}
                    onClick={() => applyPatch({ mode: 'custom', blend: opt.id })}
                    className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer truncate ${
                      active
                        ? 'bg-[#60A9FF]/20 border-[#60A9FF] text-white'
                        : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {activeConfig.mode === 'match-page' && (
        <p className="text-[10px] text-slate-400 leading-snug">
          Follows your global Page Color Tint color, intensity, and blend style automatically.
        </p>
      )}

      {/* Footer reset */}
      <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid={`widget-tint-reset-${widgetId}`}
          onClick={handleReset}
          className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[10px] text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3 h-3" /> Reset {meta.label} Tint
        </button>
        <span className="text-[10px] text-slate-400 font-mono">
          Btn: {widgetTint.button.mode} • Win: {widgetTint.window.mode}
        </span>
      </div>
    </div>
  );
}

export function WidgetTintHeaderControl({
  widgetId,
  icon = 'palette',
  className = '',
}) {
  const { widgetTint, effectiveButtonTint, effectiveWindowTint } = useWidgetTint(widgetId);
  const [open, setOpen] = useState(false);
  const [popoverPos, setPopoverPos] = useState({ top: 64, right: 20 });
  const btnRef = useRef(null);
  const popRef = useRef(null);
  const meta = WIDGET_TINT_META[widgetId] || { label: widgetId, defaultColor: '#60A9FF' };

  const anyCustom = widgetTint.button.mode !== 'off' || widgetTint.window.mode !== 'off';
  const dotColor = effectiveWindowTint.active
    ? effectiveWindowTint.rainbow
      ? RAINBOW_SWATCH_BG
      : effectiveWindowTint.color
    : effectiveButtonTint.active
      ? effectiveButtonTint.rainbow
        ? RAINBOW_SWATCH_BG
        : effectiveButtonTint.color
      : anyCustom
        ? widgetTint.window.mode !== 'off'
          ? widgetTint.window.color
          : widgetTint.button.color
        : null;

  useEffect(() => {
    if (!open) return undefined;
    const syncPos = () => {
      const rect = btnRef.current?.getBoundingClientRect();
      if (!rect) return;
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      const top = Math.min(Math.max(12, rect.bottom + 8), Math.max(12, vh - 390));
      const right = Math.max(12, Math.min(vw - 292, vw - rect.right));
      setPopoverPos({ top, right });
    };
    syncPos();
    const onPointerDown = (e) => {
      if (btnRef.current?.contains(e.target) || popRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('resize', syncPos);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('resize', syncPos);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const IconCmp = icon === 'droplet' ? Droplet : Palette;

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        data-testid={`${widgetId}-tint-trigger`}
        aria-expanded={open}
        aria-label={`${meta.label} Tint Options`}
        title={`${meta.label} Button & Window Tint`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className={`relative p-1.5 rounded-lg border transition-colors cursor-pointer ${
          open || anyCustom
            ? 'bg-sky-500/20 border-sky-400/55 text-white'
            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
        } ${className}`}
      >
        <IconCmp className="w-3.5 h-3.5" />
        {dotColor && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full border border-[#040914]"
            style={{ background: dotColor }}
          />
        )}
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popRef}
            role="dialog"
            aria-label={`${meta.label} Tint Settings`}
            data-testid={`${widgetId}-tint-popover`}
            onClick={(e) => e.stopPropagation()}
            style={{ top: `${popoverPos.top}px`, right: `${popoverPos.right}px` }}
            className="fixed z-[9998] w-[min(17.5rem,calc(100vw-24px))] max-h-[calc(100dvh-24px)] overflow-y-auto rounded-2xl bg-[#070d1b]/97 backdrop-blur-xl border border-white/15 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.92),0_0_28px_rgba(96,169,255,0.22)] p-3.5 text-white space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
              <div className="flex items-center gap-2 min-w-0">
                <IconCmp className="w-3.5 h-3.5 text-[#60A9FF] shrink-0" />
                <span className="text-xs font-bold tracking-wide text-white truncate">
                  {meta.label} Tint
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={`Close ${meta.label} Tint Settings`}
                className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <WidgetTintControls widgetId={widgetId} initialSurface="both" />
          </div>,
          document.body
        )}
    </>
  );
}
