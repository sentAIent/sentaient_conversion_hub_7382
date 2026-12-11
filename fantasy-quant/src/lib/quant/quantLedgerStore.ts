import { getServiceSupabase } from '@/lib/supabase/serviceClient';
import {
  evaluateModelPromotionGates,
  INITIAL_CHAMPION_MODEL,
  INITIAL_MODEL_CHANGE_LOGS,
  INITIAL_SHADOW_CHALLENGER,
  ModelChangeLogEntry,
  ModelPromotionEvaluation,
  ModelVersionRecord,
  PromotionProposalInput,
} from './modelGovernanceEngine';
import {
  applyOverridesToSlateCopy,
  fetchLiveVerificationFeeds,
  InjuryStatusOverride,
  LiveFeedTelemetry,
  runSlateQuintupleCheck,
  SlateQuintupleCheckReport,
} from './preGameVerificationEngine';
import {
  BlindWalkForwardReport,
  runFullBlindWalkForwardReplay,
} from './blindWalkForwardEngine';
import {
  buildInitialPreKickoffRefreshLog,
  PreKickoffRefreshLogEntry,
} from './preKickoffRefreshEngine';
import {
  buildWeek14FantasyProjections,
  buildWeek14FormulatedBets,
  buildWeek14Schedule,
  FormulatedBetPrediction,
  gradeCompletedGameInState,
  HISTORICAL_SEASON_PERFORMANCE,
  HistoricalWeekPerformance,
  INITIAL_WEEK13_REVIEWS,
  MultiFormatFantasyProjection,
  PostGameReviewRecord,
  WeekGameSchedule,
} from './nflSlateLedgerEngine';

export interface QuantLedgerRuntimeState {
  schedule: WeekGameSchedule[];
  bets: FormulatedBetPrediction[];
  fantasy: MultiFormatFantasyProjection[];
  historicalWeeks: HistoricalWeekPerformance[];
  reviews: PostGameReviewRecord[];
  championModel: ModelVersionRecord;
  shadowChallenger: ModelVersionRecord;
  changeLogs: ModelChangeLogEntry[];
  verificationReport: SlateQuintupleCheckReport;
  walkForwardReport: BlindWalkForwardReport;
  preKickoffRefreshLogs: PreKickoffRefreshLogEntry[];
  lastUpdatedAt: string;
}

declare global {
  var __fqQuantLedgerStore: QuantLedgerRuntimeState | undefined;
}

function createInitialState(): QuantLedgerRuntimeState {
  const championModel = structuredClone(INITIAL_CHAMPION_MODEL);
  const shadowChallenger = structuredClone(INITIAL_SHADOW_CHALLENGER);
  const schedule = buildWeek14Schedule();
  const bets = buildWeek14FormulatedBets(schedule, championModel.version);
  const fantasy = buildWeek14FantasyProjections(championModel.version);
  const verificationReport = runSlateQuintupleCheck(schedule, bets, fantasy);
  const walkForwardReport = runFullBlindWalkForwardReplay();
  const preKickoffRefreshLogs = buildInitialPreKickoffRefreshLog(
    verificationReport,
    schedule
  );

  return {
    schedule,
    bets,
    fantasy,
    historicalWeeks: structuredClone(HISTORICAL_SEASON_PERFORMANCE),
    reviews: structuredClone(INITIAL_WEEK13_REVIEWS),
    championModel,
    shadowChallenger,
    changeLogs: structuredClone(INITIAL_MODEL_CHANGE_LOGS),
    verificationReport,
    walkForwardReport,
    preKickoffRefreshLogs,
    lastUpdatedAt: new Date().toISOString(),
  };
}

export function getQuantLedgerStore(): QuantLedgerRuntimeState {
  if (!globalThis.__fqQuantLedgerStore) {
    globalThis.__fqQuantLedgerStore = createInitialState();
  }
  return globalThis.__fqQuantLedgerStore;
}

export function createEphemeralLedgerSnapshot(): QuantLedgerRuntimeState {
  return structuredClone(getQuantLedgerStore());
}

export function evaluateAndMaybePromoteChallenger(
  proposal: PromotionProposalInput,
  options?: { dryRun?: boolean }
): {
  evaluation: ModelPromotionEvaluation;
  promoted: boolean;
  championModel: ModelVersionRecord;
  shadowChallenger: ModelVersionRecord;
  changeLogEntry: ModelChangeLogEntry;
} {
  const store = options?.dryRun ? createEphemeralLedgerSnapshot() : getQuantLedgerStore();
  const evaluation = evaluateModelPromotionGates(proposal, store.championModel);

  const changeLogEntry: ModelChangeLogEntry = {
    proposalId: evaluation.proposalId,
    timestamp: evaluation.evaluatedAt,
    fromVersion: evaluation.fromVersion,
    toVersion: evaluation.toVersion,
    verdict: evaluation.verdict,
    trigger: options?.dryRun ? 'INTERACTIVE_SIMULATION_CHECK' : 'QUANT_GOVERNANCE_AUDIT',
    rationale: evaluation.rationale,
    hypothesisStats: {
      sampleBets: evaluation.significance.sampleSize,
      completedGames: proposal.completedGames,
      pValue: evaluation.significance.pValue,
      ci95Low: evaluation.significance.ci95Low,
      ci95High: evaluation.significance.ci95High,
      expectedBrierDelta: evaluation.brierImprovement,
      expectedMaeDelta: evaluation.fantasyMaeImprovement,
    },
    gatesPassed: evaluation.gates.filter((g) => g.passed).length,
    gatesTotal: evaluation.gates.length,
    weightDiffs: evaluation.weightDiffs,
    postChangeTracking: {
      weeksObserved: evaluation.approved ? 'Promoted -> Live' : 'Held in Shadow',
      gradedBetsSinceChange: evaluation.approved ? 0 : proposal.liveSampleSize,
      preChangeBrier: store.championModel.liveMetrics.brierScore,
      postChangeBrier: evaluation.approved
        ? Math.round((store.championModel.liveMetrics.brierScore - evaluation.brierImprovement) * 1000) / 1000
        : null,
      preChangeRoiPct: store.championModel.liveMetrics.roiPct,
      postChangeRoiPct: null,
      preChangeClvPct: store.championModel.liveMetrics.avgClvPct,
      postChangeClvPct: null,
      preChangeMaePpr: store.championModel.liveMetrics.fantasyMaePpr,
      postChangeMaePpr: evaluation.approved
        ? Math.round((store.championModel.liveMetrics.fantasyMaePpr - evaluation.fantasyMaeImprovement) * 100) / 100
        : null,
      netVerdict: evaluation.approved ? 'CONFIRMED_GAIN' : 'PREVENTED_OVERFIT',
    },
  };

  if (evaluation.approved && !options?.dryRun) {
    const cooldownMs = 21 * 86_400_000;
    const promoTime = evaluation.evaluatedAt;
    store.championModel = {
      version: proposal.targetVersion,
      status: 'CHAMPION',
      promotedAt: promoTime,
      cooldownUntil: new Date(Date.parse(promoTime) + cooldownMs).toISOString(),
      weights: structuredClone(proposal.candidateWeights),
      baselineMetrics: structuredClone(store.championModel.liveMetrics),
      liveMetrics: {
        ...store.championModel.liveMetrics,
        brierScore:
          Math.round((store.championModel.liveMetrics.brierScore - evaluation.brierImprovement) * 1000) /
          1000,
      },
      notes: evaluation.rationale,
    };
    store.changeLogs.unshift(changeLogEntry);
    store.lastUpdatedAt = new Date().toISOString();
  } else if (!options?.dryRun) {
    store.changeLogs.unshift(changeLogEntry);
    store.lastUpdatedAt = new Date().toISOString();
  }

  return {
    evaluation,
    promoted: evaluation.approved && !options?.dryRun,
    championModel: store.championModel,
    shadowChallenger: store.shadowChallenger,
    changeLogEntry,
  };
}

export async function gradeGameAndPersist(
  gameId: string,
  options?: { dryRun?: boolean; awayScore?: number; homeScore?: number }
) {
  const targetStore = options?.dryRun ? createEphemeralLedgerSnapshot() : getQuantLedgerStore();
  const result = gradeCompletedGameInState(targetStore, gameId, {
    awayScore: options?.awayScore,
    homeScore: options?.homeScore,
  });

  if (!result) return null;

  // Update shadow challenger sample size incrementally on live grades
  targetStore.shadowChallenger.liveMetrics.sampleBets += result.gradedBetsCount;
  targetStore.shadowChallenger.liveMetrics.completedGames += 1;
  targetStore.lastUpdatedAt = new Date().toISOString();

  let persistedToSupabase = false;
  if (!options?.dryRun) {
    try {
      const supabase = getServiceSupabase();
      if (supabase) {
        const gradedBets = targetStore.bets.filter((b) => b.gameId === gameId);
        await supabase.from('quant_bet_predictions').upsert(
          gradedBets.map((b) => ({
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
            closing_line: b.closingLine,
            actual_value: b.actualValue,
            outcome: b.outcome,
            profit_units: b.profitUnits,
            clv_pct: b.clvPct,
            brier_error: b.brierError,
            feature_snapshot: b.featureDrivers,
          })),
          { onConflict: 'bet_id' }
        );

        await supabase.from('quant_postgame_reviews').upsert(
          {
            review_id: result.review.reviewId,
            season: result.review.season,
            week: result.review.week,
            game_id: result.review.gameId,
            completed_at: result.review.completedAt,
            bets_graded: result.review.betsGraded,
            roi_pct: result.review.roiPct,
            brier_score: result.review.brierScore,
            avg_clv_pct: result.review.avgClvPct,
            fantasy_mae_ppr: result.review.fantasyMaePpr,
            psi_drift: result.review.psiDrift,
            feature_residuals: result.review.featureResiduals,
            summary_notes: result.review.summaryNotes,
          },
          { onConflict: 'review_id' }
        );
        persistedToSupabase = true;
      }
    } catch (err) {
      console.warn('Supabase sync skipped during gradeGameAndPersist:', err);
    }
  }

  return {
    ...result,
    dryRun: Boolean(options?.dryRun),
    persistedToSupabase,
    shadowChallenger: targetStore.shadowChallenger,
  };
}

export async function rerunPreGameVerification(options?: {
  liveSync?: boolean;
  overrides?: InjuryStatusOverride[];
  reconcileOutPlayers?: boolean;
  dryRun?: boolean;
}): Promise<{
  verificationReport: SlateQuintupleCheckReport;
  liveFeedTelemetry: LiveFeedTelemetry;
  dryRun: boolean;
  schedule: WeekGameSchedule[];
  bets: FormulatedBetPrediction[];
  fantasy: MultiFormatFantasyProjection[];
}> {
  const dryRun = options?.dryRun !== false;
  const targetStore = dryRun ? createEphemeralLedgerSnapshot() : getQuantLedgerStore();

  const liveFeedTelemetry: LiveFeedTelemetry = options?.liveSync
    ? await fetchLiveVerificationFeeds()
    : {
        espnScoreboardChecked: false,
        espnEventsFound: 0,
        sleeperPlayersChecked: false,
        rosterMismatchesFlagged: 0,
      };

  const effectiveOverrides: InjuryStatusOverride[] = [...(options?.overrides || [])];
  if (liveFeedTelemetry.sleeperInjuryMap && options?.reconcileOutPlayers !== false) {
    for (const fp of targetStore.fantasy) {
      if (fp.pprProj <= 0.1) continue;
      const liveStatus = liveFeedTelemetry.sleeperInjuryMap[fp.playerName.toLowerCase()];
      if (!liveStatus || !['IR', 'OUT', 'PUP', 'SUS', 'NFI'].includes(liveStatus)) continue;
      const alreadyOverridden = effectiveOverrides.some(
        (o) =>
          o.gameId === fp.gameId &&
          o.playerName.toLowerCase() === fp.playerName.toLowerCase()
      );
      if (!alreadyOverridden) {
        effectiveOverrides.push({
          gameId: fp.gameId,
          playerName: fp.playerName,
          team: fp.team,
          side: 'OFFENSE',
          position: fp.position,
          status: liveStatus === 'IR' ? 'IR' : 'OUT',
          injury: `Live Sleeper ${liveStatus}`,
        });
      }
    }
  }

  const adjusted = applyOverridesToSlateCopy(
    targetStore.schedule,
    targetStore.bets,
    targetStore.fantasy,
    effectiveOverrides,
    options?.reconcileOutPlayers !== false
  );

  const verificationReport = runSlateQuintupleCheck(
    adjusted.schedule,
    adjusted.bets,
    adjusted.fantasy,
    {
      overrides: effectiveOverrides,
      liveFeedTelemetry,
    }
  );

  if (!dryRun) {
    targetStore.schedule = adjusted.schedule;
    targetStore.bets = adjusted.bets;
    targetStore.fantasy = adjusted.fantasy;
    targetStore.verificationReport = verificationReport;
    targetStore.lastUpdatedAt = new Date().toISOString();
  }

  return {
    verificationReport,
    liveFeedTelemetry,
    dryRun,
    schedule: adjusted.schedule,
    bets: adjusted.bets,
    fantasy: adjusted.fantasy,
  };
}

export function applyWalkForwardCalibration(options?: { dryRun?: boolean }) {
  const dryRun = options?.dryRun !== false;
  const store = getQuantLedgerStore();
  const report = store.walkForwardReport;

  const evalResult = evaluateAndMaybePromoteChallenger(
    {
      proposalId: `prop-${report.calibratedVersion}-${Date.now()}`,
      targetVersion: report.calibratedVersion,
      candidateWeights: report.calibratedWeights,
      liveSampleSize: report.pairedStats.sampleBets,
      completedGames: report.pairedStats.completedGames,
      meanBrierDiff: report.pairedStats.meanBrierDiff,
      stdBrierDiff: report.pairedStats.stdBrierDiff,
      fantasyMaeImprovement: report.pairedStats.fantasyMaeImprovement,
      daysSinceLastPromotion: 27,
    },
    { dryRun }
  );

  if (!dryRun && evalResult.promoted) {
    store.bets = buildWeek14FormulatedBets(store.schedule, store.championModel.version);
    store.fantasy = buildWeek14FantasyProjections(store.championModel.version);
    store.verificationReport = runSlateQuintupleCheck(
      store.schedule,
      store.bets,
      store.fantasy
    );
    store.lastUpdatedAt = new Date().toISOString();
  }

  return {
    dryRun,
    promoted: evalResult.promoted,
    evaluation: evalResult.evaluation,
    championModel: evalResult.championModel,
    changeLogEntry: evalResult.changeLogEntry,
    walkForwardReport: report,
  };
}

export function recordPreKickoffRefreshLog(
  entry: PreKickoffRefreshLogEntry
): PreKickoffRefreshLogEntry[] {
  const store = getQuantLedgerStore();
  store.preKickoffRefreshLogs = [entry, ...store.preKickoffRefreshLogs].slice(0, 40);
  store.lastUpdatedAt = entry.executedAtIso;
  return store.preKickoffRefreshLogs;
}
