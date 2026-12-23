import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/security/adminAuth';
import {
  evaluateAndMaybePromoteChallenger,
  getQuantLedgerStore,
  gradeGameAndPersist,
  runWeeklyAutopilotCycle,
} from '@/lib/quant/quantLedgerStore';
import { resolveCurrentNflWeek } from '@/lib/quant/autonomousWeeklyEngine';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const requestedGameId = searchParams.get('gameId')?.trim();

  const activeCalendar = resolveCurrentNflWeek();
  // Automatically fetch live ESPN final scores for active week (Week 15 MNF tonight, Week 16+, etc.),
  // grade newly completed games without mutating sealed pre-game projections, and roll over when final.
  const autopilotResult = await runWeeklyAutopilotCycle({
    mode: 'post_game',
    liveSync: true,
    dryRun: false,
  });

  const store = getQuantLedgerStore();
  const nowMs = Date.now();

  const targetGames = requestedGameId
    ? store.schedule.filter((g) => g.gameId === requestedGameId)
    : store.schedule.filter(
        (g) => g.status === 'SCHEDULED' && Date.parse(g.kickoffIso) + 4 * 3_600_000 <= nowMs
      );

  const gradedReviews = [];
  for (const g of targetGames) {
    const res = await gradeGameAndPersist(g.gameId, { dryRun: false });
    if (res) gradedReviews.push(res.review);
  }

  const governanceCheck = evaluateAndMaybePromoteChallenger(
    {
      proposalId: `cron-gov-${new Date().toISOString().slice(0, 10)}`,
      targetVersion: store.shadowChallenger.version,
      candidateWeights: store.shadowChallenger.weights,
      liveSampleSize: store.shadowChallenger.liveMetrics.sampleBets,
      completedGames: store.shadowChallenger.liveMetrics.completedGames,
      meanBrierDiff:
        Math.round(
          (store.championModel.liveMetrics.brierScore -
            store.shadowChallenger.liveMetrics.brierScore) *
            10000
        ) / 10000,
      stdBrierDiff: 0.032,
      fantasyMaeImprovement:
        Math.round(
          (store.championModel.liveMetrics.fantasyMaePpr -
            store.shadowChallenger.liveMetrics.fantasyMaePpr) *
            100
        ) / 100,
      nowIso: new Date().toISOString(),
    },
    { dryRun: false }
  );

  return NextResponse.json({
    status: 'reviewed',
    activeCalendar,
    autopilotRun: autopilotResult.run,
    week15Progress: autopilotResult.status.week15Progress,
    weeklyDiagnostic: autopilotResult.status.latestDiagnostic,
    autonomousSlates: autopilotResult.status.autonomousSlates,
    gamesGradedCount: gradedReviews.length,
    gradedReviews,
    governanceVerdict: governanceCheck.evaluation.verdict,
    promoted: governanceCheck.promoted,
    activeChampionVersion: governanceCheck.championModel.version,
    challengerSampleBets: governanceCheck.shadowChallenger.liveMetrics.sampleBets,
    timestamp: new Date().toISOString(),
  });
}
