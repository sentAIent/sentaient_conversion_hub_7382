'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  Brain,
  CheckCircle2,
  Download,
  Eye,
  Lock,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import type {
  ExplainAccessTier,
  PredictionExplanationResponse,
  PredictionTargetType,
} from '@/lib/quant/predictionExplainabilityEngine';

interface PredictionExplainDrawerProps {
  targetId: string | null;
  targetType?: PredictionTargetType;
  clientTier: string;
  embedded?: boolean;
  onClose?: () => void;
}

interface DistributionChartDatum {
  label: string;
  x: number;
  densityPct: number;
  cumulativePct: number;
}

interface AttributionChartDatum {
  label: string;
  rawContribution: number;
  postShrinkageContribution: number;
  zScore: number;
}

interface StressChartDatum {
  scenario: string;
  projectedDelta: number;
  resultingEdgePct: number;
}

export function PredictionExplainDrawer({
  targetId,
  targetType,
  clientTier,
  embedded = false,
  onClose,
}: PredictionExplainDrawerProps) {
  const [previewTier, setPreviewTier] = useState<ExplainAccessTier | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isAdminCaller, setIsAdminCaller] = useState(false);
  const [payload, setPayload] = useState<PredictionExplanationResponse | null>(null);

  useEffect(() => {
    setPreviewTier(null);
  }, [targetId]);

  useEffect(() => {
    if (!targetId) {
      setPayload(null);
      return;
    }

    let cancelled = false;
    async function loadExplanation() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams({
          targetId: targetId!,
          clientTier: clientTier || 'Free',
        });
        if (targetType) {
          params.set('targetType', targetType);
        }
        if (previewTier) {
          params.set('previewTier', previewTier);
        }
        const res = await fetch(`/api/quant-ledger/explain?${params.toString()}`, {
          cache: 'no-store',
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || `Request failed (${res.status})`);
        }
        if (!cancelled) {
          setIsAdminCaller(Boolean(data.isAdminCaller));
          setPayload(data.explanation as PredictionExplanationResponse);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to load explanation');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadExplanation();
    return () => {
      cancelled = true;
    };
  }, [targetId, targetType, clientTier, previewTier]);

  const distributionData = useMemo<DistributionChartDatum[]>(() => {
    if (!payload?.premiumSummary?.distributionCurve) {
      return [];
    }
    return payload.premiumSummary.distributionCurve.map((pt) => ({
      label: pt.label,
      x: pt.x,
      densityPct: pt.densityPct,
      cumulativePct: pt.cumulativePct,
    }));
  }, [payload]);

  const attributionData = useMemo<AttributionChartDatum[]>(() => {
    if (!payload?.adminDeepDive?.featureAttributions) {
      return [];
    }
    return [...payload.adminDeepDive.featureAttributions]
      .sort((a, b) => a.significanceRank - b.significanceRank)
      .map((row) => ({
        label: row.label.length > 26 ? `${row.label.slice(0, 24)}..` : row.label,
        rawContribution: row.rawContribution,
        postShrinkageContribution: row.postShrinkageContribution,
        zScore: row.zScore,
      }));
  }, [payload]);

  const stressData = useMemo<StressChartDatum[]>(() => {
    if (!payload?.adminDeepDive?.sensitivityStressTests) {
      return [];
    }
    return payload.adminDeepDive.sensitivityStressTests.map((row) => ({
      scenario: row.scenario.length > 24 ? `${row.scenario.slice(0, 22)}..` : row.scenario,
      projectedDelta: row.projectedDelta,
      resultingEdgePct: row.resultingEdgePct,
    }));
  }, [payload]);

  function handleExportJson() {
    if (!payload) return;
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${payload.targetId.replace(/[^a-z0-9_-]+/gi, '_')}-explainability.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportCsv() {
    if (!payload?.adminDeepDive) return;
    const header = [
      'Rank',
      'Feature',
      'RawValue',
      'LeagueMean',
      'ZScore',
      'ChampionWeight',
      'ChallengerWeight',
      'RawContribution',
      'PostShrinkageContribution',
    ].join(',');
    const rows = payload.adminDeepDive.featureAttributions
      .slice()
      .sort((a, b) => a.significanceRank - b.significanceRank)
      .map((r) =>
        [
          r.significanceRank,
          `"${r.label}"`,
          r.rawValue,
          r.leagueMean,
          r.zScore,
          r.championWeight,
          r.challengerWeight,
          r.rawContribution,
          r.postShrinkageContribution,
        ].join(',')
      );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${payload.targetId.replace(/[^a-z0-9_-]+/gi, '_')}-shap-attributions.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!targetId) {
    return null;
  }

  const content = (
    <div className="flex flex-col gap-5 text-slate-100">
      {/* Header Bar */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
              {payload?.accessTier === 'admin' ? (
                <>
                  <Brain className="h-3.5 w-3.5" /> Admin Nth-Degree Glass-Box
                </>
              ) : payload?.accessTier === 'premium' ? (
                <>
                  <Sparkles className="h-3.5 w-3.5" /> Enterprise / Pro Thesis
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" /> Basic Summary
                </>
              )}
            </span>
            {payload && (
              <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-300">
                {payload.gameLabel} · {payload.kickoffLabel}
              </span>
            )}
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white">
            {payload?.title || 'Loading prediction analysis...'}
          </h2>
          {payload && <p className="text-sm text-slate-400">{payload.subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdminCaller && (
            <div
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 p-1 text-xs"
              aria-label="Admin role preview selector"
            >
              {(['admin', 'premium', 'basic'] as ExplainAccessTier[]).map((mode) => {
                const active = (payload?.accessTier || 'admin') === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPreviewTier(mode)}
                    className={`rounded-md px-2.5 py-1 font-medium capitalize transition ${
                      active
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {mode === 'premium' ? 'Enterprise' : mode}
                  </button>
                );
              })}
            </div>
          )}

          {payload?.adminDeepDive && (
            <>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" /> JSON
              </button>
            </>
          )}

          {!embedded && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close explanation panel"
              className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
          Compiling role-gated prediction explanation & simulation metrics...
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      {!loading && payload && (
        <>
          {/* Key Metric Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                {payload.primaryNumberLabel}
              </div>
              <div className="mt-1 text-base font-bold text-emerald-400">{payload.primaryNumber}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                {payload.marketReferenceLabel}
              </div>
              <div className="mt-1 text-base font-semibold text-white">{payload.marketReference}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Win Prob / Edge</div>
              <div className="mt-1 text-base font-bold text-cyan-300">
                {payload.winProbPct ?? 50}% ({(payload.edgePct ?? 0) > 0 ? '+' : ''}
                {payload.edgePct ?? 0}% EV)
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Conviction / Sizing</div>
              <div className="mt-1 text-base font-semibold text-amber-300">
                {payload.confidenceTier} · {payload.kellyUnits ?? 0.5}u Kelly
              </div>
            </div>
          </div>

          {/* Pre-Game 5-Pass Verification Receipt */}
          {payload.verificationReceipt && (
            <section className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                  5-Pass Pre-Game Audit: {payload.verificationReceipt.passesPassed}/
                  {payload.verificationReceipt.passesTotal} Passes Verified (
                  {payload.verificationReceipt.overallStatus})
                </span>
                <span className="font-mono text-[11px] text-slate-300">
                  Game Δ Spread {payload.verificationReceipt.gameSpreadDelta > 0 ? '+' : ''}
                  {payload.verificationReceipt.gameSpreadDelta} · Total{' '}
                  {payload.verificationReceipt.gameTotalDelta > 0 ? '+' : ''}
                  {payload.verificationReceipt.gameTotalDelta}
                  {payload.verificationReceipt.playerNetPprDelta !== 0
                    ? ` · Player ${payload.verificationReceipt.playerNetPprDelta > 0 ? '+' : ''}${payload.verificationReceipt.playerNetPprDelta} PPR`
                    : ''}
                </span>
              </div>
              {payload.verificationReceipt.relevantInjuries.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {payload.verificationReceipt.relevantInjuries.slice(0, 4).map((inj, idx) => (
                    <span
                      key={idx}
                      title={inj.impactNote}
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] ${
                        inj.side === 'OFFENSE'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-purple-500/15 text-purple-300'
                      }`}
                    >
                      {inj.side}: {inj.team} {inj.position} {inj.playerName} ({inj.status})
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 1. BASIC TIER SECTION (Visible to all roles) */}
          <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                {payload.accessTier === 'basic'
                  ? 'Key Prediction Takeaways (Basic Summary)'
                  : 'Core Summary'}
              </h3>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                {payload.basic.confidenceBadge}
              </span>
            </div>
            <ul className="space-y-2 text-sm text-slate-200">
              {payload.basic.bullets.map((bullet, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            {payload.accessTier === 'basic' && payload.basic.upgradePrompt && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo-500/30 bg-indigo-950/30 p-3 text-xs text-indigo-200">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 shrink-0 text-indigo-400" />
                  <span>{payload.basic.upgradePrompt}</span>
                </div>
                <Link
                  href="/pricing"
                  className="rounded-md bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-500"
                >
                  Unlock Enterprise Analytics
                </Link>
              </div>
            )}
          </section>

          {/* 2. ENTERPRISE / PREMIUM SUMMARY (Redacted for Basic) */}
          {payload.premiumSummary && (
            <div className="space-y-4">
              <section className="rounded-xl border border-cyan-500/30 bg-slate-900/60 p-4">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-cyan-300">
                  <TrendingUp className="h-4 w-4" /> Executive Matchup Thesis
                </h3>
                <p className="text-sm leading-relaxed text-slate-200">
                  {payload.premiumSummary.executiveThesis}
                </p>
              </section>

              {/* Outcome Distribution Chart (Premium & Admin) */}
              <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">
                    Calibrated Outcome Density vs Market Line ({payload.premiumSummary.distributionUnit})
                  </h3>
                  <span className="text-xs text-slate-400">
                    Book Line Marker: {payload.premiumSummary.bookLineMarker} {payload.premiumSummary.distributionUnit}
                  </span>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    {payload.adminDeepDive ? (
                      <ComposedChart data={distributionData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis
                          dataKey="x"
                          type="number"
                          domain={['dataMin', 'dataMax']}
                          tick={{ fill: '#94a3b8', fontSize: 11 }}
                        />
                        <YAxis yAxisId="left" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                        <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fill: '#38bdf8', fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#334155',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Area
                          yAxisId="left"
                          type="monotone"
                          dataKey="densityPct"
                          name="Density Weight %"
                          stroke="#10b981"
                          fill="#10b981"
                          fillOpacity={0.22}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="cumulativePct"
                          name="Cumulative CDF %"
                          stroke="#38bdf8"
                          strokeWidth={2}
                          dot={false}
                        />
                        <ReferenceLine
                          yAxisId="left"
                          x={payload.premiumSummary.bookLineMarker}
                          stroke="#f59e0b"
                          strokeDasharray="4 4"
                        />
                      </ComposedChart>
                    ) : (
                      <AreaChart data={distributionData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis
                          dataKey="x"
                          type="number"
                          domain={['dataMin', 'dataMax']}
                          tick={{ fill: '#94a3b8', fontSize: 11 }}
                        />
                        <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#334155',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="densityPct"
                          name="Probability Density"
                          stroke="#06b6d4"
                          fill="#06b6d4"
                          fillOpacity={0.25}
                        />
                        <ReferenceLine
                          x={payload.premiumSummary.bookLineMarker}
                          stroke="#f59e0b"
                          strokeDasharray="4 4"
                        />
                      </AreaChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </section>

              {/* Matchup Drivers Data Table */}
              <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <h3 className="mb-3 text-sm font-semibold text-white">
                  Structured Matchup Stat Drivers
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2 pr-3 font-medium">Metric</th>
                        <th className="py-2 pr-3 font-medium">Subject</th>
                        <th className="py-2 pr-3 font-medium">Opp / Env</th>
                        <th className="py-2 pr-3 font-medium">League Avg</th>
                        <th className="py-2 font-medium">Edge Signal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {payload.premiumSummary.matchupDrivers.map((row) => (
                        <tr key={row.metric}>
                          <td className="py-2 pr-3 font-medium text-slate-200">{row.metric}</td>
                          <td className="py-2 pr-3 font-mono text-white">{row.subjectValue}</td>
                          <td className="py-2 pr-3 text-slate-300">{row.opponentOrBaseline}</td>
                          <td className="py-2 pr-3 text-slate-400">{row.leagueAvg}</td>
                          <td className="py-2">
                            <span
                              className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${
                                row.direction === 'FAVORABLE'
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : row.direction === 'HEADWIND'
                                    ? 'bg-rose-500/15 text-rose-300'
                                    : 'bg-slate-700/60 text-slate-300'
                              }`}
                            >
                              {row.advantageLabel}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Multi-Format Fantasy Comparison Table if Fantasy Projection */}
              {payload.premiumSummary.fantasyFormatSummary && (
                <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                  <h3 className="mb-3 text-sm font-semibold text-white">
                    Multi-Format Scoring Projection Matrix
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400">
                          <th className="py-2 pr-3">Scoring Format</th>
                          <th className="py-2 pr-3">Projected Pts</th>
                          <th className="py-2 pr-3">P10 Floor</th>
                          <th className="py-2 pr-3">P90 Ceiling</th>
                          <th className="py-2">Salary Value / Note</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {payload.premiumSummary.fantasyFormatSummary.map((row) => (
                          <tr key={row.format}>
                            <td className="py-2 pr-3 font-medium text-slate-200">{row.format}</td>
                            <td className="py-2 pr-3 font-bold text-emerald-400">{row.projection}</td>
                            <td className="py-2 pr-3 text-slate-300">{row.floorP10}</td>
                            <td className="py-2 pr-3 text-cyan-300">{row.ceilingP90}</td>
                            <td className="py-2 text-slate-300">{row.salaryValue}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* Risk Factors */}
              <section className="rounded-xl border border-amber-500/30 bg-amber-950/15 p-4">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-300">
                  <AlertTriangle className="h-4 w-4" /> Key Risk & Variance Factors
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {payload.premiumSummary.riskFactors.map((risk, idx) => (
                    <li key={idx}>• {risk}</li>
                  ))}
                </ul>
              </section>
            </div>
          )}

          {/* 3. ADMIN NTH-DEGREE GLASS-BOX AUTOPSY (Strictly Server-Verified Admin Only) */}
          {payload.adminDeepDive && (
            <div className="space-y-5 border-t border-indigo-500/40 pt-5">
              {/* Model Governance Header */}
              <div className="rounded-xl border border-indigo-500/40 bg-indigo-950/20 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-indigo-300">
                    <ShieldCheck className="h-4 w-4" /> Nth-Degree Internal Model Telemetry & Priors
                  </h3>
                  <span className="text-xs text-indigo-200">
                    Cooldown Lock Until: {payload.adminDeepDive.modelMetadata.cooldownUntil.slice(0, 10)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div>
                    <div className="text-slate-400">Champion Active</div>
                    <div className="font-mono font-semibold text-white">
                      {payload.adminDeepDive.modelMetadata.championVersion}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Shadow Challenger</div>
                    <div className="font-mono font-semibold text-amber-300">
                      {payload.adminDeepDive.modelMetadata.challengerVersion}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Market Shrinkage Prior</div>
                    <div className="font-mono font-semibold text-cyan-300">
                      {payload.adminDeepDive.modelMetadata.shrinkagePriorApplied}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">PSI Drift / Sample</div>
                    <div className="font-mono font-semibold text-emerald-300">
                      PSI {payload.adminDeepDive.modelMetadata.calibrationPsi} · n=
                      {payload.adminDeepDive.modelMetadata.effectiveSampleSize}
                    </div>
                  </div>
                </div>
              </div>

              {/* 6-Stage Reasoning Chain Ledger */}
              <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                  <Brain className="h-4 w-4 text-purple-400" />
                  Step-by-Step Model Reasoning Chain (6 Stages)
                </h3>
                <div className="space-y-3">
                  {payload.adminDeepDive.reasoningChain.map((stage) => (
                    <div
                      key={stage.step}
                      className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-purple-300">
                          Stage {stage.step}: {stage.stage}
                        </span>
                        <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
                          {stage.intermediateValue}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-cyan-300">{stage.mathFormula}</div>
                      <p className="mt-1.5 text-slate-300">{stage.narrative}</p>
                      <div className="mt-1 text-[11px] text-slate-400">
                        Effect: <span className="text-slate-200">{stage.confidenceEffect}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 12-Feature SHAP Attribution Chart + Full Table */}
              <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                  <Activity className="h-4 w-4 text-emerald-400" />
                  12-Factor Feature Attributions (Raw vs Post-Shrinkage SHAP)
                </h3>
                <div className="mb-4 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      layout="vertical"
                      data={attributionData}
                      margin={{ top: 5, right: 20, left: 30, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} />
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
                      <Bar dataKey="postShrinkageContribution" name="Post-Shrinkage Contribution">
                        {attributionData.map((entry, idx) => (
                          <Cell
                            key={`attr-${idx}`}
                            fill={entry.postShrinkageContribution >= 0 ? '#10b981' : '#f43f5e'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2 pr-2">#</th>
                        <th className="py-2 pr-2">Feature</th>
                        <th className="py-2 pr-2">Raw Val</th>
                        <th className="py-2 pr-2">Lg Mean</th>
                        <th className="py-2 pr-2">z-Score</th>
                        <th className="py-2 pr-2">Champ Wt</th>
                        <th className="py-2 pr-2">Shadow Wt</th>
                        <th className="py-2 pr-2">Raw SHAP</th>
                        <th className="py-2">Post-Shrink</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {payload.adminDeepDive.featureAttributions
                        .slice()
                        .sort((a, b) => a.significanceRank - b.significanceRank)
                        .map((row) => (
                          <tr key={row.feature} title={row.rationale}>
                            <td className="py-1.5 pr-2 font-mono text-slate-400">{row.significanceRank}</td>
                            <td className="py-1.5 pr-2 font-medium text-slate-200">{row.label}</td>
                            <td className="py-1.5 pr-2 font-mono text-white">
                              {row.rawValue} {row.unit}
                            </td>
                            <td className="py-1.5 pr-2 font-mono text-slate-400">{row.leagueMean}</td>
                            <td
                              className={`py-1.5 pr-2 font-mono ${
                                row.zScore >= 0 ? 'text-emerald-300' : 'text-rose-300'
                              }`}
                            >
                              {row.zScore > 0 ? `+${row.zScore}` : row.zScore}
                            </td>
                            <td className="py-1.5 pr-2 font-mono text-cyan-300">{row.championWeight}</td>
                            <td className="py-1.5 pr-2 font-mono text-amber-300">{row.challengerWeight}</td>
                            <td className="py-1.5 pr-2 font-mono text-slate-300">
                              {row.rawContribution > 0 ? `+${row.rawContribution}` : row.rawContribution}
                            </td>
                            <td
                              className={`py-1.5 font-mono font-semibold ${
                                row.postShrinkageContribution >= 0 ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {row.postShrinkageContribution > 0
                                ? `+${row.postShrinkageContribution}`
                                : row.postShrinkageContribution}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Champion vs Shadow Challenger & Quantile Table */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-xs">
                  <h3 className="mb-2 text-sm font-semibold text-white">
                    Champion vs Shadow Challenger Expectation
                  </h3>
                  <div className="mb-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-950 p-3">
                    <div>
                      <div className="text-slate-400">Champion Proj</div>
                      <div className="font-mono text-sm font-bold text-white">
                        {payload.adminDeepDive.championVsChallenger.championProjection} (
                        {payload.adminDeepDive.championVsChallenger.championProbPct}%)
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Shadow Proj</div>
                      <div className="font-mono text-sm font-bold text-amber-300">
                        {payload.adminDeepDive.championVsChallenger.challengerProjection} (
                        {payload.adminDeepDive.championVsChallenger.challengerProbPct}%)
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Prob Delta</div>
                      <div className="font-mono text-sm font-bold text-cyan-300">
                        {payload.adminDeepDive.championVsChallenger.probDeltaPct > 0 ? '+' : ''}
                        {payload.adminDeepDive.championVsChallenger.probDeltaPct}%
                      </div>
                    </div>
                  </div>
                  <ul className="space-y-1 text-slate-300">
                    {payload.adminDeepDive.championVsChallenger.weightDivergenceNotes.map((n, i) => (
                      <li key={i}>• {n}</li>
                    ))}
                  </ul>
                </section>

                <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-xs">
                  <h3 className="mb-2 text-sm font-semibold text-white">
                    Full Quantile Tail Table (P5–P95)
                  </h3>
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-1.5 pr-2">Pct</th>
                        <th className="py-1.5 pr-2">Band</th>
                        <th className="py-1.5 pr-2">Outcome</th>
                        <th className="py-1.5">vs Book Line</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {payload.adminDeepDive.fullPercentileTable.map((q) => (
                        <tr key={q.percentile}>
                          <td className="py-1.5 pr-2 font-mono font-semibold text-cyan-300">
                            {q.percentile}
                          </td>
                          <td className="py-1.5 pr-2 text-slate-300">{q.label}</td>
                          <td className="py-1.5 pr-2 font-mono font-bold text-white">{q.value}</td>
                          <td
                            className={`py-1.5 font-mono ${
                              q.vsLineDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {q.vsLineDelta > 0 ? `+${q.vsLineDelta}` : q.vsLineDelta}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </div>

              {/* 6-Scenario Sensitivity & Stress-Test Tornado */}
              <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <h3 className="mb-3 text-sm font-semibold text-white">
                  Sensitivity & Shock Stress-Test Scenarios (6 Counterfactuals)
                </h3>
                <div className="mb-4 h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      layout="vertical"
                      data={stressData}
                      margin={{ top: 5, right: 20, left: 30, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <YAxis
                        type="category"
                        dataKey="scenario"
                        width={165}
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
                      <Bar dataKey="projectedDelta" name="Projection Shift">
                        {stressData.map((entry, idx) => (
                          <Cell
                            key={`stress-${idx}`}
                            fill={entry.projectedDelta >= 0 ? '#06b6d4' : '#f59e0b'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2 pr-2">Stress Scenario</th>
                        <th className="py-2 pr-2">Assumption</th>
                        <th className="py-2 pr-2">Delta</th>
                        <th className="py-2 pr-2">New Proj</th>
                        <th className="py-2 pr-2">New Win%</th>
                        <th className="py-2">New Edge%</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {payload.adminDeepDive.sensitivityStressTests.map((sc) => (
                        <tr key={sc.scenarioId}>
                          <td className="py-1.5 pr-2 font-medium text-slate-200">{sc.scenario}</td>
                          <td className="py-1.5 pr-2 text-slate-400">{sc.assumptionDelta}</td>
                          <td className="py-1.5 pr-2 font-mono text-amber-300">
                            {sc.projectedDelta > 0 ? `+${sc.projectedDelta}` : sc.projectedDelta}
                          </td>
                          <td className="py-1.5 pr-2 font-mono text-white">{sc.resultingProjection}</td>
                          <td className="py-1.5 pr-2 font-mono text-cyan-300">{sc.resultingWinProbPct}%</td>
                          <td
                            className={`py-1.5 font-mono font-semibold ${
                              sc.resultingEdgePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {sc.resultingEdgePct > 0 ? `+${sc.resultingEdgePct}` : sc.resultingEdgePct}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Historical Analogues & Failure Modes */}
              <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-xs">
                <h3 className="mb-3 text-sm font-semibold text-white">
                  Historical Analogues & Failure Mode Guards
                </h3>
                <div className="mb-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                  {payload.adminDeepDive.historicalAnalogues.map((ana) => (
                    <div
                      key={ana.analogueId}
                      className="rounded-lg border border-slate-800 bg-slate-950 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-cyan-300">{ana.seasonWeek}</span>
                        <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 font-mono text-[10px] text-indigo-300">
                          {ana.similarityPct}% match
                        </span>
                      </div>
                      <div className="mt-1 font-medium text-white">{ana.matchup}</div>
                      <div className="mt-1 text-emerald-400">{ana.actualOutcome}</div>
                      <p className="mt-1.5 text-slate-400">{ana.failureOrSuccessNote}</p>
                    </div>
                  ))}
                </div>
                <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 p-3 text-rose-200">
                  <div className="mb-1 font-semibold uppercase tracking-wider text-rose-300">
                    Monitored Model Failure Modes
                  </div>
                  <ul className="space-y-1">
                    {payload.adminDeepDive.failureModes.map((fm, idx) => (
                      <li key={idx}>• {fm}</li>
                    ))}
                  </ul>
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );

  if (embedded) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-2xl">
        {content}
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Prediction Explainability Inspector"
    >
      <div className="h-full w-full max-w-5xl overflow-y-auto border-l border-slate-800 bg-slate-950 p-6 shadow-2xl">
        {content}
      </div>
    </div>
  );
}
