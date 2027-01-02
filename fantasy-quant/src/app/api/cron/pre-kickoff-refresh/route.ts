import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/security/adminAuth';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';
import {
  evaluatePreKickoffWindows,
  getGamesDueForPreKickoffRefresh,
  PreKickoffRefreshLogEntry,
  PreKickoffWindowKind,
} from '@/lib/quant/preKickoffRefreshEngine';
import {
  getQuantLedgerStore,
  recordPreKickoffRefreshLog,
  rerunPreGameVerification,
  runWeeklyAutopilotCycle,
} from '@/lib/quant/quantLedgerStore';
import { resolveCurrentNflWeek } from '@/lib/quant/autonomousWeeklyEngine';
import { getFootballAnalyticsPayload } from '@/lib/quant/footballAnalyticsEngine';
import { refreshScheduledMayaBroadcastFeed } from '@/lib/maya/scheduledBroadcastFeedStore';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const rawWindow = searchParams.get('window');
  const windowType: PreKickoffWindowKind =
    rawWindow === 'warmups' ? 'warmups' : 'inactives';
  const nowIso = searchParams.get('nowIso') || undefined;

  const activeCalendar = resolveCurrentNflWeek(nowIso);
  // Execute live sync + 5-pass verification + reconciliation
  const verificationResult = await rerunPreGameVerification({
    liveSync: true,
    reconcileOutPlayers: true,
    dryRun: false,
  });
  const verificationReport = verificationResult.verificationReport;
  const store = getQuantLedgerStore();
  const autopilotResult = await runWeeklyAutopilotCycle({
    mode: 'pre_kickoff',
    nowIso,
    liveSync: true,
    dryRun: false,
  });

  const evaluatedWindows = evaluatePreKickoffWindows(store.schedule, nowIso);
  const dueGames = getGamesDueForPreKickoffRefresh(
    store.schedule,
    windowType,
    nowIso
  );
  const totalInjuriesAudited = verificationReport.games.reduce(
    (sum, g) => sum + g.injuryReports.length,
    0
  );

  const logEntry: PreKickoffRefreshLogEntry = {
    refreshId: `refresh-${windowType}-${Date.now()}`,
    windowType,
    executedAtIso: new Date().toISOString(),
    gamesEvaluated: store.schedule.length,
    gamesInActiveWindow: dueGames.map((g) => g.gameId),
    publishGate: verificationReport.publishGate,
    espnEventsFound: verificationResult.liveFeedTelemetry.espnEventsFound,
    injuriesAudited: totalInjuriesAudited,
    notes:
      windowType === 'inactives'
        ? `T-90m to T-60m Official Inactive Lists check executed for ${activeCalendar.season} ${activeCalendar.displayWeekLabel} across ${dueGames.length} due game(s) (${store.schedule.length} tracked baseline games).`
        : `T-30m to T-5m Warmups & Last-Minute Scratches check executed for ${activeCalendar.season} ${activeCalendar.displayWeekLabel} across ${dueGames.length} due game(s) (${store.schedule.length} tracked baseline games).`,
  };
  recordPreKickoffRefreshLog(logEntry);

  if (verificationReport.publishGate === 'BLOCKED') {
    return NextResponse.json(
      {
        status: 'blocked_by_quintuple_check',
        windowType,
        logEntry,
        publishGate: verificationReport.publishGate,
        blockingReasons: verificationReport.blockingReasons,
        dueGames,
        evaluatedWindows,
        verificationReport,
      },
      { status: 409 }
    );
  }

  let persistedBets = false;
  let persistedFantasy = false;
  let persistedVerifications = false;

  try {
    const supabase = getServiceSupabase();
    if (supabase) {
      const { error: betErr } = await supabase.from('quant_bet_predictions').upsert(
        store.bets.map((b) => ({
          bet_id: b.betId,
          season: b.season,
          week: b.week,
          game_id: b.gameId,
          kickoff_iso: b.kickoffIso,
          category: b.category,
          market: b.market,
          player_name: b.playerName,
          position: b.position,
          team: b.team,
          opponent: b.opponent,
          pick: b.pick,
          sportsbook_line: b.sportsbookLine,
          odds_american: b.oddsAmerican,
          model_projection: b.modelProjection,
          model_std_dev: b.modelStdDev,
          model_prob: b.modelProb,
          implied_prob: b.impliedProb,
          edge_pct: b.edgePct,
          kelly_units: b.kellyUnits,
          confidence_tier: b.confidenceTier,
          model_version: b.modelVersion,
          status: b.status,
          feature_snapshot: b.featureDrivers,
        })),
        { onConflict: 'bet_id' }
      );
      if (!betErr) persistedBets = true;

      const { error: fantErr } = await supabase.from('quant_fantasy_projections').upsert(
        store.fantasy.map((f) => ({
          proj_id: f.projId,
          season: f.season,
          week: f.week,
          game_id: f.gameId,
          player_name: f.playerName,
          position: f.position,
          team: f.team,
          opponent: f.opponent,
          model_version: f.modelVersion,
          ppr_proj: f.pprProj,
          half_ppr_proj: f.halfPprProj,
          std_proj: f.stdProj,
          tep_proj: f.tepProj,
          pass6_proj: f.pass6Proj,
          floor_p10: f.floorP10,
          ceiling_p90: f.ceilingP90,
          dk_salary: f.dkSalary,
          fd_salary: f.fdSalary,
          stat_line: f.statLine,
        })),
        { onConflict: 'proj_id' }
      );
      if (!fantErr) persistedFantasy = true;

      const { error: verErr } = await supabase.from('quant_pregame_verifications').upsert(
        verificationReport.games.map((g) => ({
          verification_id: `w${verificationReport.week}-${g.gameId}`,
          season: verificationReport.season,
          week: verificationReport.week,
          game_id: g.gameId,
          matchup_label: g.matchupLabel,
          overall_status: g.overallStatus,
          passes_passed: g.passesPassed,
          passes_total: g.passesTotal,
          verification_score_pct: g.verificationScorePct,
          publish_gate: verificationReport.publishGate,
          passes_json: g.passes,
          confirmed_lineups_json: g.confirmedLineups,
          injury_cascades_json: g.injuryReports,
          player_impacts_json: g.playerImpactLedger,
          game_adjustment_json: g.gameLevelNetAdjustment,
          sources_checked: g.sourcesChecked,
          verified_at: g.verifiedAtIso,
        })),
        { onConflict: 'verification_id' }
      );
      if (!verErr) persistedVerifications = true;
    }
  } catch (err) {
    console.warn('Pre-kickoff refresh Supabase persistence skipped:', err);
  }

  let broadcastFeedSummary = null;
  try {
    const liveInjuries = verificationReport.games.flatMap((g) =>
      g.injuryReports.slice(0, 2).map((inj) => ({
        team: inj.team,
        playerName: inj.playerName,
        status: inj.status,
        note: `${inj.injury} · ${inj.practiceLog}${inj.reserveReplacement ? ` (Next: ${inj.reserveReplacement})` : ''}`,
      }))
    );
    const refreshedFeed = await refreshScheduledMayaBroadcastFeed({
      triggerMode: 'pre_kickoff_refresh',
      store,
      analytics: getFootballAnalyticsPayload(),
      liveInjuries,
      persistToSupabase: true,
    });
    broadcastFeedSummary = refreshedFeed.summary;
  } catch (err) {
    console.warn('Pre-kickoff Maya broadcast refresh skipped:', err);
  }

  return NextResponse.json({
    ok: true,
    status: 'refreshed',
    activeCalendar,
    autopilotRun: autopilotResult.run,
    windowType,
    logEntry,
    publishGate: verificationReport.publishGate,
    dueGamesCount: dueGames.length,
    dueGames,
    evaluatedWindows,
    gamesEvaluated: store.schedule.length,
    betsUpdated: store.bets.length,
    fantasyProjectionsUpdated: store.fantasy.length,
    persistedBets,
    persistedFantasy,
    persistedVerifications,
    broadcastFeedSummary,
    timestamp: logEntry.executedAtIso,
  });
}
