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
  buildWeek15MultiModelState,
  gradeWeek15MultiModelGame,
  Week15MultiModelState,
} from './week15MultiModelEngine';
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
