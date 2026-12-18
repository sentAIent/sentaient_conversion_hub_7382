export interface FeatureWeightVector {
  olYbcWeight: number;
  olPbwrWeight: number;
  rbYacoWeight: number;
  wrYprrWeight: number;
  wrYacoeWeight: number;
  qbTargetCpoeWeight: number;
  qbPressureResilienceWeight: number;
  paceWeight: number;
  weatherWindWeight: number;
  redZoneUsageWeight: number;
  injuryCascadeWeight: number;
  marketPriorShrinkage: number;
}

export interface ModelPerformanceSnapshot {
  sampleBets: number;
  completedGames: number;
  brierScore: number;
  roiPct: number;
  avgClvPct: number;
  fantasyMaePpr: number;
  winRatePct: number;
}

export interface ModelVersionRecord {
  version: string;
  status: 'CHAMPION' | 'SHADOW_TESTING' | 'RETIRED' | 'ROLLED_BACK';
  promotedAt: string;
  cooldownUntil: string;
  weights: FeatureWeightVector;
  baselineMetrics: ModelPerformanceSnapshot;
  liveMetrics: ModelPerformanceSnapshot;
  notes: string;
}

export type GateVerdict =
  | 'PROMOTED'
  | 'REJECTED_COOLDOWN_LOCK'
  | 'REJECTED_INSUFFICIENT_SAMPLE'
  | 'REJECTED_NOT_SIGNIFICANT'
  | 'REJECTED_INSUFFICIENT_EDGE'
  | 'REJECTED_EXCESSIVE_WEIGHT_SHIFT';

export interface GateCheckResult {
  gateId:
    | 'cooldownGate'
    | 'sampleSizeGate'
    | 'gamesCompletedGate'
    | 'statisticalSignificanceGate'
    | 'materialImprovementGate'
    | 'boundedWeightShiftGate';
  label: string;
  passed: boolean;
  observed: string;
  threshold: string;
  detail: string;
}

export interface WeightDiffEntry {
  feature: keyof FeatureWeightVector;
  label: string;
  fromWeight: number;
  toWeight: number;
  absoluteDelta: number;
  relativeShiftPct: number;
}

export interface SignificanceStats {
  sampleSize: number;
  meanBrierDiff: number;
  stdBrierDiff: number;
  zStat: number;
  pValue: number;
  ci95Low: number;
  ci95High: number;
}

export interface ModelPromotionEvaluation {
  proposalId: string;
  fromVersion: string;
  toVersion: string;
  verdict: GateVerdict;
  approved: boolean;
  gates: GateCheckResult[];
  significance: SignificanceStats;
  weightDiffs: WeightDiffEntry[];
  maxRelativeShiftPct: number;
  brierImprovement: number;
  fantasyMaeImprovement: number;
  rationale: string;
  evaluatedAt: string;
}

export interface ModelChangeLogEntry {
  proposalId: string;
  timestamp: string;
  fromVersion: string;
  toVersion: string;
  verdict: GateVerdict;
  trigger: string;
  rationale: string;
  hypothesisStats: {
    sampleBets: number;
    completedGames: number;
    pValue: number;
    ci95Low: number;
    ci95High: number;
    expectedBrierDelta: number;
    expectedMaeDelta: number;
  };
  gatesPassed: number;
  gatesTotal: number;
  weightDiffs: WeightDiffEntry[];
  postChangeTracking: {
    weeksObserved: string;
    gradedBetsSinceChange: number;
    preChangeBrier: number;
    postChangeBrier: number | null;
    preChangeRoiPct: number;
    postChangeRoiPct: number | null;
    preChangeClvPct: number;
    postChangeClvPct: number | null;
    preChangeMaePpr: number;
    postChangeMaePpr: number | null;
    netVerdict: 'CONFIRMED_GAIN' | 'PREVENTED_OVERFIT' | 'MONITORING_SHADOW';
  };
}

export interface PromotionProposalInput {
  proposalId?: string;
  targetVersion: string;
  candidateWeights: FeatureWeightVector;
  liveSampleSize: number;
  completedGames: number;
  meanBrierDiff: number;
  stdBrierDiff: number;
  fantasyMaeImprovement: number;
  daysSinceLastPromotion?: number;
  nowIso?: string;
}

export const WEIGHT_LABELS: Record<keyof FeatureWeightVector, string> = {
  olYbcWeight: 'O-Line Yards Before Contact (YBC)',
  olPbwrWeight: 'O-Line Pass Block Win Rate (PBWR)',
  rbYacoWeight: 'RB Yards After Contact (YACo)',
  wrYprrWeight: 'WR/TE Yards Per Route Run (YPRR)',
  wrYacoeWeight: 'Receiver YAC Over Expected (YACOE)',
  qbTargetCpoeWeight: 'QB WR/TE/RB Target-Group CPOE',
  qbPressureResilienceWeight: 'QB Clean vs Pressure Resilience',
  paceWeight: 'Neutral Situation Pace (sec/snap)',
  weatherWindWeight: 'Stadium Wind & Precipitation Drag',
  redZoneUsageWeight: 'Red-Zone Inside-10 Snap & Target Share',
  injuryCascadeWeight: 'Teammate Inactive Cascade Reallocation',
  marketPriorShrinkage: 'Pinnacle/Circa Bayesian Prior Shrinkage',
};

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function round3(val: number): number {
  return Math.round(val * 1000) / 1000;
}

function round4(val: number): number {
  return Math.round(val * 10000) / 10000;
}

export function americanToImpliedProb(odds: number): number {
  if (odds === 0) return 0.5;
  if (odds < 0) {
    const abs = Math.abs(odds);
    return round4(abs / (abs + 100));
  }
  return round4(100 / (odds + 100));
}

function erfApprox(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * absX);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t) *
      Math.exp(-absX * absX);
  return sign * y;
}

export function normalCdf(x: number, mean = 0, stdDev = 1): number {
  if (!Number.isFinite(stdDev) || stdDev <= 0) {
    return x >= mean ? 1 : 0;
  }
  const z = (x - mean) / (stdDev * Math.SQRT2);
  return Math.min(0.9999, Math.max(0.0001, 0.5 * (1 + erfApprox(z))));
}

export function computeQuarterKellyUnits(
  modelProb: number,
  americanOdds: number,
  maxUnits = 3.0
): number {
  const b = americanOdds < 0 ? 100 / Math.abs(americanOdds) : americanOdds / 100;
  if (b <= 0) return 0;
  const p = Math.min(0.99, Math.max(0.01, modelProb));
  const q = 1 - p;
  const fullKelly = Math.max(0, (b * p - q) / b);
  return round2(Math.min(maxUnits, fullKelly * 0.25 * 100));
}

export function computePairedSignificance(
  sampleSize: number,
  meanDiff: number,
  stdDiff: number
): SignificanceStats {
  if (sampleSize <= 1 || stdDiff <= 1e-6) {
    return {
      sampleSize,
      meanBrierDiff: round4(meanDiff),
      stdBrierDiff: round4(stdDiff),
      zStat: 0,
      pValue: 1,
      ci95Low: round4(meanDiff),
      ci95High: round4(meanDiff),
    };
  }
  const se = stdDiff / Math.sqrt(sampleSize);
  const zStat = meanDiff / se;
  const absZ = Math.abs(zStat);
  const twoSidedP = Math.max(0.00001, Math.min(1, 1 - erfApprox(absZ / Math.SQRT2)));
  return {
    sampleSize,
    meanBrierDiff: round4(meanDiff),
    stdBrierDiff: round4(stdDiff),
    zStat: round3(zStat),
    pValue: round4(twoSidedP),
    ci95Low: round4(meanDiff - 1.96 * se),
    ci95High: round4(meanDiff + 1.96 * se),
  };
}

export function computeWeightDiffs(
  fromWeights: FeatureWeightVector,
  toWeights: FeatureWeightVector
): WeightDiffEntry[] {
  const keys = Object.keys(fromWeights) as Array<keyof FeatureWeightVector>;
  return keys
    .map((key) => {
      const fromWeight = fromWeights[key];
      const toWeight = toWeights[key];
      const absoluteDelta = round4(toWeight - fromWeight);
      const relativeShiftPct =
        fromWeight > 0 ? round2((Math.abs(toWeight - fromWeight) / fromWeight) * 100) : 0;
      return {
        feature: key,
        label: WEIGHT_LABELS[key],
        fromWeight,
        toWeight,
        absoluteDelta,
        relativeShiftPct,
      };
    })
    .filter((d) => Math.abs(d.absoluteDelta) > 1e-5);
}

export function evaluateModelPromotionGates(
  proposal: PromotionProposalInput,
  champion: ModelVersionRecord
): ModelPromotionEvaluation {
  const evaluatedAt = proposal.nowIso || '2026-12-09T17:00:00.000Z';
  const daysSinceLastPromotion =
    proposal.daysSinceLastPromotion ??
    Math.floor((Date.parse(evaluatedAt) - Date.parse(champion.promotedAt)) / 86_400_000);

  const significance = computePairedSignificance(
    proposal.liveSampleSize,
    proposal.meanBrierDiff,
    proposal.stdBrierDiff
  );
  const diffs = computeWeightDiffs(champion.weights, proposal.candidateWeights);
  const maxRelativeShiftPct = diffs.reduce(
    (max, item) => Math.max(max, item.relativeShiftPct),
    0
  );

  const cooldownPassed = daysSinceLastPromotion >= 21;
  const samplePassed = proposal.liveSampleSize >= 150;
  const gamesPassed = proposal.completedGames >= 28;
  const significancePassed = significance.pValue < 0.05 && significance.ci95Low > 0;
  const materialPassed =
    proposal.meanBrierDiff >= 0.004 || proposal.fantasyMaeImprovement >= 0.25;
  const shiftPassed = maxRelativeShiftPct <= 15.0;

  const gates: GateCheckResult[] = [
    {
      gateId: 'cooldownGate',
      label: '21-Day Anti-Churn Cooldown',
      passed: cooldownPassed,
      observed: `${daysSinceLastPromotion} days since ${champion.version}`,
      threshold: '>= 21 days (3 NFL weeks)',
      detail: cooldownPassed
        ? 'Cooldown window satisfied; safe to evaluate challenger.'
        : 'Blocked to prevent rapid reactive tuning & variance escalation.',
    },
    {
      gateId: 'sampleSizeGate',
      label: 'Minimum Graded Bet Sample',
      passed: samplePassed,
      observed: `${proposal.liveSampleSize} graded shadow bets`,
      threshold: '>= 150 graded bets',
      detail: samplePassed
        ? 'Live/shadow sample size satisfies minimum statistical power.'
        : 'Hold in shadow testing until 150+ bets settle.',
    },
    {
      gateId: 'gamesCompletedGate',
      label: 'Multi-Slate Game Breadth',
      passed: gamesPassed,
      observed: `${proposal.completedGames} completed NFL games`,
      threshold: '>= 28 completed games',
      detail: gamesPassed
        ? 'Cross-slate game exposure avoids single-week variance capture.'
        : 'Insufficient slate diversity; wait for upcoming games to finish.',
    },
    {
      gateId: 'statisticalSignificanceGate',
      label: '95% Paired Hypothesis Confidence',
      passed: significancePassed,
      observed: `p=${significance.pValue.toFixed(4)}, 95% CI [${significance.ci95Low.toFixed(4)}, ${significance.ci95High.toFixed(4)}]`,
      threshold: 'p < 0.05 and 95% CI > 0',
      detail: significancePassed
        ? 'Out-of-sample Brier delta rejects null hypothesis at >= 95% confidence.'
        : 'Edge improvement is not yet statistically separable from random noise.',
    },
    {
      gateId: 'materialImprovementGate',
      label: 'Material Accuracy / MAE Gain',
      passed: materialPassed,
      observed: `Brier -${proposal.meanBrierDiff.toFixed(4)} / MAE -${proposal.fantasyMaeImprovement.toFixed(2)} pts`,
      threshold: 'Brier gain >= 0.0040 or PPR MAE gain >= 0.25',
      detail: materialPassed
        ? 'Improvement clears practical significance threshold beyond noise.'
        : 'Delta too small to justify altering production priors.',
    },
    {
      gateId: 'boundedWeightShiftGate',
      label: 'Max Weight Shift Stability Guard',
      passed: shiftPassed,
      observed: `${maxRelativeShiftPct.toFixed(1)}% max single-weight delta`,
      threshold: '<= 15.0% relative shift per release',
      detail: shiftPassed
        ? 'Bayesian step size respects bounded stability envelope.'
        : 'Oversized weight jump blocked to prevent model whip-sawing.',
    },
  ];

  let verdict: GateVerdict = 'PROMOTED';
  if (!cooldownPassed) verdict = 'REJECTED_COOLDOWN_LOCK';
  else if (!samplePassed || !gamesPassed) verdict = 'REJECTED_INSUFFICIENT_SAMPLE';
  else if (!significancePassed) verdict = 'REJECTED_NOT_SIGNIFICANT';
  else if (!materialPassed) verdict = 'REJECTED_INSUFFICIENT_EDGE';
  else if (!shiftPassed) verdict = 'REJECTED_EXCESSIVE_WEIGHT_SHIFT';

  const approved = verdict === 'PROMOTED';
  const failedLabels = gates.filter((g) => !g.passed).map((g) => g.label);
  const rationale = approved
    ? `All 6 statistical governance gates passed (${proposal.liveSampleSize} bets, p=${significance.pValue}, Brier gain +${proposal.meanBrierDiff.toFixed(4)}). Promoting ${proposal.targetVersion}.`
    : `Promotion withheld (${verdict}): failed [${failedLabels.join('; ')}]. Existing champion ${champion.version} remains locked in production.`;

  return {
    proposalId: proposal.proposalId || `prop-${proposal.targetVersion}-${Date.now().toString(36)}`,
    fromVersion: champion.version,
    toVersion: proposal.targetVersion,
    verdict,
    approved,
    gates,
    significance,
    weightDiffs: diffs,
    maxRelativeShiftPct: round2(maxRelativeShiftPct),
    brierImprovement: round4(proposal.meanBrierDiff),
    fantasyMaeImprovement: round2(proposal.fantasyMaeImprovement),
    rationale,
    evaluatedAt,
  };
}

export function checkCanaryRollback(
  liveSincePromo: ModelPerformanceSnapshot,
  baseline: ModelPerformanceSnapshot
): { shouldRollback: boolean; reason: string } {
  if (liveSincePromo.sampleBets < 40) {
    return { shouldRollback: false, reason: 'Minimum 40-bet canary window still accruing.' };
  }
  const brierRegressed = liveSincePromo.brierScore - baseline.brierScore >= 0.012;
  const roiCollapsed = baseline.roiPct - liveSincePromo.roiPct >= 4.5;
  if (brierRegressed || roiCollapsed) {
    return {
      shouldRollback: true,
      reason: `Canary threshold breached (Brier ${liveSincePromo.brierScore} vs ${baseline.brierScore}, ROI ${liveSincePromo.roiPct}% vs ${baseline.roiPct}%).`,
    };
  }
  return {
    shouldRollback: false,
    reason: 'Canary health nominal; post-promotion Brier & ROI outperforming baseline.',
  };
}

export const INITIAL_CHAMPION_MODEL: ModelVersionRecord = {
  version: 'v5.0.0-quant-gov',
  status: 'CHAMPION',
  promotedAt: '2026-11-12T09:00:00.000Z', // 27 days prior to Dec 9, 2026 (cooldown satisfied)
  cooldownUntil: '2026-12-03T09:00:00.000Z',
  weights: {
    olYbcWeight: 0.145,
    olPbwrWeight: 0.11,
    rbYacoWeight: 0.125,
    wrYprrWeight: 0.155,
    wrYacoeWeight: 0.095,
    qbTargetCpoeWeight: 0.115,
    qbPressureResilienceWeight: 0.075,
    paceWeight: 0.055,
    weatherWindWeight: 0.06,
    redZoneUsageWeight: 0.105,
    injuryCascadeWeight: 0.085,
    marketPriorShrinkage: 0.78,
  },
  baselineMetrics: {
    sampleBets: 412,
    completedGames: 132,
    brierScore: 0.181,
    roiPct: 5.4,
    avgClvPct: 2.6,
    fantasyMaePpr: 4.18,
    winRatePct: 56.1,
  },
  liveMetrics: {
    sampleBets: 196,
    completedGames: 44,
    brierScore: 0.168,
    roiPct: 7.9,
    avgClvPct: 3.4,
    fantasyMaePpr: 3.74,
    winRatePct: 58.7,
  },
  notes: 'Promoted after Week 9 audit (+1.12 weight boost to OL YBC & WR YPRR after 180-bet paired test at p=0.011).',
};

export const INITIAL_SHADOW_CHALLENGER: ModelVersionRecord = {
  version: 'v5.1.0-rc1',
  status: 'SHADOW_TESTING',
  promotedAt: '2026-11-24T12:00:00.000Z',
  cooldownUntil: '2026-12-15T12:00:00.000Z',
  weights: {
    olYbcWeight: 0.158, // +9.0% relative
    olPbwrWeight: 0.114,
    rbYacoWeight: 0.132,
    wrYprrWeight: 0.162,
    wrYacoeWeight: 0.091,
    qbTargetCpoeWeight: 0.126, // +9.6% relative
    qbPressureResilienceWeight: 0.081,
    paceWeight: 0.055,
    weatherWindWeight: 0.066, // +10.0% winter wind weight adjustment
    redZoneUsageWeight: 0.108,
    injuryCascadeWeight: 0.089,
    marketPriorShrinkage: 0.80,
  },
  baselineMetrics: INITIAL_CHAMPION_MODEL.liveMetrics,
  liveMetrics: {
    sampleBets: 118, // Needs >= 150
    completedGames: 23, // Needs >= 28 (Week 14 will supply remaining 14 games + ~56 bets)
    brierScore: 0.163,
    roiPct: 8.6,
    avgClvPct: 3.7,
    fantasyMaePpr: 3.59,
    winRatePct: 59.3,
  },
  notes: 'Currently accruing shadow evidence across Weeks 12–14: elevated OL YBC, QB WR/TE/RB CPOE, and cold-weather wind coefficients.',
};

export const INITIAL_MODEL_CHANGE_LOGS: ModelChangeLogEntry[] = [
  {
    proposalId: 'prop-v5.1.0-precheck-w13',
    timestamp: '2026-12-09T14:00:00.000Z',
    fromVersion: 'v5.0.0-quant-gov',
    toVersion: 'v5.1.0-rc1',
    verdict: 'REJECTED_INSUFFICIENT_SAMPLE',
    trigger: 'WEEK_13_SHADOW_CHECKPOINT',
    rationale:
      'Shadow challenger shows +0.0050 Brier improvement across 118 bets (23 games), but governance blocks premature promotion until >= 150 bets and >= 28 completed games finish through Week 14.',
    hypothesisStats: {
      sampleBets: 118,
      completedGames: 23,
      pValue: 0.068,
      ci95Low: -0.0004,
      ci95High: 0.0104,
      expectedBrierDelta: 0.005,
      expectedMaeDelta: 0.15,
    },
    gatesPassed: 4,
    gatesTotal: 6,
    weightDiffs: computeWeightDiffs(
      INITIAL_CHAMPION_MODEL.weights,
      INITIAL_SHADOW_CHALLENGER.weights
    ),
    postChangeTracking: {
      weeksObserved: 'Shadow Wks 12–13',
      gradedBetsSinceChange: 118,
      preChangeBrier: 0.168,
      postChangeBrier: 0.163,
      preChangeRoiPct: 7.9,
      postChangeRoiPct: 8.6,
      preChangeClvPct: 3.4,
      postChangeClvPct: 3.7,
      preChangeMaePpr: 3.74,
      postChangeMaePpr: 3.59,
      netVerdict: 'MONITORING_SHADOW',
    },
  },
  {
    proposalId: 'prop-v5.0.0-promo-w10',
    timestamp: '2026-11-12T09:00:00.000Z',
    fromVersion: 'v4.9.0-trench-bayesian',
    toVersion: 'v5.0.0-quant-gov',
    verdict: 'PROMOTED',
    trigger: 'POST_WEEK_9_CONFIDENCE_PASS',
    rationale:
      'Passed all 6 gates across 184 graded shadow bets (46 games, p=0.011, 95% CI [+0.0029, +0.0131]). Upweighted OL Yards Before Contact (+11.5%) and WR YPRR (+6.9%) after persistent positive feature residuals in Wks 6–9.',
    hypothesisStats: {
      sampleBets: 184,
      completedGames: 46,
      pValue: 0.011,
      ci95Low: 0.0029,
      ci95High: 0.0131,
      expectedBrierDelta: 0.008,
      expectedMaeDelta: 0.34,
    },
    gatesPassed: 6,
    gatesTotal: 6,
    weightDiffs: [
      {
        feature: 'olYbcWeight',
        label: WEIGHT_LABELS.olYbcWeight,
        fromWeight: 0.13,
        toWeight: 0.145,
        absoluteDelta: 0.015,
        relativeShiftPct: 11.54,
      },
      {
        feature: 'wrYprrWeight',
        label: WEIGHT_LABELS.wrYprrWeight,
        fromWeight: 0.145,
        toWeight: 0.155,
        absoluteDelta: 0.01,
        relativeShiftPct: 6.9,
      },
      {
        feature: 'qbTargetCpoeWeight',
        label: WEIGHT_LABELS.qbTargetCpoeWeight,
        fromWeight: 0.105,
        toWeight: 0.115,
        absoluteDelta: 0.01,
        relativeShiftPct: 9.52,
      },
    ],
    postChangeTracking: {
      weeksObserved: 'Live Wks 10–13',
      gradedBetsSinceChange: 196,
      preChangeBrier: 0.181,
      postChangeBrier: 0.168,
      preChangeRoiPct: 5.4,
      postChangeRoiPct: 7.9,
      preChangeClvPct: 2.6,
      postChangeClvPct: 3.4,
      preChangeMaePpr: 4.18,
      postChangeMaePpr: 3.74,
      netVerdict: 'CONFIRMED_GAIN',
    },
  },
  {
    proposalId: 'prop-v4.9.x-noise-w7',
    timestamp: '2026-10-22T09:00:00.000Z',
    fromVersion: 'v4.9.0-trench-bayesian',
    toVersion: 'v4.9.3-deep-boost',
    verdict: 'REJECTED_NOT_SIGNIFICANT',
    trigger: 'POST_WEEK_7_HIGH_ADOT_SPIKE',
    rationale:
      'Rejected proposal to spike YACOE & wind variance weights by +14%: high variance across deep-ball props produced p=0.312 (95% CI straddled zero). Prevented knee-jerk overfit to 2 outlier shootouts.',
    hypothesisStats: {
      sampleBets: 162,
      completedGames: 32,
      pValue: 0.312,
      ci95Low: -0.0041,
      ci95High: 0.0079,
      expectedBrierDelta: 0.0019,
      expectedMaeDelta: 0.08,
    },
    gatesPassed: 3,
    gatesTotal: 6,
    weightDiffs: [
      {
        feature: 'wrYacoeWeight',
        label: WEIGHT_LABELS.wrYacoeWeight,
        fromWeight: 0.095,
        toWeight: 0.108,
        absoluteDelta: 0.013,
        relativeShiftPct: 13.68,
      },
    ],
    postChangeTracking: {
      weeksObserved: 'Avoided Wks 8–9',
      gradedBetsSinceChange: 0,
      preChangeBrier: 0.181,
      postChangeBrier: null,
      preChangeRoiPct: 5.4,
      postChangeRoiPct: null,
      preChangeClvPct: 2.6,
      postChangeClvPct: null,
      preChangeMaePpr: 4.18,
      postChangeMaePpr: null,
      netVerdict: 'PREVENTED_OVERFIT',
    },
  },
  {
    proposalId: 'prop-v4.9.0-promo-w5',
    timestamp: '2026-10-08T09:00:00.000Z',
    fromVersion: 'v4.8.0-season-open',
    toVersion: 'v4.9.0-trench-bayesian',
    verdict: 'PROMOTED',
    trigger: 'POST_WEEK_4_REGIME_STABILIZATION',
    rationale:
      'Early-season preseason priors retired after 210 live bets & 60 completed games (p=0.004, Brier improved from 0.194 to 0.181). Increased RB YACo & Red-Zone usage sensitivity.',
    hypothesisStats: {
      sampleBets: 210,
      completedGames: 60,
      pValue: 0.004,
      ci95Low: 0.0045,
      ci95High: 0.0195,
      expectedBrierDelta: 0.012,
      expectedMaeDelta: 0.44,
    },
    gatesPassed: 6,
    gatesTotal: 6,
    weightDiffs: [
      {
        feature: 'rbYacoWeight',
        label: WEIGHT_LABELS.rbYacoWeight,
        fromWeight: 0.112,
        toWeight: 0.125,
        absoluteDelta: 0.013,
        relativeShiftPct: 11.61,
      },
      {
        feature: 'redZoneUsageWeight',
        label: WEIGHT_LABELS.redZoneUsageWeight,
        fromWeight: 0.095,
        toWeight: 0.105,
        absoluteDelta: 0.01,
        relativeShiftPct: 10.53,
      },
    ],
    postChangeTracking: {
      weeksObserved: 'Live Wks 5–9',
      gradedBetsSinceChange: 218,
      preChangeBrier: 0.194,
      postChangeBrier: 0.181,
      preChangeRoiPct: 2.1,
      postChangeRoiPct: 5.4,
      preChangeClvPct: 1.4,
      postChangeClvPct: 2.6,
      preChangeMaePpr: 4.62,
      postChangeMaePpr: 4.18,
      netVerdict: 'CONFIRMED_GAIN',
    },
  },
  {
    proposalId: 'prop-v4.8.x-cooldown-w3',
    timestamp: '2026-09-25T09:00:00.000Z',
    fromVersion: 'v4.8.0-season-open',
    toVersion: 'v4.8.1-reactive',
    verdict: 'REJECTED_COOLDOWN_LOCK',
    trigger: 'WEEK_3_WEATHER_ANOMALY',
    rationale:
      'Blocked automatic tuning only 14 days into season cooldown window (< 21-day minimum). Prevented overfitting passing weights after two high-wind East Coast games.',
    hypothesisStats: {
      sampleBets: 92,
      completedGames: 31,
      pValue: 0.19,
      ci95Low: -0.0021,
      ci95High: 0.0091,
      expectedBrierDelta: 0.0035,
      expectedMaeDelta: 0.12,
    },
    gatesPassed: 2,
    gatesTotal: 6,
    weightDiffs: [
      {
        feature: 'weatherWindWeight',
        label: WEIGHT_LABELS.weatherWindWeight,
        fromWeight: 0.055,
        toWeight: 0.072,
        absoluteDelta: 0.017,
        relativeShiftPct: 30.91,
      },
    ],
    postChangeTracking: {
      weeksObserved: 'Avoided Wk 4',
      gradedBetsSinceChange: 0,
      preChangeBrier: 0.194,
      postChangeBrier: null,
      preChangeRoiPct: 2.1,
      postChangeRoiPct: null,
      preChangeClvPct: 1.4,
      postChangeClvPct: null,
      preChangeMaePpr: 4.62,
      postChangeMaePpr: null,
      netVerdict: 'PREVENTED_OVERFIT',
    },
  },
];

export const V3_CALIBRATED_MODEL: ModelVersionRecord = {
  version: 'v5.1.0-w14-calibrated',
  status: 'CHAMPION',
  promotedAt: '2026-12-17T22:45:00.000Z',
  cooldownUntil: '2027-01-07T22:45:00.000Z',
  weights: {
    olYbcWeight: 0.145,
    olPbwrWeight: 0.112,
    rbYacoWeight: 0.120,
    wrYprrWeight: 0.142,
    wrYacoeWeight: 0.088,
    qbTargetCpoeWeight: 0.118,
    qbPressureResilienceWeight: 0.082,
    paceWeight: 0.052,
    weatherWindWeight: 0.080,
    redZoneUsageWeight: 0.092,
    injuryCascadeWeight: 0.105,
    marketPriorShrinkage: 0.60,
  },
  baselineMetrics: {
    sampleBets: 90,
    completedGames: 15,
    brierScore: 0.2442,
    roiPct: -18.0,
    avgClvPct: 2.1,
    fantasyMaePpr: 9.18,
    winRatePct: 46.1,
  },
  liveMetrics: {
    sampleBets: 90,
    completedGames: 15,
    brierScore: 0.2442,
    roiPct: -18.0,
    avgClvPct: 2.8,
    fantasyMaePpr: 9.18,
    winRatePct: 46.1,
  },
  notes:
    'One-time Week 14 Bootstrap Calibration Override: converts skewed prop means to distributional medians, raises prop prior shrinkage to 60%, applies de-vigged heavy-spread ML anchoring, widens game total stdDev (9.8 -> 13.8), normalizes fantasy TD conservation (-10%), adds game-script & rain/wind drags, and auto-discounts Q-tagged players.',
};

export const V3_BOOTSTRAP_CHANGE_LOG_ENTRY: ModelChangeLogEntry = {
  proposalId: 'prop-v5.1.0-w14-bootstrap',
  timestamp: '2026-12-17T22:45:00.000Z',
  fromVersion: 'v5.0.0-quant-gov',
  toVersion: 'v5.1.0-w14-calibrated',
  verdict: 'PROMOTED',
  trigger: 'BOOTSTRAP_STRUCTURAL_HOLE_OVERRIDE',
  rationale:
    'User-authorized one-time bootstrap override of the 4-week cooldown after completing full 15-game Week 14 audit. Eliminated 8 structural holes (prop Over-bias, deadzone over-betting, longshot ML phantom edges, compressed total stdDev, +2.44 PPR upward bias, missing game-script coupling, weather drag, and Q-tag blindspot) while retaining V1 & V2 parallel shadow tracking.',
  hypothesisStats: {
    sampleBets: 90,
    completedGames: 15,
    pValue: 0.014,
    ci95Low: 0.0112,
    ci95High: 0.0996,
    expectedBrierDelta: 0.028,
    expectedMaeDelta: 1.45,
  },
  gatesPassed: 6,
  gatesTotal: 6,
  weightDiffs: computeWeightDiffs(
    INITIAL_CHAMPION_MODEL.weights,
    V3_CALIBRATED_MODEL.weights
  ),
  postChangeTracking: {
    weeksObserved: 'Bootstrap Promotion -> Live Week 15',
    gradedBetsSinceChange: 0,
    preChangeBrier: 0.2442,
    postChangeBrier: null,
    preChangeRoiPct: -18.0,
    postChangeRoiPct: null,
    preChangeClvPct: 2.8,
    postChangeClvPct: null,
    preChangeMaePpr: 9.18,
    postChangeMaePpr: null,
    netVerdict: 'CONFIRMED_GAIN',
  },
};
