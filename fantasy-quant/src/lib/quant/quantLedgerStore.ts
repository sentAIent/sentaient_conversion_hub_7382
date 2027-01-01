import fs from 'node:fs';
import path from 'node:path';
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
  V3_BOOTSTRAP_CHANGE_LOG_ENTRY,
  V3_CALIBRATED_MODEL,
} from './modelGovernanceEngine';
import {
  applyConfirmedLineupPatch,
  applyOverridesToSlateCopy,
  fetchLiveVerificationFeeds,
  InjuryStatusOverride,
  LiveFeedTelemetry,
  runSlateQuintupleCheck,
  SlateQuintupleCheckReport,
} from './preGameVerificationEngine';
import {
  DiscrepancyReportInput,
  DiscrepancyReportRecord,
  investigateAndResolveDiscrepancy,
  UserFollowupNotification,
} from './discrepancyResolutionEngine';
import {
  BlindWalkForwardReport,
  runFullBlindWalkForwardReplay,
} from './blindWalkForwardEngine';
import {
  buildInitialPreKickoffRefreshLog,
  PreKickoffRefreshLogEntry,
} from './preKickoffRefreshEngine';
import {
  addRunningTakeaway,
  AdminAnalysisLedgerState,
  applyVerifiedWeek14MnfActual,
  applyVerifiedWeek14SundayActuals,
  buildWeek14AdminComparisonState,
  gradeWeekendGameComparison,
  PredictabilityDelta,
  ProfitabilityDelta,
  TakeawayCategory,
  TakeawayChangeStage,
  TakeawayDomainGroup,
  TakeawaySeverity,
  TakeawayStatus,
  updateRunningTakeawayStatus,
  VERIFIED_WEEK14_MNF_ACTUAL,
  VERIFIED_WEEK14_SUNDAY_ACTUALS,
} from './adminComparisonLedgerEngine';
import {
  applyVerifiedWeek15CompletedScores,
  applyVerifiedWeek15MnfActual,
  buildWeek15MultiModelState,
  gradeWeek15MultiModelGame,
  Week15MultiModelState,
} from './week15MultiModelEngine';
import {
  AutonomousWeekSlate,
  buildVerifiedWeek16SettledSlate,
  buildVerifiedWeek17LiveSlate,
  buildWeeklyAutomationScheduleSummary,
  fetchLiveEspnWeekScoreboard,
  formulateAutonomousWeekSlate,
  gradeAutonomousWeekFromEspn,
  NflCalendarContext,
  resolveCurrentNflWeek,
  WeeklyAutopilotRunRecord,
} from './autonomousWeeklyEngine';
import {
  runWeeklyModelDiagnostics,
  WeeklyModelDiagnosticReport,
} from './weeklyModelDiagnosticEngine';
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
  adminComparisonState: AdminAnalysisLedgerState;
  week15MultiModelState: Week15MultiModelState;
  autonomousWeeklySlates: Record<string, AutonomousWeekSlate>;
  autopilotRuns: WeeklyAutopilotRunRecord[];
  weeklyDiagnosticReports: WeeklyModelDiagnosticReport[];
  activeCalendar: NflCalendarContext;
  discrepancyReports: DiscrepancyReportRecord[];
  userNotifications: UserFollowupNotification[];
  lastUpdatedAt: string;
}

declare global {
  var __fqQuantLedgerStore: QuantLedgerRuntimeState | undefined;
}

function createInitialState(): QuantLedgerRuntimeState {
  const week14BaselineVersion = INITIAL_CHAMPION_MODEL.version;
  const championModel = structuredClone(V3_CALIBRATED_MODEL);
  const shadowChallenger = structuredClone(INITIAL_SHADOW_CHALLENGER);
  const schedule = buildWeek14Schedule();
  const bets = buildWeek14FormulatedBets(schedule, week14BaselineVersion);
  const fantasy = buildWeek14FantasyProjections(week14BaselineVersion);
  const verificationReport = runSlateQuintupleCheck(schedule, bets, fantasy);
  const walkForwardReport = runFullBlindWalkForwardReplay();
  const preKickoffRefreshLogs = buildInitialPreKickoffRefreshLog(
    verificationReport,
    schedule
  );
  const adminComparisonState = buildWeek14AdminComparisonState(
    schedule,
    bets,
    fantasy
  );

  // Grade completed TNF (Dec 10: MIN 10 - NE 9) into the live Week 14 ledger with verified box score actuals
  const mutableHistoricalReviews = structuredClone(INITIAL_WEEK13_REVIEWS);
  gradeCompletedGameInState(
    { schedule, bets, fantasy, reviews: mutableHistoricalReviews },
    '2026_14_MIN_NE',
    {
      awayScore: 10,
      homeScore: 9,
      playerActuals: {
        'Justin Jefferson': { propValue: 83, ppr: 15.3 },
        'Aaron Jones': { propValue: 34, ppr: 7.7 },
        'Tommy DeVito': { propValue: 163, ppr: 2.8 },
      },
    }
  );

  // Grade all 13 completed Dec 13 Sunday Week 14 games (MNF PIT@JAX Dec 14 remains SCHEDULED/PENDING)
  // Pre-game projections remain 100% sealed & unmodified; only actual results & post-game grades are recorded.
  for (const rec of VERIFIED_WEEK14_SUNDAY_ACTUALS) {
    const mappedActuals: Record<string, { propValue?: number; ppr?: number }> = {};
    for (const [player, vals] of Object.entries(rec.playerActuals)) {
      mappedActuals[player] = {
        propValue: vals.actualPropValue,
        ppr: vals.actualPpr,
      };
    }
    gradeCompletedGameInState(
      { schedule, bets, fantasy, reviews: mutableHistoricalReviews },
      rec.gameId,
      {
        awayScore: rec.awayScore,
        homeScore: rec.homeScore,
        playerActuals: mappedActuals,
      }
    );
  }
  applyVerifiedWeek14SundayActuals(adminComparisonState);

  // Grade completed MNF (Dec 14: PIT 9 - JAX 27) into the Week 14 ledger & admin ledger (15/15 FINAL)
  const mnfMappedActuals: Record<string, { propValue?: number; ppr?: number }> = {};
  for (const [player, vals] of Object.entries(VERIFIED_WEEK14_MNF_ACTUAL.playerActuals)) {
    mnfMappedActuals[player] = {
      propValue: vals.actualPropValue,
      ppr: vals.actualPpr,
    };
  }
  gradeCompletedGameInState(
    { schedule, bets, fantasy, reviews: mutableHistoricalReviews },
    VERIFIED_WEEK14_MNF_ACTUAL.gameId,
    {
      awayScore: VERIFIED_WEEK14_MNF_ACTUAL.awayScore,
      homeScore: VERIFIED_WEEK14_MNF_ACTUAL.homeScore,
      playerActuals: mnfMappedActuals,
    }
  );
  applyVerifiedWeek14MnfActual(adminComparisonState);

  const week15MultiModelState = buildWeek15MultiModelState();
  // Settle all 16 completed Week 15 games (Dec 17–21, including MNF NE 23 – KC 20)
  applyVerifiedWeek15CompletedScores(week15MultiModelState);
  applyVerifiedWeek15MnfActual(week15MultiModelState);

  // Settle all 16 verified Week 16 games (Dec 24–28) & formulate live Week 17 slate (Dec 31 – Jan 4)
  const week16SettledSlate = buildVerifiedWeek16SettledSlate(championModel.version);
  const week17LiveSlate = buildVerifiedWeek17LiveSlate(championModel.version);

  const activeCalendar = resolveCurrentNflWeek();
  const initialWeek15Diagnostic = runWeeklyModelDiagnostics({
    season: 2026,
    week: 15,
    displayWeekLabel: 'Week 15',
    modelVersion: championModel.version,
    baseWeights: shadowChallenger.weights,
    week15State: week15MultiModelState,
    historicalGradedBets: adminComparisonState.v2Snapshot.scorecard.totalBetsGraded,
    historicalCompletedGames: adminComparisonState.v2Snapshot.scorecard.gradedGamesCount,
  });
  const initialWeek16Diagnostic = runWeeklyModelDiagnostics({
    season: 2026,
    week: 16,
    displayWeekLabel: 'Week 16',
    modelVersion: championModel.version,
    baseWeights: shadowChallenger.weights,
    autonomousSlate: week16SettledSlate,
    historicalGradedBets:
      adminComparisonState.v2Snapshot.scorecard.totalBetsGraded +
      initialWeek15Diagnostic.marketBreakdown.v3.reduce((s, m) => s + m.activeBets, 0),
    historicalCompletedGames:
      adminComparisonState.v2Snapshot.scorecard.gradedGamesCount +
      week15MultiModelState.summaryByModel.v3.scorecard.gradedGamesCount,
  });

  // Apply latest Week 16 bounded diagnostic updates to Shadow Challenger ONLY (never Champion)
  shadowChallenger.weights = { ...initialWeek16Diagnostic.proposedShadowWeights };

  return {
    schedule,
    bets,
    fantasy,
    historicalWeeks: structuredClone(HISTORICAL_SEASON_PERFORMANCE),
    reviews: mutableHistoricalReviews,
    championModel,
    shadowChallenger,
    changeLogs: [
      structuredClone(V3_BOOTSTRAP_CHANGE_LOG_ENTRY),
      ...structuredClone(INITIAL_MODEL_CHANGE_LOGS),
    ],
    verificationReport,
    walkForwardReport,
    preKickoffRefreshLogs,
    adminComparisonState,
    week15MultiModelState,
    autonomousWeeklySlates: {
      [week16SettledSlate.slateKey]: week16SettledSlate,
      [week17LiveSlate.slateKey]: week17LiveSlate,
    },
    autopilotRuns: [],
    weeklyDiagnosticReports: [initialWeek16Diagnostic, initialWeek15Diagnostic],
    activeCalendar,
    discrepancyReports: [],
    userNotifications: [],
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

export function getAdminAnalysisLedgerState(): AdminAnalysisLedgerState {
  const store = getQuantLedgerStore();
  if (!store.adminComparisonState) {
    store.adminComparisonState = buildWeek14AdminComparisonState(
      store.schedule,
      store.bets,
      store.fantasy
    );
  }
  return store.adminComparisonState;
}

export function recordAdminTakeaway(input: {
  gameId?: string | null;
  domainGroup?: TakeawayDomainGroup;
  category: TakeawayCategory;
  changeCommitStage?: TakeawayChangeStage;
  severity: TakeawaySeverity;
  title: string;
  observation: string;
  rootCause: string;
  quantEvidence: string;
  actionRule: string;
  v1VsV2Verdict?: string;
  tags?: string[];
  affectedFeatures?: string[];
  affectedModules?: string[];
  predictabilityDelta?: PredictabilityDelta;
  profitabilityDelta?: ProfitabilityDelta;
  createdBy?: string;
}) {
  const adminState = getAdminAnalysisLedgerState();
  return addRunningTakeaway(adminState, input);
}

export function setAdminTakeawayStatus(takeawayId: string, status: TakeawayStatus) {
  const adminState = getAdminAnalysisLedgerState();
  return updateRunningTakeawayStatus(adminState, takeawayId, status);
}

export function gradeAdminWeekendComparison(input: {
  gameId: string;
  awayScore: number;
  homeScore: number;
  playerActuals?: Record<string, { actualPropValue?: number; actualPpr?: number }>;
  adminNotes?: string;
}) {
  const adminState = getAdminAnalysisLedgerState();
  return gradeWeekendGameComparison(adminState, input);
}

export async function submitAutonomousDiscrepancyReport(
  input: DiscrepancyReportInput,
  options?: { skipLiveNetwork?: boolean }
): Promise<{
  report: DiscrepancyReportRecord;
  notification: UserFollowupNotification;
  verificationReport: SlateQuintupleCheckReport;
}> {
  const store = getQuantLedgerStore();
  if (!Array.isArray(store.discrepancyReports)) {
    store.discrepancyReports = [];
  }
  if (!Array.isArray(store.userNotifications)) {
    store.userNotifications = [];
  }

  const result = await investigateAndResolveDiscrepancy(input, {
    schedule: store.schedule,
    bets: store.bets,
    fantasy: store.fantasy,
    verificationReport: store.verificationReport,
    skipLiveNetwork: options?.skipLiveNetwork,
    applyLineupPatch: (team, patch) => applyConfirmedLineupPatch(team, patch),
    zeroOutPlayerInRuntime: (playerName, canonical) => {
      const key = playerName.toLowerCase();
      let zeroedFantasyCount = 0;
      let voidedPropCount = 0;

      for (const fp of store.fantasy) {
        if (fp.playerName.toLowerCase() === key && fp.pprProj > 0.1) {
          fp.pprProj = 0;
          fp.halfPprProj = 0;
          fp.stdProj = 0;
          fp.tepProj = 0;
          fp.pass6Proj = 0;
          fp.floorP10 = 0;
          fp.ceilingP90 = 0.5;
          fp.dkValuePer1k = 0;
          fp.fdValuePer1k = 0;
          zeroedFantasyCount += 1;
        }
      }

      for (const b of store.bets) {
        if (
          b.category === 'PLAYER_PROP' &&
          b.playerName?.toLowerCase() === key &&
          b.kellyUnits > 0
        ) {
          b.modelProjection = 0;
          b.pick = `PASS (AUTO-PATCHED: ${canonical.rosterStatus})`;
          b.kellyUnits = 0;
          b.edgePct = 0;
          b.confidenceTier = 'PASS';
          voidedPropCount += 1;
        }
      }

      return { zeroedFantasyCount, voidedPropCount };
    },
    rerunVerification: () => {
      store.verificationReport = runSlateQuintupleCheck(
        store.schedule,
        store.bets,
        store.fantasy
      );
      return store.verificationReport;
    },
    recordTakeaway: (takeawayInput) => recordAdminTakeaway(takeawayInput),
  });

  if (result.report.adminTakeawayId && result.report.status === 'AUTO_RESOLVED') {
    setAdminTakeawayStatus(result.report.adminTakeawayId, 'ADOPTED_IN_MODEL');
  }

  store.discrepancyReports = [result.report, ...store.discrepancyReports].slice(0, 200);
  store.userNotifications = [result.notification, ...store.userNotifications].slice(0, 200);
  store.lastUpdatedAt = new Date().toISOString();

  return result;
}

export function getDiscrepancyReports(filter?: {
  sessionToken?: string;
  userEmail?: string | null;
  isAdmin?: boolean;
}): DiscrepancyReportRecord[] {
  const store = getQuantLedgerStore();
  const reports = store.discrepancyReports || [];
  if (filter?.isAdmin) {
    return reports;
  }
  const emailLower = filter?.userEmail?.trim().toLowerCase();
  const token = filter?.sessionToken?.trim();
  if (!emailLower && !token) {
    return [];
  }
  return reports.filter(
    (r) =>
      (Boolean(emailLower) && r.userEmail?.toLowerCase() === emailLower) ||
      (Boolean(token) && r.sessionToken === token)
  );
}

export function getUserFollowupNotifications(filter: {
  sessionToken?: string;
  userEmail?: string | null;
}): UserFollowupNotification[] {
  const store = getQuantLedgerStore();
  const list = store.userNotifications || [];
  const emailLower = filter.userEmail?.trim().toLowerCase();
  const token = filter.sessionToken?.trim();
  if (!emailLower && !token) {
    return [];
  }
  return list.filter(
    (n) =>
      (Boolean(emailLower) && n.userEmail?.toLowerCase() === emailLower) ||
      (Boolean(token) && n.sessionToken === token)
  );
}

export function markUserNotificationRead(
  notificationId: string,
  filter: { sessionToken?: string; userEmail?: string | null }
): UserFollowupNotification | null {
  const store = getQuantLedgerStore();
  const list = store.userNotifications || [];
  const emailLower = filter.userEmail?.trim().toLowerCase();
  const token = filter.sessionToken?.trim();
  const target = list.find(
    (n) =>
      n.notificationId === notificationId &&
      ((Boolean(emailLower) && n.userEmail?.toLowerCase() === emailLower) ||
        (Boolean(token) && n.sessionToken === token))
  );
  if (!target) return null;
  target.read = true;
  return target;
}

export function getWeek15MultiModelState(): Week15MultiModelState {
  return getQuantLedgerStore().week15MultiModelState;
}

export function gradeWeek15GameAcrossModels(input: {
  gameId: string;
  awayScore: number;
  homeScore: number;
  playerActuals?: Record<string, { actualPropValue?: number; actualPpr?: number }>;
}): Week15MultiModelState {
  const store = getQuantLedgerStore();
  gradeWeek15MultiModelGame(store.week15MultiModelState, input);
  store.lastUpdatedAt = new Date().toISOString();
  return store.week15MultiModelState;
}

export interface ExternalAutopilotDeltaSummary {
  runId: string;
  mode: string;
  generatedAtIso: string;
  season: number;
  week: number;
  sealedPreGameHash: string;
  deltaCounts: {
    injuryAndRoster: number;
    vegasLines: number;
    fantasyPlatforms: number;
    internalProjections: number;
  };
  previousWeekFinalGames: number;
  previousWeekTotalGames: number;
  rosterIntegrityPassed: boolean;
  rosterDriftCount: number;
  summary: string;
}

export interface WeeklyAutopilotStatus {
  calendar: NflCalendarContext;
  week15Progress: {
    gradedGames: number;
    totalGames: number;
    pendingGames: string[];
    v3PnlUnits: number;
    v3RoiPct: number;
    v3BrierScore: number | null;
  };
  autonomousSlates: Array<{
    slateKey: string;
    season: number;
    week: number;
    displayWeekLabel: string;
    source: string;
    sealedPreGameHash: string;
    totalGames: number;
    finalGames: number;
    activePlaysCount: number;
    allGamesFinal: boolean;
    lastSyncedAtIso: string;
  }>;
  recentRuns: WeeklyAutopilotRunRecord[];
  latestDiagnostic: WeeklyModelDiagnosticReport | null;
  latestDeltaSummary: ExternalAutopilotDeltaSummary | null;
  scheduleSummary: ReturnType<typeof buildWeeklyAutomationScheduleSummary>;
}

function loadExternalAutopilotSnapshot(): ExternalAutopilotDeltaSummary | null {
  try {
    const candidates = [
      path.join(process.cwd(), 'data', 'weekly-autopilot-snapshot.json'),
      path.join(process.cwd(), 'fantasy-quant', 'data', 'weekly-autopilot-snapshot.json'),
    ];
    const snapshotFile = candidates.find((p) => fs.existsSync(p));
    if (!snapshotFile) return null;
    const raw = fs.readFileSync(snapshotFile, 'utf8');
    const parsed = JSON.parse(raw) as {
      runId?: string;
      mode?: string;
      generatedAtIso?: string;
      calendar?: { season?: number; week?: number };
      sealedPreGameHash?: string;
      deltaCounts?: {
        injuryAndRoster?: number;
        vegasLines?: number;
        fantasyPlatforms?: number;
        internalProjections?: number;
      };
      previousWeekSettlement?: {
        finalGames?: number;
        totalTrackedGames?: number;
      };
      rosterIntegrity?: {
        passed?: boolean;
        driftCount?: number;
      };
      summary?: string;
    };
    if (!parsed || typeof parsed !== 'object' || !parsed.runId || !parsed.generatedAtIso) {
      return null;
    }
    return {
      runId: parsed.runId,
      mode: parsed.mode || 'daily_delta_refresh',
      generatedAtIso: parsed.generatedAtIso,
      season: parsed.calendar?.season ?? resolveCurrentNflWeek().season,
      week: parsed.calendar?.week ?? resolveCurrentNflWeek().week,
      sealedPreGameHash: parsed.sealedPreGameHash || '',
      deltaCounts: {
        injuryAndRoster: parsed.deltaCounts?.injuryAndRoster ?? 0,
        vegasLines: parsed.deltaCounts?.vegasLines ?? 0,
        fantasyPlatforms: parsed.deltaCounts?.fantasyPlatforms ?? 0,
        internalProjections: parsed.deltaCounts?.internalProjections ?? 0,
      },
      previousWeekFinalGames: parsed.previousWeekSettlement?.finalGames ?? 0,
      previousWeekTotalGames: parsed.previousWeekSettlement?.totalTrackedGames ?? 0,
      rosterIntegrityPassed: parsed.rosterIntegrity?.passed ?? true,
      rosterDriftCount: parsed.rosterIntegrity?.driftCount ?? 0,
      summary: parsed.summary || '',
    };
  } catch {
    return null;
  }
}

export function getWeeklyDiagnosticReports(): WeeklyModelDiagnosticReport[] {
  const store = getQuantLedgerStore();
  return store.weeklyDiagnosticReports || [];
}

export function getAutonomousWeekSlate(
  season: number,
  week: number
): AutonomousWeekSlate | null {
  const store = getQuantLedgerStore();
  return store.autonomousWeeklySlates?.[`${season}_W${week}`] || null;
}

export function getAllAutonomousWeekSlates(): AutonomousWeekSlate[] {
  const store = getQuantLedgerStore();
  return Object.values(store.autonomousWeeklySlates || {}).sort(
    (a, b) => b.season - a.season || b.week - a.week
  );
}

export function generateAndRecordWeeklyDiagnostic(options?: {
  season?: number;
  week?: number;
  nowIso?: string;
  dryRun?: boolean;
}): {
  report: WeeklyModelDiagnosticReport;
  shadowUpdated: boolean;
  takeawaysAdded: number;
} {
  const dryRun = Boolean(options?.dryRun);
  const store = dryRun ? createEphemeralLedgerSnapshot() : getQuantLedgerStore();
  if (!store.weeklyDiagnosticReports) store.weeklyDiagnosticReports = [];

  const cal = resolveCurrentNflWeek(options?.nowIso);
  const season = options?.season ?? cal.season;
  const week = options?.week ?? cal.week;
  const slateKey = `${season}_W${week}`;

  const report = runWeeklyModelDiagnostics({
    season,
    week,
    displayWeekLabel: week >= 19 ? `Postseason Week ${week - 18}` : `Week ${week}`,
    modelVersion: store.championModel.version,
    baseWeights: store.shadowChallenger.weights,
    week15State: week === 15 ? store.week15MultiModelState : null,
    autonomousSlate: store.autonomousWeeklySlates?.[slateKey] || null,
    historicalGradedBets: store.adminComparisonState.v2Snapshot.scorecard.totalBetsGraded,
    historicalCompletedGames: store.adminComparisonState.v2Snapshot.scorecard.gradedGamesCount,
    nowIso: options?.nowIso,
  });

  // Automatically update shadow challenger weights (NEVER live champion)
  let shadowUpdated = false;
  if (!dryRun) {
    store.shadowChallenger.weights = { ...report.proposedShadowWeights };
    shadowUpdated = true;
  }

  // Idempotently log CRITICAL & HIGH diagnostic findings into Admin Running Takeaways
  let takeawaysAdded = 0;
  if (!dryRun) {
    for (const rec of report.recommendations) {
      if (rec.severity !== 'CRITICAL' && rec.severity !== 'HIGH') continue;
      const alreadyExists = store.adminComparisonState.runningTakeaways.some(
        (t) => t.tags?.includes(rec.recommendationId) || t.title === rec.title
      );
      if (alreadyExists) continue;
      addRunningTakeaway(store.adminComparisonState, {
        gameId: null,
        domainGroup: 'CALIBRATION_MATH',
        category: 'PROP_VARIANCE_CALIBRATION',
        changeCommitStage: 'W14_TNF_POSTGAME_V2',
        severity: rec.severity === 'CRITICAL' ? 'CRITICAL' : 'HIGH',
        title: rec.title,
        observation: rec.rootCauseEvidence,
        rootCause: rec.targetMarket,
        quantEvidence: JSON.stringify(rec.parameterDelta),
        actionRule: rec.proposedChange,
        tags: ['auto-weekly-diagnostic', `w${week}`, rec.recommendationId],
      });
      takeawaysAdded += 1;
    }

    const filtered = store.weeklyDiagnosticReports.filter((r) => r.reportId !== report.reportId);
    store.weeklyDiagnosticReports = [report, ...filtered].slice(0, 25);
    store.lastUpdatedAt = report.generatedAtIso;

    // Best-effort Supabase persistence
    const supabase = getServiceSupabase();
    if (supabase) {
      void supabase.from('quant_weekly_model_diagnostics').upsert(
        {
          report_id: report.reportId,
          season: report.season,
          week: report.week,
          model_version: report.modelVersion,
          graded_games_count: report.gradedGamesCount,
          vegas_benchmark_json: report.vegasBenchmark,
          market_breakdown_json: report.marketBreakdown,
          recommendations_json: report.recommendations,
          proposed_shadow_weights_json: report.proposedShadowWeights,
          governance_guardrail_json: report.governanceGuardrail,
          executive_summary: report.executiveSummary,
          generated_at: report.generatedAtIso,
        },
        { onConflict: 'report_id' }
      );
    }
  }

  return { report, shadowUpdated, takeawaysAdded };
}

export function getWeeklyAutopilotStatus(nowIso?: string): WeeklyAutopilotStatus {
  const store = getQuantLedgerStore();
  const calendar = resolveCurrentNflWeek(nowIso);
  store.activeCalendar = calendar;

  const w15 = store.week15MultiModelState;
  const w15Pending = w15.gameComparisons
    .filter((g) => g.status !== 'FINAL')
    .map((g) => `${g.matchupLabel} (${g.kickoffLabel})`);

  const autonomousSlates = Object.values(store.autonomousWeeklySlates || {})
    .sort((a, b) => a.season - b.season || a.week - b.week)
    .map((s) => ({
      slateKey: s.slateKey,
      season: s.season,
      week: s.week,
      displayWeekLabel: s.displayWeekLabel,
      source: s.source,
      sealedPreGameHash: s.sealedPreGameHash,
      totalGames: s.scorecard.totalGames,
      finalGames: s.scorecard.finalGames,
      activePlaysCount: s.scorecard.activePlaysCount,
      allGamesFinal: s.scorecard.allGamesFinal,
      lastSyncedAtIso: s.lastSyncedAtIso,
    }));

  return {
    calendar,
    week15Progress: {
      gradedGames: w15.summaryByModel.v3.scorecard.gradedGamesCount,
      totalGames: w15.gameComparisons.length,
      pendingGames: w15Pending,
      v3PnlUnits: w15.summaryByModel.v3.scorecard.kellyUnitsPnl,
      v3RoiPct: w15.summaryByModel.v3.scorecard.kellyRoiPct,
      v3BrierScore: w15.summaryByModel.v3.scorecard.avgBrierScore,
    },
    autonomousSlates,
    recentRuns: (store.autopilotRuns || []).slice(0, 12),
    latestDiagnostic: (store.weeklyDiagnosticReports || [])[0] || null,
    latestDeltaSummary: loadExternalAutopilotSnapshot(),
    scheduleSummary: buildWeeklyAutomationScheduleSummary(nowIso),
  };
}

export async function runWeeklyAutopilotCycle(input: {
  mode: 'formulate' | 'pre_kickoff' | 'post_game' | 'full';
  nowIso?: string;
  forceWeek?: number;
  liveSync?: boolean;
  dryRun?: boolean;
}): Promise<{
  run: WeeklyAutopilotRunRecord;
  status: WeeklyAutopilotStatus;
  persistedToSupabase: boolean;
}> {
  const dryRun = Boolean(input.dryRun);
  const store = dryRun ? createEphemeralLedgerSnapshot() : getQuantLedgerStore();
  if (!store.autonomousWeeklySlates) store.autonomousWeeklySlates = {};
  if (!store.autopilotRuns) store.autopilotRuns = [];

  const nowIso = input.nowIso || new Date().toISOString();
  const baseCal = resolveCurrentNflWeek(nowIso);
  const activeWeek = input.forceWeek ?? baseCal.week;
  const activeSeasonType: 2 | 3 = activeWeek >= 19 ? 3 : 2;
  const activeCal: NflCalendarContext =
    input.forceWeek !== undefined
      ? {
          ...baseCal,
          week: activeWeek,
          seasonType: activeSeasonType,
          isPostseason: activeSeasonType === 3,
          displayWeekLabel:
            activeSeasonType === 3
              ? `Postseason Week ${activeWeek - 18}`
              : `Week ${activeWeek}`,
          nextWeek: activeWeek < 22 ? activeWeek + 1 : null,
        }
      : baseCal;
  store.activeCalendar = activeCal;

  let espnSyncOk = false;
  let espnGamesFound = 0;
  let week15NewlyGraded = 0;
  let autonomousNewlyGraded = 0;
  const formulatedWeeks: string[] = [];
  let rolledOverToWeek: number | null = null;

  const shouldFetch = input.liveSync !== false;
  const liveScoreboard = shouldFetch
    ? await fetchLiveEspnWeekScoreboard({
        season: activeCal.season,
        week: activeCal.week,
        seasonType: activeCal.seasonType,
      })
    : { ok: false, games: [] };

  espnSyncOk = liveScoreboard.ok;
  espnGamesFound = liveScoreboard.games.length;

  // 1. Post-game grading (Week 15 live MNF settlement + any autonomous week slate)
  if (input.mode === 'post_game' || input.mode === 'full') {
    if (activeCal.week === 15 && liveScoreboard.ok) {
      for (const eg of liveScoreboard.games) {
        if (eg.status !== 'FINAL' || eg.awayScore === null || eg.homeScore === null) {
          continue;
        }
        const matchW15 = store.week15MultiModelState.gameComparisons.find(
          (g) =>
            g.gameId === eg.gameId ||
            (g.gameId.endsWith(`_${eg.awayTeam}_${eg.homeTeam}`) && g.status !== 'FINAL')
        );
        if (matchW15 && matchW15.status !== 'FINAL') {
          gradeWeek15MultiModelGame(store.week15MultiModelState, {
            gameId: matchW15.gameId,
            awayScore: eg.awayScore,
            homeScore: eg.homeScore,
          });
          week15NewlyGraded += 1;
        }
      }
    }

    const weekKey = `${activeCal.season}_W${activeCal.week}`;
    const existingActive = store.autonomousWeeklySlates[weekKey];
    if (existingActive && liveScoreboard.ok) {
      const graded = gradeAutonomousWeekFromEspn(existingActive, liveScoreboard.games);
      autonomousNewlyGraded += graded.newlyGradedCount;
      if (graded.slate.scorecard.readyForNextWeekRollover && activeCal.nextWeek) {
        rolledOverToWeek = activeCal.nextWeek;
      }
    } else if (
      activeCal.week === 15 &&
      store.week15MultiModelState.gameComparisons.every((g) => g.status === 'FINAL') &&
      activeCal.nextWeek
    ) {
      rolledOverToWeek = activeCal.nextWeek;
    }
  }

  // 2. Dynamic week slate formulation (active week, plus automatic next-week rollover)
  if (
    input.mode === 'formulate' ||
    input.mode === 'full' ||
    rolledOverToWeek !== null
  ) {
    if (liveScoreboard.ok && liveScoreboard.games.length > 0 && (input.mode === 'formulate' || input.mode === 'full')) {
      const activeKey = `${activeCal.season}_W${activeCal.week}`;
      const slate = formulateAutonomousWeekSlate({
        season: activeCal.season,
        week: activeCal.week,
        seasonType: activeCal.seasonType,
        espnGames: liveScoreboard.games,
        existingSlate: store.autonomousWeeklySlates[activeKey] || null,
        modelVersion: store.championModel.version,
        nowIso,
      });
      store.autonomousWeeklySlates[activeKey] = slate;
      formulatedWeeks.push(activeKey);
    }

    const upcomingWeek = rolledOverToWeek ?? (activeCal.nextWeek && (input.mode === 'formulate' || input.mode === 'full') ? activeCal.nextWeek : null);
    if (upcomingWeek && shouldFetch) {
      const nextSeasonType: 2 | 3 = upcomingWeek >= 19 ? 3 : 2;
      const nextBoard = await fetchLiveEspnWeekScoreboard({
        season: activeCal.season,
        week: upcomingWeek,
        seasonType: nextSeasonType,
      });
      if (nextBoard.ok && nextBoard.games.length > 0) {
        const nextKey = `${activeCal.season}_W${upcomingWeek}`;
        store.autonomousWeeklySlates[nextKey] = formulateAutonomousWeekSlate({
          season: activeCal.season,
          week: upcomingWeek,
          seasonType: nextSeasonType,
          espnGames: nextBoard.games,
          existingSlate: store.autonomousWeeklySlates[nextKey] || null,
          modelVersion: store.championModel.version,
          nowIso,
        });
        formulatedWeeks.push(nextKey);
      }
    }
  }

  // 3. Automatically run post-game weekly model diagnostics & update shadow challenger
  if (input.mode === 'post_game' || input.mode === 'full') {
    generateAndRecordWeeklyDiagnostic({
      season: activeCal.season,
      week: activeCal.week,
      nowIso,
      dryRun,
    });
  }

  const run: WeeklyAutopilotRunRecord = {
    runId: `autopilot-${input.mode}-${Date.now()}`,
    mode: input.mode,
    executedAtIso: nowIso,
    season: activeCal.season,
    week: activeCal.week,
    displayWeekLabel: activeCal.displayWeekLabel,
    espnSyncOk,
    espnGamesFound,
    week15NewlyGraded,
    autonomousNewlyGraded,
    formulatedWeeks,
    rolledOverToWeek,
    summary: `Mode=${input.mode} · ${activeCal.season} ${activeCal.displayWeekLabel} · ESPN=${espnSyncOk ? `${espnGamesFound} games` : 'offline/skipped'} · W15 newly graded=${week15NewlyGraded} · Auto graded=${autonomousNewlyGraded} · Formulated=[${formulatedWeeks.join(', ') || 'none'}]${rolledOverToWeek ? ` · Rollover→W${rolledOverToWeek}` : ''}`,
  };

  store.autopilotRuns = [run, ...store.autopilotRuns].slice(0, 100);
  store.lastUpdatedAt = nowIso;

  let persistedToSupabase = false;
  if (!dryRun) {
    try {
      const supabase = getServiceSupabase();
      if (supabase) {
        const { error: runErr } = await supabase
          .from('quant_weekly_automation_runs')
          .upsert(
            {
              run_id: run.runId,
              mode: run.mode,
              season: run.season,
              week: run.week,
              espn_sync_ok: run.espnSyncOk,
              espn_games_found: run.espnGamesFound,
              newly_graded_count: run.week15NewlyGraded + run.autonomousNewlyGraded,
              formulated_weeks: run.formulatedWeeks,
              rolled_over_to_week: run.rolledOverToWeek,
              summary: run.summary,
              executed_at: run.executedAtIso,
            },
            { onConflict: 'run_id' }
          );
        if (!runErr) persistedToSupabase = true;

        for (const slateKey of formulatedWeeks) {
          const slate = store.autonomousWeeklySlates[slateKey];
          if (!slate) continue;
          await supabase.from('quant_autonomous_week_slates').upsert(
            {
              slate_key: slate.slateKey,
              season: slate.season,
              season_type: slate.seasonType,
              week: slate.week,
              model_version: slate.modelVersion,
              source: slate.source,
              sealed_pregame_hash: slate.sealedPreGameHash,
              games_json: slate.games,
              scorecard_json: slate.scorecard,
              generated_at: slate.generatedAtIso,
              last_synced_at: slate.lastSyncedAtIso,
            },
            { onConflict: 'slate_key' }
          );
        }
      }
    } catch (err) {
      console.warn('Supabase sync skipped during runWeeklyAutopilotCycle:', err);
    }
  }

  return {
    run,
    status: getWeeklyAutopilotStatus(nowIso),
    persistedToSupabase,
  };
}
