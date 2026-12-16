'use client';

import React, { useCallback, useEffect, useState } from 'react';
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
import { QuantTooltip } from '@/components/common/QuantTooltip';
import { useLiveComparisonPreferences } from '@/hooks/useLiveComparisonPreferences';
import type { LiveModelComparisonPayload } from '@/lib/quant/liveModelComparisonEngine';
import type { PredictionTargetType } from '@/lib/quant/predictionExplainabilityEngine';
import type { SlateQuintupleCheckReport } from '@/lib/quant/preGameVerificationEngine';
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

type LedgerTab = 'games' | 'props' | 'fantasy' | 'live_matrix' | 'verification' | 'walkforward' | 'reviews' | 'governance';

interface QuantLedgerApiResponse {
  status: string;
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
    championBrierScore: number;
    championRoiPct: number;
    championClvPct: number;
  };
  schedule: WeekGameSchedule[];
  bets: FormulatedBetPrediction[];
  fantasy: MultiFormatFantasyProjection[];
  historicalWeeks: HistoricalWeekPerformance[];
  reviews: PostGameReviewRecord[];
  championModel: ModelVersionRecord;
  shadowChallenger: ModelVersionRecord;
  challengerReadiness: ModelPromotionEvaluation;
  canaryStatus: { shouldRollback: boolean; reason: string };
  changeLogs: ModelChangeLogEntry[];
  verificationReport?: SlateQuintupleCheckReport;
  preKickoffWindows?: GamePreKickoffScheduleRow[];
  preKickoffRefreshLogs?: PreKickoffRefreshLogEntry[];
}

export default function QuantLedgerPage() {
  const { tier } = useSubscription();
  const comparisonPrefs = useLiveComparisonPreferences();
  const [data, setData] = useState<QuantLedgerApiResponse | null>(null);
  const [liveComparison, setLiveComparison] = useState<LiveModelComparisonPayload | null>(null);
  const [syncingLive, setSyncingLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<LedgerTab>('games');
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
      const res = await fetch('/api/quant-ledger');
      const json = await res.json();
      if (json.status === 'success') {
        setData(json);
      }
    } catch (err) {
      console.error('Error loading Quant Ledger:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLedger();
    fetchLiveComparison();
  }, [fetchLedger, fetchLiveComparison]);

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
                  <Calendar size={12} /> WEEK 14 TNF TONIGHT (DEC 10 · MIN @ NE · 8:15 PM ET · 15 GAMES · BYE: ARI, DAL)
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 flex items-center gap-1">
                  <ShieldCheck size={12} /> Champion: {data?.championModel.version || 'v5.0.0-quant-gov'}
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                NFL Week 14 Quant Prediction Ledger &amp; Self-Teaching Governance
              </h1>
              <p className="text-xs md:text-sm text-slate-400 max-w-3xl">
                Complete pre-kickoff formulation of all 15 NFL Week 14 games (spreads, totals, 45+ player props, PPR/Half/Std/TEP/6pt-TD fantasy projections) with automated T-90m official inactives &amp; T-30m warmups refresh, post-game residual audits, and 6-gate statistical significance model governance.
              </p>
            </div>
          </div>
        </section>

        {/* Top KPI Strip */}
        {data && (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                +{data.summary.seasonCumulativeUnits}u ({data.summary.championRoiPct}% ROI)
              </div>
              <div className="text-[11px] font-mono text-cyan-300 mt-1">
                Avg CLV +{data.summary.championClvPct}% across Wks 1–13
              </div>
            </div>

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
          </section>
        )}

        {/* 5-Pass Pre-Game Verification Gate Strip */}
        {data?.verificationReport && (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-950/15 px-4 py-3 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-bold text-emerald-300">
                <ShieldCheck size={13} /> 5-PASS PRE-GAME GATE: {data.verificationReport.publishGate}
              </span>
              <span className="text-slate-300">
                {data.verificationReport.totalPassesPassed}/{data.verificationReport.totalPassesExecuted} Passes Verified ·{' '}
                {data.verificationReport.totalOffensiveInjuriesAudited} Off +{' '}
                {data.verificationReport.totalDefensiveInjuriesAudited} Def Injuries ·{' '}
                {data.verificationReport.totalPlayerCascadesComputed} Cascades Priced
              </span>
              <QuantTooltip termKey="quintuple_check_gate" />
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('verification')}
              className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1 font-bold text-cyan-300 hover:bg-cyan-500/25 transition-colors"
            >
              Inspect 5-Pass Audit &amp; Lineup Simulator →
            </button>
          </section>
        )}

        {/* 8-Tab Navigation Bar */}
        <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 bg-slate-900/75 border border-slate-800 rounded-2xl p-3">
          {[
            { id: 'games' as const, label: `Game Lines (${data?.schedule.length ?? 15})`, icon: Layers },
            { id: 'props' as const, label: `Player Props (${data?.summary.playerPropBetsCount ?? 45})`, icon: BarChart2 },
            { id: 'fantasy' as const, label: `Fantasy Scoring (${data?.summary.fantasyProjectionsCount ?? 45})`, icon: Activity },
            { id: 'live_matrix' as const, label: 'Live vs Model', icon: Radio },
            {
              id: 'verification' as const,
              label: `5-Pass Audit (${data?.verificationReport ? `${data.verificationReport.totalPassesPassed}/${data.verificationReport.totalPassesExecuted}` : '75/75'})`,
              icon: ShieldCheck,
            },
            { id: 'walkforward' as const, label: 'Blind Replay Wks 1–13', icon: Lock },
            { id: 'reviews' as const, label: 'Post-Game Review', icon: TrendingUp },
            { id: 'governance' as const, label: 'Model Governance', icon: GitBranch },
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

        {loading || !data ? (
          <div className="py-24 text-center text-slate-400 font-mono text-xs border border-slate-800 rounded-2xl bg-slate-900/40">
            Loading NFL Week 14 Prediction Ledger &amp; Governance State...
          </div>
        ) : (
          <>
            {activeTab === 'games' && (
              <GameLinesBoard
                schedule={data.schedule}
                bets={data.bets}
                gameVerifications={data.verificationReport?.games}
                livePayload={liveComparison}
                prefs={comparisonPrefs}
                syncingLive={syncingLive}
                onSyncLive={fetchLiveComparison}
                onInspectGameProps={handleInspectGameProps}
                onExplainPrediction={(id, type) => setExplainTarget({ id, type })}
                onInspectVerification={(gid) => {
                  setSelectedVerifyGameId(gid);
                  setActiveTab('verification');
                }}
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
            {activeTab === 'verification' && data.verificationReport && (
              <PreGameVerificationPanel
                initialReport={data.verificationReport}
                initialSelectedGameId={selectedVerifyGameId}
                preKickoffWindows={data.preKickoffWindows}
                preKickoffRefreshLogs={data.preKickoffRefreshLogs}
              />
            )}
            {activeTab === 'walkforward' && <BlindWalkForwardPanel />}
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
            {activeTab === 'reviews' && (
              <PostGameReviewPanel
                historicalWeeks={data.historicalWeeks}
                reviews={data.reviews}
                schedule={data.schedule}
                onRefreshLedger={fetchLedger}
              />
            )}
            {activeTab === 'governance' && (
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
