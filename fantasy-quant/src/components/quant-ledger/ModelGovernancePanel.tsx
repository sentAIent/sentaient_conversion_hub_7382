'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  GitBranch,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import {
  ModelChangeLogEntry,
  ModelPromotionEvaluation,
  ModelVersionRecord,
  WEIGHT_LABELS,
} from '@/lib/quant/modelGovernanceEngine';

interface ModelGovernancePanelProps {
  championModel: ModelVersionRecord;
  shadowChallenger: ModelVersionRecord;
  challengerReadiness: ModelPromotionEvaluation;
  canaryStatus: { shouldRollback: boolean; reason: string };
  changeLogs: ModelChangeLogEntry[];
}

const VERDICT_BADGE: Record<ModelChangeLogEntry['verdict'], string> = {
  PROMOTED: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  REJECTED_COOLDOWN_LOCK: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  REJECTED_INSUFFICIENT_SAMPLE: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
  REJECTED_NOT_SIGNIFICANT: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  REJECTED_INSUFFICIENT_EDGE: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  REJECTED_EXCESSIVE_WEIGHT_SHIFT: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
};

export function ModelGovernancePanel({
  championModel,
  shadowChallenger,
  challengerReadiness,
  canaryStatus,
  changeLogs,
}: ModelGovernancePanelProps) {
  const [simSample, setSimSample] = useState(shadowChallenger.liveMetrics.sampleBets);
  const [simGames, setSimGames] = useState(shadowChallenger.liveMetrics.completedGames);
  const [simBrierGain, setSimBrierGain] = useState(0.005);
  const [simDaysSincePromo, setSimDaysSincePromo] = useState(27);
  const [simEval, setSimEval] = useState<ModelPromotionEvaluation>(challengerReadiness);
  const [runningSim, setRunningSim] = useState(false);

  const runDryGovernanceEval = async () => {
    setRunningSim(true);
    try {
      const res = await fetch('/api/quant-ledger/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dryRun: true,
          targetVersion: shadowChallenger.version,
          liveSampleSize: simSample,
          completedGames: simGames,
          meanBrierDiff: simBrierGain,
          stdBrierDiff: 0.032,
          fantasyMaeImprovement: 0.28,
          daysSinceLastPromotion: simDaysSincePromo,
        }),
      });
      const json = await res.json();
      if (res.ok && json.evaluation) {
        setSimEval(json.evaluation);
      }
    } finally {
      setRunningSim(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Champion + Shadow Status Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900/85 border border-emerald-500/35 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                Production Champion Model
              </div>
              <h3 className="text-xl font-black text-white mt-0.5">{championModel.version}</h3>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-xs font-mono font-bold text-emerald-300 flex items-center gap-1.5">
              <ShieldCheck size={14} /> LIVE PRODUCTION
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2 text-xs font-mono">
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-500">Live Brier</div>
              <div className="text-sm font-bold text-white">{championModel.liveMetrics.brierScore}</div>
            </div>
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-500">Live ROI</div>
              <div className="text-sm font-bold text-emerald-400">+{championModel.liveMetrics.roiPct}%</div>
            </div>
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-500">Avg CLV</div>
              <div className="text-sm font-bold text-cyan-300">+{championModel.liveMetrics.avgClvPct}%</div>
            </div>
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-500">PPR MAE</div>
              <div className="text-sm font-bold text-amber-300">{championModel.liveMetrics.fantasyMaePpr}</div>
            </div>
          </div>

          <div className="text-[11px] font-mono text-slate-300 bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
            <span>Canary Guard: {canaryStatus.reason}</span>
            <span className="text-emerald-400 font-bold shrink-0">NOMINAL</span>
          </div>
        </div>

        {/* Shadow Challenger + Cooldown */}
        <div className="bg-slate-900/85 border border-cyan-500/30 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                Shadow Challenger Candidate <QuantTooltip termKey="challenger_shadow_test" />
              </div>
              <h3 className="text-xl font-black text-white mt-0.5">{shadowChallenger.version}</h3>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-xs font-mono font-bold text-cyan-300 flex items-center gap-1.5">
              <Lock size={13} /> {simEval.approved ? 'READY FOR PROMOTION' : 'GATED IN SHADOW'}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2 text-xs font-mono">
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-500">Shadow Bets</div>
              <div className="text-sm font-bold text-white">{shadowChallenger.liveMetrics.sampleBets} / 150</div>
            </div>
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-500">Games Seen</div>
              <div className="text-sm font-bold text-white">{shadowChallenger.liveMetrics.completedGames} / 28</div>
            </div>
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-500">Shadow Brier</div>
              <div className="text-sm font-bold text-emerald-400">{shadowChallenger.liveMetrics.brierScore}</div>
            </div>
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-500">PPR MAE</div>
              <div className="text-sm font-bold text-amber-300">{shadowChallenger.liveMetrics.fantasyMaePpr}</div>
            </div>
          </div>

          <p className="text-xs text-slate-400">{shadowChallenger.notes}</p>
        </div>
      </div>

      {/* 6-Gate Statistical Significance & Anti-Churn Governance Matrix */}
      <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sliders size={16} className="text-purple-400" /> 6-Gate Anti-Churn &amp; Statistical Confidence Matrix
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
              Every candidate change must clear all 6 gates (<QuantTooltip termKey="model_cooldown_gate" />, sample power, 95% confidence CI, material edge, and ≤15% weight step).
            </p>
          </div>
          <span className={`px-3 py-1 rounded-lg border text-xs font-mono font-bold ${VERDICT_BADGE[simEval.verdict]}`}>
            {simEval.verdict}
          </span>
        </div>

        {/* Interactive Governance What-If Simulator */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 bg-slate-950/75 border border-slate-800 rounded-xl p-3.5 items-end">
          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-1">Graded Bets (N &gt;= 150)</label>
            <input
              type="number"
              value={simSample}
              onChange={(e) => setSimSample(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-1">Completed Games (&gt;= 28)</label>
            <input
              type="number"
              value={simGames}
              onChange={(e) => setSimGames(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-1">Mean Brier Gain (&gt;= 0.004)</label>
            <input
              type="number"
              step="0.001"
              value={simBrierGain}
              onChange={(e) => setSimBrierGain(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-1">Days Since Promo (&gt;= 21)</label>
            <input
              type="number"
              value={simDaysSincePromo}
              onChange={(e) => setSimDaysSincePromo(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-white"
            />
          </div>
          <button
            type="button"
            disabled={runningSim}
            onClick={runDryGovernanceEval}
            className="w-full py-2 px-3 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-mono font-bold transition-colors"
          >
            {runningSim ? 'Evaluating...' : 'Test Proposal Gates'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {simEval.gates.map((gate) => (
            <div
              key={gate.gateId}
              className={`border rounded-xl p-3.5 space-y-1.5 ${
                gate.passed
                  ? 'bg-emerald-950/20 border-emerald-500/30'
                  : 'bg-rose-950/20 border-rose-500/35'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">{gate.label}</span>
                <span className={`text-[10px] font-mono font-black flex items-center gap-1 ${gate.passed ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {gate.passed ? <CheckCircle2 size={12} /> : <ShieldAlert size={12} />}
                  {gate.passed ? 'PASS' : 'BLOCKED'}
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-300">Observed: {gate.observed}</div>
              <div className="text-[10px] font-mono text-slate-400">Required: {gate.threshold}</div>
              <p className="text-[11px] text-slate-400">{gate.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Immutable Model Change Log + Ongoing Post-Change Performance Impact */}
      <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4 overflow-x-auto">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <GitBranch size={16} className="text-cyan-400" /> Immutable Model Change Audit Log &amp; Post-Change Performance Tracking
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Every approved change and every blocked tuning attempt is permanently logged alongside exact weight diffs and live Pre vs Post Brier, ROI, CLV, and PPR MAE.
          </p>
        </div>

        <table className="w-full text-xs font-mono">
          <thead>
            <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
              <th className="py-2.5 px-2 text-left">Release / Proposal</th>
              <th className="py-2.5 px-2 text-left">Verdict &amp; Confidence</th>
              <th className="py-2.5 px-2 text-left">Feature Weight Diffs</th>
              <th className="py-2.5 px-2 text-right">Pre → Post Brier</th>
              <th className="py-2.5 px-2 text-right">Pre → Post ROI</th>
              <th className="py-2.5 px-2 text-right">Pre → Post MAE</th>
              <th className="py-2.5 px-2 text-left">Ongoing Status</th>
            </tr>
          </thead>
          <tbody>
            {changeLogs.map((log) => (
              <tr key={log.proposalId} className="border-b border-slate-800/50 align-top">
                <td className="py-3 px-2">
                  <div className="font-bold text-white">{log.fromVersion} → {log.toVersion}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{log.timestamp.slice(0, 10)} · {log.trigger}</div>
                  <p className="font-sans text-[11px] text-slate-400 mt-1 max-w-xs">{log.rationale}</p>
                </td>
                <td className="py-3 px-2">
                  <span className={`inline-block px-2 py-0.5 rounded border text-[9px] font-bold ${VERDICT_BADGE[log.verdict]}`}>
                    {log.verdict}
                  </span>
                  <div className="text-[10px] text-slate-400 mt-1">
                    N={log.hypothesisStats.sampleBets} · p={log.hypothesisStats.pValue} · {log.gatesPassed}/{log.gatesTotal} gates
                  </div>
                </td>
                <td className="py-3 px-2">
                  <div className="space-y-1">
                    {log.weightDiffs.map((wd) => (
                      <div key={wd.feature} className="text-[10px]">
                        <span className="text-slate-300">{wd.label}:</span>{' '}
                        <span className="text-cyan-300">
                          {wd.fromWeight} → {wd.toWeight} ({wd.absoluteDelta >= 0 ? '+' : ''}{wd.absoluteDelta})
                        </span>
                      </div>
                    ))}
                  </div>
                </td>
                <td className="py-3 px-2 text-right">
                  {log.postChangeTracking.preChangeBrier} →{' '}
                  <span className="text-emerald-400 font-bold">
                    {log.postChangeTracking.postChangeBrier ?? 'BLOCKED'}
                  </span>
                </td>
                <td className="py-3 px-2 text-right">
                  +{log.postChangeTracking.preChangeRoiPct}% →{' '}
                  <span className="text-emerald-400 font-bold">
                    {log.postChangeTracking.postChangeRoiPct != null ? `+${log.postChangeTracking.postChangeRoiPct}%` : '—'}
                  </span>
                </td>
                <td className="py-3 px-2 text-right">
                  {log.postChangeTracking.preChangeMaePpr} →{' '}
                  <span className="text-amber-300 font-bold">
                    {log.postChangeTracking.postChangeMaePpr ?? '—'}
                  </span>
                </td>
                <td className="py-3 px-2">
                  <div className="text-[10px] font-bold text-white">{log.postChangeTracking.netVerdict}</div>
                  <div className="text-[10px] text-slate-400">{log.postChangeTracking.weeksObserved} ({log.postChangeTracking.gradedBetsSinceChange} bets)</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Active Production Feature Weight Vector */}
      <section className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5">
        <h3 className="text-sm font-bold text-white mb-3">Active Champion Feature Weights ({championModel.version})</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {(Object.entries(championModel.weights) as Array<[keyof typeof WEIGHT_LABELS, number]>).map(([k, val]) => {
            const shadowVal = shadowChallenger.weights[k];
            const delta = Math.round((shadowVal - val) * 1000) / 1000;
            return (
              <div key={k} className="bg-slate-950/80 border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] font-mono text-slate-400">{WEIGHT_LABELS[k]}</div>
                <div className="mt-1 flex items-baseline justify-between font-mono">
                  <span className="text-sm font-black text-white">{val.toFixed(3)}</span>
                  <span className={`text-[10px] ${delta === 0 ? 'text-slate-500' : 'text-cyan-300'}`}>
                    Shadow: {shadowVal.toFixed(3)} ({delta > 0 ? '+' : ''}{delta})
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
