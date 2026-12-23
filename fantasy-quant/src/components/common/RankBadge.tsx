'use client';

import React from 'react';
import {
  formatRankLabel,
  getRankBadgeTone,
  type MetricRankResult,
  type RankingDisplayMode,
} from '@/lib/quant/dataPointRankingEngine';

const TONE_CLASSES: Record<'emerald' | 'cyan' | 'amber' | 'rose', string> = {
  emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  cyan: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
  amber: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  rose: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
};

export function RankBadge({
  info,
  mode,
  compact = false,
}: {
  info: MetricRankResult | null | undefined;
  mode: RankingDisplayMode;
  compact?: boolean;
}) {
  if (!info || mode === 'off') return null;
  const label = formatRankLabel(info, mode);
  if (!label) return null;
  const tone = getRankBadgeTone(info.percentile);

  return (
    <span
      title={`Absolute Rank #${info.rank} of ${info.total} (${info.percentile}th percentile)`}
      className={`inline-flex items-center rounded border font-mono leading-none ${
        compact ? 'px-1 py-0.5 text-[9px]' : 'px-1.5 py-0.5 text-[10px]'
      } ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}

const MODE_SHORT: Record<RankingDisplayMode, string> = {
  off: '#/%',
  both: '#%',
  percentile: '%',
  absolute: '#',
};

export function ColumnRankToggle({
  metricId,
  mode,
  onCycle,
}: {
  metricId: string;
  mode: RankingDisplayMode;
  onCycle: (id: string) => void;
}) {
  const isOn = mode !== 'off';
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onCycle(metricId);
      }}
      title={`Toggle rankings for this data point (current: ${mode.toUpperCase()} — click to cycle Off → Both → % → #)`}
      aria-label={`Toggle rankings for ${metricId}`}
      className={`ml-1 inline-flex items-center rounded border px-1 py-0.2 font-mono text-[9px] leading-tight transition-colors ${
        isOn
          ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200 font-bold'
          : 'border-slate-700/80 bg-slate-900/70 text-slate-500 hover:text-slate-200 hover:border-slate-500'
      }`}
    >
      {MODE_SHORT[mode]}
    </button>
  );
}
