import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/security/adminAuth';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';
import {
  getQuantLedgerStore,
  rerunPreGameVerification,
  runWeeklyAutopilotCycle,
} from '@/lib/quant/quantLedgerStore';
import { resolveCurrentNflWeek } from '@/lib/quant/autonomousWeeklyEngine';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const activeCalendar = resolveCurrentNflWeek();
  // Enforce 5-Pass Pre-Game Quintuple-Check Gate BEFORE formulating or persisting slate
  const verificationResult = await rerunPreGameVerification({
    liveSync: true,
    dryRun: false,
  });
  const verificationReport = verificationResult.verificationReport;

  if (verificationReport.publishGate === 'BLOCKED') {
    return NextResponse.json(
      {
        status: 'blocked_by_quintuple_check',
        season: activeCalendar.season,
        week: activeCalendar.week,
        activeCalendar,
        publishGate: verificationReport.publishGate,
        blockingReasons: verificationReport.blockingReasons,
        verificationReport,
      },
      { status: 409 }
    );
  }

  // Run dynamic autonomous formulation for the active NFL week + upcoming rollover week
  const autopilotResult = await runWeeklyAutopilotCycle({
    mode: 'formulate',
    liveSync: true,
    dryRun: false,
  });

  const store = getQuantLedgerStore();
  const espnEventsFound = verificationResult.liveFeedTelemetry.espnEventsFound;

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
    console.warn('Slate formulate Supabase persistence skipped:', err);
  }

  return NextResponse.json({
    status: 'formulated',
    season: activeCalendar.season,
    week: activeCalendar.week,
    activeCalendar,
    autopilotRun: autopilotResult.run,
    autonomousSlates: autopilotResult.status.autonomousSlates,
    publishGate: verificationReport.publishGate,
    verifiedReadyCount: verificationReport.verifiedReadyCount,
    warningMonitorCount: verificationReport.warningMonitorCount,
    blockedHoldCount: verificationReport.blockedHoldCount,
    totalPassesPassed: verificationReport.totalPassesPassed,
    totalPassesExecuted: verificationReport.totalPassesExecuted,
    activeChampionVersion: store.championModel.version,
    gamesFormulated: store.schedule.length,
    betsFormulated: store.bets.length,
    fantasyProjectionsFormulated: store.fantasy.length,
    espnEventsFound,
    persistedBets,
    persistedFantasy,
    persistedVerifications,
    timestamp: new Date().toISOString(),
  });
}
