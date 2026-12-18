import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/security/adminAuth';
import {
  checkCanaryRollback,
  evaluateModelPromotionGates,
} from '@/lib/quant/modelGovernanceEngine';
import { getQuantLedgerStore } from '@/lib/quant/quantLedgerStore';
import {
  ALL_NFL_DAY_SLOTS,
  evaluatePreKickoffWindows,
} from '@/lib/quant/preKickoffRefreshEngine';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const gameId = searchParams.get('gameId')?.trim() || undefined;
  const market = searchParams.get('market')?.trim() || undefined;
  const minEdge = parseFloat(searchParams.get('minEdge') || '-100');

  const store = getQuantLedgerStore();
  const isAdmin = await isAdminRequest(request);

  const bets = store.bets.filter((b) => {
    if (gameId && b.gameId !== gameId) return false;
    if (market && b.market !== market) return false;
    if (Number.isFinite(minEdge) && b.edgePct < minEdge) return false;
    return true;
  });

  const fantasy = store.fantasy.filter((f) => {
    if (gameId && f.gameId !== gameId) return false;
    return true;
  });

  const schedule = store.schedule.filter((g) => {
    if (gameId && g.gameId !== gameId) return false;
    return true;
  });

  const challengerReadiness = evaluateModelPromotionGates(
    {
      proposalId: 'live-shadow-readiness',
      targetVersion: store.shadowChallenger.version,
      candidateWeights: store.shadowChallenger.weights,
      liveSampleSize: store.shadowChallenger.liveMetrics.sampleBets,
      completedGames: store.shadowChallenger.liveMetrics.completedGames,
      meanBrierDiff: Math.round(
        (store.championModel.liveMetrics.brierScore - store.shadowChallenger.liveMetrics.brierScore) * 10000
      ) / 10000,
      stdBrierDiff: 0.032,
      fantasyMaeImprovement: Math.round(
        (store.championModel.liveMetrics.fantasyMaePpr - store.shadowChallenger.liveMetrics.fantasyMaePpr) * 100
      ) / 100,
      nowIso: new Date().toISOString(),
    },
    store.championModel
  );

  const canaryStatus = checkCanaryRollback(
    store.championModel.liveMetrics,
    store.championModel.baselineMetrics
  );

  const positiveEvBets = store.bets.filter((b) => b.edgePct >= 1.5);
  const totalCumulativeUnits =
    store.historicalWeeks[store.historicalWeeks.length - 1]?.cumulativeUnits ?? 0;

  const verificationSummary = {
    publishGate: store.verificationReport.publishGate,
    verifiedAtIso: store.verificationReport.verifiedAtIso,
    totalPassesPassed: store.verificationReport.totalPassesPassed,
    totalPassesExecuted: store.verificationReport.totalPassesExecuted,
    totalOffensiveInjuriesAudited: store.verificationReport.totalOffensiveInjuriesAudited,
    totalDefensiveInjuriesAudited: store.verificationReport.totalDefensiveInjuriesAudited,
    totalPlayerCascadesComputed: store.verificationReport.totalPlayerCascadesComputed,
  };

  if (!isAdmin) {
    const sanitizedBets = bets.map((b) => ({
      ...b,
      pick: b.kellyUnits <= 0 || b.pick.startsWith('PASS') ? 'No Play' : b.pick,
      modelStdDev: 0,
      modelVersion: 'active',
      brierError: null,
      clvPct: null,
      featureDrivers: {},
    }));
    const sanitizedFantasy = fantasy.map((f) => ({
      ...f,
      modelVersion: 'active',
      absErrorPpr: null,
    }));

    return NextResponse.json({
      status: 'success',
      isAdmin: false,
      season: 2026,
      week: 14,
      firstKickoffIso: store.schedule[0]?.kickoffIso,
      summary: {
        gamesCount: store.schedule.length,
        totalFormulatedBets: store.bets.length,
        gameLineBetsCount: store.bets.filter((b) => b.category === 'GAME_LINE').length,
        playerPropBetsCount: store.bets.filter((b) => b.category === 'PLAYER_PROP').length,
        positiveEvCount: positiveEvBets.length,
        fantasyProjectionsCount: store.fantasy.length,
        gradedWeek14Count: store.bets.filter((b) => b.status === 'GRADED').length,
        seasonCumulativeUnits: totalCumulativeUnits,
        championBrierScore: null,
        championRoiPct: null,
        championClvPct: null,
      },
      schedule,
      bets: sanitizedBets,
      fantasy: sanitizedFantasy,
      historicalWeeks: store.historicalWeeks,
      reviews: [],
      championModel: null,
      shadowChallenger: null,
      challengerReadiness: null,
      canaryStatus: null,
      changeLogs: [],
      verificationReport: {
        ...verificationSummary,
        games: [],
      },
      walkForwardSummary: null,
      preKickoffWindows: [],
      preKickoffRefreshLogs: [],
      nflDaySlots: ALL_NFL_DAY_SLOTS,
      lastUpdatedAt: store.lastUpdatedAt,
    });
  }

  return NextResponse.json({
    status: 'success',
    isAdmin: true,
    season: 2026,
    week: 14,
    firstKickoffIso: store.schedule[0]?.kickoffIso,
    summary: {
      gamesCount: store.schedule.length,
      totalFormulatedBets: store.bets.length,
      gameLineBetsCount: store.bets.filter((b) => b.category === 'GAME_LINE').length,
      playerPropBetsCount: store.bets.filter((b) => b.category === 'PLAYER_PROP').length,
      positiveEvCount: positiveEvBets.length,
      fantasyProjectionsCount: store.fantasy.length,
      gradedWeek14Count: store.bets.filter((b) => b.status === 'GRADED').length,
      seasonCumulativeUnits: totalCumulativeUnits,
      championBrierScore: store.championModel.liveMetrics.brierScore,
      championRoiPct: store.championModel.liveMetrics.roiPct,
      championClvPct: store.championModel.liveMetrics.avgClvPct,
    },
    schedule,
    bets,
    fantasy,
    historicalWeeks: store.historicalWeeks,
    reviews: store.reviews,
    championModel: store.championModel,
    shadowChallenger: store.shadowChallenger,
    challengerReadiness,
    canaryStatus,
    changeLogs: store.changeLogs,
    verificationReport: gameId
      ? {
          ...store.verificationReport,
          games: store.verificationReport.games.filter((g) => g.gameId === gameId),
        }
      : store.verificationReport,
    walkForwardSummary: {
      baselineVersion: store.walkForwardReport.baselineVersion,
      calibratedVersion: store.walkForwardReport.calibratedVersion,
      totalGamesReplayed: store.walkForwardReport.totalGamesReplayed,
      totalBetsGraded: store.walkForwardReport.calibrationSummary.totalBetsGraded,
      calibrationSummary: store.walkForwardReport.calibrationSummary,
      governanceApproved: store.walkForwardReport.governanceEvaluation.approved,
      weightDiffs: store.walkForwardReport.weightDiffs,
    },
    preKickoffWindows: evaluatePreKickoffWindows(store.schedule),
    preKickoffRefreshLogs: store.preKickoffRefreshLogs,
    nflDaySlots: ALL_NFL_DAY_SLOTS,
    lastUpdatedAt: store.lastUpdatedAt,
  });
}
