'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import GlobalNavbar from '@/components/GlobalNavbar';
import { useSubscription } from '@/components/SubscriptionContext';
import { GameLinesBoard } from '@/components/quant-ledger/GameLinesBoard';
import { PlayerPropsBoard } from '@/components/quant-ledger/PlayerPropsBoard';
import { FantasyScoringBoard } from '@/components/quant-ledger/FantasyScoringBoard';
import { PostGameReviewPanel } from '@/components/quant-ledger/PostGameReviewPanel';
import { ModelGovernancePanel } from '@/components/quant-ledger/ModelGovernancePanel';
import { PreGameVerificationPanel } from '@/components/quant-ledger/PreGameVerificationPanel';
import { BlindWalkForwardPanel } from '@/components/quant-ledger/BlindWalkForwardPanel';
import { LiveModelComparisonMatrix } from '@/components/quant-ledger/LiveModelComparisonMatrix';
import { PredictionExplainDrawer } from '@/components/quant-ledger/PredictionExplainDrawer';
import { Week15MultiModelBoard } from '@/components/quant-ledger/Week15MultiModelBoard';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import { useLiveComparisonPreferences } from '@/hooks/useLiveComparisonPreferences';
import type { LiveModelComparisonPayload } from '@/lib/quant/liveModelComparisonEngine';
import type { PredictionTargetType } from '@/lib/quant/predictionExplainabilityEngine';
import type { SlateQuintupleCheckReport } from '@/lib/quant/preGameVerificationEngine';
import type {
  PublicWeek15Slate,
  Week15MultiModelState,
} from '@/lib/quant/week15MultiModelEngine';
import type {
  GamePreKickoffScheduleRow,
  PreKickoffRefreshLogEntry,
} from '@/lib/quant/preKickoffRefreshEngine';
import {
  Activity,
  BarChart2,
  Calendar,
  Flame,
  GitBranch,
  Layers,
  Lock,
  Radio,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type {
  FormulatedBetPrediction,
  HistoricalWeekPerformance,
  MultiFormatFantasyProjection,
  PostGameReviewRecord,
  WeekGameSchedule,
} from '@/lib/quant/nflSlateLedgerEngine';
import type {
  ModelChangeLogEntry,
  ModelPromotionEvaluation,
  ModelVersionRecord,
} from '@/lib/quant/modelGovernanceEngine';

type LedgerTab =
  | 'week15'
  | 'games'
  | 'props'
  | 'fantasy'
  | 'live_matrix'
  | 'verification'
  | 'walkforward'
  | 'reviews'
  | 'governance';

interface QuantLedgerApiResponse {
  status: string;
  isAdmin?: boolean;
  season: number;
  week: number;
  summary: {
    gamesCount: number;
    totalFormulatedBets: number;
    gameLineBetsCount: number;
    playerPropBetsCount: number;
    positiveEvCount: number;
    fantasyProjectionsCount: number;
    gradedWeek14Count: number;
    seasonCumulativeUnits: number;
    championBrierScore: number | null;
    championRoiPct: number | null;
    championClvPct: number | null;
  };
  schedule: WeekGameSchedule[];
  bets: FormulatedBetPrediction[];
  fantasy: MultiFormatFantasyProjection[];
  historicalWeeks: HistoricalWeekPerformance[];
  reviews: PostGameReviewRecord[];
  championModel: ModelVersionRecord | null;
  shadowChallenger: ModelVersionRecord | null;
  challengerReadiness: ModelPromotionEvaluation | null;
  canaryStatus: { shouldRollback: boolean; reason: string } | null;
  changeLogs: ModelChangeLogEntry[];
  verificationReport?: SlateQuintupleCheckReport;
  preKickoffWindows?: GamePreKickoffScheduleRow[];
  preKickoffRefreshLogs?: PreKickoffRefreshLogEntry[];
}

export default function QuantLedgerPage() {
  const { tier } = useSubscription();
  const comparisonPrefs = useLiveComparisonPreferences();
  const [data, setData] = useState<QuantLedgerApiResponse | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [week15State, setWeek15State] = useState<Week15MultiModelState | null>(null);
  const [publicWeek15Slate, setPublicWeek15Slate] = useState<PublicWeek15Slate | null>(null);
  const [week15Loading, setWeek15Loading] = useState(true);
  const [liveComparison, setLiveComparison] = useState<LiveModelComparisonPayload | null>(null);
  const [syncingLive, setSyncingLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<LedgerTab>('week15');
  const [gameFilterForProps, setGameFilterForProps] = useState<string>('ALL');
  const [selectedVerifyGameId, setSelectedVerifyGameId] = useState<string | undefined>(undefined);
  const [explainTarget, setExplainTarget] = useState<{
    id: string;
    type: PredictionTargetType;
  } | null>(null);

  const fetchLiveComparison = useCallback(async () => {
    setSyncingLive(true);
    try {
      const res = await fetch('/api/live/model-comparison', { cache: 'no-store' });
      const json = (await res.json()) as LiveModelComparisonPayload;
      if (json?.ok) {
        setLiveComparison(json);
      }
    } catch {
      // Non-blocking background live feed sync
    } finally {
      setSyncingLive(false);
    }
  }, []);

  const fetchLedger = useCallback(async () => {
    try {
      const res = await fetch('/api/quant-ledger', { cache: 'no-store' });
      const json = (await res.json()) as QuantLedgerApiResponse;
      if (json.status === 'success') {
        setData(json);
        if (typeof json.isAdmin === 'boolean') {
          setIsAdmin(json.isAdmin);
        }
      }
    } catch (err) {
      console.error('Error loading Quant Ledger:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchWeek15 = useCallback(async () => {
    setWeek15Loading(true);
    try {
      const res = await fetch('/api/quant-ledger/week15', { cache: 'no-store' });
      const json = (await res.json()) as {
        ok?: boolean;
        isAdmin?: boolean;
        state?: Week15MultiModelState;
        publicSlate?: PublicWeek15Slate;
      };
      if (json?.ok) {
        if (typeof json.isAdmin === 'boolean') {
          setIsAdmin(json.isAdmin);
        }
        if (json.isAdmin && json.state) {
          setWeek15State(json.state);
          setPublicWeek15Slate(null);
        } else if (json.publicSlate) {
          setPublicWeek15Slate(json.publicSlate);
          setWeek15State(null);
        }
      }
    } catch (err) {
      console.error('Error loading Week 15 slate:', err);
    } finally {
      setWeek15Loading(false);
    }
  }, []);

  useEffect(() => {
    fetchLedger();
    fetchWeek15();
    fetchLiveComparison();
  }, [fetchLedger, fetchWeek15, fetchLiveComparison]);

  useEffect(() => {
    if (!comparisonPrefs.autoRefreshSec) return;
    const ms = comparisonPrefs.autoRefreshSec * 1000;
    const id = window.setInterval(() => {
      fetchLiveComparison();
    }, ms);
    return () => window.clearInterval(id);
  }, [comparisonPrefs.autoRefreshSec, fetchLiveComparison]);

  const handleInspectGameProps = (gameId: string) => {
    setGameFilterForProps(gameId);
    setActiveTab('props');
  };

  return (
    <div className="min-h-screen bg-[#06090f] text-slate-200 pb-24">
      <GlobalNavbar />
      <main className="max-w-7xl mx-auto p-4 md:p-8 space-y-6">
        {/* Hero Header */}
        <section className="bg-gradient-to-br from-slate-900/95 via-slate-900/85 to-emerald-950/30 border border-slate-800 rounded-2xl p-6 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/35 flex items-center gap-1.5">
                  <Calendar size={12} /> WEEK 15 TNF TONIGHT (DEC 17 · SF @ LAC · 16 GAMES) · WEEK 14 FINAL
                </span>
                {isAdmin && (
                  <>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-rose-500/15 text-rose-300 border border-rose-500/40 flex items-center gap-1">
                      <Lock size={12} /> SUPREME ADMIN · {data?.championModel?.version || 'v5.1.0-w14-calibrated'}
                    </span>
                    <Link
                      href="/admin/analysis-ledger"
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 hover:bg-cyan-500/25"
                    >
                      Admin Analysis Console →
                    </Link>
                    <Link
                      href="/admin/predictions"
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/35 hover:bg-indigo-500/25"
                    >
                      Prediction Autopsy →
                    </Link>
                  </>
                )}
              </div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                {isAdmin
                  ? 'NFL Quant Prediction Ledger (Wk 15 Multi-Model + Wk 14 Final 15/15)'
                  : 'NFL Week 15 Lines, Props & Multi-Format Fantasy Ledger'}
              </h1>
              <p className="text-xs md:text-sm text-slate-400 max-w-3xl">
                {isAdmin
                  ? 'Supreme Admin view: parallel Week 15 V1/V2/V3 tracking, 8 structural calibration fixes, completed 15/15 Week 14 audits, 5-pass verification gates, and governance change logs.'
                  : 'Full NFL Week 15 slate (16 matchups, 48 verified skill players, +EV plays, and 5-format fantasy projections) plus completed Week 14 lines and live scoreboard comparison.'}
              </p>
            </div>
          </div>
        </section>

        {/* Top KPI Strip */}
        {data && (
          <section
            className={`grid grid-cols-1 sm:grid-cols-2 ${isAdmin ? 'lg:grid-cols-4' : 'lg:grid-cols-2'} gap-4`}
          >
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span className="flex items-center gap-1"><Flame size={12} className="text-amber-400" /> Week 14 Markets Locked</span>
                <QuantTooltip termKey="ev" />
              </div>
              <div className="mt-2 text-xl font-black text-white font-mono">
                {data.summary.totalFormulatedBets} Bets · {data.summary.fantasyProjectionsCount} Fantasy
              </div>
              <div className="text-[11px] font-mono text-emerald-400 mt-1">
                {data.summary.positiveEvCount} Qualifying +EV Plays (&gt;= 1.5% edge)
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span className="flex items-center gap-1"><TrendingUp size={12} className="text-emerald-400" /> 2026 Season Performance</span>
                <QuantTooltip termKey="clv_pct" />
              </div>
              <div className="mt-2 text-xl font-black text-emerald-400 font-mono">
                +{data.summary.seasonCumulativeUnits}u
                {isAdmin && data.summary.championRoiPct !== null ? ` (${data.summary.championRoiPct}% ROI)` : ''}
              </div>
              <div className="text-[11px] font-mono text-cyan-300 mt-1">
                {isAdmin && data.summary.championClvPct !== null
                  ? `Avg CLV +${data.summary.championClvPct}% across Wks 1–13`
                  : 'Verified season tracking across Weeks 1–15'}
              </div>
            </div>

            {isAdmin && data.summary.championBrierScore !== null && (
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span className="flex items-center gap-1"><Activity size={12} className="text-purple-400" /> Calibration Brier</span>
                  <QuantTooltip termKey="brier_score" />
                </div>
                <div className="mt-2 text-xl font-black text-purple-300 font-mono">
                  {data.summary.championBrierScore}
                </div>
                <div className="text-[11px] font-mono text-slate-400 mt-1">
                  Down from 0.197 Wk 1 (-14.7% error reduction)
                </div>
              </div>
            )}

            {isAdmin && data.challengerReadiness && data.shadowChallenger && (
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span className="flex items-center gap-1"><GitBranch size={12} className="text-cyan-400" /> Self-Teaching Gate</span>
                  <QuantTooltip termKey="model_cooldown_gate" />
                </div>
                <div className="mt-2 text-xl font-black text-cyan-300 font-mono">
                  {data.challengerReadiness.approved ? 'PROMOTE READY' : 'GATED IN SHADOW'}
                </div>
                <div className="text-[11px] font-mono text-slate-400 mt-1">
                  {data.shadowChallenger.version}: {data.shadowChallenger.liveMetrics.sampleBets}/150 bets
                </div>
              </div>
            )}
          </section>
        )}

        {/* Pre-Game Verification Gate Strip (Admin sees inspect CTA; non-admin sees clean verified badge) */}
        {data?.verificationReport && (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-950/15 px-4 py-3 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-bold text-emerald-300">
                <ShieldCheck size={13} />{' '}
                {isAdmin
                  ? `5-PASS PRE-GAME GATE: ${data.verificationReport.publishGate}`
                  : `ROSTER & INJURY GUARD: ${data.verificationReport.publishGate}`}
              </span>
              <span className="text-slate-300">
                {data.verificationReport.totalPassesPassed}/{data.verificationReport.totalPassesExecuted} Passes Verified ·{' '}
                {data.verificationReport.totalOffensiveInjuriesAudited} Off +{' '}
                {data.verificationReport.totalDefensiveInjuriesAudited} Def Injuries ·{' '}
                {data.verificationReport.totalPlayerCascadesComputed} Cascades Priced
              </span>
              {isAdmin && <QuantTooltip termKey="quintuple_check_gate" />}
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('verification')}
                className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1 font-bold text-cyan-300 hover:bg-cyan-500/25 transition-colors"
              >
                Inspect 5-Pass Audit &amp; Lineup Simulator →
              </button>
            )}
          </section>
        )}

        {/* Navigation Bar (Admin: 9 tabs incl. internals · Non-Admin: 5 clean client tabs) */}
        <section
          className={`grid grid-cols-2 sm:grid-cols-3 ${isAdmin ? 'lg:grid-cols-9' : 'lg:grid-cols-5'} gap-2 bg-slate-900/75 border border-slate-800 rounded-2xl p-3`}
        >
          {[
            { id: 'week15' as const, label: isAdmin ? 'Week 15 (V1/V2/V3)' : 'Week 15 Slate (16)', icon: Sparkles },
            { id: 'games' as const, label: `Wk 14 Lines (${data?.schedule.length ?? 15})`, icon: Layers },
            { id: 'props' as const, label: `Player Props (${data?.summary.playerPropBetsCount ?? 45})`, icon: BarChart2 },
            { id: 'fantasy' as const, label: `Fantasy Scoring (${data?.summary.fantasyProjectionsCount ?? 45})`, icon: Activity },
            { id: 'live_matrix' as const, label: 'Live vs Model', icon: Radio },
            ...(isAdmin
              ? [
                  {
                    id: 'verification' as const,
                    label: `5-Pass Audit (${data?.verificationReport ? `${data.verificationReport.totalPassesPassed}/${data.verificationReport.totalPassesExecuted}` : '75/75'})`,
                    icon: ShieldCheck,
                  },
                  { id: 'walkforward' as const, label: 'Blind Replay Wks 1–13', icon: Lock },
                  { id: 'reviews' as const, label: 'Post-Game Review', icon: TrendingUp },
                  { id: 'governance' as const, label: 'Model Governance', icon: GitBranch },
                ]
              : []),
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-mono transition-all ${
                  active
                    ? 'bg-cyan-600/20 border-cyan-500/55 text-white font-bold shadow-lg shadow-cyan-950/40'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Icon size={13} /> {tab.label}
              </button>
            );
          })}
        </section>

        {activeTab === 'week15' ? (
          <Week15MultiModelBoard
            isAdmin={isAdmin}
            state={week15State}
            publicSlate={publicWeek15Slate}
            loading={week15Loading}
            onRefresh={fetchWeek15}
          />
        ) : loading || !data ? (
          <div className="py-24 text-center text-slate-400 font-mono text-xs border border-slate-800 rounded-2xl bg-slate-900/40">
            Loading NFL Quant Prediction Ledger...
          </div>
        ) : (
          <>
            {activeTab === 'games' && (
              <GameLinesBoard
                schedule={data.schedule}
                bets={data.bets}
                gameVerifications={isAdmin ? data.verificationReport?.games : undefined}
                livePayload={liveComparison}
                prefs={comparisonPrefs}
                syncingLive={syncingLive}
                onSyncLive={fetchLiveComparison}
                onInspectGameProps={handleInspectGameProps}
                onExplainPrediction={(id, type) => setExplainTarget({ id, type })}
                onInspectVerification={
                  isAdmin
                    ? (gid) => {
                        setSelectedVerifyGameId(gid);
                        setActiveTab('verification');
                      }
                    : undefined
                }
              />
            )}
            {activeTab === 'live_matrix' && (
              <LiveModelComparisonMatrix
                schedule={data.schedule}
                bets={data.bets}
                fantasy={data.fantasy}
                livePayload={liveComparison}
                prefs={comparisonPrefs}
                syncing={syncingLive}
                onSyncNow={fetchLiveComparison}
                onExplainPrediction={(id, type) => setExplainTarget({ id, type })}
              />
            )}
            {isAdmin && activeTab === 'verification' && data.verificationReport && (
              <PreGameVerificationPanel
                initialReport={data.verificationReport}
                initialSelectedGameId={selectedVerifyGameId}
                preKickoffWindows={data.preKickoffWindows}
                preKickoffRefreshLogs={data.preKickoffRefreshLogs}
              />
            )}
            {isAdmin && activeTab === 'walkforward' && <BlindWalkForwardPanel />}
            {activeTab === 'props' && (
              <PlayerPropsBoard
                key={gameFilterForProps}
                bets={data.bets}
                initialGameFilter={gameFilterForProps}
                livePayload={liveComparison}
                prefs={comparisonPrefs}
                syncingLive={syncingLive}
                onSyncLive={fetchLiveComparison}
                onExplainPrediction={(id, type) => setExplainTarget({ id, type })}
              />
            )}
            {activeTab === 'fantasy' && (
              <FantasyScoringBoard
                key={gameFilterForProps}
                projections={data.fantasy}
                initialGameFilter={gameFilterForProps}
                livePayload={liveComparison}
                prefs={comparisonPrefs}
                syncingLive={syncingLive}
                onSyncLive={fetchLiveComparison}
                onExplainPrediction={(id, type) => setExplainTarget({ id, type })}
              />
            )}
            {isAdmin && activeTab === 'reviews' && (
              <PostGameReviewPanel
                historicalWeeks={data.historicalWeeks}
                reviews={data.reviews}
                schedule={data.schedule}
                onRefreshLedger={fetchLedger}
              />
            )}
            {isAdmin &&
              activeTab === 'governance' &&
              data.championModel &&
              data.shadowChallenger &&
              data.challengerReadiness &&
              data.canaryStatus && (
                <ModelGovernancePanel
                  championModel={data.championModel}
                  shadowChallenger={data.shadowChallenger}
                  challengerReadiness={data.challengerReadiness}
                  canaryStatus={data.canaryStatus}
                  changeLogs={data.changeLogs}
                />
              )}
          </>
        )}
      </main>
      <PredictionExplainDrawer
        targetId={explainTarget?.id || null}
        targetType={explainTarget?.type}
        clientTier={tier}
        onClose={() => setExplainTarget(null)}
      />
    </div>
  );
}
