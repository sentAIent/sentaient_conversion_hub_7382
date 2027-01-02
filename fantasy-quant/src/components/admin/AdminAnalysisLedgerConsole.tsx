'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  GitCompare,
  Lock,
  PlusCircle,
  Search,
  Shield,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  type AdminAnalysisLedgerState,
  type DefensiveSystemProfile,
  searchRunningTakeaways,
  type TakeawayCategory,
  type TakeawayChangeStage,
  type TakeawayDomainGroup,
  type TakeawaySearchHit,
  type TakeawaySeverity,
  type TakeawayStatus,
} from '@/lib/quant/adminComparisonLedgerEngine';
import type { DiscrepancyReportRecord } from '@/lib/quant/discrepancyResolutionEngine';
import type { Week15MultiModelState } from '@/lib/quant/week15MultiModelEngine';
import type { AutonomousWeekSlate } from '@/lib/quant/autonomousWeeklyEngine';
import type { WeeklyAutopilotStatus } from '@/lib/quant/quantLedgerStore';
import type { WeeklyModelDiagnosticReport } from '@/lib/quant/weeklyModelDiagnosticEngine';
import { Week15MultiModelBoard } from '@/components/quant-ledger/Week15MultiModelBoard';

interface AdminAnalysisLedgerConsoleProps {
  initialState: AdminAnalysisLedgerState;
  defensiveSystems: DefensiveSystemProfile[];
  initialDiscrepancyReports?: DiscrepancyReportRecord[];
  initialWeek15State?: Week15MultiModelState | null;
  initialAutopilotStatus?: WeeklyAutopilotStatus | null;
  initialWeeklyDiagnostics?: WeeklyModelDiagnosticReport[];
  initialAutonomousSlates?: AutonomousWeekSlate[];
}

type ConsoleTab = 'weeklySlates' | 'week15' | 'diagnostics' | 'takeaways' | 'comparison' | 'defenses' | 'discrepancies';

const SEVERITY_STYLES: Record<TakeawaySeverity, string> = {
  CRITICAL: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  HIGH: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  MEDIUM: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  INFO: 'bg-slate-800 text-slate-300 border-slate-700',
};

const STATUS_STYLES: Record<TakeawayStatus, string> = {
  OPEN: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  TESTING: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35',
  ADOPTED_IN_MODEL: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  ARCHIVED: 'bg-slate-800 text-slate-400 border-slate-700',
};

export function AdminAnalysisLedgerConsole({
  initialState,
  defensiveSystems,
  initialDiscrepancyReports = [],
  initialWeek15State = null,
  initialAutopilotStatus = null,
  initialWeeklyDiagnostics = [],
  initialAutonomousSlates = [],
}: AdminAnalysisLedgerConsoleProps) {
  const [state, setState] = useState<AdminAnalysisLedgerState>(initialState);
  const [week15State, setWeek15State] = useState<Week15MultiModelState | null>(
    initialWeek15State
  );
  const [autopilotStatus, setAutopilotStatus] = useState<WeeklyAutopilotStatus | null>(
    initialAutopilotStatus
  );
  const [weeklyDiagnostics, setWeeklyDiagnostics] = useState<WeeklyModelDiagnosticReport[]>(
    initialWeeklyDiagnostics
  );
  const [selectedDiagReportId, setSelectedDiagReportId] = useState<string>(
    initialWeeklyDiagnostics[0]?.reportId || ''
  );
  const [selectedSlateKey, setSelectedSlateKey] = useState<string>(
    initialAutonomousSlates[0]?.slateKey || ''
  );
  const [runningAutopilot, setRunningAutopilot] = useState<boolean>(false);
  const [w15GameId, setW15GameId] = useState<string>(
    initialWeek15State?.gameComparisons.find((g) => g.status !== 'FINAL')?.gameId ||
      initialWeek15State?.gameComparisons[0]?.gameId ||
      ''
  );
  const [w15AwayScore, setW15AwayScore] = useState<number>(24);
  const [w15HomeScore, setW15HomeScore] = useState<number>(20);
  const [w15Grading, setW15Grading] = useState<boolean>(false);
  const [discrepancyReports] = useState<DiscrepancyReportRecord[]>(initialDiscrepancyReports);
  const [activeTab, setActiveTab] = useState<ConsoleTab>(
    initialAutonomousSlates.length > 0 ? 'weeklySlates' : initialWeek15State ? 'week15' : 'takeaways'
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [domainFilter, setDomainFilter] = useState<'ALL' | TakeawayDomainGroup>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | TakeawayCategory>('ALL');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | TakeawaySeverity>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TakeawayStatus>('ALL');
  const [sortBy, setSortBy] = useState<'RELEVANCE_THEN_RECENCY' | 'RECENCY' | 'SEVERITY' | 'ROI_IMPACT'>('RELEVANCE_THEN_RECENCY');
  const [selectedGameId, setSelectedGameId] = useState<string>(
    initialState.gameComparisons.find((g) => g.status !== 'FINAL')?.gameId ||
      initialState.gameComparisons[0]?.gameId ||
      ''
  );
  const [gradeAwayScore, setGradeAwayScore] = useState<number>(21);
  const [gradeHomeScore, setGradeHomeScore] = useState<number>(24);
  const [gradeNotes, setGradeNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  // New takeaway form state
  const [newTitle, setNewTitle] = useState('');
  const [newDomainGroup, setNewDomainGroup] = useState<TakeawayDomainGroup>('FEATURE_WEIGHTS');
  const [newCategory, setNewCategory] = useState<TakeawayCategory>('DC_SCHEME_RESILIENCE');
  const [newStage, setNewStage] = useState<TakeawayChangeStage>('W14_TNF_POSTGAME_V2');
  const [newSeverity, setNewSeverity] = useState<TakeawaySeverity>('HIGH');
  const [newGameId, setNewGameId] = useState<string>('');
  const [newObservation, setNewObservation] = useState('');
  const [newRootCause, setNewRootCause] = useState('');
  const [newEvidence, setNewEvidence] = useState('');
  const [newActionRule, setNewActionRule] = useState('');
  const [newTags, setNewTags] = useState('');
  const [newFeatures, setNewFeatures] = useState('');
  const [newModules, setNewModules] = useState('');
  const [newPredSummary, setNewPredSummary] = useState('');
  const [newProfitSummary, setNewProfitSummary] = useState('');

  const searchResult = useMemo(() => {
    return searchRunningTakeaways(state.runningTakeaways, {
      q: searchQuery,
      domainGroup: domainFilter,
      category: categoryFilter,
      severity: severityFilter,
      status: statusFilter,
      sortBy,
    });
  }, [state.runningTakeaways, searchQuery, domainFilter, categoryFilter, severityFilter, statusFilter, sortBy]);

  const activeGameComp = useMemo(
    () =>
      state.gameComparisons.find((g) => g.gameId === selectedGameId) ||
      state.gameComparisons[0],
    [state.gameComparisons, selectedGameId]
  );

  const activeV1Bets = useMemo(
    () => state.v1Snapshot.bets.filter((b) => b.gameId === activeGameComp?.gameId),
    [state.v1Snapshot.bets, activeGameComp?.gameId]
  );
  const activeV2Bets = useMemo(
    () => state.v2Snapshot.bets.filter((b) => b.gameId === activeGameComp?.gameId),
    [state.v2Snapshot.bets, activeGameComp?.gameId]
  );

  async function handleStatusUpdate(takeawayId: string, nextStatus: TakeawayStatus) {
    setSubmitting(true);
    setBannerMsg(null);
    try {
      const res = await fetch('/api/admin/analysis-ledger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_takeaway_status',
          takeawayId,
          status: nextStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed updating status');
      if (json.state) setState(json.state as AdminAnalysisLedgerState);
      setBannerMsg(`Updated takeaway ${takeawayId} -> ${nextStatus}`);
    } catch (err) {
      setBannerMsg(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRunAutopilot(mode: 'post_game' | 'formulate' | 'full' | 'diagnostics') {
    setRunningAutopilot(true);
    setBannerMsg(null);
    try {
      const res = await fetch('/api/cron/weekly-autopilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, liveSync: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Autopilot run failed');
      if (json.status) setAutopilotStatus(json.status as WeeklyAutopilotStatus);
      if (Array.isArray(json.diagnostics)) {
        setWeeklyDiagnostics(json.diagnostics as WeeklyModelDiagnosticReport[]);
      }
      // Reload Week 15 multi-model state if newly graded games changed
      const w15Res = await fetch('/api/quant-ledger/week15');
      if (w15Res.ok) {
        const w15Json = await w15Res.json();
        if (w15Json.state) setWeek15State(w15Json.state as Week15MultiModelState);
      }
      setBannerMsg(
        json.diagnostic?.executiveSummary ||
          json.run?.summary ||
          `Autopilot (${mode}) completed.`
      );
    } catch (err) {
      setBannerMsg(err instanceof Error ? err.message : 'Autopilot run failed');
    } finally {
      setRunningAutopilot(false);
    }
  }

  async function handleAddTakeaway(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newObservation.trim()) return;
    setSubmitting(true);
    setBannerMsg(null);
    try {
      const res = await fetch('/api/admin/analysis-ledger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_takeaway',
          gameId: newGameId || null,
          domainGroup: newDomainGroup,
          category: newCategory,
          changeCommitStage: newStage,
          severity: newSeverity,
          title: newTitle,
          observation: newObservation,
          rootCause: newRootCause,
          quantEvidence: newEvidence,
          actionRule: newActionRule,
          tags: newTags
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          affectedFeatures: newFeatures
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          affectedModules: newModules
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          predictabilityDelta: newPredSummary.trim() ? { summary: newPredSummary.trim() } : undefined,
          profitabilityDelta: newProfitSummary.trim() ? { summary: newProfitSummary.trim() } : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to add takeaway');
      if (json.state) setState(json.state as AdminAnalysisLedgerState);
      setNewTitle('');
      setNewObservation('');
      setNewRootCause('');
      setNewEvidence('');
      setNewActionRule('');
      setNewTags('');
      setNewFeatures('');
      setNewModules('');
      setNewPredSummary('');
      setNewProfitSummary('');
      setBannerMsg('Saved new takeaway to Admin Running Takeaways Ledger.');
    } catch (err) {
      setBannerMsg(err instanceof Error ? err.message : 'Unable to save takeaway');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGradeComparison(e: React.FormEvent) {
    e.preventDefault();
    if (!activeGameComp) return;
    setSubmitting(true);
    setBannerMsg(null);
    try {
      const res = await fetch('/api/admin/analysis-ledger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'grade_game_comparison',
          gameId: activeGameComp.gameId,
          awayScore: Number(gradeAwayScore),
          homeScore: Number(gradeHomeScore),
          adminNotes: gradeNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Grading comparison failed');
      if (json.state) setState(json.state as AdminAnalysisLedgerState);
      setGradeNotes('');
      setBannerMsg(
        `Graded ${activeGameComp.matchupLabel} (${gradeAwayScore}-${gradeHomeScore}) across both V1 & V2 and logged takeaway.`
      );
    } catch (err) {
      setBannerMsg(err instanceof Error ? err.message : 'Unable to grade comparison');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGradeWeek15Game(e: React.FormEvent) {
    e.preventDefault();
    if (!w15GameId) return;
    setW15Grading(true);
    setBannerMsg(null);
    try {
      const res = await fetch('/api/quant-ledger/week15', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId: w15GameId,
          awayScore: w15AwayScore,
          homeScore: w15HomeScore,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        state?: Week15MultiModelState;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Failed to grade Week 15 matchup');
      }
      if (json.state) {
        setWeek15State(json.state);
      }
      const label =
        week15State?.gameComparisons.find((g) => g.gameId === w15GameId)
          ?.matchupLabel || w15GameId;
      setBannerMsg(
        `Graded Week 15 ${label} (${w15AwayScore}–${w15HomeScore}) across V1, V2 & V3 simultaneously.`
      );
    } catch (err) {
      setBannerMsg(err instanceof Error ? err.message : 'Unable to grade Week 15 game');
    } finally {
      setW15Grading(false);
    }
  }

  const s1 = state.v1Snapshot.scorecard;
  const s2 = state.v2Snapshot.scorecard;
  const kellyDiff = Number((s2.kellyUnitsPnl - s1.kellyUnitsPnl).toFixed(2));
  const brierDiff = Number((s1.avgBrierScore - s2.avgBrierScore).toFixed(4));

  return (
    <div className="min-h-screen bg-[#06090f] text-slate-200 p-4 md:p-8 pb-24">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Admin Banner */}
        <header className="rounded-2xl border border-rose-500/35 bg-gradient-to-br from-slate-900 via-slate-900 to-rose-950/25 p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-mono text-slate-300 hover:text-white"
              >
                <ArrowLeft size={13} /> Admin Center
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/45 bg-rose-500/15 px-3 py-1 text-[11px] font-mono font-bold text-rose-300">
                <Lock size={12} /> ADMIN EYES ONLY · HIDDEN FROM FREE / PRO / ENTERPRISE USERS
              </span>
            </div>
            <span className="text-xs font-mono text-slate-400">
              Week {state.week} · V1 Locked Thu Dec 10 vs V2 Reanalyzed Sat Dec 12
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
            V1 Initial vs. V2 Weekend Reanalysis &amp; Running Takeaways Ledger
          </h1>
          <p className="text-xs md:text-sm text-slate-300 max-w-4xl">
            Side-by-side post-game comparison tracking how DC scheme resilience (Brian Flores, Spagnuolo, Macdonald), empirical prop variance, and same-game correlation caps perform against the initial Week 14 V1 baseline — plus your permanent running log of model lessons.
          </p>
        </header>

        {/* V1 vs V2 Scorecard */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-2">
            <div className="text-[11px] font-mono uppercase text-slate-400">
              V1 Initial Baseline ({s1.gradedGamesCount} Games Graded)
            </div>
            <div className="text-2xl font-black text-rose-400 font-mono">
              {s1.wins}-{s1.losses} ({s1.kellyUnitsPnl >= 0 ? `+${s1.kellyUnitsPnl}` : s1.kellyUnitsPnl}u Kelly · {s1.kellyRoiPct}% ROI)
            </div>
            <div className="text-xs font-mono text-slate-400">
              Flat {s1.flatUnitsPnl >= 0 ? `+${s1.flatUnitsPnl}` : s1.flatUnitsPnl}u · Risked {s1.kellyRiskedUnits}u · Avg Brier {s1.avgBrierScore} · Fantasy MAE {s1.fantasyMaePpr} PPR
            </div>
          </div>

          <div className="rounded-2xl border border-cyan-500/35 bg-cyan-950/15 p-5 space-y-2">
            <div className="text-[11px] font-mono uppercase text-cyan-300">
              V2 Saturday Reanalysis ({s2.gradedGamesCount} Games Graded)
            </div>
            <div className="text-2xl font-black text-emerald-300 font-mono">
              {s2.wins}-{s2.losses} ({s2.kellyUnitsPnl >= 0 ? `+${s2.kellyUnitsPnl}` : s2.kellyUnitsPnl}u Kelly · {s2.kellyRoiPct}% ROI)
            </div>
            <div className="text-xs font-mono text-slate-300">
              Flat {s2.flatUnitsPnl >= 0 ? `+${s2.flatUnitsPnl}` : s2.flatUnitsPnl}u · Risked {s2.kellyRiskedUnits}u · Avg Brier {s2.avgBrierScore} · Fantasy MAE {s2.fantasyMaePpr} PPR
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-500/35 bg-emerald-950/15 p-5 space-y-2">
            <div className="text-[11px] font-mono uppercase text-emerald-300">
              Net V2 vs V1 Delta &amp; Ledger Count
            </div>
            <div className="text-2xl font-black text-white font-mono">
              {kellyDiff >= 0 ? `+${kellyDiff}u` : `${kellyDiff}u`} Kelly · {brierDiff >= 0 ? `-${brierDiff}` : `+${Math.abs(brierDiff)}`} Brier Error
            </div>
            <div className="text-xs font-mono text-emerald-300">
              {state.runningTakeaways.length} Running Takeaways Tracked ({state.runningTakeaways.filter((t) => t.status === 'ADOPTED_IN_MODEL').length} Adopted)
            </div>
          </div>
        </section>

        {bannerMsg && (
          <div className="rounded-xl border border-cyan-500/40 bg-cyan-950/30 px-4 py-2.5 text-xs font-mono text-cyan-200 flex items-center gap-2">
            <CheckCircle2 size={14} className="text-cyan-400 shrink-0" />
            {bannerMsg}
          </div>
        )}

        {/* Tabs */}
        <nav className="flex flex-wrap gap-2">
          {[
            ...(initialAutonomousSlates.length > 0
              ? [
                  {
                    id: 'weeklySlates' as const,
                    label: `Week 17 Live & Week 16 Final (${initialAutonomousSlates.length} Slates)`,
                    icon: Sparkles,
                  },
                ]
              : []),
            ...(week15State
              ? [
                  {
                    id: 'week15' as const,
                    label: `Week 15 Final 16/16 (V1/V2/V3)`,
                    icon: Sparkles,
                  },
                ]
              : []),
            {
              id: 'diagnostics' as const,
              label: `Weekly Model Diagnostics & Updates (${weeklyDiagnostics[0]?.recommendations.length ?? 0})`,
              icon: TrendingUp,
            },
            { id: 'takeaways' as const, label: `Running Takeaways Ledger (${state.runningTakeaways.length})`, icon: BookMarked },
            { id: 'comparison' as const, label: 'Week 14 V1 vs V2 Matchup Comparison (15 Games)', icon: GitCompare },
            { id: 'defenses' as const, label: `2026 DC Scheme & Dampener Matrix (${defensiveSystems.length} Teams)`, icon: Shield },
            { id: 'discrepancies' as const, label: `User Discrepancy & Auto-Resolution Audit (${discrepancyReports.length})`, icon: ShieldAlert },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-mono transition-colors ${
                  active
                    ? 'border-indigo-500 bg-indigo-600/20 text-white font-bold'
                    : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white'
                }`}
              >
                <Icon size={14} /> {tab.label}
              </button>
            );
          })}
        </nav>

        {/* TAB: Week 17 Live & Week 16 Final Autonomous Slates */}
        {activeTab === 'weeklySlates' && initialAutonomousSlates.length > 0 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {initialAutonomousSlates.map((slate) => (
                  <button
                    key={slate.slateKey}
                    type="button"
                    onClick={() => setSelectedSlateKey(slate.slateKey)}
                    className={`px-4 py-2 rounded-xl border text-xs font-mono font-bold transition-colors ${
                      selectedSlateKey === slate.slateKey
                        ? 'border-cyan-500 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    {slate.season} {slate.displayWeekLabel} ({slate.scorecard.finalGames}/{slate.scorecard.totalGames} FINAL)
                  </button>
                ))}
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                Zero-Manipulation SHA-256 Pre-Game Seal Verified
              </div>
            </div>

            {(() => {
              const slate =
                initialAutonomousSlates.find((s) => s.slateKey === selectedSlateKey) ||
                initialAutonomousSlates[0];
              const sc = slate.scorecard;
              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                      <div className="text-[10px] font-mono uppercase text-slate-400">Games Settled</div>
                      <div className="text-xl font-black font-mono text-white">
                        {sc.finalGames}/{sc.totalGames}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">Seal: {slate.sealedPreGameHash}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                      <div className="text-[10px] font-mono uppercase text-slate-400">Active Plays (W-L-P)</div>
                      <div className="text-xl font-black font-mono text-cyan-300">
                        {sc.finalGames > 0 ? `${sc.wins}-${sc.losses}-${sc.pushes}` : `${sc.activePlaysCount} Queued`}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">Risked: {sc.totalKellyRisked}u Kelly</div>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                      <div className="text-[10px] font-mono uppercase text-slate-400">Kelly P&amp;L / ROI</div>
                      <div className={`text-xl font-black font-mono ${sc.totalPnlUnits >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {sc.totalPnlUnits >= 0 ? `+${sc.totalPnlUnits}` : sc.totalPnlUnits}u ({sc.roiPct}%)
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">Avg Brier: {sc.avgBrierScore ?? '—'}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                      <div className="text-[10px] font-mono uppercase text-slate-400">Rollover Status</div>
                      <div className="text-sm font-black font-mono text-emerald-300 pt-1">
                        {sc.allGamesFinal ? 'COMPLETE · ROLLED OVER' : 'LIVE · PRE-KICKOFF'}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">{slate.modelVersion}</div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-900/80 overflow-x-auto">
                    <table className="w-full text-left text-xs font-mono">
                      <thead className="bg-slate-950 text-slate-400 uppercase text-[10px]">
                        <tr>
                          <th className="p-3">Matchup / Slot</th>
                          <th className="p-3">Score / Status</th>
                          <th className="p-3">Vegas / Fair Spread</th>
                          <th className="p-3">Vegas / Fair Total</th>
                          <th className="p-3">V3 Spread / Total / ML</th>
                          <th className="p-3">Injury / Scheme Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {slate.games.map((g) => (
                          <tr key={g.gameId} className="hover:bg-slate-800/40 align-top">
                            <td className="p-3 whitespace-nowrap">
                              <div className="font-bold text-white">{g.matchupLabel}</div>
                              <div className="text-[10px] text-slate-400">{g.kickoffLabel} · {g.venue}</div>
                            </td>
                            <td className="p-3 whitespace-nowrap">
                              {g.status === 'FINAL' ? (
                                <span className="font-bold text-emerald-300">
                                  FINAL {g.actualAwayScore}-{g.actualHomeScore}
                                </span>
                              ) : (
                                <span className="text-amber-300 font-semibold">{g.status}</span>
                              )}
                            </td>
                            <td className="p-3 whitespace-nowrap text-slate-200">
                              {g.vegasSpreadHome > 0 ? `+${g.vegasSpreadHome}` : g.vegasSpreadHome} /{' '}
                              <span className="text-cyan-300">
                                {g.v3FairSpreadHome > 0 ? `+${g.v3FairSpreadHome}` : g.v3FairSpreadHome}
                              </span>
                            </td>
                            <td className="p-3 whitespace-nowrap text-slate-200">
                              {g.vegasTotal} / <span className="text-cyan-300">{g.v3FairTotal}</span>
                            </td>
                            <td className="p-3 space-y-0.5 text-[11px]">
                              <div className={g.spreadKellyUnits > 0 ? 'text-cyan-300 font-bold' : 'text-slate-500'}>
                                S: {g.spreadPick} {g.spreadOutcome ? `[${g.spreadOutcome}]` : ''}
                              </div>
                              <div className={g.totalKellyUnits > 0 ? 'text-emerald-300 font-bold' : 'text-slate-500'}>
                                T: {g.totalPick} {g.totalOutcome ? `[${g.totalOutcome}]` : ''}
                              </div>
                              <div className={g.mlKellyUnits > 0 ? 'text-indigo-300 font-bold' : 'text-slate-500'}>
                                ML: {g.mlPick} {g.mlOutcome ? `[${g.mlOutcome}]` : ''}
                              </div>
                            </td>
                            <td className="p-3 text-[11px] font-sans text-slate-300 max-w-xs">
                              {g.injurySummary || g.dcSchemeSummary}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB: Automated Weekly Model Diagnostics & Shadow Updates */}
        {activeTab === 'diagnostics' && (
          <div className="space-y-6">
            {weeklyDiagnostics.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center text-sm text-slate-400">
                No weekly diagnostic report generated yet.
              </div>
            ) : (
              (() => {
                const diag =
                  weeklyDiagnostics.find((d) => d.reportId === selectedDiagReportId) ||
                  weeklyDiagnostics[0];
                const vb = diag.vegasBenchmark;
                return (
                  <div className="space-y-6">
                    {weeklyDiagnostics.length > 1 && (
                      <div className="flex flex-wrap gap-2">
                        {weeklyDiagnostics.map((d) => (
                          <button
                            key={d.reportId}
                            type="button"
                            onClick={() => setSelectedDiagReportId(d.reportId)}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold ${
                              diag.reportId === d.reportId
                                ? 'border-indigo-500 bg-indigo-500/20 text-white'
                                : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                            }`}
                          >
                            {d.season} {d.displayWeekLabel} ({d.gradedGamesCount}/{d.totalGamesCount})
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="rounded-2xl border border-indigo-500/35 bg-indigo-950/15 p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                      <div className="space-y-1">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-indigo-300 font-bold">
                          Automated Weekly Diagnostic · {diag.season} {diag.displayWeekLabel} · {diag.modelVersion}
                        </div>
                        <p className="text-sm text-white font-semibold max-w-4xl">
                          {diag.executiveSummary}
                        </p>
                        <div className="text-xs font-mono text-amber-300">
                          Guardrail: {diag.governanceGuardrail.verdictLabel} — {diag.governanceGuardrail.reason}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={runningAutopilot}
                        onClick={() => handleRunAutopilot('diagnostics')}
                        className="shrink-0 px-4 py-2 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/50 text-white text-xs font-mono font-bold disabled:opacity-50"
                      >
                        {runningAutopilot ? 'Running…' : 'Re-Run Weekly Diagnostic & Update Shadow'}
                      </button>
                    </div>

                    {/* Model vs Vegas Benchmark Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-1">
                        <div className="text-[11px] font-mono uppercase text-slate-400">
                          Spread MAE vs. Vegas Close
                        </div>
                        <div className="text-2xl font-black font-mono text-rose-300">
                          {vb.spreadMaeModel} vs {vb.spreadMaeVegas}
                        </div>
                        <div className="text-xs font-mono text-slate-400">
                          Beat Vegas: {vb.spreadBeatVegasCount}/{vb.gamesGraded} ({vb.spreadBeatVegasPct}%) · Bias {vb.spreadBiasModel}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-emerald-500/35 bg-emerald-950/15 p-5 space-y-1">
                        <div className="text-[11px] font-mono uppercase text-emerald-300">
                          Total MAE vs. Vegas Close
                        </div>
                        <div className="text-2xl font-black font-mono text-emerald-300">
                          {vb.totalMaeModel} vs {vb.totalMaeVegas}
                        </div>
                        <div className="text-xs font-mono text-slate-300">
                          Beat Vegas: {vb.totalBeatVegasCount}/{vb.gamesGraded} ({vb.totalBeatVegasPct}%) · {vb.highVarianceTotalGames} tail games (12+ pts)
                        </div>
                      </div>

                      <div className="rounded-2xl border border-cyan-500/35 bg-cyan-950/15 p-5 space-y-1">
                        <div className="text-[11px] font-mono uppercase text-cyan-300">
                          Shadow Thresholds Proposed
                        </div>
                        <div className="text-xs font-mono text-slate-200 space-y-0.5 pt-1">
                          <div>Spread Min Edge: {diag.proposedShadowThresholds.spreadMinEdgePct}% · Shrink {diag.proposedShadowThresholds.spreadMarketShrinkage}</div>
                          <div>Total Min Edge: {diag.proposedShadowThresholds.totalMinEdgePct}% · Tail: {diag.proposedShadowThresholds.totalTailDistribution}</div>
                          <div>ML Min Edge: {diag.proposedShadowThresholds.mlMinEdgePct}% · Longshot +{diag.proposedShadowThresholds.mlLongshotOddsFloor}</div>
                        </div>
                      </div>
                    </div>

                    {/* Per-Market Scorecard Table */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 overflow-x-auto">
                      <table className="w-full text-left text-xs font-mono">
                        <thead className="bg-slate-950 text-slate-400 uppercase text-[10px]">
                          <tr>
                            <th className="p-3">Market</th>
                            <th className="p-3">V1 W-L / P&amp;L</th>
                            <th className="p-3">V2 W-L / P&amp;L</th>
                            <th className="p-3">V3 W-L / P&amp;L</th>
                            <th className="p-3">V3 ROI</th>
                            <th className="p-3">V3 Brier</th>
                            <th className="p-3">Pending</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                          {diag.marketBreakdown.v3.map((row3, i) => {
                            const row1 = diag.marketBreakdown.v1[i];
                            const row2 = diag.marketBreakdown.v2[i];
                            return (
                              <tr key={row3.market} className="hover:bg-slate-800/40">
                                <td className="p-3 font-bold text-white">{row3.market}</td>
                                <td className="p-3 text-slate-300">
                                  {row1.wins}-{row1.losses} ({row1.kellyPnl >= 0 ? `+${row1.kellyPnl}` : row1.kellyPnl}u)
                                </td>
                                <td className="p-3 text-slate-300">
                                  {row2.wins}-{row2.losses} ({row2.kellyPnl >= 0 ? `+${row2.kellyPnl}` : row2.kellyPnl}u)
                                </td>
                                <td className="p-3 text-cyan-200 font-semibold">
                                  {row3.wins}-{row3.losses} ({row3.kellyPnl >= 0 ? `+${row3.kellyPnl}` : row3.kellyPnl}u)
                                </td>
                                <td className={`p-3 font-bold ${row3.roiPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                                  {row3.roiPct}%
                                </td>
                                <td className="p-3 text-slate-300">
                                  {row3.avgBrier !== null ? row3.avgBrier : '—'}
                                </td>
                                <td className="p-3 text-amber-300">{row3.pendingBets}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Prioritized Automated Model Update Recommendations */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-black text-white uppercase tracking-wider font-mono">
                        Prioritized Automated Model Updates ({diag.recommendations.length})
                      </h3>
                      <div className="grid grid-cols-1 gap-4">
                        {diag.recommendations.map((rec) => (
                          <div
                            key={rec.recommendationId}
                            className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700">
                                  P{rec.priority}
                                </span>
                                <span
                                  className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${
                                    rec.severity === 'CRITICAL'
                                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                      : rec.severity === 'HIGH'
                                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                        : rec.severity === 'OPPORTUNITY'
                                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                          : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                                  }`}
                                >
                                  {rec.severity}
                                </span>
                                <span className="text-sm font-bold text-white">{rec.title}</span>
                              </div>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/35">
                                {rec.governanceStatus}
                              </span>
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              <strong className="text-slate-200">Evidence:</strong> {rec.rootCauseEvidence}
                            </p>
                            <p className="text-xs text-cyan-200 leading-relaxed">
                              <strong className="text-cyan-300">Proposed Update:</strong> {rec.proposedChange}
                            </p>
                            <div className="flex flex-wrap gap-2 pt-1">
                              {Object.entries(rec.parameterDelta).map(([k, v]) => (
                                <span
                                  key={k}
                                  className="text-[10px] font-mono px-2 py-1 rounded bg-slate-950 border border-slate-800 text-emerald-300"
                                >
                                  {k}: {String(v)}
                                </span>
                              ))}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">
                              Expected Impact: {rec.expectedImpact}
                              {rec.affectedGames.length > 0 ? ` · Games: ${rec.affectedGames.join(', ')}` : ''}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        )}

        {/* TAB 0: Supreme Admin Week 15 V1 / V2 / V3 & Grading Console */}
        {activeTab === 'week15' && week15State && (
          <div className="space-y-6">
            {autopilotStatus && (
              <section className="rounded-2xl border border-emerald-500/35 bg-emerald-950/15 p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
                      Autonomous Weekly NFL Autopilot · {autopilotStatus.calendar.season} {autopilotStatus.calendar.displayWeekLabel}
                    </div>
                    <div className="text-sm font-bold text-white">
                      Week 15 Settlement: {autopilotStatus.week15Progress.gradedGames}/{autopilotStatus.week15Progress.totalGames} FINAL
                      {autopilotStatus.week15Progress.pendingGames.length > 0
                        ? ` · Pending: ${autopilotStatus.week15Progress.pendingGames.join(', ')}`
                        : ' · All 16 Games Settled'}
                    </div>
                    <div className="text-xs font-mono text-slate-300">
                      Next Rollover: {autopilotStatus.calendar.nextWeek ? `Week ${autopilotStatus.calendar.nextWeek}` : 'Season Complete'} (Tue 7:00 AM ET) · {autopilotStatus.scheduleSummary.vercelCronsConfigured} Vercel Crons + GitHub Actions Backup · {autopilotStatus.autonomousSlates.length} Autonomous Slate(s) Cached
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={runningAutopilot}
                      onClick={() => handleRunAutopilot('post_game')}
                      className="px-3 py-2 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-200 text-xs font-mono font-bold disabled:opacity-50 transition-colors"
                    >
                      {runningAutopilot ? 'Running…' : 'Sync & Grade Live Scores'}
                    </button>
                    <button
                      type="button"
                      disabled={runningAutopilot}
                      onClick={() => handleRunAutopilot('formulate')}
                      className="px-3 py-2 rounded-xl bg-cyan-600/25 hover:bg-cyan-600/40 border border-cyan-500/40 text-cyan-200 text-xs font-mono font-bold disabled:opacity-50 transition-colors"
                    >
                      Pre-Formulate Next Week
                    </button>
                    <button
                      type="button"
                      disabled={runningAutopilot}
                      onClick={() => handleRunAutopilot('full')}
                      className="px-3 py-2 rounded-xl bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-500/40 text-indigo-200 text-xs font-mono font-bold disabled:opacity-50 transition-colors"
                    >
                      Run Full Autopilot Cycle
                    </button>
                  </div>
                </div>
                {autopilotStatus.recentRuns.length > 0 && (
                  <div className="text-[11px] font-mono text-slate-400 border-t border-emerald-500/20 pt-2">
                    Latest Run: {autopilotStatus.recentRuns[0].summary}
                  </div>
                )}
              </section>
            )}

            <form
              onSubmit={handleGradeWeek15Game}
              className="rounded-2xl border border-rose-500/35 bg-slate-900/85 p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Lock size={14} className="text-rose-400" />
                  Supreme Admin Week 15 Game Grader (Grades V1, V2 &amp; V3 Simultaneously)
                </h2>
                <span className="text-[11px] font-mono text-slate-400">
                  Pre-kickoff V1/V2/V3 lines remain 100% locked when grading finals
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                    Week 15 Matchup
                  </label>
                  <select
                    value={w15GameId}
                    onChange={(e) => setW15GameId(e.target.value)}
                    aria-label="Select Week 15 game to grade"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white"
                  >
                    {week15State.gameComparisons.map((g) => (
                      <option key={g.gameId} value={g.gameId}>
                        [{g.slot}] {g.matchupLabel} ({g.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                      Away Score
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      value={w15AwayScore}
                      onChange={(e) => setW15AwayScore(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                      Home Score
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      value={w15HomeScore}
                      onChange={(e) => setW15HomeScore(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={w15Grading || !w15GameId}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-2 text-xs font-mono font-bold text-white transition-colors"
                >
                  {w15Grading ? 'Grading...' : 'Grade Across V1 / V2 / V3'}
                </button>
              </div>
            </form>

            <Week15MultiModelBoard isAdmin={true} state={week15State} />
          </div>
        )}

        {/* TAB 1: Searchable Running Takeaways & Model Evolution Ledger */}
        {activeTab === 'takeaways' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-4">
              {/* Institutional Search & Faceted Categorization Controls */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <TrendingUp size={15} className="text-emerald-400" />
                    Model Evolution, Weights, Predictability &amp; Profitability Ledger ({searchResult.totalMatched} / {state.runningTakeaways.length})
                  </h2>
                  {(searchQuery || domainFilter !== 'ALL' || categoryFilter !== 'ALL' || severityFilter !== 'ALL' || statusFilter !== 'ALL') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setDomainFilter('ALL');
                        setCategoryFilter('ALL');
                        setSeverityFilter('ALL');
                        setStatusFilter('ALL');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[10px] font-mono text-slate-300 hover:text-white"
                    >
                      <X size={11} /> Clear Filters
                    </button>
                  )}
                </div>

                {/* Search Box + Sort */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder='Search (supports tag:kelly, feature:olYbcWeight, module:nflSlateLedgerEngine, "exact phrase", -excluded)...'
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 py-2 text-xs font-mono text-white placeholder:text-slate-500"
                    />
                  </div>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-slate-200"
                  >
                    <option value="RELEVANCE_THEN_RECENCY">Sort: Relevance / Recency</option>
                    <option value="ROI_IMPACT">Sort: Profitability Impact</option>
                    <option value="SEVERITY">Sort: Highest Severity</option>
                    <option value="RECENCY">Sort: Newest First</option>
                  </select>
                </div>

                {/* Domain Group Tabs */}
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'ALL' as const, label: `All Domains (${state.runningTakeaways.length})` },
                    { id: 'FEATURE_WEIGHTS' as const, label: `Feature Weights (${searchResult.facets.byDomainGroup.FEATURE_WEIGHTS || 0})` },
                    { id: 'CALIBRATION_MATH' as const, label: `Calibration Math (${searchResult.facets.byDomainGroup.CALIBRATION_MATH || 0})` },
                    { id: 'DATA_PIPELINE' as const, label: `Data Pipeline (${searchResult.facets.byDomainGroup.DATA_PIPELINE || 0})` },
                    { id: 'PORTFOLIO_RISK' as const, label: `Portfolio Risk (${searchResult.facets.byDomainGroup.PORTFOLIO_RISK || 0})` },
                    { id: 'POSTGAME_AUDIT' as const, label: `Post-Game Audit (${searchResult.facets.byDomainGroup.POSTGAME_AUDIT || 0})` },
                  ].map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDomainFilter(d.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-mono border ${
                        domainFilter === d.id
                          ? 'bg-cyan-600/25 border-cyan-500 text-cyan-200 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>

                {/* Category, Severity & Status Dropdowns */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono">
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | TakeawayCategory)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-200"
                  >
                    <option value="ALL">All Categories</option>
                    <option value="MODEL_WEIGHT_PROMOTION">MODEL_WEIGHT_PROMOTION</option>
                    <option value="FEATURE_PREDICTABILITY_ROI">FEATURE_PREDICTABILITY_ROI</option>
                    <option value="BLIND_WALKFORWARD_VALIDATION">BLIND_WALKFORWARD_VALIDATION</option>
                    <option value="DC_SCHEME_RESILIENCE">DC_SCHEME_RESILIENCE</option>
                    <option value="PROP_VARIANCE_CALIBRATION">PROP_VARIANCE_CALIBRATION</option>
                    <option value="PORTFOLIO_CORRELATION">PORTFOLIO_CORRELATION</option>
                    <option value="RB_TIMESHARE_USAGE">RB_TIMESHARE_USAGE</option>
                    <option value="INJURY_DATA_INTEGRITY">INJURY_DATA_INTEGRITY</option>
                    <option value="V1_VS_V2_POSTGAME_AUDIT">V1_VS_V2_POSTGAME_AUDIT</option>
                    <option value="GAME_ENVIRONMENT">GAME_ENVIRONMENT</option>
                  </select>
                  <select
                    value={severityFilter}
                    onChange={(e) => setSeverityFilter(e.target.value as 'ALL' | TakeawaySeverity)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-200"
                  >
                    <option value="ALL">All Severities</option>
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="INFO">INFO</option>
                  </select>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as 'ALL' | TakeawayStatus)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-200"
                  >
                    <option value="ALL">All Lifecycle Statuses</option>
                    <option value="OPEN">OPEN</option>
                    <option value="TESTING">TESTING</option>
                    <option value="ADOPTED_IN_MODEL">ADOPTED_IN_MODEL</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </div>

                {/* Clickable Tag & Feature Weight Facet Chips */}
                <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                    <span className="text-slate-500 uppercase">Features:</span>
                    {searchResult.facets.topFeatures.slice(0, 8).map((f) => (
                      <button
                        key={f.feature}
                        type="button"
                        onClick={() => setSearchQuery(`feature:${f.feature}`)}
                        className="rounded border border-purple-500/30 bg-purple-950/30 px-2 py-0.5 text-purple-200 hover:border-purple-400"
                      >
                        {f.feature} ({f.count})
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                    <span className="text-slate-500 uppercase">Tags:</span>
                    {searchResult.facets.topTags.slice(0, 10).map((t) => (
                      <button
                        key={t.tag}
                        type="button"
                        onClick={() => setSearchQuery(`tag:${t.tag}`)}
                        className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-slate-300 hover:border-cyan-500 hover:text-cyan-200"
                      >
                        #{t.tag} ({t.count})
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {searchResult.entries.map((tk: TakeawaySearchHit) => (
                <article
                  key={tk.takeawayId}
                  className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                        <span className={`px-2 py-0.5 rounded border font-bold ${SEVERITY_STYLES[tk.severity]}`}>
                          {tk.severity}
                        </span>
                        <span className="px-2 py-0.5 rounded border border-indigo-500/35 bg-indigo-950/40 text-indigo-200">
                          {tk.domainGroup}
                        </span>
                        <span className="px-2 py-0.5 rounded border border-slate-700 bg-slate-950 text-cyan-300">
                          {tk.category}
                        </span>
                        <span className="px-2 py-0.5 rounded border border-slate-700 bg-slate-950 text-slate-300">
                          {tk.changeCommitStage}
                        </span>
                        {tk.gameId && (
                          <span className="px-2 py-0.5 rounded border border-amber-500/30 bg-amber-950/30 text-amber-200">
                            {tk.gameId}
                          </span>
                        )}
                        {searchQuery.trim().length > 0 && tk.matchedFields.length > 0 && (
                          <span className="px-2 py-0.5 rounded border border-emerald-500/35 bg-emerald-950/30 text-emerald-300">
                            Match: {tk.matchedFields.join(', ')} (score {tk.searchScore})
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-white">{tk.title}</h3>
                    </div>

                    <select
                      value={tk.status}
                      disabled={submitting}
                      onChange={(e) => handleStatusUpdate(tk.takeawayId, e.target.value as TakeawayStatus)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-mono font-bold ${STATUS_STYLES[tk.status]}`}
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="TESTING">TESTING</option>
                      <option value="ADOPTED_IN_MODEL">ADOPTED_IN_MODEL</option>
                      <option value="ARCHIVED">ARCHIVED</option>
                    </select>
                  </div>

                  {/* Predictability & Profitability Attribution Row */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl bg-cyan-950/20 border border-cyan-500/25 px-3 py-2">
                      <span className="text-[10px] font-mono uppercase text-cyan-400 font-bold">Predictability Impact: </span>
                      <span className="text-cyan-100">{tk.predictabilityDelta.summary}</span>
                    </div>
                    <div className="rounded-xl bg-emerald-950/20 border border-emerald-500/25 px-3 py-2">
                      <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold">Profitability Impact: </span>
                      <span className="text-emerald-100">{tk.profitabilityDelta.summary}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-slate-950/75 border border-slate-800/80 p-3 space-y-1">
                      <div className="text-[10px] font-mono uppercase text-slate-400">Observation</div>
                      <p className="text-slate-200">{tk.observation}</p>
                    </div>
                    <div className="rounded-xl bg-slate-950/75 border border-slate-800/80 p-3 space-y-1">
                      <div className="text-[10px] font-mono uppercase text-slate-400">Root Cause</div>
                      <p className="text-slate-200">{tk.rootCause}</p>
                    </div>
                    <div className="rounded-xl bg-slate-950/75 border border-slate-800/80 p-3 space-y-1">
                      <div className="text-[10px] font-mono uppercase text-cyan-400">Quantitative Evidence</div>
                      <p className="text-slate-200">{tk.quantEvidence}</p>
                    </div>
                    <div className="rounded-xl bg-slate-950/75 border border-slate-800/80 p-3 space-y-1">
                      <div className="text-[10px] font-mono uppercase text-emerald-400">Action Rule &amp; Verdict</div>
                      <p className="text-emerald-100">{tk.actionRule}</p>
                      <div className="text-[10px] font-mono text-emerald-300 pt-1">Verdict: {tk.v1VsV2Verdict}</div>
                    </div>
                  </div>

                  {/* Clickable Tags, Affected Features & Affected Code Modules */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px] font-mono">
                    {tk.affectedFeatures.map((feat) => (
                      <button
                        key={feat}
                        type="button"
                        onClick={() => setSearchQuery(`feature:${feat}`)}
                        className="rounded border border-purple-500/30 bg-purple-950/25 px-2 py-0.5 text-purple-300 hover:border-purple-400"
                      >
                        wt:{feat}
                      </button>
                    ))}
                    {tk.affectedModules.map((mod) => (
                      <button
                        key={mod}
                        type="button"
                        onClick={() => setSearchQuery(`module:${mod}`)}
                        className="rounded border border-sky-500/30 bg-sky-950/25 px-2 py-0.5 text-sky-300 hover:border-sky-400"
                      >
                        src:{mod}
                      </button>
                    ))}
                    {tk.tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSearchQuery(`tag:${tag}`)}
                        className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-slate-400 hover:text-white"
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                </article>
              ))}

              {searchResult.entries.length === 0 && (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-xs font-mono text-slate-400">
                  No ledger entries matched query/filters. Clear filters or try `tag:brier`, `feature:olYbcWeight`, or `module:nflSlateLedgerEngine`.
                </div>
              )}
            </div>

            {/* Add New Takeaway Form */}
            <form
              onSubmit={handleAddTakeaway}
              className="lg:col-span-4 rounded-2xl border border-indigo-500/35 bg-indigo-950/15 p-5 space-y-3 h-fit"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-indigo-300">
                <PlusCircle size={16} /> Log New Running Takeaway
              </div>
              <div className="space-y-2.5 text-xs">
                <input
                  type="text"
                  required
                  placeholder="Headline takeaway..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newDomainGroup}
                    onChange={(e) => setNewDomainGroup(e.target.value as TakeawayDomainGroup)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-white font-mono text-[11px]"
                  >
                    <option value="FEATURE_WEIGHTS">FEATURE_WEIGHTS</option>
                    <option value="CALIBRATION_MATH">CALIBRATION_MATH</option>
                    <option value="DATA_PIPELINE">DATA_PIPELINE</option>
                    <option value="PORTFOLIO_RISK">PORTFOLIO_RISK</option>
                    <option value="POSTGAME_AUDIT">POSTGAME_AUDIT</option>
                  </select>
                  <select
                    value={newStage}
                    onChange={(e) => setNewStage(e.target.value as TakeawayChangeStage)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-white font-mono text-[11px]"
                  >
                    <option value="W14_TNF_POSTGAME_V2">W14_TNF_POSTGAME_V2</option>
                    <option value="W14_PREKICK_OPS">W14_PREKICK_OPS</option>
                    <option value="W13_BLIND_REPLAY">W13_BLIND_REPLAY</option>
                    <option value="W10_GOV_V5_0">W10_GOV_V5_0</option>
                    <option value="W7_OVERFIT_GUARD">W7_OVERFIT_GUARD</option>
                    <option value="W5_TRENCH_V4_9">W5_TRENCH_V4_9</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as TakeawayCategory)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-white font-mono text-[11px]"
                  >
                    <option value="MODEL_WEIGHT_PROMOTION">MODEL_WEIGHT_PROMOTION</option>
                    <option value="FEATURE_PREDICTABILITY_ROI">FEATURE_PREDICTABILITY_ROI</option>
                    <option value="BLIND_WALKFORWARD_VALIDATION">BLIND_WALKFORWARD_VALIDATION</option>
                    <option value="DC_SCHEME_RESILIENCE">DC_SCHEME_RESILIENCE</option>
                    <option value="PROP_VARIANCE_CALIBRATION">PROP_VARIANCE_CALIBRATION</option>
                    <option value="PORTFOLIO_CORRELATION">PORTFOLIO_CORRELATION</option>
                    <option value="RB_TIMESHARE_USAGE">RB_TIMESHARE_USAGE</option>
                    <option value="INJURY_DATA_INTEGRITY">INJURY_DATA_INTEGRITY</option>
                    <option value="V1_VS_V2_POSTGAME_AUDIT">V1_VS_V2_POSTGAME_AUDIT</option>
                    <option value="GAME_ENVIRONMENT">GAME_ENVIRONMENT</option>
                  </select>
                  <select
                    value={newSeverity}
                    onChange={(e) => setNewSeverity(e.target.value as TakeawaySeverity)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-white font-mono text-[11px]"
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="INFO">INFO</option>
                  </select>
                </div>
                <select
                  value={newGameId}
                  onChange={(e) => setNewGameId(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white font-mono text-[11px]"
                >
                  <option value="">Slate-Wide / Cross-Game Note</option>
                  {state.gameComparisons.map((g) => (
                    <option key={g.gameId} value={g.gameId}>
                      {g.matchupLabel} ({g.slot})
                    </option>
                  ))}
                </select>
                <textarea
                  required
                  rows={2}
                  placeholder="What happened on the field / box score..."
                  value={newObservation}
                  onChange={(e) => setNewObservation(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <textarea
                  rows={2}
                  placeholder="Model root cause..."
                  value={newRootCause}
                  onChange={(e) => setNewRootCause(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  type="text"
                  placeholder="Quantitative numbers / error evidence..."
                  value={newEvidence}
                  onChange={(e) => setNewEvidence(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  type="text"
                  placeholder="Predictability impact (Brier / CLV / MAE)..."
                  value={newPredSummary}
                  onChange={(e) => setNewPredSummary(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  type="text"
                  placeholder="Profitability impact (ROI % / Units)..."
                  value={newProfitSummary}
                  onChange={(e) => setNewProfitSummary(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  type="text"
                  placeholder="Permanent model rule to enforce..."
                  value={newActionRule}
                  onChange={(e) => setNewActionRule(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  type="text"
                  placeholder="Tags (comma-sep): brier, ol_ybc, kelly"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white font-mono text-[11px]"
                />
                <input
                  type="text"
                  placeholder="Affected weights/features (comma-sep): olYbcWeight"
                  value={newFeatures}
                  onChange={(e) => setNewFeatures(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white font-mono text-[11px]"
                />
                <input
                  type="text"
                  placeholder="Affected modules (comma-sep): nflSlateLedgerEngine.ts"
                  value={newModules}
                  onChange={(e) => setNewModules(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white font-mono text-[11px]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : 'Save to Running Takeaways Ledger'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 2: V1 vs V2 Side-by-Side Game Comparison */}
        {activeTab === 'comparison' && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                    <th className="py-2 pr-3">Matchup</th>
                    <th className="py-2 pr-3">DC Matchup</th>
                    <th className="py-2 pr-3">V1 → V2 Fair Line</th>
                    <th className="py-2 pr-3">V1 → V2 Fair Total</th>
                    <th className="py-2 pr-3">V1 → V2 Risk</th>
                    <th className="py-2 pr-3">Graded P&amp;L (V1 vs V2)</th>
                    <th className="py-2">Verdict</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {state.gameComparisons.map((g) => {
                    const active = g.gameId === activeGameComp?.gameId;
                    return (
                      <tr
                        key={g.gameId}
                        onClick={() => setSelectedGameId(g.gameId)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-indigo-950/35' : 'hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-2.5 pr-3 font-bold text-white">
                          {g.matchupLabel}{' '}
                          <span className="text-[10px] text-slate-400 font-normal">({g.slot})</span>
                        </td>
                        <td className="py-2.5 pr-3 text-[11px] text-slate-300">
                          {g.awayDc} vs {g.homeDc}
                        </td>
                        <td className="py-2.5 pr-3">
                          {g.v1FairSpreadHome} → <span className="text-cyan-300 font-bold">{g.v2FairSpreadHome}</span>
                        </td>
                        <td className="py-2.5 pr-3">
                          {g.v1FairTotal} → <span className="text-amber-300 font-bold">{g.v2FairTotal}</span>
                        </td>
                        <td className="py-2.5 pr-3">
                          {g.v1KellyUnitsRisked}u → <span className="text-emerald-300">{g.v2KellyUnitsRisked}u</span>
                        </td>
                        <td className="py-2.5 pr-3">
                          {g.status === 'FINAL'
                            ? `${g.actualAwayScore}-${g.actualHomeScore}: V1 ${g.v1KellyPnl}u vs V2 ${g.v2KellyPnl}u`
                            : 'Scheduled'}
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                              g.v1VsV2Winner === 'V2_OUTPERFORMED'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : g.v1VsV2Winner === 'V1_OUTPERFORMED'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {g.v1VsV2Winner}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>

            {activeGameComp && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-8 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      {activeGameComp.matchupLabel} — V1 Initial vs V2 Reanalyzed Lines &amp; Props
                    </h3>
                    <p className="text-xs text-slate-300 mt-1">{activeGameComp.v2Rationale}</p>
                    {activeGameComp.keyV2Changes.length > 0 && (
                      <ul className="mt-2 space-y-1 text-[11px] font-mono text-cyan-300">
                        {activeGameComp.keyV2Changes.map((chg, idx) => (
                          <li key={idx}>• {chg}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-mono">
                      <thead>
                        <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                          <th className="py-2 pr-3">Market / Player</th>
                          <th className="py-2 pr-3">V1 Pick (Proj · Edge · Stake)</th>
                          <th className="py-2 pr-3">V2 Pick (Proj · Edge · Stake)</th>
                          <th className="py-2">Outcome</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {activeV1Bets.map((b1) => {
                          const b2 = activeV2Bets.find((x) => x.betId === b1.betId) || b1;
                          return (
                            <tr key={b1.betId}>
                              <td className="py-2.5 pr-3 text-white font-semibold">
                                {b1.playerName ? `${b1.playerName} (${b1.market})` : b1.market}
                              </td>
                              <td className="py-2.5 pr-3 text-slate-300">
                                {b1.pick} · <span className="text-slate-400">proj {b1.modelProjection}</span> ·{' '}
                                {b1.edgePct}% · {b1.kellyUnits}u
                              </td>
                              <td className="py-2.5 pr-3 text-cyan-300">
                                {b2.pick} · proj {b2.modelProjection} · {b2.edgePct}% · {b2.kellyUnits}u
                              </td>
                              <td className="py-2.5 text-[11px]">
                                {b1.status === 'GRADED'
                                  ? `Act ${b1.actualValue}: V1 ${b1.outcome} (${b1.profitUnits}u) | V2 ${b2.outcome} (${b2.profitUnits}u)`
                                  : 'Pending'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Grade Final Game Both V1 & V2 */}
                <form
                  onSubmit={handleGradeComparison}
                  className="lg:col-span-4 rounded-2xl border border-emerald-500/35 bg-emerald-950/15 p-5 space-y-3 h-fit"
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                    <ShieldAlert size={16} /> Grade Game &amp; Compare V1 vs V2
                  </div>
                  <p className="text-xs text-slate-300">
                    Enter actual final score for <strong>{activeGameComp.matchupLabel}</strong> to grade both V1 and V2 predictions simultaneously and log the comparison takeaway.
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div>
                      <label className="text-[10px] text-slate-400">Away Score</label>
                      <input
                        type="number"
                        min={0}
                        max={80}
                        value={gradeAwayScore}
                        onChange={(e) => setGradeAwayScore(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400">Home Score</label>
                      <input
                        type="number"
                        min={0}
                        max={80}
                        value={gradeHomeScore}
                        onChange={(e) => setGradeHomeScore(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                      />
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Admin post-game takeaway observation (optional)..."
                    value={gradeNotes}
                    onChange={(e) => setGradeNotes(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-60"
                  >
                    {submitting ? 'Grading V1 vs V2...' : 'Grade Final & Auto-Log Takeaway'}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: 2026 DC Scheme & Dampener Matrix */}
        {activeTab === 'defenses' && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                  <th className="py-2 pr-3">Rank</th>
                  <th className="py-2 pr-3">Team</th>
                  <th className="py-2 pr-3">Defensive Coordinator</th>
                  <th className="py-2 pr-3">EPA/Play</th>
                  <th className="py-2 pr-3">Blitz %</th>
                  <th className="py-2 pr-3">Disguise</th>
                  <th className="py-2 pr-3">Injury Pass-Through</th>
                  <th className="py-2">System Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {defensiveSystems.map((dc) => (
                  <tr key={dc.team}>
                    <td className="py-2.5 pr-3 text-slate-400">#{dc.nflRank}</td>
                    <td className="py-2.5 pr-3 font-bold text-white">{dc.team}</td>
                    <td className="py-2.5 pr-3 text-cyan-300">{dc.dcName}</td>
                    <td className="py-2.5 pr-3">{dc.defEpaPerPlay.toFixed(3)}</td>
                    <td className="py-2.5 pr-3">{dc.blitzRatePct}%</td>
                    <td className="py-2.5 pr-3">{dc.disguiseIndex}/100</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          dc.schemeInjuryDampener <= 0.55
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : dc.schemeInjuryDampener <= 0.75
                              ? 'bg-cyan-500/20 text-cyan-300'
                              : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {Math.round(dc.schemeInjuryDampener * 100)}% ({dc.schemeTier})
                      </span>
                    </td>
                    <td className="py-2.5 font-sans text-[11px] text-slate-300">{dc.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* TAB 4: User Discrepancy & Auto-Resolution Audit */}
        {activeTab === 'discrepancies' && (
          <section className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
                <div className="text-[10px] font-mono uppercase text-slate-400">Total Reports</div>
                <div className="mt-1 text-2xl font-black text-white font-mono">
                  {discrepancyReports.length}
                </div>
              </div>
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/15 p-4">
                <div className="text-[10px] font-mono uppercase text-emerald-300">Auto-Resolved</div>
                <div className="mt-1 text-2xl font-black text-emerald-300 font-mono">
                  {discrepancyReports.filter((r) => r.status === 'AUTO_RESOLVED').length}
                </div>
              </div>
              <div className="rounded-xl border border-cyan-500/35 bg-cyan-950/15 p-4">
                <div className="text-[10px] font-mono uppercase text-cyan-300">Verified Clean</div>
                <div className="mt-1 text-2xl font-black text-cyan-300 font-mono">
                  {discrepancyReports.filter((r) => r.status === 'VERIFIED_ACCURATE').length}
                </div>
              </div>
              <div className="rounded-xl border border-amber-500/35 bg-amber-950/15 p-4">
                <div className="text-[10px] font-mono uppercase text-amber-300">Escalated</div>
                <div className="mt-1 text-2xl font-black text-amber-300 font-mono">
                  {discrepancyReports.filter((r) => r.status === 'ESCALATED_TO_ADMIN').length}
                </div>
              </div>
            </div>

            {discrepancyReports.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center text-xs font-mono text-slate-400">
                No user discrepancy flags recorded in this runtime session yet. Any flag submitted via the global feedback widget will be autonomously investigated, patched if needed, and audited here.
              </div>
            ) : (
              <div className="space-y-3">
                {discrepancyReports.map((rep) => (
                  <div
                    key={rep.reportId}
                    className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                        <span className="font-bold text-white">{rep.reportId}</span>
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-cyan-300">
                          {rep.category}
                        </span>
                        {rep.playerName && (
                          <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-white">
                            Player: {rep.playerName}
                          </span>
                        )}
                        {rep.adminTakeawayId && (
                          <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-[10px] text-indigo-300">
                            Ledger: {rep.adminTakeawayId}
                          </span>
                        )}
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-mono font-bold ${
                          rep.status === 'AUTO_RESOLVED'
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : rep.status === 'VERIFIED_ACCURATE'
                              ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                              : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {rep.status} · {rep.followupDeliveryStatus}
                      </span>
                    </div>

                    <p className="text-xs text-slate-200">{rep.description}</p>

                    {rep.resolutionAction && (
                      <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-3 text-xs text-emerald-200">
                        <span className="font-bold">Resolution Action:</span> {rep.resolutionAction}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {rep.investigationLog.map((step) => (
                        <div
                          key={step.stepNumber}
                          className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-[11px]"
                        >
                          <div className="font-mono text-cyan-300 font-semibold">
                            Step {step.stepNumber} · {step.source}
                          </div>
                          <div className="text-slate-300 mt-0.5">{step.finding}</div>
                        </div>
                      ))}
                    </div>

                    <div className="text-[10px] font-mono text-slate-500">
                      Reporter: {rep.userEmail || rep.sessionToken} · Page: {rep.pagePath || '/'} · Submitted:{' '}
                      {new Date(rep.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
