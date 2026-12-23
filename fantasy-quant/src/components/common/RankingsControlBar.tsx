'use client';

import React, { useMemo, useState } from 'react';
import {
  DATA_POINT_RANK_CATALOG,
  RANKING_CATEGORIES,
  type RankingCategoryId,
  type RankingDisplayMode,
  type RankScopeSummary,
} from '@/lib/quant/dataPointRankingEngine';
import type { DataPointRankingsApi } from '@/hooks/useDataPointRankings';
import {
  Award,
  ChevronDown,
  ChevronUp,
  Eye,
  Globe,
  Layers,
  Search,
  SlidersHorizontal,
} from 'lucide-react';

interface RankingsControlBarProps {
  rankings: DataPointRankingsApi;
  displayedMetricIds: string[];
  primaryCategories: RankingCategoryId[];
  contextLabel?: string;
}

const MODE_BUTTONS: Array<{ mode: RankingDisplayMode; label: string; short: string }> = [
  { mode: 'off', label: 'Off', short: 'Off' },
  { mode: 'absolute', label: '# Abs', short: '#' },
  { mode: 'percentile', label: '% Pct', short: '%' },
  { mode: 'both', label: 'Both', short: '#/%' },
];

function ScopePillGroup({
  summary,
  onSelect,
  compact = false,
}: {
  summary: RankScopeSummary;
  onSelect: (mode: RankingDisplayMode) => void;
  compact?: boolean;
}) {
  return (
    <div className="inline-flex items-center rounded-lg border border-slate-700/80 bg-slate-950/90 p-0.5">
      {MODE_BUTTONS.map((btn) => {
        const active = summary === btn.mode;
        return (
          <button
            key={btn.mode}
            type="button"
            onClick={() => onSelect(btn.mode)}
            className={`rounded-md font-mono transition-colors ${
              compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[10px]'
            } ${
              active
                ? btn.mode === 'off'
                  ? 'bg-slate-800 text-slate-200 font-bold'
                  : 'bg-cyan-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {compact ? btn.short : btn.label}
          </button>
        );
      })}
      {summary === 'mixed' && (
        <span className="ml-1 px-1 text-[9px] font-mono text-amber-300">Mixed</span>
      )}
    </div>
  );
}

export function RankingsControlBar({
  rankings,
  displayedMetricIds,
  primaryCategories,
  contextLabel = 'Current View',
}: RankingsControlBarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const c of primaryCategories) init[c] = true;
    return init;
  });

  const displayedSummary = rankings.getDisplayedSummary(displayedMetricIds);
  const allSummary = rankings.getAllSummary();
  const displayedActiveCount = useMemo(
    () =>
      displayedMetricIds.filter((id) => rankings.getMetricMode(id) !== 'off').length,
    [displayedMetricIds, rankings]
  );

  const orderedCategories = useMemo(() => {
    const primarySet = new Set(primaryCategories);
    const prim = RANKING_CATEGORIES.filter((c) => primarySet.has(c.id));
    const rest = RANKING_CATEGORIES.filter((c) => !primarySet.has(c.id));
    return [...prim, ...rest];
  }, [primaryCategories]);

  const query = searchQuery.trim().toLowerCase();

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/85 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-cyan-300">
            <Award size={13} /> RANKINGS OVERLAY
          </span>
          <span className="rounded-full border border-slate-700 bg-slate-950 px-2 py-0.5 text-[10px] font-mono text-slate-300">
            {rankings.activeCount}/{rankings.totalCount} Global Active · {displayedActiveCount}/
            {displayedMetricIds.length} On Screen
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Scope 3: All Displayed Data Points */}
          <div className="flex items-center gap-1.5">
            <span
              title="Toggle rankings for all metrics currently displayed on this screen"
              className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-300"
            >
              <Eye size={11} className="text-cyan-400" />
              Displayed ({displayedMetricIds.length}):
            </span>
            <ScopePillGroup
              summary={displayedSummary}
              onSelect={(mode) => rankings.setDisplayedMode(displayedMetricIds, mode)}
            />
          </div>

          {/* Scope 4: All Data Points Globally */}
          <div className="flex items-center gap-1.5">
            <span
              title="Master toggle across all 88 data points in FantasyQuant"
              className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-300"
            >
              <Globe size={11} className="text-emerald-400" />
              All Metrics ({rankings.totalCount}):
            </span>
            <ScopePillGroup
              summary={allSummary}
              onSelect={(mode) => rankings.setAllMode(mode)}
            />
          </div>

          {/* Scope 1 & 2 Drawer Toggle */}
          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-mono font-bold transition-colors ${
              drawerOpen
                ? 'border-cyan-500/60 bg-cyan-600/20 text-white'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:text-white hover:border-cyan-500/40'
            }`}
          >
            <SlidersHorizontal size={12} />
            Categories &amp; Individual ({contextLabel})
            {drawerOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        </div>
      </div>

      {/* Quick Inline Category Pills for Primary Page Categories */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5 border-t border-slate-800/80">
        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400">
          <Layers size={11} /> Page Categories:
        </span>
        {RANKING_CATEGORIES.filter((c) => primaryCategories.includes(c.id)).map(
          (cat) => (
            <div
              key={cat.id}
              className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/70 px-2 py-1"
            >
              <span className="text-[10px] font-mono font-semibold text-slate-200">
                {cat.label}
              </span>
              <ScopePillGroup
                compact
                summary={rankings.getCategorySummary(cat.id)}
                onSelect={(mode) => rankings.setCategoryMode(cat.id, mode)}
              />
            </div>
          )
        )}
        <span className="text-[10px] font-mono text-slate-500">
          Tip: Click <strong className="text-cyan-300">#/%</strong> inside any column header to toggle that single point.
        </span>
      </div>

      {/* Expandable Categories & Individual Data Points Matrix */}
      {drawerOpen && (
        <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                size={13}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search individual data point or category (e.g. YACOE, PBWR, CPOE, PPR, Kelly)..."
                className="w-full rounded-lg border border-slate-800 bg-slate-900 pl-8 pr-3 py-1.5 text-xs font-mono text-white placeholder-slate-500 focus:border-cyan-500/60 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => rankings.resetAll()}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[10px] font-mono text-slate-300 hover:text-white"
            >
              Reset All to Off
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
            {orderedCategories.map((cat) => {
              const items = DATA_POINT_RANK_CATALOG.filter((m) => {
                if (m.category !== cat.id) return false;
                if (!query) return true;
                return (
                  m.label.toLowerCase().includes(query) ||
                  m.shortLabel.toLowerCase().includes(query) ||
                  cat.label.toLowerCase().includes(query)
                );
              });
              if (items.length === 0) return null;

              const isExpanded = Boolean(query) || Boolean(expandedCats[cat.id]);
              const isPrimary = primaryCategories.includes(cat.id);
              const catSummary = rankings.getCategorySummary(cat.id);

              return (
                <div
                  key={cat.id}
                  className={`rounded-xl border p-2.5 space-y-2 ${
                    isPrimary
                      ? 'border-cyan-500/30 bg-slate-900/75'
                      : 'border-slate-800 bg-slate-900/45'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCats((prev) => ({
                          ...prev,
                          [cat.id]: !isExpanded,
                        }))
                      }
                      className="flex items-center gap-1.5 text-left"
                    >
                      <span className="text-xs font-bold text-white">{cat.label}</span>
                      {isPrimary && (
                        <span className="rounded bg-cyan-500/20 px-1.5 py-0.2 text-[9px] font-mono text-cyan-300">
                          ON PAGE
                        </span>
                      )}
                      <span className="text-[10px] font-mono text-slate-400">
                        ({items.length})
                      </span>
                    </button>

                    <ScopePillGroup
                      compact
                      summary={catSummary}
                      onSelect={(mode) => rankings.setCategoryMode(cat.id, mode)}
                    />
                  </div>

                  {isExpanded && (
                    <div className="space-y-1 pt-1 border-t border-slate-800/80">
                      {items.map((metric) => {
                        const isDisplayed = displayedMetricIds.includes(metric.id);
                        return (
                          <div
                            key={metric.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/70 px-2 py-1"
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] font-mono text-slate-200 truncate flex items-center gap-1">
                                <span>{metric.label}</span>
                                {isDisplayed && (
                                  <span className="text-[9px] text-emerald-400">●</span>
                                )}
                              </div>
                              <div className="text-[9px] font-mono text-slate-500">
                                {metric.higherIsBetter ? '↑ Higher is #1' : '↓ Lower is #1'}
                              </div>
                            </div>
                            <ScopePillGroup
                              compact
                              summary={rankings.getMetricMode(metric.id)}
                              onSelect={(mode) => rankings.setMetricMode(metric.id, mode)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
