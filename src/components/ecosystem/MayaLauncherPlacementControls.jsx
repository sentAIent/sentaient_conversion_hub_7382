import React from 'react';
import { RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  DEFAULT_LAUNCHER_CONFIG,
  LAUNCHER_POSITIONS,
  normalizeLauncherConfig,
} from '../../services/mayaLauncherConfig';

const GRID_SLOTS = [
  ['top-left', 'top-center', 'top-right'],
  ['middle-left', null, 'middle-right'],
  ['bottom-left', 'bottom-center', 'bottom-right'],
];

const SHORT_LABELS = Object.fromEntries(LAUNCHER_POSITIONS.map((p) => [p.id, p.shortLabel]));

/**
 * Reusable Advanced Ask Maya Button Placement & Minimize-to-Lotus Control Panel
 * Used by AdminAnalyticsDashboard for both sentAIent 14-app ecosystem and external client embeds.
 */
export default function MayaLauncherPlacementControls({
  value,
  onChange,
  onReset,
  accent = 'cyan',
  compact = false,
}) {
  const cfg = normalizeLauncherConfig(value, DEFAULT_LAUNCHER_CONFIG);
  const activeCls =
    accent === 'emerald'
      ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
      : 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold';
  const ringCls = accent === 'emerald' ? 'accent-emerald-400' : 'accent-cyan-400';

  const patch = (partial) => {
    onChange?.({ ...cfg, ...partial });
  };

  return (
    <div
      data-testid="maya-placement-controls"
      className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 space-y-3 text-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
          Button Placement &amp; Lotus Minimize
        </span>
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="text-[10px] text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
        {/* 8-Point Interactive Placement Grid */}
        <div className="sm:col-span-5">
          <div className="text-[10px] text-slate-400 mb-1.5">Viewport Anchor (8 points)</div>
          <div className="grid grid-cols-3 gap-1 p-1.5 rounded-lg border border-slate-800 bg-slate-900/90">
            {GRID_SLOTS.flat().map((slot, idx) =>
              slot ? (
                <button
                  key={slot}
                  type="button"
                  data-testid={`placement-pos-${slot}`}
                  onClick={() => patch({ position: slot })}
                  title={slot}
                  className={`py-1.5 rounded text-[10px] font-mono border transition cursor-pointer ${
                    cfg.position === slot
                      ? activeCls
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:border-slate-600'
                  }`}
                >
                  {SHORT_LABELS[slot]}
                </button>
              ) : (
                <div
                  key={`empty-${idx}`}
                  className="flex items-center justify-center rounded border border-dashed border-slate-800/70 text-[9px] text-slate-600 font-mono"
                >
                  PAGE
                </div>
              )
            )}
          </div>
        </div>

        {/* Core Minimize & Sizing Controls */}
        <div className="sm:col-span-7 grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Default State</label>
            <select
              value={cfg.defaultState}
              onChange={(e) => patch({ defaultState: e.target.value })}
              className="w-full px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white text-[11px]"
            >
              <option value="expanded">Expanded Pill</option>
              <option value="minimized">Minimized Side Lotus</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Lotus Dock Edge</label>
            <select
              value={cfg.minimizedEdge}
              onChange={(e) => patch({ minimizedEdge: e.target.value })}
              className="w-full px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white text-[11px]"
            >
              <option value="auto">Auto (Nearest)</option>
              <option value="right">Right Edge</option>
              <option value="left">Left Edge</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Offset X ({cfg.offsetX}px)</label>
            <input
              type="range"
              min={0}
              max={160}
              value={cfg.offsetX}
              onChange={(e) => patch({ offsetX: Number(e.target.value) })}
              className={`w-full ${ringCls}`}
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Offset Y ({cfg.offsetY}px)</label>
            <input
              type="range"
              min={0}
              max={180}
              value={cfg.offsetY}
              onChange={(e) => patch({ offsetY: Number(e.target.value) })}
              className={`w-full ${ringCls}`}
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Button Size</label>
            <select
              value={cfg.size}
              onChange={(e) => patch({ size: e.target.value })}
              className="w-full px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white text-[11px]"
            >
              <option value="sm">Compact (SM)</option>
              <option value="md">Standard (MD)</option>
              <option value="lg">Large (LG)</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Auto-Minimize Idle</label>
            <select
              value={cfg.autoMinimizeSeconds}
              onChange={(e) => patch({ autoMinimizeSeconds: Number(e.target.value) })}
              className="w-full px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white text-[11px]"
            >
              <option value={0}>Off</option>
              <option value={10}>After 10s</option>
              <option value={20}>After 20s</option>
              <option value={30}>After 30s</option>
              <option value={60}>After 60s</option>
            </select>
          </div>
        </div>
      </div>

      {/* Toggles */}
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-slate-300">
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.allowMinimize}
            onChange={(e) => patch({ allowMinimize: e.target.checked })}
            className={ringCls}
          />
          <span>Allow Minimize to Lotus</span>
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.draggable}
            onChange={(e) => patch({ draggable: e.target.checked })}
            className={ringCls}
          />
          <span>Draggable Edge-Snap</span>
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showSubtitle}
            onChange={(e) => patch({ showSubtitle: e.target.checked })}
            className={ringCls}
          />
          <span>Show Subtitle</span>
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.hideOnMobile}
            onChange={(e) => patch({ hideOnMobile: e.target.checked })}
            className={ringCls}
          />
          <span>Hide on Mobile</span>
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.persistUserState}
            onChange={(e) => patch({ persistUserState: e.target.checked })}
            className={ringCls}
          />
          <span>Remember Choice</span>
        </label>
      </div>

      {!compact && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-800/80">
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Custom Label</label>
            <input
              type="text"
              value={cfg.label}
              onChange={(e) => patch({ label: e.target.value })}
              placeholder="Ask Maya"
              className="w-full px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white text-[11px]"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Mobile Position Override</label>
            <select
              value={cfg.mobilePosition}
              onChange={(e) => patch({ mobilePosition: e.target.value })}
              className="w-full px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white text-[11px]"
            >
              <option value="inherit">Same as Desktop</option>
              {LAUNCHER_POSITIONS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Hide on Routes (comma-separated)</label>
            <input
              type="text"
              value={Array.isArray(cfg.hideOnRoutes) ? cfg.hideOnRoutes.join(', ') : ''}
              onChange={(e) =>
                patch({
                  hideOnRoutes: e.target.value
                    .split(/[\n,]+/)
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              placeholder="/checkout, /auth/*"
              className="w-full px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white text-[11px] font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Inline Anchor Selector (optional)</label>
            <input
              type="text"
              value={cfg.anchorSelector}
              onChange={(e) => patch({ anchorSelector: e.target.value })}
              placeholder="#maya-slot"
              className="w-full px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white text-[11px] font-mono"
            />
          </div>
        </div>
      )}

      {/* Mini Side-Lotus Status Hint */}
      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
        <span>
          Dock preview:{' '}
          <strong className="text-slate-200 font-mono">
            {cfg.position}
          </strong>{' '}
          ({cfg.offsetX}px, {cfg.offsetY}px)
        </span>
        <span className="inline-flex items-center gap-1 text-purple-300 font-mono">
          {cfg.minimizedEdge === 'left' ? <ChevronLeft className="w-3 h-3" /> : null}
          Lotus edge: {cfg.minimizedEdge}
          {cfg.minimizedEdge !== 'left' ? <ChevronRight className="w-3 h-3" /> : null}
        </span>
      </div>
    </div>
  );
}
