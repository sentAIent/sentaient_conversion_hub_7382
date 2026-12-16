'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Check,
  Columns3,
  Eye,
  Radio,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  COMPARISON_COLUMN_CATALOG,
  COMPARISON_PRESETS,
  type ComparisonColumnDefinition,
  type ComparisonDomain,
  type ComparisonPresetId,
  type ComparisonViewMode,
} from '@/lib/quant/liveModelComparisonEngine';
import type {
  AutoRefreshIntervalSec,
  LiveComparisonPrefsApi,
} from '@/hooks/useLiveComparisonPreferences';

interface LiveComparisonToolbarProps {
  domain: ComparisonDomain;
  prefs: LiveComparisonPrefsApi;
  syncedAtIso?: string | null;
  liveSourceSummary?: string;
  liveGamesCount?: number;
  finalGamesCount?: number;
  syncing?: boolean;
  onSyncNow?: () => void;
  compact?: boolean;
}

const VIEW_MODE_OPTIONS: Array<{ value: ComparisonViewMode; label: string }> = [
  { value: 'model_only', label: 'Model Only' },
  { value: 'split_model_vs_live', label: 'Model vs Live' },
  { value: 'live_delta_variance', label: 'Live + Δ' },
  { value: 'pace_vs_model', label: 'Pace vs Model' },
];

const GROUP_BADGE: Record<ComparisonColumnDefinition['group'], string> = {
  MODEL: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
  LIVE: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  VARIANCE: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
  MARKET: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  STATS: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
};

export function LiveComparisonToolbar({
  domain,
  prefs,
  syncedAtIso,
  liveSourceSummary,
  liveGamesCount = 0,
  finalGamesCount = 1,
  syncing = false,
  onSyncNow,
  compact = false,
}: LiveComparisonToolbarProps) {
  const [columnsOpen, setColumnsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const catalog = COMPARISON_COLUMN_CATALOG[domain];
  const activeCols = prefs.visibleColumnsByDomain[domain] || [];

  useEffect(() => {
    function handleOutside(ev: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(ev.target as Node)
      ) {
        setColumnsOpen(false);
      }
    }
    if (columnsOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [columnsOpen]);

  const syncedTimeLabel = syncedAtIso
    ? new Date(syncedAtIso).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'Pending';

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: View Mode + Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase text-slate-400">
            <Eye size={12} className="text-cyan-400" /> View:
          </span>
          <div className="inline-flex flex-wrap rounded-lg border border-slate-800 bg-slate-950 p-0.5 gap-0.5">
            {VIEW_MODE_OPTIONS.map((opt) => {
              const active = prefs.viewMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => prefs.setViewMode(opt.value)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-mono transition-colors ${
                    active
                      ? 'bg-cyan-600 text-white font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {!compact && (
            <>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase text-slate-500 ml-1">
                <SlidersHorizontal size={11} /> Preset:
              </span>
              <div className="flex flex-wrap gap-1">
                {(Object.keys(COMPARISON_PRESETS) as ComparisonPresetId[]).map(
                  (presetId) => {
                    const p = COMPARISON_PRESETS[presetId];
                    const active = prefs.preset === presetId;
                    return (
                      <button
                        key={presetId}
                        type="button"
                        title={p.description}
                        onClick={() => prefs.applyPreset(presetId)}
                        className={`rounded-lg border px-2 py-1 text-[10px] font-mono transition-colors ${
                          active
                            ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 font-bold'
                            : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  }
                )}
              </div>
            </>
          )}
        </div>

        {/* Right: Columns Selector + Live Sync */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative" ref={popoverRef}>
            <button
              type="button"
              onClick={() => setColumnsOpen((o) => !o)}
              aria-expanded={columnsOpen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-[11px] font-mono font-semibold text-indigo-200 hover:bg-indigo-500/25 transition-colors"
            >
              <Columns3 size={13} />
              Columns ({activeCols.length}/{catalog.length})
            </button>

            {columnsOpen && (
              <div className="absolute right-0 mt-2 z-50 w-80 sm:w-96 rounded-xl border border-slate-700 bg-slate-950 p-3.5 shadow-2xl space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-mono font-bold text-white">
                    Customize Data Columns ({domain.replace('_', ' ')})
                  </span>
                  <div className="flex items-center gap-1.5 text-[10px] font-mono">
                    <button
                      type="button"
                      onClick={() =>
                        prefs.setDomainColumns(
                          domain,
                          catalog.map((c) => c.id)
                        )
                      }
                      className="rounded border border-slate-700 px-1.5 py-0.5 text-cyan-300 hover:bg-slate-800"
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        prefs.setDomainColumns(
                          domain,
                          COMPARISON_PRESETS.model_vs_live.columnsByDomain[domain]
                        )
                      }
                      className="rounded border border-slate-700 px-1.5 py-0.5 text-emerald-300 hover:bg-slate-800"
                    >
                      Live+Model
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        prefs.setDomainColumns(
                          domain,
                          COMPARISON_PRESETS.model_only.columnsByDomain[domain]
                        )
                      }
                      className="rounded border border-slate-700 px-1.5 py-0.5 text-slate-300 hover:bg-slate-800"
                    >
                      Model
                    </button>
                  </div>
                </div>

                <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                  {catalog.map((col) => {
                    const checked = activeCols.includes(col.id);
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => prefs.toggleColumn(domain, col.id)}
                        className={`w-full text-left flex items-start justify-between gap-2 rounded-lg border px-2.5 py-2 transition-colors ${
                          checked
                            ? 'border-cyan-500/40 bg-cyan-950/20 text-white'
                            : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                            <span>{col.label}</span>
                            <span
                              className={`rounded border px-1 py-0.2 text-[9px] font-mono ${GROUP_BADGE[col.group]}`}
                            >
                              {col.group}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 leading-snug">
                            {col.description}
                          </div>
                        </div>
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            checked
                              ? 'border-cyan-400 bg-cyan-500 text-slate-950'
                              : 'border-slate-700 bg-slate-950'
                          }`}
                        >
                          {checked && <Check size={11} strokeWidth={3} />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between border-t border-slate-800 pt-2">
                  <button
                    type="button"
                    onClick={prefs.resetAll}
                    className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400 hover:text-white"
                  >
                    <RotateCcw size={10} /> Reset Defaults
                  </button>
                  <button
                    type="button"
                    onClick={() => setColumnsOpen(false)}
                    className="rounded-lg bg-slate-800 px-2.5 py-1 text-[10px] font-mono font-bold text-white hover:bg-slate-700"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-950/25 px-2.5 py-1 text-[10px] font-mono text-emerald-300">
            <Radio size={11} className={liveGamesCount > 0 ? 'animate-pulse text-rose-400' : 'text-emerald-400'} />
            {liveGamesCount} Live · {finalGamesCount} Final
          </span>

          <select
            aria-label="Live comparison auto-refresh interval"
            value={prefs.autoRefreshSec}
            onChange={(e) =>
              prefs.setAutoRefreshSec(Number(e.target.value) as AutoRefreshIntervalSec)
            }
            className="rounded-lg border border-slate-800 bg-slate-950 px-2 py-1 text-[10px] font-mono text-slate-300"
          >
            <option value={0}>Auto: Off</option>
            <option value={15}>Auto: 15s</option>
            <option value={30}>Auto: 30s</option>
            <option value={60}>Auto: 60s</option>
          </select>

          {onSyncNow && (
            <button
              type="button"
              onClick={onSyncNow}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[10px] font-mono font-bold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-60"
            >
              <RefreshCw size={11} className={syncing ? 'animate-spin' : ''} />
              {syncing ? 'Syncing...' : `Sync Live (${syncedTimeLabel})`}
            </button>
          )}
        </div>
      </div>

      {liveSourceSummary && !compact && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2 text-[10px] font-mono text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Activity size={11} className="text-cyan-400" />
            Feed: <span className="text-slate-300">{liveSourceSummary}</span>
          </span>
          <span>
            Active Mode: <span className="text-cyan-300 font-bold">{prefs.viewMode.replace(/_/g, ' ').toUpperCase()}</span>
          </span>
        </div>
      )}
    </div>
  );
}
