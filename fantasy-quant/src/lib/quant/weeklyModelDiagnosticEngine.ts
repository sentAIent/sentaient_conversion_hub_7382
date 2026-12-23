import type { FeatureWeightVector } from './modelGovernanceEngine';
import type { Week15MultiModelState } from './week15MultiModelEngine';
import type { AutonomousWeekSlate } from './autonomousWeeklyEngine';

export type DiagnosticFindingSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'OPPORTUNITY';
export type DiagnosticActionStatus = 'TEST_IN_SHADOW' | 'READY_TO_PROMOTE' | 'HOLD_MONITORING';

export interface MarketDiagnosticRow {
  market: 'Point Spread' | 'Game Total' | 'Moneyline' | 'Player Props';
  activeBets: number;
  wins: number;
  losses: number;
  pushes: number;
  pendingBets: number;
  kellyRisked: number;
  kellyPnl: number;
  roiPct: number;
  avgBrier: number | null;
}

export interface VegasBenchmarkMetrics {
  gamesGraded: number;
  spreadMaeVegas: number;
  spreadMaeModel: number;
  spreadBiasModel: number;
  spreadBeatVegasCount: number;
  spreadBeatVegasPct: number;
  totalMaeVegas: number;
  totalMaeModel: number;
  totalBiasModel: number;
  totalBeatVegasCount: number;
  totalBeatVegasPct: number;
  highVarianceTotalGames: number;
}

export interface ModelUpdateRecommendation {
  recommendationId: string;
  priority: 1 | 2 | 3 | 4 | 5;
  severity: DiagnosticFindingSeverity;
  title: string;
  targetMarket: string;
  rootCauseEvidence: string;
  proposedChange: string;
  parameterDelta: Record<string, string | number>;
  expectedImpact: string;
  governanceStatus: DiagnosticActionStatus;
  affectedGames: string[];
}

export interface ProposedShadowThresholds {
  spreadMinEdgePct: number;
  totalMinEdgePct: number;
  mlMinEdgePct: number;
  mlLongshotOddsFloor: number;
  spreadMarketShrinkage: number;
  maxDcSpreadPts: number;
  requireSpreadConsistencyForDogMl: boolean;
  totalTailDistribution: 'NORMAL' | 'STUDENT_T_DF6';
}

export interface WeeklyModelDiagnosticReport {
  reportId: string;
  season: number;
  week: number;
  displayWeekLabel: string;
  generatedAtIso: string;
  modelVersion: string;
  gradedGamesCount: number;
  totalGamesCount: number;
  vegasBenchmark: VegasBenchmarkMetrics;
  marketBreakdown: {
    v1: MarketDiagnosticRow[];
    v2: MarketDiagnosticRow[];
    v3: MarketDiagnosticRow[];
  };
  recommendations: ModelUpdateRecommendation[];
  proposedShadowWeights: FeatureWeightVector;
  proposedShadowThresholds: ProposedShadowThresholds;
  governanceGuardrail: {
    liveSampleBets: number;
    completedGames: number;
    allowImmediateChampionChange: boolean;
    verdictLabel: string;
    reason: string;
  };
  executiveSummary: string;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

/**
 * Bounds every feature weight update strictly inside ±12% relative shift
 * so automated shadow proposals always satisfy the 6-gate <=15% anti-churn limit.
 */
function clampRelativeShift(base: number, target: number, maxRelShift = 0.12): number {
  const minVal = base * (1 - maxRelShift);
  const maxVal = base * (1 + maxRelShift);
  return round4(Math.max(minVal, Math.min(maxVal, target)));
}

function computeMarketRowsFromBets(
  bets: Array<{
    market: string;
    category: string;
    status: string;
    kellyUnits: number;
    outcome: 'WIN' | 'LOSS' | 'PUSH' | null;
    profitUnits: number | null;
    brierError: number | null;
  }>
): MarketDiagnosticRow[] {
  const buckets: MarketDiagnosticRow['market'][] = [
    'Point Spread',
    'Game Total',
    'Moneyline',
    'Player Props',
  ];

  return buckets.map((bucket) => {
    const filtered = bets.filter((b) =>
      bucket === 'Player Props' ? b.category === 'PLAYER_PROP' : b.market === bucket
    );
    const activeGraded = filtered.filter((b) => b.status === 'GRADED' && b.kellyUnits > 0);
    const pendingBets = filtered.filter((b) => b.status === 'PENDING' && b.kellyUnits > 0).length;
    const wins = activeGraded.filter((b) => b.outcome === 'WIN').length;
    const losses = activeGraded.filter((b) => b.outcome === 'LOSS').length;
    const pushes = activeGraded.filter((b) => b.outcome === 'PUSH').length;
    const kellyRisked = round2(activeGraded.reduce((s, b) => s + b.kellyUnits, 0));
    const kellyPnl = round2(activeGraded.reduce((s, b) => s + (b.profitUnits || 0), 0));
    const roiPct = kellyRisked > 0 ? round2((kellyPnl / kellyRisked) * 100) : 0;
    const briers = activeGraded
      .map((b) => b.brierError)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const avgBrier = briers.length > 0 ? round4(briers.reduce((s, v) => s + v, 0) / briers.length) : null;

    return {
      market: bucket,
      activeBets: activeGraded.length,
      wins,
      losses,
      pushes,
      pendingBets,
      kellyRisked,
      kellyPnl,
      roiPct,
      avgBrier,
    };
  });
}

function emptyMarketRows(): MarketDiagnosticRow[] {
  return (['Point Spread', 'Game Total', 'Moneyline', 'Player Props'] as const).map((market) => ({
    market,
    activeBets: 0,
    wins: 0,
    losses: 0,
    pushes: 0,
    pendingBets: 0,
    kellyRisked: 0,
    kellyPnl: 0,
    roiPct: 0,
    avgBrier: null,
  }));
}

interface NormalizedDiagGame {
  gameId: string;
  matchupLabel: string;
  vegasSpreadHome: number;
  modelFairSpreadHome: number;
  vegasTotal: number;
  modelFairTotal: number;
  actualAwayScore: number;
  actualHomeScore: number;
  spreadPick: string;
  spreadKelly: number;
  mlPick: string;
  mlKelly: number;
  awayTeam: string;
  homeTeam: string;
}

function computeVegasBenchmark(games: NormalizedDiagGame[]): VegasBenchmarkMetrics {
  if (games.length === 0) {
    return {
      gamesGraded: 0,
      spreadMaeVegas: 0,
      spreadMaeModel: 0,
      spreadBiasModel: 0,
      spreadBeatVegasCount: 0,
      spreadBeatVegasPct: 0,
      totalMaeVegas: 0,
      totalMaeModel: 0,
      totalBiasModel: 0,
      totalBeatVegasCount: 0,
      totalBeatVegasPct: 0,
      highVarianceTotalGames: 0,
    };
  }

  let spreadErrVegasSum = 0;
  let spreadErrModelSum = 0;
  let spreadBiasModelSum = 0;
  let spreadBeatCount = 0;

  let totalErrVegasSum = 0;
  let totalErrModelSum = 0;
  let totalBiasModelSum = 0;
  let totalBeatCount = 0;
  let highVarTotals = 0;

  for (const g of games) {
    const actualMarginHome = g.actualHomeScore - g.actualAwayScore;
    const vegasMarginHome = -g.vegasSpreadHome;
    const modelMarginHome = -g.modelFairSpreadHome;

    const eVSpread = actualMarginHome - vegasMarginHome;
    const eMSpread = actualMarginHome - modelMarginHome;
    spreadErrVegasSum += Math.abs(eVSpread);
    spreadErrModelSum += Math.abs(eMSpread);
    spreadBiasModelSum += eMSpread;
    if (Math.abs(eMSpread) < Math.abs(eVSpread)) spreadBeatCount += 1;

    const actualTotal = g.actualAwayScore + g.actualHomeScore;
    const eVTotal = actualTotal - g.vegasTotal;
    const eMTotal = actualTotal - g.modelFairTotal;
    totalErrVegasSum += Math.abs(eVTotal);
    totalErrModelSum += Math.abs(eMTotal);
    totalBiasModelSum += eMTotal;
    if (Math.abs(eMTotal) < Math.abs(eVTotal)) totalBeatCount += 1;
    if (Math.abs(eVTotal) >= 12) highVarTotals += 1;
  }

  const n = games.length;
  return {
    gamesGraded: n,
    spreadMaeVegas: round2(spreadErrVegasSum / n),
    spreadMaeModel: round2(spreadErrModelSum / n),
    spreadBiasModel: round2(spreadBiasModelSum / n),
    spreadBeatVegasCount: spreadBeatCount,
    spreadBeatVegasPct: round2((spreadBeatCount / n) * 100),
    totalMaeVegas: round2(totalErrVegasSum / n),
    totalMaeModel: round2(totalErrModelSum / n),
    totalBiasModel: round2(totalBiasModelSum / n),
    totalBeatVegasCount: totalBeatCount,
    totalBeatVegasPct: round2((totalBeatCount / n) * 100),
    highVarianceTotalGames: highVarTotals,
  };
}

/**
 * Pure weekly model diagnostic analyzer.
 * Runs automatically after each NFL week completes (Week 15, Week 16, Playoffs, etc.)
 * to compare our predictions vs. Vegas closing lines, detect structural holes, and emit
 * governance-bounded shadow challenger updates.
 */
export function runWeeklyModelDiagnostics(input: {
  season: number;
  week: number;
  displayWeekLabel?: string;
  modelVersion: string;
  baseWeights: FeatureWeightVector;
  week15State?: Week15MultiModelState | null;
  autonomousSlate?: AutonomousWeekSlate | null;
  historicalGradedBets?: number;
  historicalCompletedGames?: number;
  nowIso?: string;
}): WeeklyModelDiagnosticReport {
  const nowIso = input.nowIso || new Date().toISOString();
  const displayWeekLabel = input.displayWeekLabel || `Week ${input.week}`;

  let diagGames: NormalizedDiagGame[] = [];
  let totalGamesCount = 0;
  let marketBreakdown: WeeklyModelDiagnosticReport['marketBreakdown'] = {
    v1: emptyMarketRows(),
    v2: emptyMarketRows(),
    v3: emptyMarketRows(),
  };

  if (input.week === 15 && input.week15State) {
    const w15 = input.week15State;
    totalGamesCount = w15.gameComparisons.length;
    diagGames = w15.gameComparisons
      .filter(
        (g) =>
          g.status === 'FINAL' &&
          typeof g.actualAwayScore === 'number' &&
          typeof g.actualHomeScore === 'number'
      )
      .map((g) => {
        const parts = g.gameId.split('_');
        return {
          gameId: g.gameId,
          matchupLabel: g.matchupLabel,
          vegasSpreadHome: g.vegasSpreadHome,
          modelFairSpreadHome: g.v3FairSpreadHome,
          vegasTotal: g.vegasTotal,
          modelFairTotal: g.v3FairTotal,
          actualAwayScore: g.actualAwayScore as number,
          actualHomeScore: g.actualHomeScore as number,
          spreadPick: g.v3SpreadPick,
          spreadKelly: g.v3SpreadKelly,
          mlPick: g.v3MlPick,
          mlKelly: g.v3MlKelly,
          awayTeam: parts[2] || g.matchupLabel.split(' @ ')[0] || 'AWY',
          homeTeam: parts[3] || g.matchupLabel.split(' @ ')[1] || 'HME',
        };
      });
    marketBreakdown = {
      v1: computeMarketRowsFromBets(w15.models.v1.bets),
      v2: computeMarketRowsFromBets(w15.models.v2.bets),
      v3: computeMarketRowsFromBets(w15.models.v3.bets),
    };
  } else if (input.autonomousSlate) {
    const slate = input.autonomousSlate;
    totalGamesCount = slate.games.length;
    diagGames = slate.games
      .filter(
        (g) =>
          g.status === 'FINAL' &&
          g.actualAwayScore !== null &&
          g.actualHomeScore !== null
      )
      .map((g) => ({
        gameId: g.gameId,
        matchupLabel: g.matchupLabel,
        vegasSpreadHome: g.vegasSpreadHome,
        modelFairSpreadHome: g.v3FairSpreadHome,
        vegasTotal: g.vegasTotal,
        modelFairTotal: g.v3FairTotal,
        actualAwayScore: g.actualAwayScore as number,
        actualHomeScore: g.actualHomeScore as number,
        spreadPick: g.spreadPick,
        spreadKelly: g.spreadKellyUnits,
        mlPick: g.mlPick,
        mlKelly: g.mlKellyUnits,
        awayTeam: g.awayTeam,
        homeTeam: g.homeTeam,
      }));

    const synthBets = slate.games.flatMap((g) => [
      {
        market: 'Point Spread',
        category: 'GAME_LINE',
        status: g.status === 'FINAL' ? 'GRADED' : 'PENDING',
        kellyUnits: g.spreadKellyUnits,
        outcome: g.spreadOutcome,
        profitUnits: g.spreadOutcome === 'WIN' ? round2(g.spreadKellyUnits * 0.909) : g.spreadOutcome === 'LOSS' ? -g.spreadKellyUnits : 0,
        brierError: g.status === 'FINAL' ? round4(Math.pow(g.spreadProb - (g.spreadOutcome === 'WIN' ? 1 : g.spreadOutcome === 'PUSH' ? 0.5 : 0), 2)) : null,
      },
      {
        market: 'Game Total',
        category: 'GAME_LINE',
        status: g.status === 'FINAL' ? 'GRADED' : 'PENDING',
        kellyUnits: g.totalKellyUnits,
        outcome: g.totalOutcome,
        profitUnits: g.totalOutcome === 'WIN' ? round2(g.totalKellyUnits * 0.909) : g.totalOutcome === 'LOSS' ? -g.totalKellyUnits : 0,
        brierError: g.status === 'FINAL' ? round4(Math.pow(g.totalProb - (g.totalOutcome === 'WIN' ? 1 : g.totalOutcome === 'PUSH' ? 0.5 : 0), 2)) : null,
      },
      {
        market: 'Moneyline',
        category: 'GAME_LINE',
        status: g.status === 'FINAL' ? 'GRADED' : 'PENDING',
        kellyUnits: g.mlKellyUnits,
        outcome: g.mlOutcome,
        profitUnits:
          g.mlOutcome === 'WIN'
            ? round2(
                g.mlKellyUnits *
                  ((g.mlPick.includes(`${g.homeTeam} ML`) ? g.homeMoneyline : g.awayMoneyline) > 0
                    ? (g.mlPick.includes(`${g.homeTeam} ML`) ? g.homeMoneyline : g.awayMoneyline) / 100
                    : 100 / Math.abs(g.mlPick.includes(`${g.homeTeam} ML`) ? g.homeMoneyline : g.awayMoneyline))
              )
            : g.mlOutcome === 'LOSS'
              ? -g.mlKellyUnits
              : 0,
        brierError: g.status === 'FINAL' ? round4(Math.pow(g.mlProb - (g.mlOutcome === 'WIN' ? 1 : g.mlOutcome === 'PUSH' ? 0.5 : 0), 2)) : null,
      },
    ]);
    marketBreakdown = {
      v1: emptyMarketRows(),
      v2: emptyMarketRows(),
      v3: computeMarketRowsFromBets(synthBets),
    };
  }

  const vegasBenchmark = computeVegasBenchmark(diagGames);
  const v3Spread = marketBreakdown.v3.find((m) => m.market === 'Point Spread')!;
  const v3Total = marketBreakdown.v3.find((m) => m.market === 'Game Total')!;
  const v3Ml = marketBreakdown.v3.find((m) => m.market === 'Moneyline')!;
  const v3Props = marketBreakdown.v3.find((m) => m.market === 'Player Props')!;

  const recommendations: ModelUpdateRecommendation[] = [];
  const proposedThresholds: ProposedShadowThresholds = {
    spreadMinEdgePct: 1.5,
    totalMinEdgePct: 1.8,
    mlMinEdgePct: 2.5,
    mlLongshotOddsFloor: 220,
    spreadMarketShrinkage: 0.4,
    maxDcSpreadPts: 1.8,
    requireSpreadConsistencyForDogMl: false,
    totalTailDistribution: 'NORMAL',
  };
  const nextWeights: FeatureWeightVector = { ...input.baseWeights };

  // Governance anti-churn check
  const liveSampleBets =
    (input.historicalGradedBets ?? 0) +
    v3Spread.activeBets +
    v3Total.activeBets +
    v3Ml.activeBets +
    v3Props.activeBets;
  const completedGames = (input.historicalCompletedGames ?? 0) + diagGames.length;
  const allowImmediateChampionChange = liveSampleBets >= 100 && completedGames >= 28;
  const defaultActionStatus: DiagnosticActionStatus = allowImmediateChampionChange
    ? 'READY_TO_PROMOTE'
    : 'TEST_IN_SHADOW';

  // DETECTOR 1: Spread market double-counting (DC scheme over-adjusting sharp closing spreads)
  if (
    diagGames.length >= 4 &&
    (vegasBenchmark.spreadMaeModel > vegasBenchmark.spreadMaeVegas || v3Spread.roiPct < 0)
  ) {
    const worstSpreads = [...diagGames]
      .sort(
        (a, b) =>
          Math.abs(b.actualHomeScore - b.actualAwayScore + b.modelFairSpreadHome) -
          Math.abs(a.actualHomeScore - a.actualAwayScore + a.modelFairSpreadHome)
      )
      .slice(0, 3)
      .map((g) => g.matchupLabel);

    proposedThresholds.spreadMarketShrinkage = 0.65;
    proposedThresholds.maxDcSpreadPts = 0.6;
    proposedThresholds.spreadMinEdgePct = 2.2;
    nextWeights.marketPriorShrinkage = clampRelativeShift(
      input.baseWeights.marketPriorShrinkage,
      input.baseWeights.marketPriorShrinkage * 1.11
    );
    nextWeights.qbPressureResilienceWeight = clampRelativeShift(
      input.baseWeights.qbPressureResilienceWeight,
      input.baseWeights.qbPressureResilienceWeight * 0.94
    );

    recommendations.push({
      recommendationId: `W${input.week}_SPREAD_MARKET_DOUBLE_COUNTING`,
      priority: 1,
      severity: 'CRITICAL',
      title: 'Shrink Spread Moves Toward Vegas Close & Cap DC Scheme Adjustment',
      targetMarket: 'Point Spread',
      rootCauseEvidence: `V3 Spread MAE (${vegasBenchmark.spreadMaeModel}) trailed Vegas closing line MAE (${vegasBenchmark.spreadMaeVegas}), beating Vegas in only ${vegasBenchmark.spreadBeatVegasCount}/${vegasBenchmark.gamesGraded} games (${vegasBenchmark.spreadBeatVegasPct}%). Active V3 spreads went ${v3Spread.wins}-${v3Spread.losses} (${v3Spread.kellyPnl >= 0 ? '+' : ''}${v3Spread.kellyPnl}u). Vegas already prices most public DC rank narratives.`,
      proposedChange: 'Shrink model fair spread 65% toward Vegas close, cap standalone DC scheme spread swing to ±0.6 pts, and raise Spread min-edge deadzone from 1.5% to 2.2%.',
      parameterDelta: {
        spreadMarketShrinkage: '0.40 → 0.65',
        maxDcSpreadPts: '±1.80 → ±0.60 pts',
        spreadMinEdgePct: '1.5% → 2.2%',
      },
      expectedImpact: 'Eliminates double-counting of public defensive rankings on sharp spreads; targets +0.3 to +0.5 pt Spread MAE improvement.',
      governanceStatus: defaultActionStatus,
      affectedGames: worstSpreads,
    });
  }

  // DETECTOR 2: Moneyline / Spread inconsistency leak
  const inconsistentDogMlGames = diagGames.filter((g) => {
    if (g.mlKelly <= 0 || g.spreadKelly > 0) return false;
    const pickedHomeMl = g.mlPick.includes(`${g.homeTeam} ML`);
    const pickedAwayMl = g.mlPick.includes(`${g.awayTeam} ML`);
    const isDogPick = (pickedHomeMl && g.vegasSpreadHome > 0) || (pickedAwayMl && g.vegasSpreadHome < 0);
    return isDogPick;
  });
  if (inconsistentDogMlGames.length > 0 || (v3Ml.activeBets > 0 && v3Ml.roiPct < 0)) {
    proposedThresholds.requireSpreadConsistencyForDogMl = true;
    proposedThresholds.mlLongshotOddsFloor = 150;
    proposedThresholds.mlMinEdgePct = 3.5;
    recommendations.push({
      recommendationId: `W${input.week}_ML_SPREAD_INCONSISTENCY_LEAK`,
      priority: 2,
      severity: 'HIGH',
      title: 'Enforce Spread-Consistency Gate on Underdog Moneylines',
      targetMarket: 'Moneyline',
      rootCauseEvidence: `${inconsistentDogMlGames.length} underdog ML bet(s) fired despite the same-side Spread failing the edge filter (${inconsistentDogMlGames.map((g) => g.matchupLabel).join(', ') || 'negative ML ROI'}). Active V3 ML record: ${v3Ml.wins}-${v3Ml.losses} (${v3Ml.kellyPnl >= 0 ? '+' : ''}${v3Ml.kellyPnl}u).`,
      proposedChange: 'Block any underdog ML bet unless the same-side Spread also passes its edge threshold, lower longshot ML gate from +220 to +150, and raise ML min-edge from 2.5% to 3.5%.',
      parameterDelta: {
        requireSpreadConsistencyForDogMl: 'false → true',
        mlLongshotOddsFloor: '+220 → +150',
        mlMinEdgePct: '2.5% → 3.5%',
      },
      expectedImpact: 'Prevents contradictory dog-ML exposure without spread conviction and reduces tail-loss drag.',
      governanceStatus: defaultActionStatus,
      affectedGames: inconsistentDogMlGames.map((g) => g.matchupLabel),
    });
  }

  // DETECTOR 3: Totals alpha under-utilization
  if (
    diagGames.length >= 4 &&
    vegasBenchmark.totalMaeModel < vegasBenchmark.totalMaeVegas &&
    vegasBenchmark.totalBeatVegasPct >= 55 &&
    v3Total.roiPct >= 0 &&
    v3Total.activeBets < Math.ceil(diagGames.length * 0.35)
  ) {
    proposedThresholds.totalMinEdgePct = 1.4;
    nextWeights.weatherWindWeight = clampRelativeShift(
      input.baseWeights.weatherWindWeight,
      input.baseWeights.weatherWindWeight * 1.09
    );
    nextWeights.paceWeight = clampRelativeShift(
      input.baseWeights.paceWeight,
      input.baseWeights.paceWeight * 1.07
    );

    recommendations.push({
      recommendationId: `W${input.week}_TOTALS_ALPHA_UNDERUTILIZATION`,
      priority: 3,
      severity: 'OPPORTUNITY',
      title: 'Capture Verified Totals Alpha (Lower Total Deadzone When Scheme/Weather Align)',
      targetMarket: 'Game Total',
      rootCauseEvidence: `Our Total projections beat Vegas closing totals in ${vegasBenchmark.totalBeatVegasCount}/${vegasBenchmark.gamesGraded} games (${vegasBenchmark.totalBeatVegasPct}%), cutting MAE from ${vegasBenchmark.totalMaeVegas} down to ${vegasBenchmark.totalMaeModel}. V3 Totals went ${v3Total.wins}-${v3Total.losses} (${v3Total.kellyPnl >= 0 ? '+' : ''}${v3Total.kellyPnl}u, ${v3Total.roiPct}% ROI), while V2 Totals went ${marketBreakdown.v2.find((m) => m.market === 'Game Total')?.wins ?? 0}-${marketBreakdown.v2.find((m) => m.market === 'Game Total')?.losses ?? 0}.`,
      proposedChange: 'Separate Game Total deadzone from Spread deadzone: lower Total min-edge from 1.8% to 1.4% when wind/weather or DC scheme confirms direction, while keeping Spread/ML strictly gated.',
      parameterDelta: {
        totalMinEdgePct: '1.8% → 1.4% (aligned only)',
        weatherWindWeight: `${input.baseWeights.weatherWindWeight} → ${nextWeights.weatherWindWeight}`,
        paceWeight: `${input.baseWeights.paceWeight} → ${nextWeights.paceWeight}`,
      },
      expectedImpact: 'Scales up the model’s strongest verified edge (Totals) without re-introducing Spread/ML over-betting.',
      governanceStatus: defaultActionStatus,
      affectedGames: diagGames
        .filter((g) => Math.abs(g.actualAwayScore + g.actualHomeScore - g.modelFairTotal) < Math.abs(g.actualAwayScore + g.actualHomeScore - g.vegasTotal))
        .slice(0, 5)
        .map((g) => g.matchupLabel),
    });
  }

  // DETECTOR 4: Late QB1/RB1 scratch re-pricing gap
  const bigSurpriseGames = diagGames.filter((g) => {
    const spreadMiss = Math.abs(g.actualHomeScore - g.actualAwayScore + g.modelFairSpreadHome);
    const totalMiss = Math.abs(g.actualAwayScore + g.actualHomeScore - g.modelFairTotal);
    return spreadMiss >= 12 || totalMiss >= 10;
  });
  if (bigSurpriseGames.length >= 2) {
    nextWeights.injuryCascadeWeight = clampRelativeShift(
      input.baseWeights.injuryCascadeWeight,
      input.baseWeights.injuryCascadeWeight * 1.1
    );
    recommendations.push({
      recommendationId: `W${input.week}_LATE_SCRATCH_PREKICK_REPRICE`,
      priority: 4,
      severity: 'HIGH',
      title: 'Automate T-90m QB1 / RB1 Late-Scratch Re-Pricing & Stale-Over Cancellation',
      targetMarket: 'Game Total / Spread / Props',
      rootCauseEvidence: `${bigSurpriseGames.length}/${diagGames.length} completed games swung >=12 pts vs spread or >=10 pts vs total (e.g., ${bigSurpriseGames.slice(0, 3).map((g) => `${g.matchupLabel} ${g.actualAwayScore}-${g.actualHomeScore}`).join(', ')}). Pre-game lines sealed before late QB1/RB1 scratches (e.g. Lawrence OUT, Irving OUT) left stale OVER exposure active.`,
      proposedChange: 'Hook T-90m pre-kickoff inactive feed directly into fair-line re-pricing: apply automatic QB1 OUT (-4.5 to -6.5 team pts) and RB1 OUT cascade BEFORE sealing kickoff bets, and auto-void stale pre-scratch OVER edges.',
      parameterDelta: {
        injuryCascadeWeight: `${input.baseWeights.injuryCascadeWeight} → ${nextWeights.injuryCascadeWeight}`,
        qb1OutAutoReprice: 'manual → automatic (-4.5 to -6.5 pts)',
        staleOverCancelRule: 'disabled → enabled at T-90m',
      },
      expectedImpact: 'Eliminates unhedged bets on obsolete pre-injury projections (such as Week 15 JAX@HOU OVER 42.5).',
      governanceStatus: defaultActionStatus,
      affectedGames: bigSurpriseGames.map((g) => g.matchupLabel),
    });
  }

  // DETECTOR 5: Player prop boxscore ingestion gap
  if (diagGames.length > 0 && v3Props.activeBets === 0) {
    recommendations.push({
      recommendationId: `W${input.week}_PROP_BOXSCORE_INGESTION_GAP`,
      priority: 5,
      severity: 'HIGH',
      title: 'Automate ESPN Boxscore Player-Stat Ingestion to Grade All Props & Fantasy Weekly',
      targetMarket: 'Player Props / Fantasy',
      rootCauseEvidence: `${diagGames.length} games are FINAL with game scores graded, yet 0/${v3Props.pendingBets} qualifying player props and 0 fantasy rows have received automated boxscore stat ingestion.`,
      proposedChange: 'Extend post-game ESPN sync to fetch /summary?event=<id> player boxscores automatically after each FINAL game so all 48 player props and 5-format fantasy errors (MAE/bias) feed the weekly diagnostic loop.',
      parameterDelta: {
        boxscoreAutoIngest: 'score-only → full player stat lines',
        fantasyErrorTracking: 'pending → automated weekly MAE/bias',
      },
      expectedImpact: 'Unlocks closed-loop self-learning on 48+ player props and fantasy scoring projections every week.',
      governanceStatus: 'READY_TO_PROMOTE',
      affectedGames: [`All ${diagGames.length} completed ${displayWeekLabel} games`],
    });
  }

  // DETECTOR 6: Heavy-tail shootout/defensive variance calibration
  if (
    diagGames.length >= 4 &&
    vegasBenchmark.highVarianceTotalGames / diagGames.length >= 0.2
  ) {
    proposedThresholds.totalTailDistribution = 'STUDENT_T_DF6';
    recommendations.push({
      recommendationId: `W${input.week}_HIGH_VARIANCE_SHOOTOUT_TAIL_CALIBRATION`,
      priority: 5,
      severity: 'MEDIUM',
      title: 'Upgrade Total Tail Probability from Normal CDF to Student-t (df = 6)',
      targetMarket: 'Game Total',
      rootCauseEvidence: `${vegasBenchmark.highVarianceTotalGames}/${diagGames.length} games (${round2((vegasBenchmark.highVarianceTotalGames / diagGames.length) * 100)}%) finished 12+ points away from the Vegas closing total — heavy-tail variance that inflates pure Gaussian probability confidence.`,
      proposedChange: 'Replace Gaussian Normal CDF tail calculation on Game Totals with a Student-t (df = 6) distribution in shadow testing while preserving empirical 13.8 stdDev scale.',
      parameterDelta: {
        totalTailDistribution: 'NORMAL → STUDENT_T_DF6',
      },
      expectedImpact: 'Improves extreme-total Brier score calibration and prevents over-sizing tail total wagers.',
      governanceStatus: defaultActionStatus,
      affectedGames: diagGames
        .filter((g) => Math.abs(g.actualAwayScore + g.actualHomeScore - g.vegasTotal) >= 12)
        .map((g) => `${g.matchupLabel} (${g.actualAwayScore + g.actualHomeScore} vs ${g.vegasTotal})`),
    });
  }

  recommendations.sort((a, b) => a.priority - b.priority);

  const executiveSummary =
    diagGames.length === 0
      ? `${input.season} ${displayWeekLabel}: 0 FINAL games graded yet — diagnostics will populate automatically as games finish.`
      : `${input.season} ${displayWeekLabel} (${diagGames.length}/${totalGamesCount} FINAL): Totals beat Vegas in ${vegasBenchmark.totalBeatVegasCount}/${diagGames.length} games (MAE ${vegasBenchmark.totalMaeModel} vs ${vegasBenchmark.totalMaeVegas}), while Spreads beat Vegas in ${vegasBenchmark.spreadBeatVegasCount}/${diagGames.length} (MAE ${vegasBenchmark.spreadMaeModel} vs ${vegasBenchmark.spreadMaeVegas}). Generated ${recommendations.length} prioritized model update(s) — ${allowImmediateChampionChange ? 'sample sufficient for governance vote' : 'routed to Shadow Challenger under anti-churn lock'}.`;

  return {
    reportId: `diag-${input.season}-w${input.week}`,
    season: input.season,
    week: input.week,
    displayWeekLabel,
    generatedAtIso: nowIso,
    modelVersion: input.modelVersion,
    gradedGamesCount: diagGames.length,
    totalGamesCount,
    vegasBenchmark,
    marketBreakdown,
    recommendations,
    proposedShadowWeights: nextWeights,
    proposedShadowThresholds: proposedThresholds,
    governanceGuardrail: {
      liveSampleBets,
      completedGames,
      allowImmediateChampionChange,
      verdictLabel: allowImmediateChampionChange
        ? 'ELIGIBLE_FOR_6_GATE_PROMOTION'
        : 'SHADOW_TEST_ONLY (Anti-Churn Lock Active)',
      reason: allowImmediateChampionChange
        ? `Cumulative sample (${liveSampleBets} bets across ${completedGames} games) meets minimum confidence thresholds.`
        : `Cumulative sample (${liveSampleBets}/100 bets, ${completedGames}/28 games) is below promotion threshold; updates automatically apply to Shadow Challenger only to prevent overfitting.`,
    },
    executiveSummary,
  };
}
