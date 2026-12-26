import React from 'react';
import { RotateCcw } from 'lucide-react';

const POSITIONS = [
  { value: 'bottom-right', label: 'Bottom Right' },
  { value: 'bottom-left', label: 'Bottom Left' },
  { value: 'top-right', label: 'Top Right' },
  { value: 'top-left', label: 'Top Left' },
];

export default function MayaLauncherPlacementControls({
  value = {},
  accent = 'cyan',
  onChange,
  onReset,
}) {
  const current = {
    position: value?.position || 'bottom-right',
    bottomOffset: Number.isFinite(Number(value?.bottomOffset)) ? Number(value.bottomOffset) : 20,
    sideOffset: Number.isFinite(Number(value?.sideOffset)) ? Number(value.sideOffset) : 16,
    startMinimized: Boolean(value?.startMinimized),
  };

  const borderClass =
    accent === 'emerald'
      ? 'border-emerald-500/35 focus:border-emerald-400'
      : 'border-cyan-500/35 focus:border-cyan-400';

  const emit = (patch) => {
    if (typeof onChange === 'function') {
      onChange({ ...current, ...patch });
    }
  };

  return (
    <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-3 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono uppercase text-[10px] font-bold text-slate-300">
          Launcher Placement
        </span>
        {typeof onReset === 'function' && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <label className="space-y-1">
          <span className="text-[10px] text-slate-400 font-mono uppercase block">Corner</span>
          <select
            value={current.position}
            onChange={(e) => emit({ position: e.target.value })}
            className={`w-full px-2 py-1.5 rounded-lg bg-slate-900 border ${borderClass} text-white text-xs`}
          >
            {POSITIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-[10px] text-slate-400 font-mono uppercase block">Bottom Offset (px)</span>
          <input
            type="number"
            min={0}
            max={240}
            value={current.bottomOffset}
            onChange={(e) => emit({ bottomOffset: Math.max(0, Math.min(240, Number(e.target.value) || 0)) })}
            className={`w-full px-2 py-1.5 rounded-lg bg-slate-900 border ${borderClass} text-white text-xs`}
          />
        </label>

        <label className="space-y-1">
          <span className="text-[10px] text-slate-400 font-mono uppercase block">Side Offset (px)</span>
          <input
            type="number"
            min={0}
            max={160}
            value={current.sideOffset}
            onChange={(e) => emit({ sideOffset: Math.max(0, Math.min(160, Number(e.target.value) || 0)) })}
            className={`w-full px-2 py-1.5 rounded-lg bg-slate-900 border ${borderClass} text-white text-xs`}
          />
        </label>
      </div>

      <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
        <input
          type="checkbox"
          checked={current.startMinimized}
          onChange={(e) => emit({ startMinimized: e.target.checked })}
          className="rounded border-slate-600 bg-slate-900"
        />
        <span className="text-[11px]">Start minimized to icon badge</span>
      </label>
    </div>
  );
}
