'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  CheckCircle2,
  GitBranch,
  Hash,
  Lock,
  Play,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import type { BlindWalkForwardReport } from '@/lib/quant/blindWalkForwardEngine';

interface WeeklyChartRow {
  weekLabel: string;
  baselineUnits: number;
  calibratedUnits: number;
  baselineBrier: number;
  calibratedBrier: number;
}

interface FeatureBarRow {
  label: string;
  relativeShiftPct: number;
  openingWeight: number;
  calibratedWeight: number;
}

export function BlindWalkForwardPanel() {
  const [report, setReport] = useState<BlindWalkForwardReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedWeek, setSelectedWeek] = useState(13);
  const [viewMode, setViewMode] = useState<'baseline' | 'calibrated'>('baseline');
  const [applyingDryRun, setApplyingDryRun] = useState(false);
  const [dryRunResultMsg, setDryRunResultMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch('/api/quant-ledger/walkforward', { cache: 'no-store' });
        const json = await res.json();
        if (!cancelled && json?.walkForwardReport) {
          setReport(json.walkForwardReport as BlindWalkForwardReport);
        }
      } catch (err) {
        console.error('Error loading walk-forward report:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const weeklyChartData = useMemo<WeeklyChartRow[]>(() => {
    if (!report) return [];
    return report.baselineWeekly.map((bw, idx) => {
      const cw = report.calibratedWeekly[idx] || bw;
      return {
        weekLabel: `Wk ${bw.week}`,
        baselineUnits: bw.cumulativeUnits,
        calibratedUnits: cw.cumulativeUnits,
        baselineBrier: bw.brierScore,
        calibratedBrier: cw.brierScore,
      };
    });
  }, [report]);

  const featureBarData = useMemo<FeatureBarRow[]>(() => {
    if (!report) return [];
    return report.featureDiagnostics.map((d) => ({
      label: d.label.length > 26 ? `${d.label.slice(0, 24)}..` : d.label,
      relativeShiftPct: d.relativeShiftPct,
      openingWeight: d.openingWeight,
      calibratedWeight: d.calibratedWeight,
    }));
  }, [report]);

  const activeWeekData = useMemo(() => {
    if (!report) return null;
    const list = viewMode === 'calibrated' ? report.calibratedWeekly : report.baselineWeekly;
    return list.find((w) => w.week === selectedWeek) || list[0] || null;
  }, [report, selectedWeek, viewMode]);

  async function handleDryRunGovernance() {
    setApplyingDryRun(true);
    setDryRunResultMsg(null);
    try {
      const res = await fetch('/api/quant-ledger/walkforward', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dryRun: true }),
      });
      const json = await res.json();
      if (json?.evaluation) {
        setDryRunResultMsg(
          `Dry-Run 6-Gate Governance Verdict: ${json.evaluation.verdict} (${json.evaluation.gates.filter((g: { passed: boolean }) => g.passed).length}/6 gates passed · p=${json.evaluation.significance.pValue}, 95% CI [${json.evaluation.significance.ci95Low}, ${json.evaluation.significance.ci95High}], max shift ${json.evaluation.maxRelativeShiftPct}%).`
        );
      }
    } catch (err) {
      setDryRunResultMsg(err instanceof Error ? err.message : 'Governance dry-run failed');
    } finally {
      setApplyingDryRun(false);
    }
  }

  if (loading || !report) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center text-xs font-mono text-slate-400">
        Executing Weeks 1–13 Blind Walk-Forward Replay &amp; Residual Calibration...
      </div>
    );
  }

  const cs = report.calibrationSummary;

  return (
    <div className="space-y-6">
      {/* Zero-Lookahead Banner */}
      <section className="rounded-2xl border border-cyan-500/35 bg-gradient-to-br from-slate-900/95 via-slate-900/85 to-cyan-950/30 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-0.5 text-[11px] font-mono font-bold text-emerald-300">
                <Lock size={12} /> WEEKS 1–13 BLIND REPLAY · ZERO LOOKAHEAD
              </span>
              <QuantTooltip termKey="blind_walkforward_replay" />
              <QuantTooltip termKey="feature_residual_calibration" />
            </div>
            <h2 className="text-lg font-black text-white">
              Chronological Out-of-Sample Replay (78 Matchups · {cs.totalBetsGraded} Bets ·{' '}
              {cs.totalFantasyProjections} Fantasy Projections)
            </h2>
            <p className="text-xs text-slate-400 max-w-4xl">
              Each week Wk 1–13 is formulated purely from pre-kickoff priors &amp; opening lines, locked with a cryptographic SHA-256 hash BEFORE unsealing actual end scores, then compared against outcomes to derive bounded model adjustments (`{report.baselineVersion}` → `{report.calibratedVersion}`).
            </p>
          </div>

          <button
            type="button"
            onClick={handleDryRunGovernance}
            disabled={applyingDryRun}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-mono font-bold text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            <Play size={13} />
            {applyingDryRun ? 'Validating 6 Gates...' : 'Verify 6-Gate Promotion (Dry-Run)'}
          </button>
        </div>

        {dryRunResultMsg && (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-3.5 py-2.5 text-xs font-mono text-emerald-200">
            {dryRunResultMsg}
          </div>
        )}

        {/* Before vs After Summary Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">Brier Score</div>
            <div className="mt-1 text-sm font-mono font-black text-white">
              {cs.brierBefore} → <span className="text-emerald-400">{cs.brierAfter}</span>
            </div>
            <div className="text-[10px] text-emerald-300 font-mono">
              -{cs.brierReduction} gain (p={report.pairedStats.pValue})
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">Win Rate %</div>
            <div className="mt-1 text-sm font-mono font-black text-white">
              {cs.winRateBeforePct}% → <span className="text-cyan-300">{cs.winRateAfterPct}%</span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono">{cs.totalBetsGraded} graded bets</div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">Net Units / ROI</div>
            <div className="mt-1 text-sm font-mono font-black text-white">
              +{cs.netUnitsBefore}u →{' '}
              <span className="text-emerald-400">+{cs.netUnitsAfter}u</span>
            </div>
            <div className="text-[10px] text-emerald-300 font-mono">
              ROI {cs.roiBeforePct}% → {cs.roiAfterPct}%
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">Spread / Total MAE</div>
            <div className="mt-1 text-sm font-mono font-black text-white">
              {cs.spreadMaeBefore} → <span className="text-cyan-300">{cs.spreadMaeAfter}</span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono">
              Total MAE {cs.totalMaeBefore} → {cs.totalMaeAfter}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">Fantasy PPR MAE</div>
            <div className="mt-1 text-sm font-mono font-black text-white">
              {cs.fantasyMaeBefore} →{' '}
              <span className="text-emerald-400">{cs.fantasyMaeAfter}</span>
            </div>
            <div className="text-[10px] text-emerald-300 font-mono">
              -{round2Str(cs.fantasyMaeBefore - cs.fantasyMaeAfter)} pts/player
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">Windy Games Err</div>
            <div className="mt-1 text-sm font-mono font-black text-purple-300">
              {cs.windGameErrorReductionPct > 0 ? `-${cs.windGameErrorReductionPct}%` : 'Calibrated'}
            </div>
            <div className="text-[10px] text-slate-400 font-mono">6-Gate: {report.governanceEvaluation.verdict}</div>
          </div>
        </div>
      </section>

      {/* Dual Charts: Cumulative Units + Feature Adjustments */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="lg:col-span-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <TrendingUp size={15} className="text-emerald-400" />
              Weekly Cumulative Profit (Blind Baseline vs. Calibrated)
            </h3>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={weeklyChartData} margin={{ top: 10, right: 15, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="weekLabel" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line
                  type="monotone"
                  dataKey="baselineUnits"
                  name={`Baseline (${report.baselineVersion})`}
                  stroke="#94a3b8"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="calibratedUnits"
                  name={`Adjusted (${report.calibratedVersion})`}
                  stroke="#10b981"
                  strokeWidth={2.5}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Activity size={15} className="text-cyan-400" />
            Residual-Driven Weight Adjustments (% Change, Capped &lt;= 15%)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={featureBarData}
                margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" domain={[-16, 16]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={150}
                  tick={{ fill: '#cbd5e1', fontSize: 10 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <ReferenceLine x={0} stroke="#475569" />
                <Bar dataKey="relativeShiftPct" name="Relative Shift %">
                  {featureBarData.map((entry, idx) => (
                    <Cell
                      key={`wf-bar-${idx}`}
                      fill={entry.relativeShiftPct >= 0 ? '#10b981' : '#f59e0b'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Interactive Week 1–13 Blind vs Actual Drilldown */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {Array.from({ length: 13 }, (_, idx) => idx + 1).map((wk) => (
              <button
                key={wk}
                type="button"
                onClick={() => setSelectedWeek(wk)}
                className={`rounded-lg px-2.5 py-1 text-xs font-mono transition ${
                  selectedWeek === wk
                    ? 'bg-cyan-600 text-white font-bold'
                    : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                W{wk}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 p-1 text-xs font-mono">
            <button
              type="button"
              onClick={() => setViewMode('baseline')}
              className={`rounded px-2.5 py-1 ${
                viewMode === 'baseline' ? 'bg-slate-800 text-white font-bold' : 'text-slate-400'
              }`}
            >
              Blind Opening ({report.baselineVersion})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calibrated')}
              className={`rounded px-2.5 py-1 ${
                viewMode === 'calibrated' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-400'
              }`}
            >
              Post-Adjust ({report.calibratedVersion})
            </button>
          </div>
        </div>

        {activeWeekData && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/75 px-4 py-2.5 text-xs font-mono">
              <div className="flex items-center gap-2 text-cyan-300">
                <Hash size={13} />
                <span>
                  Week {activeWeekData.week} Locked Blind SHA-256:{' '}
                  <strong className="text-white">
                    {activeWeekData.blindPredictionHash.slice(0, 18)}...
                  </strong>
                </span>
              </div>
              <div className="text-slate-300">
                {activeWeekData.wins}W-{activeWeekData.losses}L ({activeWeekData.winRatePct}%) ·{' '}
                <span
                  className={
                    activeWeekData.netUnits >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'
                  }
                >
                  {activeWeekData.netUnits >= 0 ? `+${activeWeekData.netUnits}` : activeWeekData.netUnits}u
                </span>{' '}
                · Brier {activeWeekData.brierScore} · Fantasy MAE {activeWeekData.fantasyMaePpr}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                    <th className="py-2 pr-3">Matchup</th>
                    <th className="py-2 pr-3">Blind Spread Pick</th>
                    <th className="py-2 pr-3">Blind Total Pick</th>
                    <th className="py-2 pr-3">Actual Final</th>
                    <th className="py-2 pr-3">Props W/L</th>
                    <th className="py-2 pr-3">Fantasy (Blind vs Actual)</th>
                    <th className="py-2 text-right">Game Brier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {activeWeekData.games.map((g) => (
                    <tr key={g.gameId} className="hover:bg-slate-800/30">
                      <td className="py-2.5 pr-3 font-sans font-bold text-white">
                        {g.matchupLabel}{' '}
                        <span className="block font-mono text-[10px] font-normal text-slate-400">
                          {g.isDome ? 'Dome' : `${g.windMph} mph`} · Fair {g.blindFairSpreadHome} / {g.blindFairTotal}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="text-slate-200">{g.blindSpreadPick}</span>{' '}
                        <span
                          className={`ml-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            g.actualSpreadOutcome === 'WIN'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : g.actualSpreadOutcome === 'LOSS'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-slate-700 text-slate-300'
                          }`}
                        >
                          {g.actualSpreadOutcome}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="text-slate-200">{g.blindTotalPick}</span>{' '}
                        <span
                          className={`ml-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            g.actualTotalOutcome === 'WIN'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : g.actualTotalOutcome === 'LOSS'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-slate-700 text-slate-300'
                          }`}
                        >
                          {g.actualTotalOutcome}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-white">
                        {g.actualScoreLabel}{' '}
                        <span className="text-[10px] text-slate-400">(Tot {g.actualTotalPts})</span>
                      </td>
                      <td className="py-2.5 pr-3 text-cyan-300">
                        {g.propsWon}W-{g.propsLost}L
                      </td>
                      <td className="py-2.5 pr-3 font-sans text-[11px] text-slate-300">
                        {g.playerComparisons.map((pc) => (
                          <div key={pc.playerName}>
                            {pc.playerName}:{' '}
                            <span className="font-mono text-cyan-300">{pc.blindPpr}</span> →{' '}
                            <span className="font-mono text-white font-bold">{pc.actualPpr}</span> PPR
                          </div>
                        ))}
                      </td>
                      <td className="py-2.5 text-right font-bold text-emerald-300">{g.avgBrier}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Feature Adjustment Diagnostics + 6-Gate Verdict */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <GitBranch size={15} className="text-purple-400" />
            Feature Residual Calibration &amp; 6-Gate Governance Audit ({report.governanceEvaluation.verdict})
          </h3>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-0.5 text-[11px] font-mono font-bold text-emerald-300">
            <ShieldCheck size={12} /> {report.governanceEvaluation.gates.filter((g) => g.passed).length}/6 Gates Passed
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {report.governanceEvaluation.gates.map((gate) => (
            <div
              key={gate.gateId}
              className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-xs space-y-1"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">{gate.label}</span>
                <CheckCircle2
                  size={14}
                  className={gate.passed ? 'text-emerald-400' : 'text-rose-400'}
                />
              </div>
              <div className="font-mono text-[11px] text-cyan-300">
                {gate.observed} (req: {gate.threshold})
              </div>
              <div className="text-[11px] text-slate-400">{gate.detail}</div>
            </div>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                <th className="py-2 pr-3">Feature</th>
                <th className="py-2 pr-3 text-right">Opening Wt</th>
                <th className="py-2 pr-3 text-right">Adjusted Wt</th>
                <th className="py-2 pr-3 text-right">Shift %</th>
                <th className="py-2 pr-3">Action</th>
                <th className="py-2">Blind-vs-Actual Residual Finding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {report.featureDiagnostics.map((d) => (
                <tr key={d.feature}>
                  <td className="py-2 pr-3 font-sans font-semibold text-white">{d.label}</td>
                  <td className="py-2 pr-3 text-right text-slate-400">{d.openingWeight}</td>
                  <td className="py-2 pr-3 text-right font-bold text-cyan-300">{d.calibratedWeight}</td>
                  <td
                    className={`py-2 pr-3 text-right font-bold ${
                      d.relativeShiftPct > 0
                        ? 'text-emerald-400'
                        : d.relativeShiftPct < 0
                          ? 'text-amber-300'
                          : 'text-slate-400'
                    }`}
                  >
                    {d.relativeShiftPct > 0 ? `+${d.relativeShiftPct}%` : `${d.relativeShiftPct}%`}
                  </td>
                  <td className="py-2 pr-3">
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-200">
                      {d.recommendedDirection}
                    </span>
                  </td>
                  <td className="py-2 font-sans text-[11px] text-slate-300">{d.diagnosis}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function round2Str(val: number): string {
  return (Math.round(val * 100) / 100).toFixed(2);
}
