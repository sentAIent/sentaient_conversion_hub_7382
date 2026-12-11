'use client';

import React, { useState } from 'react';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import type {
  HistoricalCategory,
  RecommendedHistoricalSignal,
} from '@/lib/quant/footballHistoricalEngine';
import { ArrowRight, Compass, LineChart as LineChartIcon } from 'lucide-react';

interface RecommendedSignalsPanelProps {
  signals: RecommendedHistoricalSignal[];
  onInspectSignal: (category: HistoricalCategory, metricKey: string) => void;
}

const SIGNAL_BADGE: Record<RecommendedHistoricalSignal['signalType'], string> = {
  'Skill Persistence': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  'Leading Indicator': 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  'Regression Trigger': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'Structural Trench': 'bg-purple-500/15 text-purple-300 border-purple-500/30',
};

const CATEGORY_LABELS: Record<'ALL' | HistoricalCategory, string> = {
  ALL: 'All 16 Quant Signals',
  receiving: 'WR / TE Receiving',
  rushing: 'RB Rushing & Contact',
  oline: 'O-Line Trenches',
  qb: 'QB Accuracy & Splits',
};

export function RecommendedSignalsPanel({
  signals,
  onInspectSignal,
}: RecommendedSignalsPanelProps) {
  const [filter, setFilter] = useState<'ALL' | HistoricalCategory>('ALL');

  const visible =
    filter === 'ALL' ? signals : signals.filter((s) => s.category === filter);

  return (
    <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Compass size={16} className="text-cyan-400" /> Recommended Data Points to Track Historically
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
            Ranked by Year-over-Year predictive stability (<QuantTooltip termKey="yoy_stickiness_r2" />) and 4-week rolling responsiveness (<QuantTooltip termKey="rolling_4w_slope" />). Click any signal to open its historical chart &amp; table.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'receiving', 'rushing', 'oline', 'qb'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3 py-1 rounded-lg text-[11px] font-mono transition-colors ${
                filter === cat
                  ? 'bg-cyan-600 text-white font-bold'
                  : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {visible.map((sig) => (
          <div
            key={sig.id}
            className="bg-slate-950/75 border border-slate-800/90 hover:border-cyan-500/40 rounded-xl p-4 flex flex-col justify-between space-y-3 transition-colors"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${SIGNAL_BADGE[sig.signalType]}`}>
                  {sig.signalType}
                </span>
                <QuantTooltip termKey={sig.dictionaryKey} />
              </div>

              <div className="text-xs font-bold text-white leading-snug">{sig.label}</div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>YoY Stability (R²)</span>
                  <span className="text-cyan-300 font-bold">{sig.yoyStabilityR2.toFixed(2)} · {sig.horizon}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400"
                    style={{ width: `${Math.round(sig.yoyStabilityR2 * 100)}%` }}
                  />
                </div>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">{sig.whyTrackHistorically}</p>
              <div className="text-[10px] font-mono text-emerald-300/90 bg-emerald-500/5 border border-emerald-500/20 rounded-lg px-2.5 py-1.5">
                {sig.actionThreshold}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onInspectSignal(sig.category, sig.metricKey)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-slate-900 hover:bg-cyan-600/20 border border-slate-800 hover:border-cyan-500/40 text-[11px] font-mono text-cyan-300 transition-colors"
            >
              <LineChartIcon size={12} /> Inspect Historically <ArrowRight size={11} />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
