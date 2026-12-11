'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Brain, Filter, Search } from 'lucide-react';
import type {
  FormulatedBetPrediction,
  MultiFormatFantasyProjection,
} from '@/lib/quant/nflSlateLedgerEngine';
import type { PredictionTargetType } from '@/lib/quant/predictionExplainabilityEngine';
import { PredictionExplainDrawer } from './PredictionExplainDrawer';

interface InspectorItem {
  id: string;
  targetType: PredictionTargetType;
  categoryLabel: string;
  title: string;
  subtitle: string;
  pickOrProj: string;
  edgePct: number;
  confidenceTier: string;
}

interface AdminPredictionsInspectorProps {
  bets: FormulatedBetPrediction[];
  fantasy: MultiFormatFantasyProjection[];
}

export function AdminPredictionsInspector({ bets, fantasy }: AdminPredictionsInspectorProps) {
  const [filterType, setFilterType] = useState<'ALL' | PredictionTargetType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const items = useMemo<InspectorItem[]>(() => {
    const mappedBets: InspectorItem[] = bets.map((b) => {
      let targetType: PredictionTargetType = 'PLAYER_PROP';
      let categoryLabel = 'Player Prop';
      if (b.market === 'Point Spread') {
        targetType = 'GAME_SPREAD';
        categoryLabel = 'Spread';
      } else if (b.market === 'Game Total') {
        targetType = 'GAME_TOTAL';
        categoryLabel = 'Total O/U';
      } else if (b.market === 'Moneyline') {
        targetType = 'GAME_MONEYLINE';
        categoryLabel = 'Moneyline';
      }
      return {
        id: b.betId,
        targetType,
        categoryLabel,
        title: b.playerName ? `${b.playerName} (${b.team})` : `${b.team} vs ${b.opponent}`,
        subtitle: `${b.market} · Book ${b.sportsbookLine}`,
        pickOrProj: b.pick,
        edgePct: b.edgePct,
        confidenceTier: b.confidenceTier,
      };
    });

    const mappedFantasy: InspectorItem[] = fantasy.map((f) => ({
      id: f.projId,
      targetType: 'FANTASY_PROJECTION',
      categoryLabel: 'Fantasy Proj',
      title: `${f.playerName} (${f.position} · ${f.team})`,
      subtitle: `vs ${f.opponent} · PPR ${f.pprProj} / Half ${f.halfPprProj}`,
      pickOrProj: `${f.pprProj} PPR`,
      edgePct: Math.round((f.dkValuePer1k - 2.3) * 100) / 10,
      confidenceTier: f.dkValuePer1k >= 3.0 ? 'ELITE' : 'STRONG',
    }));

    return [...mappedBets, ...mappedFantasy];
  }, [bets, fantasy]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filterType !== 'ALL' && item.targetType !== filterType) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.pickOrProj.toLowerCase().includes(q)
      );
    });
  }, [items, filterType, searchQuery]);

  const [selectedId, setSelectedId] = useState<string>(items[0]?.id || '');

  const selectedItem =
    filteredItems.find((i) => i.id === selectedId) ||
    items.find((i) => i.id === selectedId) ||
    filteredItems[0] ||
    null;

  return (
    <div className="min-h-screen bg-[#070b12] text-slate-100">
      <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
        {/* Top Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-3">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Admin Home
              </Link>
              <Link
                href="/quant-ledger"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:bg-slate-800"
              >
                Live Week 14 Quant Ledger
              </Link>
            </div>
            <h1 className="mt-3 flex items-center gap-2.5 text-2xl font-bold text-white">
              <Brain className="h-6 w-6 text-indigo-400" />
              Admin Nth-Degree Prediction Explainability Console
            </h1>
            <p className="text-sm text-slate-400">
              Select any Week 14 Spread, Over/Under Total, Moneyline, Player Prop, or Fantasy Projection ({items.length} total targets) to inspect full SHAP attributions, priors, CoT math &amp; role previews.
            </p>
          </div>
        </div>

        {/* Split Pane: Target Selector + Embedded Autopsy */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left Selector */}
          <aside className="xl:col-span-4">
            <div className="sticky top-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search team, player, market..."
                  className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
                />
              </div>

              <div className="mb-3 flex flex-wrap gap-1.5 text-[11px]">
                {(
                  [
                    ['ALL', 'All'],
                    ['GAME_SPREAD', 'Spreads'],
                    ['GAME_TOTAL', 'Totals'],
                    ['GAME_MONEYLINE', 'Moneylines'],
                    ['PLAYER_PROP', 'Props'],
                    ['FANTASY_PROJECTION', 'Fantasy'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilterType(key)}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                      filterType === key
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <Filter className="h-3 w-3" /> {label}
                  </button>
                ))}
              </div>

              <div className="max-h-[68vh] space-y-1.5 overflow-y-auto pr-1">
                {filteredItems.map((item) => {
                  const active = selectedItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        active
                          ? 'border-indigo-500 bg-indigo-950/40'
                          : 'border-slate-800/80 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-cyan-300">
                          {item.categoryLabel}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-emerald-400">
                          {item.edgePct > 0 ? `+${item.edgePct}%` : `${item.edgePct}%`}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-semibold text-white">{item.title}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">{item.subtitle}</div>
                      <div className="mt-1 text-[11px] font-medium text-indigo-300">
                        {item.pickOrProj}
                      </div>
                    </button>
                  );
                })}
                {filteredItems.length === 0 && (
                  <div className="py-6 text-center text-xs text-slate-500">
                    No matching Week 14 predictions.
                  </div>
                )}
              </div>
            </div>
          </aside>

          {/* Right Embedded Glass-Box Inspector */}
          <main className="xl:col-span-8">
            {selectedItem ? (
              <PredictionExplainDrawer
                targetId={selectedItem.id}
                targetType={selectedItem.targetType}
                clientTier="Max"
                embedded
              />
            ) : (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center text-sm text-slate-400">
                Select a prediction target from the left panel to begin inspection.
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
