'use client';

import React, { useState } from 'react';
import { Calendar, CloudRain, ShieldAlert, ShieldCheck, Sparkles, Shield, TrendingUp, Zap } from 'lucide-react';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import { LiveComparisonToolbar } from '@/components/common/LiveComparisonToolbar';
import { RankingsControlBar } from '@/components/common/RankingsControlBar';
import { RankBadge } from '@/components/common/RankBadge';
import {
  type LiveComparisonPrefsApi,
  useLiveComparisonPreferences,
} from '@/hooks/useLiveComparisonPreferences';
import { useDataPointRankings } from '@/hooks/useDataPointRankings';
import {
  computeDatasetRankingLookup,
  type MetricRankResult,
} from '@/lib/quant/dataPointRankingEngine';
import type { LiveModelComparisonPayload } from '@/lib/quant/liveModelComparisonEngine';
import { PACE_BADGE_STYLES } from '@/components/quant-ledger/LiveModelComparisonMatrix';
import type {
  FormulatedBetPrediction,
  WeekGameSchedule,
} from '@/lib/quant/nflSlateLedgerEngine';
import type { PredictionTargetType } from '@/lib/quant/predictionExplainabilityEngine';
import type { QuintupleCheckGameReport } from '@/lib/quant/preGameVerificationEngine';

interface GameLinesBoardProps {
  schedule: WeekGameSchedule[];
  bets: FormulatedBetPrediction[];
  gameVerifications?: QuintupleCheckGameReport[];
  livePayload?: LiveModelComparisonPayload | null;
  prefs?: LiveComparisonPrefsApi;
  syncingLive?: boolean;
  onSyncLive?: () => void;
  onInspectGameProps: (gameId: string) => void;
  onExplainPrediction?: (targetId: string, targetType: PredictionTargetType) => void;
  onInspectVerification?: (gameId: string) => void;
}

const SLOT_LABELS: Record<WeekGameSchedule['slot'], { label: string; style: string }> = {
  WED: { label: 'WEDNESDAY SPECIAL', style: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40' },
  TNF: { label: 'THURSDAY NIGHT FOOTBALL (TONIGHT · 8:15 PM ET)', style: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
  FRI: { label: 'FRIDAY SHOWCASE', style: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
  SAT: { label: 'SATURDAY SLATE', style: 'bg-teal-500/20 text-teal-300 border-teal-500/40' },
  SUN_INTL: { label: 'SUNDAY INTERNATIONAL (9:30 AM ET)', style: 'bg-violet-500/20 text-violet-300 border-violet-500/40' },
  SUN_EARLY: { label: 'SUNDAY 1:00 PM ET SLATE', style: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' },
  SUN_LATE: { label: 'SUNDAY 4:05 / 4:25 PM ET SLATE', style: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  SNF: { label: 'SUNDAY NIGHT FOOTBALL', style: 'bg-purple-500/20 text-purple-300 border-purple-500/40' },
  MNF: { label: 'MONDAY NIGHT FOOTBALL', style: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
};

const TIER_STYLES: Record<FormulatedBetPrediction['confidenceTier'], string> = {
  ELITE: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  STRONG: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  LEAN: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  PASS: 'bg-slate-800 text-slate-400 border-slate-700',
};

export function GameLinesBoard({
  schedule,
  bets,
  gameVerifications,
  livePayload,
  prefs,
  syncingLive,
  onSyncLive,
  onInspectGameProps,
  onExplainPrediction,
  onInspectVerification,
}: GameLinesBoardProps) {
  const fallbackPrefs = useLiveComparisonPreferences();
  const activePrefs = prefs || fallbackPrefs;
  const [slotFilter, setSlotFilter] = useState<'ALL' | WeekGameSchedule['slot']>('ALL');
  const rankings = useDataPointRankings();

  const displayedMetricIds = React.useMemo(() => {
    const ids: string[] = [];
    if (showCol('vegas_line')) ids.push('bet_vegasSpread', 'bet_vegasTotal');
    if (showCol('edge_kelly')) ids.push('bet_edgePct', 'bet_winProb', 'bet_kellyUnits');
    return ids;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePrefs.visibleColumnsByDomain]);

  const gameRankById = React.useMemo(() => {
    const raw = computeDatasetRankingLookup(schedule, [
      { metricId: 'bet_vegasTotal', accessor: (g) => g.vegasTotal },
      { metricId: 'bet_vegasSpread', accessor: (g) => Math.abs(g.vegasSpreadHome) },
    ]);
    const map: Record<string, Record<string, MetricRankResult | null>> = {};
    schedule.forEach((g, idx) => {
      map[g.gameId] = {
        bet_vegasTotal: raw.bet_vegasTotal?.[idx] ?? null,
        bet_vegasSpread: raw.bet_vegasSpread?.[idx] ?? null,
      };
    });
    return map;
  }, [schedule]);

  const betRankById = React.useMemo(() => {
    const raw = computeDatasetRankingLookup(bets, [
      { metricId: 'bet_edgePct', accessor: (b) => b.edgePct },
      { metricId: 'bet_winProb', accessor: (b) => b.modelProb * 100 },
      { metricId: 'bet_kellyUnits', accessor: (b) => b.kellyUnits },
    ]);
    const map: Record<string, Record<string, MetricRankResult | null>> = {};
    bets.forEach((b, idx) => {
      map[b.betId] = {
        bet_edgePct: raw.bet_edgePct?.[idx] ?? null,
        bet_winProb: raw.bet_winProb?.[idx] ?? null,
        bet_kellyUnits: raw.bet_kellyUnits?.[idx] ?? null,
      };
    });
    return map;
  }, [bets]);

  const showLiveColumns = activePrefs.viewMode !== 'model_only';
  const showCol = (id: string) => {
    if (!activePrefs.isColumnVisible('game_bets', id)) return false;
    if (!showLiveColumns && (id.startsWith('live_') || id.startsWith('delta_'))) {
      return false;
    }
    return true;
  };

  const visibleGames =
    slotFilter === 'ALL' ? schedule : schedule.filter((g) => g.slot === slotFilter);

  const fmtSpread = (s: number) => (s > 0 ? `+${s}` : `${s}`);
  const fmtMl = (ml: number) => (ml > 0 ? `+${ml}` : `${ml}`);

  return (
    <div className="space-y-5">
      {/* Slot Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/75 border border-slate-800 rounded-xl p-3.5">
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'TNF', 'SUN_EARLY', 'SUN_LATE', 'SNF', 'MNF'] as const).map((slot) => (
            <button
              key={slot}
              type="button"
              onClick={() => setSlotFilter(slot)}
              className={`px-3 py-1 rounded-lg text-[11px] font-mono transition-colors ${
                slotFilter === slot
                  ? 'bg-cyan-600 text-white font-bold'
                  : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {slot === 'ALL' ? `All ${schedule.length} Games` : slot.replace('_', ' ')}
            </button>
          ))}
        </div>
        <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
          Fair Spreads &amp; Totals calibrated via <QuantTooltip termKey="ev" /> + <QuantTooltip termKey="kelly_criterion" />
        </div>
      </div>

      <LiveComparisonToolbar
        domain="game_bets"
        prefs={activePrefs}
        syncedAtIso={livePayload?.syncedAtIso}
        liveSourceSummary={livePayload?.liveSourceSummary}
        liveGamesCount={livePayload?.summaryStats.liveGamesCount ?? 0}
        finalGamesCount={livePayload?.summaryStats.finalGamesCount ?? 1}
        syncing={syncingLive}
        onSyncNow={onSyncLive}
        compact
      />

      <RankingsControlBar
        rankings={rankings}
        displayedMetricIds={displayedMetricIds}
        primaryCategories={['betting_props']}
        contextLabel="Game Lines"
      />

      {/* Games Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {visibleGames.map((game) => {
          const spreadBet = bets.find((b) => b.betId === `${game.gameId}:SPREAD`);
          const totalBet = bets.find((b) => b.betId === `${game.gameId}:TOTAL`);
          const mlBet = bets.find((b) => b.betId === `${game.gameId}:MONEYLINE`);
          const gamePropsCount = bets.filter(
            (b) => b.gameId === game.gameId && b.category === 'PLAYER_PROP'
          ).length;
          const slotMeta = SLOT_LABELS[game.slot];
          const verifyReport = gameVerifications?.find((v) => v.gameId === game.gameId);
          const liveGame = livePayload?.gamesById?.[game.gameId];

          return (
            <div
              key={game.gameId}
              className={`bg-slate-900/85 border rounded-2xl p-5 space-y-4 transition-colors ${
                game.slot === 'TNF'
                  ? 'border-amber-500/45 shadow-lg shadow-amber-950/20'
                  : 'border-slate-800 hover:border-cyan-500/35'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${slotMeta.style}`}>
                    {slotMeta.label}
                  </span>
                  {verifyReport && (
                    <button
                      type="button"
                      onClick={() => onInspectVerification?.(game.gameId)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-mono font-bold transition-colors ${
                        verifyReport.overallStatus === 'BLOCKED_HOLD'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/45'
                          : verifyReport.overallStatus === 'WARNING_MONITOR'
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/35 hover:bg-amber-500/25'
                            : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/25'
                      }`}
                    >
                      {verifyReport.overallStatus === 'BLOCKED_HOLD' ? (
                        <ShieldAlert size={10} />
                      ) : (
                        <ShieldCheck size={10} />
                      )}
                      {verifyReport.passesPassed}/5 VERIFIED ({verifyReport.injuryReports.length} inj)
                    </button>
                  )}
                </div>
                <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                  <Calendar size={11} /> {game.kickoffLabel}
                </span>
              </div>

              {/* Matchup & Lines Comparison */}
              <div className="grid grid-cols-3 gap-3 bg-slate-950/75 border border-slate-800/80 rounded-xl p-3.5 items-center">
                <div>
                  <div className="text-base font-black text-white">{game.awayTeam} @ {game.homeTeam}</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">{game.stadium}</div>
                  {game.status === 'FINAL' && (
                    <div className="mt-1 inline-block px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold">
                      FINAL: {game.awayTeam} {game.actualAwayScore} - {game.homeTeam} {game.actualHomeScore}
                    </div>
                  )}
                  {showCol('live_score_clock') && liveGame && liveGame.clockState !== 'PRE_GAME' && game.status !== 'FINAL' && (
                    <div className="mt-1 inline-block px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-mono font-bold">
                      LIVE ({liveGame.clockLabel}): {game.awayTeam} {liveGame.liveAwayScore} - {game.homeTeam} {liveGame.liveHomeScore}
                    </div>
                  )}
                </div>

                <div className="text-center font-mono border-x border-slate-800 px-2">
                  <div className="text-[10px] text-slate-500 uppercase">Vegas vs Model Line</div>
                  {showCol('vegas_line') && showCol('model_projection') ? (
                    <>
                      <div className="text-xs text-slate-300 mt-0.5 flex items-center justify-center gap-1 flex-wrap">
                        <span>
                          {game.homeTeam} {fmtSpread(game.vegasSpreadHome)} →{' '}
                          <span className="text-cyan-300 font-bold">{fmtSpread(game.modelFairSpreadHome)}</span>
                        </span>
                        <RankBadge info={gameRankById[game.gameId]?.bet_vegasSpread} mode={rankings.getMetricMode('bet_vegasSpread')} compact />
                      </div>
                      <div className="text-xs text-slate-300 flex items-center justify-center gap-1 flex-wrap">
                        <span>
                          O/U {game.vegasTotal} →{' '}
                          <span className="text-purple-300 font-bold">{game.modelFairTotal}</span>
                        </span>
                        <RankBadge info={gameRankById[game.gameId]?.bet_vegasTotal} mode={rankings.getMetricMode('bet_vegasTotal')} compact />
                      </div>
                    </>
                  ) : showCol('model_projection') ? (
                    <div className="text-xs text-cyan-300 font-bold mt-0.5">
                      {game.homeTeam} {fmtSpread(game.modelFairSpreadHome)} · O/U {game.modelFairTotal}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-300 mt-0.5">
                      {game.homeTeam} {fmtSpread(game.vegasSpreadHome)} · O/U {game.vegasTotal}
                    </div>
                  )}
                  {showCol('live_pace') && liveGame && liveGame.clockState !== 'PRE_GAME' && (
                    <div className="text-[10px] text-purple-300 mt-0.5">
                      Pace Total: {liveGame.paceCombinedTotal} ({liveGame.awayTeam} {liveGame.paceAwayScore} - {liveGame.homeTeam} {liveGame.paceHomeScore})
                    </div>
                  )}
                </div>

                <div className="text-right font-mono">
                  <div className="text-[10px] text-slate-500 uppercase">Proj Score / ML</div>
                  <div className="text-xs text-white font-bold mt-0.5">
                    {game.awayTeam} {game.modelAwayPts} · {game.homeTeam} {game.modelHomePts}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    ML {fmtMl(game.homeMoneyline)} / {fmtMl(game.awayMoneyline)} ({(game.modelHomeWinProb * 100).toFixed(0)}%)
                  </div>
                </div>
              </div>

              {/* Formulated Game Line Bets */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[spreadBet, totalBet, mlBet].filter(Boolean).map((bet) => {
                  if (!bet) return null;
                  const targetType: PredictionTargetType =
                    bet.market === 'Point Spread'
                      ? 'GAME_SPREAD'
                      : bet.market === 'Game Total'
                        ? 'GAME_TOTAL'
                        : 'GAME_MONEYLINE';
                  const betComp = livePayload?.gameBetComparisons?.[bet.betId];
                  return (
                    <div
                      key={bet.betId}
                      className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-1.5 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-mono text-slate-400 uppercase">{bet.market}</span>
                          <div className="flex items-center gap-1">
                            {showCol('live_cover_status') && betComp && betComp.liveStatus !== 'PRE_GAME' && (
                              <span className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold ${PACE_BADGE_STYLES[betComp.liveStatus]}`}>
                                {betComp.liveStatus}
                              </span>
                            )}
                            <span className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold ${TIER_STYLES[bet.confidenceTier]}`}>
                              {bet.confidenceTier}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-baseline justify-between font-mono gap-1 flex-wrap">
                          <span className="text-xs font-bold text-white">{bet.pick}</span>
                          {showCol('edge_kelly') && (
                            <span className={`inline-flex items-center gap-1 text-xs font-black ${bet.edgePct > 0 ? 'text-emerald-400' : 'text-slate-400'}`}>
                              {bet.edgePct > 0 ? '+' : ''}{bet.edgePct}% EV
                              <RankBadge info={betRankById[bet.betId]?.bet_edgePct} mode={rankings.getMetricMode('bet_edgePct')} compact />
                            </span>
                          )}
                        </div>
                        <div className="flex justify-between text-[10px] font-mono text-slate-400 gap-1 flex-wrap">
                          <span className="inline-flex items-center gap-1">
                            Prob {(bet.modelProb * 100).toFixed(1)}% vs {(bet.impliedProb * 100).toFixed(1)}%
                            <RankBadge info={betRankById[bet.betId]?.bet_winProb} mode={rankings.getMetricMode('bet_winProb')} compact />
                          </span>
                          {showCol('edge_kelly') && (
                            <span className="inline-flex items-center gap-1 text-cyan-300 font-bold">
                              {bet.kellyUnits.toFixed(2)}u
                              <RankBadge info={betRankById[bet.betId]?.bet_kellyUnits} mode={rankings.getMetricMode('bet_kellyUnits')} compact />
                            </span>
                          )}
                        </div>
                        {betComp && betComp.clockState !== 'PRE_GAME' && (showCol('live_margin_total') || showCol('delta_vs_model') || showCol('delta_vs_line')) && (
                          <div className="flex flex-wrap justify-between gap-1 border-t border-slate-800/80 pt-1 text-[10px] font-mono">
                            {showCol('live_margin_total') && (
                              <span className="text-emerald-300">
                                Live {betComp.liveActual} (Pace {betComp.livePace})
                              </span>
                            )}
                            {showCol('delta_vs_model') && (
                              <span className={betComp.deltaVsModel >= 0 ? 'text-cyan-300' : 'text-rose-300'}>
                                ΔMod {betComp.deltaVsModel >= 0 ? '+' : ''}{betComp.deltaVsModel}
                              </span>
                            )}
                            {showCol('delta_vs_line') && (
                              <span className={betComp.deltaVsLine >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                                ΔLine {betComp.deltaVsLine >= 0 ? '+' : ''}{betComp.deltaVsLine}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      {onExplainPrediction && (
                        <button
                          type="button"
                          onClick={() => onExplainPrediction(bet.betId, targetType)}
                          className="mt-2 w-full inline-flex items-center justify-center gap-1 rounded-lg border border-indigo-500/35 bg-indigo-500/10 py-1 text-[10px] font-mono font-semibold text-indigo-300 hover:bg-indigo-500/20 transition-colors"
                        >
                          <Sparkles size={10} /> Explain Pick
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Weather + Trench Note + Props Deep Link */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] border-t border-slate-800/80">
                <div className="space-y-0.5 flex-1 min-w-[200px]">
                  <div className="font-mono text-slate-400 flex items-center gap-1.5">
                    <CloudRain size={11} className="text-sky-400" /> {game.weatherSummary}
                  </div>
                  <div className="text-slate-300 flex items-center gap-1.5">
                    <Shield size={11} className="text-emerald-400 shrink-0" />
                    <span>{game.trenchEdgeNote}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onInspectGameProps(game.gameId)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600/15 hover:bg-cyan-600/30 border border-cyan-500/35 text-[11px] font-mono text-cyan-300 shrink-0 transition-colors"
                >
                  <Zap size={12} /> View {gamePropsCount} Props &amp; Fantasy <TrendingUp size={11} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
