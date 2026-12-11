'use client';

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  LineChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Activity, CheckCircle2, PlayCircle, TrendingUp } from 'lucide-react';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import type {
  HistoricalWeekPerformance,
  PostGameReviewRecord,
  WeekGameSchedule,
} from '@/lib/quant/nflSlateLedgerEngine';

interface PostGameReviewPanelProps {
  historicalWeeks: HistoricalWeekPerformance[];
  reviews: PostGameReviewRecord[];
  schedule: WeekGameSchedule[];
  onRefreshLedger: () => Promise<void>;
}

export function PostGameReviewPanel({
  historicalWeeks,
  reviews,
  schedule,
  onRefreshLedger,
}: PostGameReviewPanelProps) {
  const [selectedGameId, setSelectedGameId] = useState(schedule[0]?.gameId || '2026_14_ATL_TB');
  const [grading, setGrading] = useState(false);
  const [latestGradeResult, setLatestGradeResult] = useState<{
    review: PostGameReviewRecord;
    dryRun: boolean;
  } | null>(null);

  const handleRunGrade = async (dryRun: boolean) => {
    setGrading(true);
    try {
      const res = await fetch('/api/quant-ledger/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId: selectedGameId, dryRun }),
      });
      const json = await res.json();
      if (res.ok && json.review) {
        setLatestGradeResult({ review: json.review, dryRun: Boolean(json.dryRun) });
        if (!dryRun) {
          await onRefreshLedger();
        }
      }
    } finally {
      setGrading(false);
    }
  };

  const residualChartData = (latestGradeResult?.review || reviews[0])?.featureResiduals || [];

  return (
    <div className="space-y-6">
      {/* Interactive Post-Game Review Simulator / Runner */}
      <section className="bg-slate-900/85 border border-cyan-500/30 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <PlayCircle size={16} className="text-cyan-400" /> Post-Game Box Score Reconciliation &amp; Self-Teaching Review
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
              Grades all game lines, props, and multi-format fantasy projections once final stats arrive, logging <QuantTooltip termKey="feature_residual_attribution" /> &amp; <QuantTooltip termKey="clv_pct" /> without triggering premature weight churn.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select Week 14 game for post-game review"
              value={selectedGameId}
              onChange={(e) => setSelectedGameId(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white"
            >
              {schedule.map((g) => (
                <option key={g.gameId} value={g.gameId}>
                  {g.awayTeam} @ {g.homeTeam} ({g.slot} · {g.status})
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={grading}
              onClick={() => handleRunGrade(true)}
              className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-mono font-bold transition-colors"
            >
              {grading ? 'Grading...' : 'Simulate Post-Game Review'}
            </button>
          </div>
        </div>

        {latestGradeResult && (
          <div className="bg-emerald-950/35 border border-emerald-500/35 rounded-xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-emerald-300 flex items-center gap-2">
                <CheckCircle2 size={14} /> Graded {latestGradeResult.review.matchupLabel}{' '}
                {latestGradeResult.dryRun ? '(Dry-Run Preview)' : '(Persisted to Ledger)'}
              </div>
              <div className="text-xs font-mono text-slate-200">
                {latestGradeResult.review.wins}W-{latestGradeResult.review.losses}L · ROI{' '}
                {latestGradeResult.review.roiPct >= 0 ? '+' : ''}
                {latestGradeResult.review.roiPct}% · Brier {latestGradeResult.review.brierScore} · Fantasy MAE{' '}
                {latestGradeResult.review.fantasyMaePpr} PPR · CLV +{latestGradeResult.review.avgClvPct}%
              </div>
            </div>
            <p className="text-[11px] text-slate-300">{latestGradeResult.review.summaryNotes}</p>
          </div>
        )}
      </section>

      {/* Historical Weeks 1-13 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <TrendingUp size={15} className="text-emerald-400" /> Season Cumulative Units &amp; Weekly ROI% (Wks 1–13)
              </h3>
              <p className="text-[11px] text-slate-400">Tracks model tuning checkpoints (v4.8 → v4.9 in Wk 5 → v5.0 in Wk 10)</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={historicalWeeks} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="week" tickFormatter={(v) => `W${v}`} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis yAxisId="left" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar yAxisId="right" dataKey="roiPct" name="Weekly ROI %" fill="#06b6d4" radius={[3, 3, 0, 0]} />
                <Line yAxisId="left" type="monotone" dataKey="cumulativeUnits" name="Cumulative Units" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Activity size={15} className="text-purple-400" /> Brier Score &amp; Fantasy PPR MAE Calibration (Lower = Better)
              </h3>
              <p className="text-[11px] text-slate-400">Steady accuracy gains confirm genuine signal retention post-model updates</p>
            </div>
            <QuantTooltip termKey="brier_score" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={historicalWeeks} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="week" tickFormatter={(v) => `W${v}`} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis yAxisId="left" domain={[0.15, 0.21]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis yAxisId="right" orientation="right" domain={[3.2, 5.0]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line yAxisId="left" type="monotone" dataKey="brierScore" name="Brier Score" stroke="#a855f7" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line yAxisId="right" type="monotone" dataKey="fantasyMaePpr" name="Fantasy PPR MAE" stroke="#f59e0b" strokeWidth={2.2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Feature Residual Chart + Recent Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5">
          <h3 className="text-sm font-bold text-white mb-2">Latest Game Feature Residual Deltas</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={residualChartData} margin={{ top: 10, right: 10, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="feature" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                <Bar dataKey="signalDelta" name="Residual Attribution" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 bg-slate-900/75 border border-slate-800 rounded-2xl p-5 space-y-3 overflow-x-auto">
          <h3 className="text-sm font-bold text-white">Completed Game Audits &amp; Historical Retention</h3>
          <table className="w-full text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                <th className="py-2 text-left">Week</th>
                <th className="py-2 text-left">Active Model</th>
                <th className="py-2 text-right">Record</th>
                <th className="py-2 text-right">ROI%</th>
                <th className="py-2 text-right">Cum Units</th>
                <th className="py-2 text-right">Brier</th>
                <th className="py-2 text-right">CLV%</th>
                <th className="py-2 text-right">PPR MAE</th>
              </tr>
            </thead>
            <tbody>
              {[...historicalWeeks].reverse().map((w) => (
                <tr key={w.week} className="border-b border-slate-800/40 hover:bg-slate-800/30">
                  <td className="py-2 font-bold text-white">Wk {w.week}</td>
                  <td className="py-2 text-cyan-300">{w.modelVersion}</td>
                  <td className="py-2 text-right text-slate-300">{w.wins}-{w.losses}</td>
                  <td className="py-2 text-right text-emerald-400 font-bold">+{w.roiPct}%</td>
                  <td className="py-2 text-right text-white font-bold">+{w.cumulativeUnits}u</td>
                  <td className="py-2 text-right text-purple-300">{w.brierScore}</td>
                  <td className="py-2 text-right text-cyan-300">+{w.avgClvPct}%</td>
                  <td className="py-2 text-right text-amber-300">{w.fantasyMaePpr}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
