import React, { useEffect, useState } from 'react';
import { Palette, RotateCcw, Check } from 'lucide-react';
import {
  MAYA_COLOR_THEMES,
  getContrastText,
  hexToRgba,
  normalizeHexColor,
} from '../../services/mayaEngine';

const CUSTOM_COLOR_FIELDS = [
  { key: 'primary', label: 'Primary Accent' },
  { key: 'accent', label: 'Highlight Glow' },
  { key: 'surface', label: 'Chat Surface' },
  { key: 'userBubble', label: 'User Bubble' },
];

function HexCodeField({ label, value, isLight = false, onCommit }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => {
    setDraft(value);
  }, [value]);

  return (
    <input
      type="text"
      value={draft}
      aria-label={`${label} Hex`}
      maxLength={7}
      onChange={(e) => {
        const next = e.target.value;
        setDraft(next);
        if (/^#?[0-9a-fA-F]{6}$/.test(next.trim())) {
          onCommit(normalizeHexColor(next, value));
        }
      }}
      onBlur={() => setDraft(value)}
      className={`w-20 bg-transparent text-[11px] font-mono outline-none uppercase ${
        isLight ? 'text-indigo-700 font-semibold' : 'text-cyan-200'
      }`}
    />
  );
}

export default function MayaThemePickerPanel({
  theme,
  singleColumn = false,
  onSelectPreset,
  onUpdateCustomColor,
  onResetTheme,
  onClose,
}) {
  const activeSurface = theme?.surface || '#070d1b';
  const activePrimary = theme?.primary || '#6366f1';
  const activeUserBubble = theme?.userBubble || '#38bdf8';
  const isLight = Boolean(theme?.isLight);
  const gridColsClass = singleColumn ? 'grid-cols-1' : 'grid-cols-2';

  return (
    <div
      className={`flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-3.5 border-b text-xs ${
        isLight
          ? 'border-slate-200 bg-slate-50 text-slate-900'
          : 'border-white/10 bg-[#0b1328] text-white'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-[11px] font-mono uppercase tracking-wide inline-flex items-center gap-1.5 font-semibold ${
            isLight ? 'text-indigo-700' : 'text-cyan-300'
          }`}
        >
          <Palette className="w-3.5 h-3.5" /> Color Theme Studio
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onResetTheme}
            title="Reset to Cosmic Indigo"
            className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg cursor-pointer ${
              isLight
                ? 'bg-slate-200/80 hover:bg-slate-300/80 text-slate-800'
                : 'bg-white/10 hover:bg-white/20 text-slate-200'
            }`}
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer"
            >
              <Check className="w-3 h-3" /> Done
            </button>
          )}
        </div>
      </div>

      {/* Curated Theme Presets Grid (spacious 2-column cards so full names never clip) */}
      <div className="space-y-1.5">
        <div className={`text-[10px] font-mono uppercase ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
          Theme Presets
        </div>
        <div className={`grid ${gridColsClass} gap-2`}>
          {MAYA_COLOR_THEMES.map((preset) => {
            const isActive = theme?.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                style={isActive ? { borderColor: preset.accent } : undefined}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                  isActive
                    ? isLight
                      ? 'bg-indigo-50 text-slate-950 ring-1 ring-indigo-300'
                      : 'bg-white/15 text-white ring-1 ring-white/30'
                    : isLight
                    ? 'bg-white border-slate-200 text-slate-800 hover:bg-slate-100'
                    : 'bg-black/35 border-white/10 text-slate-200 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center -space-x-1 shrink-0">
                  <span
                    className={`w-3 h-3 rounded-full border ${isLight ? 'border-slate-300' : 'border-white/30'}`}
                    style={{ backgroundColor: preset.surface }}
                  />
                  <span
                    className={`w-3 h-3 rounded-full border ${isLight ? 'border-slate-300' : 'border-white/30'}`}
                    style={{ backgroundColor: preset.primary }}
                  />
                  <span
                    className={`w-3 h-3 rounded-full border ${isLight ? 'border-slate-300' : 'border-white/30'}`}
                    style={{ backgroundColor: preset.accent }}
                  />
                </span>
                <span className="text-[11px] font-medium truncate">{preset.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Hex + Native Color Pickers */}
      <div className="space-y-1.5">
        <div className={`text-[10px] font-mono uppercase ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
          Custom Color Pickers
        </div>
        <div className={`grid ${gridColsClass} gap-2`}>
          {CUSTOM_COLOR_FIELDS.map((field) => {
            const hexVal = normalizeHexColor(theme?.[field.key], '#6366f1');
            return (
              <label
                key={field.key}
                className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border cursor-pointer transition ${
                  isLight
                    ? 'bg-white border-slate-200 hover:border-slate-400'
                    : 'bg-black/40 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className={`text-[10px] font-mono truncate ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                    {field.label}
                  </div>
                  <HexCodeField
                    label={field.label}
                    value={hexVal}
                    isLight={isLight}
                    onCommit={(nextHex) => onUpdateCustomColor(field.key, nextHex)}
                  />
                </div>
                <input
                  type="color"
                  value={hexVal}
                  aria-label={`${field.label} Picker`}
                  onChange={(e) => onUpdateCustomColor(field.key, e.target.value)}
                  className={`w-9 h-8 rounded-md cursor-pointer border bg-transparent p-0 shrink-0 ${
                    isLight ? 'border-slate-300' : 'border-white/25'
                  }`}
                />
              </label>
            );
          })}
        </div>
      </div>

      {/* Quick Dark / Light Backdrop Buttons */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() =>
            onSelectPreset({
              ...theme,
              id: 'custom',
              name: 'Custom Dark',
              surface: '#070d1b',
              stageTop: '#0d1736',
              isLight: false,
            })
          }
          className={`flex-1 py-1.5 rounded-xl border text-[11px] font-mono cursor-pointer transition ${
            !isLight
              ? 'bg-indigo-500/25 border-indigo-400/50 text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
          }`}
        >
          Dark Backdrop
        </button>
        <button
          type="button"
          onClick={() =>
            onSelectPreset({
              ...theme,
              id: 'custom',
              name: 'Custom Light',
              surface: '#f8fafc',
              stageTop: '#e2e8f0',
              isLight: true,
            })
          }
          className={`flex-1 py-1.5 rounded-xl border text-[11px] font-mono cursor-pointer transition ${
            isLight
              ? 'bg-sky-100 border-sky-500 text-sky-950 font-semibold'
              : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
          }`}
        >
          Light Backdrop
        </button>
      </div>

      {/* Live Preview Card */}
      <div className="space-y-1.5">
        <div className={`text-[10px] font-mono uppercase ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
          Live Preview
        </div>
        <div
          style={{
            backgroundColor: activeSurface,
            borderColor: hexToRgba(activePrimary, 0.45),
          }}
          className="p-3 rounded-xl border space-y-2"
        >
          <div className="flex justify-start">
            <div
              style={{
                backgroundColor: isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(255, 255, 255, 0.07)',
                borderColor: isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.12)',
                color: isLight ? '#0f172a' : '#e2e8f0',
              }}
              className="px-3 py-1.5 rounded-xl border text-[11px]"
            >
              Maya: Theme preview active on sentAIent 4D.
            </div>
          </div>
          <div className="flex justify-end">
            <div
              style={{
                backgroundColor: activeUserBubble,
                color: getContrastText(activeUserBubble),
              }}
              className="px-3 py-1.5 rounded-xl text-[11px] font-semibold shadow-sm"
            >
              Show me Sphinx!
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
