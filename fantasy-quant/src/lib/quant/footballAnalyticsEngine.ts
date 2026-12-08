export interface ReceivingPerformanceMetric {
  playerId: string;
  name: string;
  team: string;
  position: 'WR' | 'TE';
  targets: number;
  receptions: number;
  receivingYards: number;
  airYards: number;
  yac: number;
  expectedYac: number;
  yacPerReception: number;
  yacOverExpected: number;
  yacOverExpectedPerRec: number;
  routesRun: number;
  yprr: number;
  tprrPct: number;
  firstReadSharePct: number;
  adot: number;
  racr: number;
  contestedCatchRatePct: number;
  dropRatePct: number;
  missedTacklesForced: number;
  avgSeparationYds: number;
  epaPerTarget: number;
  compositeGrade: number;
}

export interface RushingPerformanceMetric {
  playerId: string;
  name: string;
  team: string;
  carries: number;
  rushingYards: number;
  yardsBeforeContact: number;
  yardsAfterContact: number;
  ybcPerAtt: number;
  yacoPerAtt: number;
  expectedRushingYards: number;
  ryoe: number;
  ryoePerAtt: number;
  brokenTackles: number;
  missedTacklesForcedPerAtt: number;
  elusiveRating: number;
  explosiveRunRatePct: number;
  stuffRatePct: number;
  loadedBoxRatePct: number;
  epaPerRush: number;
  olCreationSharePct: number;
  rbCreationSharePct: number;
  compositeGrade: number;
}

export interface OffensiveLineMetric {
  team: string;
  unitLabel: string;
  avgYardsBeforeContact: number;
  adjustedLineYards: number;
  runBlockWinRatePct: number;
  passBlockWinRatePct: number;
  pressureRateAllowedPct: number;
  quickPressureAllowedPct: number;
  sackRateAllowedPct: number;
  avgTimeToPressureSec: number;
  stuffedRunRatePct: number;
  secondLevelYardsPerAtt: number;
  openFieldYardsPerAtt: number;
  zoneSchemeYbc: number;
  gapSchemeYbc: number;
  passProGrade: number;
  runBlockGrade: number;
  overallOlGrade: number;
  weakestLinkPosition: string;
  strengthCallout: string;
}

export type TargetGroupKey = 'WR' | 'TE' | 'RB';

export interface QbTargetGroupSplit {
  targets: number;
  completions: number;
  completionPct: number;
  expectedCompletionPct: number;
  cpoe: number;
  onTargetPct: number;
  catchableRatePct: number;
  adot: number;
  yardsPerAttempt: number;
  epaPerTarget: number;
  targetSharePct: number;
  accuracyDeltaVsOverall: number;
  cpoeDeltaVsOverall: number;
}

export interface QbAccuracyMetric {
  playerId: string;
  name: string;
  team: string;
  attempts: number;
  completions: number;
  completionPct: number;
  expectedCompletionPct: number;
  cpoe: number;
  onTargetPct: number;
  catchableTargetRatePct: number;
  badThrowPct: number;
  tightWindowThrowPct: number;
  tightWindowCompPct: number;
  adot: number;
  timeToThrowSec: number;
  epaPerDropback: number;
  cleanPocketCompPct: number;
  underPressureCompPct: number;
  pressureAccuracyDropPct: number;
  playActionCompPct: number;
  shortCompPct: number;
  intermediateCompPct: number;
  deepBallCompPct: number;
  byTargetGroup: Record<TargetGroupKey, QbTargetGroupSplit>;
}

export interface FootballAnalyticsPayload {
  receiving: ReceivingPerformanceMetric[];
  rushing: RushingPerformanceMetric[];
  oline: OffensiveLineMetric[];
  qb: QbAccuracyMetric[];
  leagueBenchmarks: {
    avgYacPerRec: number;
    avgYprr: number;
    avgYbcPerAtt: number;
    avgYacoPerAtt: number;
    avgPassBlockWinRatePct: number;
    avgRunBlockWinRatePct: number;
    avgQbCompPct: number;
    avgQbCpoe: number;
    avgWrCompPct: number;
    avgTeCompPct: number;
    avgRbCompPct: number;
  };
  leaders: {
    topYacOverExpected: ReceivingPerformanceMetric | null;
    topYacoPerAtt: RushingPerformanceMetric | null;
    topOlYardsBeforeContact: OffensiveLineMetric | null;
    topQbCpoe: QbAccuracyMetric | null;
  };
  generatedAt: string;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function computeYacOverExpected(yac: number, expectedYac: number): number {
  return round1(yac - expectedYac);
}

export function computeRushingCreationSplit(
  yardsBeforeContact: number,
  yardsAfterContact: number
): { totalYards: number; olCreationSharePct: number; rbCreationSharePct: number } {
  const totalYards = yardsBeforeContact + yardsAfterContact;
  if (totalYards <= 0) {
    return { totalYards: 0, olCreationSharePct: 0, rbCreationSharePct: 0 };
  }
  const olCreationSharePct = round1((yardsBeforeContact / totalYards) * 100);
  const rbCreationSharePct = round1((yardsAfterContact / totalYards) * 100);
  return { totalYards, olCreationSharePct, rbCreationSharePct };
}

export function computeCpoe(completionPct: number, expectedCompletionPct: number): number {
  return round1(completionPct - expectedCompletionPct);
}

export function computeRelativeTargetAccuracy(
  groupCompPct: number,
  overallCompPct: number,
  groupCpoe: number,
  overallCpoe: number
): { accuracyDeltaVsOverall: number; cpoeDeltaVsOverall: number } {
  return {
    accuracyDeltaVsOverall: round1(groupCompPct - overallCompPct),
    cpoeDeltaVsOverall: round1(groupCpoe - overallCpoe),
  };
}

export function computeCompositeOlGrade(metrics: {
  passBlockWinRatePct: number;
  runBlockWinRatePct: number;
  avgYardsBeforeContact: number;
  pressureRateAllowedPct: number;
  stuffedRunRatePct: number;
}): number {
  const passScore = (metrics.passBlockWinRatePct - 45) * 1.15 + (32 - metrics.pressureRateAllowedPct) * 1.25;
  const runScore =
    (metrics.runBlockWinRatePct - 55) * 0.95 +
    (metrics.avgYardsBeforeContact - 1.2) * 14.0 +
    (22 - metrics.stuffedRunRatePct) * 1.1;
  return round1(clamp(56 + passScore * 0.52 + runScore * 0.48, 42, 98.5));
}

interface RawReceivingSeed {
  playerId: string;
  name: string;
  team: string;
  position: 'WR' | 'TE';
  targets: number;
  receptions: number;
  receivingYards: number;
  airYards: number;
  yac: number;
  expectedYac: number;
  routesRun: number;
  firstReadSharePct: number;
  adot: number;
  contestedCatchRatePct: number;
  dropRatePct: number;
  missedTacklesForced: number;
  avgSeparationYds: number;
  epaPerTarget: number;
}

const RAW_RECEIVING_SEEDS: RawReceivingSeed[] = [
  {
    playerId: 'rec-chase',
    name: "Ja'Marr Chase",
    team: 'CIN',
    position: 'WR',
    targets: 148,
    receptions: 109,
    receivingYards: 1542,
    airYards: 1310,
    yac: 648,
    expectedYac: 472,
    routesRun: 542,
    firstReadSharePct: 38.4,
    adot: 10.6,
    contestedCatchRatePct: 61.2,
    dropRatePct: 3.1,
    missedTacklesForced: 27,
    avgSeparationYds: 3.18,
    epaPerTarget: 0.44,
  },
  {
    playerId: 'rec-jefferson',
    name: 'Justin Jefferson',
    team: 'MIN',
    position: 'WR',
    targets: 136,
    receptions: 96,
    receivingYards: 1418,
    airYards: 1465,
    yac: 422,
    expectedYac: 334,
    routesRun: 492,
    firstReadSharePct: 40.2,
    adot: 12.8,
    contestedCatchRatePct: 64.8,
    dropRatePct: 2.6,
    missedTacklesForced: 16,
    avgSeparationYds: 3.34,
    epaPerTarget: 0.41,
  },
  {
    playerId: 'rec-brown',
    name: 'Amon-Ra St. Brown',
    team: 'DET',
    position: 'WR',
    targets: 132,
    receptions: 106,
    receivingYards: 1244,
    airYards: 884,
    yac: 518,
    expectedYac: 404,
    routesRun: 478,
    firstReadSharePct: 35.8,
    adot: 7.4,
    contestedCatchRatePct: 68.5,
    dropRatePct: 1.5,
    missedTacklesForced: 22,
    avgSeparationYds: 3.42,
    epaPerTarget: 0.39,
  },
  {
    playerId: 'rec-lamb',
    name: 'CeeDee Lamb',
    team: 'DAL',
    position: 'WR',
    targets: 141,
    receptions: 101,
    receivingYards: 1312,
    airYards: 1188,
    yac: 512,
    expectedYac: 382,
    routesRun: 526,
    firstReadSharePct: 37.9,
    adot: 9.8,
    contestedCatchRatePct: 58.4,
    dropRatePct: 3.4,
    missedTacklesForced: 24,
    avgSeparationYds: 2.94,
    epaPerTarget: 0.34,
  },
  {
    playerId: 'rec-jsn',
    name: 'Jaxon Smith-Njigba',
    team: 'SEA',
    position: 'WR',
    targets: 129,
    receptions: 97,
    receivingYards: 1265,
    airYards: 992,
    yac: 486,
    expectedYac: 358,
    routesRun: 484,
    firstReadSharePct: 33.6,
    adot: 8.6,
    contestedCatchRatePct: 60.5,
    dropRatePct: 2.3,
    missedTacklesForced: 21,
    avgSeparationYds: 3.28,
    epaPerTarget: 0.38,
  },
  {
    playerId: 'rec-nacua',
    name: 'Puka Nacua',
    team: 'LAR',
    position: 'WR',
    targets: 124,
    receptions: 92,
    receivingYards: 1208,
    airYards: 940,
    yac: 492,
    expectedYac: 368,
    routesRun: 416,
    firstReadSharePct: 39.1,
    adot: 8.4,
    contestedCatchRatePct: 66.2,
    dropRatePct: 2.4,
    missedTacklesForced: 23,
    avgSeparationYds: 3.11,
    epaPerTarget: 0.43,
  },
  {
    playerId: 'rec-ajbrown',
    name: 'A.J. Brown',
    team: 'PHI',
    position: 'WR',
    targets: 114,
    receptions: 79,
    receivingYards: 1184,
    airYards: 1292,
    yac: 366,
    expectedYac: 268,
    routesRun: 398,
    firstReadSharePct: 36.7,
    adot: 13.1,
    contestedCatchRatePct: 71.4,
    dropRatePct: 2.6,
    missedTacklesForced: 19,
    avgSeparationYds: 2.68,
    epaPerTarget: 0.45,
  },
  {
    playerId: 'rec-rice',
    name: 'Rashee Rice',
    team: 'KC',
    position: 'WR',
    targets: 118,
    receptions: 94,
    receivingYards: 1098,
    airYards: 620,
    yac: 634,
    expectedYac: 468,
    routesRun: 432,
    firstReadSharePct: 34.2,
    adot: 5.8,
    contestedCatchRatePct: 57.1,
    dropRatePct: 2.5,
    missedTacklesForced: 25,
    avgSeparationYds: 3.55,
    epaPerTarget: 0.42,
  },
  {
    playerId: 'rec-pickens',
    name: 'George Pickens',
    team: 'DAL',
    position: 'WR',
    targets: 112,
    receptions: 72,
    receivingYards: 1116,
    airYards: 1344,
    yac: 284,
    expectedYac: 222,
    routesRun: 446,
    firstReadSharePct: 30.8,
    adot: 14.2,
    contestedCatchRatePct: 69.8,
    dropRatePct: 3.6,
    missedTacklesForced: 11,
    avgSeparationYds: 2.45,
    epaPerTarget: 0.31,
  },
  {
    playerId: 'rec-bowers',
    name: 'Brock Bowers',
    team: 'LV',
    position: 'TE',
    targets: 128,
    receptions: 98,
    receivingYards: 1142,
    airYards: 786,
    yac: 562,
    expectedYac: 416,
    routesRun: 468,
    firstReadSharePct: 34.9,
    adot: 6.7,
    contestedCatchRatePct: 65.0,
    dropRatePct: 2.1,
    missedTacklesForced: 22,
    avgSeparationYds: 3.38,
    epaPerTarget: 0.36,
  },
  {
    playerId: 'rec-mcbride',
    name: 'Trey McBride',
    team: 'ARI',
    position: 'TE',
    targets: 122,
    receptions: 94,
    receivingYards: 1054,
    airYards: 760,
    yac: 448,
    expectedYac: 356,
    routesRun: 462,
    firstReadSharePct: 33.2,
    adot: 6.9,
    contestedCatchRatePct: 62.4,
    dropRatePct: 1.6,
    missedTacklesForced: 17,
    avgSeparationYds: 3.21,
    epaPerTarget: 0.33,
  },
  {
    playerId: 'rec-kittle',
    name: 'George Kittle',
    team: 'SF',
    position: 'TE',
    targets: 96,
    receptions: 76,
    receivingYards: 1032,
    airYards: 698,
    yac: 494,
    expectedYac: 362,
    routesRun: 382,
    firstReadSharePct: 28.4,
    adot: 7.9,
    contestedCatchRatePct: 67.5,
    dropRatePct: 2.0,
    missedTacklesForced: 18,
    avgSeparationYds: 3.09,
    epaPerTarget: 0.46,
  },
];

function buildReceivingMetrics(): ReceivingPerformanceMetric[] {
  return RAW_RECEIVING_SEEDS.map((seed) => {
    const yacPerReception = round1(seed.yac / seed.receptions);
    const yacOverExpected = computeYacOverExpected(seed.yac, seed.expectedYac);
    const yacOverExpectedPerRec = round1(yacOverExpected / seed.receptions);
    const yprr = round2(seed.receivingYards / seed.routesRun);
    const tprrPct = round1((seed.targets / seed.routesRun) * 100);
    const racr = round2(seed.receivingYards / seed.airYards);
    const compositeGrade = round1(
      clamp(
        64 +
          (yprr - 1.8) * 14.5 +
          yacOverExpectedPerRec * 4.2 +
          seed.epaPerTarget * 22 -
          seed.dropRatePct * 0.8,
        62,
        96.8
      )
    );

    return {
      playerId: seed.playerId,
      name: seed.name,
      team: seed.team,
      position: seed.position,
      targets: seed.targets,
      receptions: seed.receptions,
      receivingYards: seed.receivingYards,
      airYards: seed.airYards,
      yac: seed.yac,
      expectedYac: seed.expectedYac,
      yacPerReception,
      yacOverExpected,
      yacOverExpectedPerRec,
      routesRun: seed.routesRun,
      yprr,
      tprrPct,
      firstReadSharePct: seed.firstReadSharePct,
      adot: seed.adot,
      racr,
      contestedCatchRatePct: seed.contestedCatchRatePct,
      dropRatePct: seed.dropRatePct,
      missedTacklesForced: seed.missedTacklesForced,
      avgSeparationYds: seed.avgSeparationYds,
      epaPerTarget: seed.epaPerTarget,
      compositeGrade,
    };
  });
}

interface RawRushingSeed {
  playerId: string;
  name: string;
  team: string;
  carries: number;
  yardsBeforeContact: number;
  yardsAfterContact: number;
  expectedRushingYards: number;
  brokenTackles: number;
  elusiveRating: number;
  explosiveRunRatePct: number;
  stuffRatePct: number;
  loadedBoxRatePct: number;
  epaPerRush: number;
}

const RAW_RUSHING_SEEDS: RawRushingSeed[] = [
  {
    playerId: 'rush-barkley',
    name: 'Saquon Barkley',
    team: 'PHI',
    carries: 298,
    yardsBeforeContact: 846,
    yardsAfterContact: 868,
    expectedRushingYards: 1412,
    brokenTackles: 66,
    elusiveRating: 94.6,
    explosiveRunRatePct: 16.4,
    stuffRatePct: 11.2,
    loadedBoxRatePct: 31.8,
    epaPerRush: 0.19,
  },
  {
    playerId: 'rush-henry',
    name: 'Derrick Henry',
    team: 'BAL',
    carries: 286,
    yardsBeforeContact: 722,
    yardsAfterContact: 938,
    expectedRushingYards: 1368,
    brokenTackles: 71,
    elusiveRating: 92.8,
    explosiveRunRatePct: 15.8,
    stuffRatePct: 13.4,
    loadedBoxRatePct: 41.2,
    epaPerRush: 0.21,
  },
  {
    playerId: 'rush-gibbs',
    name: 'Jahmyr Gibbs',
    team: 'DET',
    carries: 234,
    yardsBeforeContact: 612,
    yardsAfterContact: 696,
    expectedRushingYards: 1094,
    brokenTackles: 54,
    elusiveRating: 93.4,
    explosiveRunRatePct: 17.5,
    stuffRatePct: 12.1,
    loadedBoxRatePct: 24.5,
    epaPerRush: 0.22,
  },
  {
    playerId: 'rush-bijan',
    name: 'Bijan Robinson',
    team: 'ATL',
    carries: 274,
    yardsBeforeContact: 548,
    yardsAfterContact: 836,
    expectedRushingYards: 1196,
    brokenTackles: 69,
    elusiveRating: 95.8,
    explosiveRunRatePct: 14.9,
    stuffRatePct: 14.6,
    loadedBoxRatePct: 28.9,
    epaPerRush: 0.14,
  },
  {
    playerId: 'rush-walker',
    name: 'Kenneth Walker III',
    team: 'SEA',
    carries: 228,
    yardsBeforeContact: 422,
    yardsAfterContact: 724,
    expectedRushingYards: 988,
    brokenTackles: 61,
    elusiveRating: 94.1,
    explosiveRunRatePct: 14.2,
    stuffRatePct: 16.8,
    loadedBoxRatePct: 26.4,
    epaPerRush: 0.09,
  },
  {
    playerId: 'rush-taylor',
    name: 'Jonathan Taylor',
    team: 'IND',
    carries: 262,
    yardsBeforeContact: 586,
    yardsAfterContact: 718,
    expectedRushingYards: 1172,
    brokenTackles: 52,
    elusiveRating: 86.2,
    explosiveRunRatePct: 13.8,
    stuffRatePct: 15.1,
    loadedBoxRatePct: 34.0,
    epaPerRush: 0.11,
  },
  {
    playerId: 'rush-jacobs',
    name: 'Josh Jacobs',
    team: 'GB',
    carries: 268,
    yardsBeforeContact: 528,
    yardsAfterContact: 744,
    expectedRushingYards: 1148,
    brokenTackles: 59,
    elusiveRating: 88.4,
    explosiveRunRatePct: 12.4,
    stuffRatePct: 14.9,
    loadedBoxRatePct: 29.7,
    epaPerRush: 0.12,
  },
  {
    playerId: 'rush-irving',
    name: 'Bucky Irving',
    team: 'TB',
    carries: 212,
    yardsBeforeContact: 438,
    yardsAfterContact: 682,
    expectedRushingYards: 936,
    brokenTackles: 58,
    elusiveRating: 96.4,
    explosiveRunRatePct: 15.1,
    stuffRatePct: 13.7,
    loadedBoxRatePct: 23.2,
    epaPerRush: 0.16,
  },
  {
    playerId: 'rush-achane',
    name: "De'Von Achane",
    team: 'MIA',
    carries: 204,
    yardsBeforeContact: 452,
    yardsAfterContact: 564,
    expectedRushingYards: 884,
    brokenTackles: 44,
    elusiveRating: 89.2,
    explosiveRunRatePct: 16.8,
    stuffRatePct: 16.2,
    loadedBoxRatePct: 19.6,
    epaPerRush: 0.13,
  },
  {
    playerId: 'rush-hall',
    name: 'Breece Hall',
    team: 'NYJ',
    carries: 218,
    yardsBeforeContact: 344,
    yardsAfterContact: 618,
    expectedRushingYards: 892,
    brokenTackles: 49,
    elusiveRating: 85.1,
    explosiveRunRatePct: 11.9,
    stuffRatePct: 19.4,
    loadedBoxRatePct: 33.5,
    epaPerRush: 0.04,
  },
];

function buildRushingMetrics(): RushingPerformanceMetric[] {
  return RAW_RUSHING_SEEDS.map((seed) => {
    const split = computeRushingCreationSplit(seed.yardsBeforeContact, seed.yardsAfterContact);
    const rushingYards = split.totalYards;
    const ybcPerAtt = round2(seed.yardsBeforeContact / seed.carries);
    const yacoPerAtt = round2(seed.yardsAfterContact / seed.carries);
    const ryoe = round1(rushingYards - seed.expectedRushingYards);
    const ryoePerAtt = round2(ryoe / seed.carries);
    const missedTacklesForcedPerAtt = round2(seed.brokenTackles / seed.carries);
    const compositeGrade = round1(
      clamp(
        62 +
          ryoePerAtt * 22 +
          (yacoPerAtt - 2.4) * 12 +
          missedTacklesForcedPerAtt * 34 +
          seed.epaPerRush * 26,
        60,
        96.5
      )
    );

    return {
      playerId: seed.playerId,
      name: seed.name,
      team: seed.team,
      carries: seed.carries,
      rushingYards,
      yardsBeforeContact: seed.yardsBeforeContact,
      yardsAfterContact: seed.yardsAfterContact,
      ybcPerAtt,
      yacoPerAtt,
      expectedRushingYards: seed.expectedRushingYards,
      ryoe,
      ryoePerAtt,
      brokenTackles: seed.brokenTackles,
      missedTacklesForcedPerAtt,
      elusiveRating: seed.elusiveRating,
      explosiveRunRatePct: seed.explosiveRunRatePct,
      stuffRatePct: seed.stuffRatePct,
      loadedBoxRatePct: seed.loadedBoxRatePct,
      epaPerRush: seed.epaPerRush,
      olCreationSharePct: split.olCreationSharePct,
      rbCreationSharePct: split.rbCreationSharePct,
      compositeGrade,
    };
  });
}

interface RawOlineSeed {
  team: string;
  unitLabel: string;
  avgYardsBeforeContact: number;
  adjustedLineYards: number;
  runBlockWinRatePct: number;
  passBlockWinRatePct: number;
  pressureRateAllowedPct: number;
  quickPressureAllowedPct: number;
  sackRateAllowedPct: number;
  avgTimeToPressureSec: number;
  stuffedRunRatePct: number;
  secondLevelYardsPerAtt: number;
  openFieldYardsPerAtt: number;
  zoneSchemeYbc: number;
  gapSchemeYbc: number;
  weakestLinkPosition: string;
  strengthCallout: string;
}

const RAW_OLINE_SEEDS: RawOlineSeed[] = [
  {
    team: 'PHI',
    unitLabel: 'Mailata - Dickerson - Jurgens - Becton - Johnson',
    avgYardsBeforeContact: 2.84,
    adjustedLineYards: 5.14,
    runBlockWinRatePct: 74.8,
    passBlockWinRatePct: 68.4,
    pressureRateAllowedPct: 19.2,
    quickPressureAllowedPct: 14.8,
    sackRateAllowedPct: 4.1,
    avgTimeToPressureSec: 2.94,
    stuffedRunRatePct: 11.2,
    secondLevelYardsPerAtt: 1.54,
    openFieldYardsPerAtt: 1.18,
    zoneSchemeYbc: 2.71,
    gapSchemeYbc: 3.02,
    weakestLinkPosition: 'RG Depth on Stunts',
    strengthCallout: 'NFL #1 YBC/Att (2.84) and #1 Adjusted Line Yards (5.14) driven by dominant double-team displacement on gap/duo concepts.',
  },
  {
    team: 'DET',
    unitLabel: 'Decker - Glasgow - Ragnow - Zeitler - Sewell',
    avgYardsBeforeContact: 2.62,
    adjustedLineYards: 4.92,
    runBlockWinRatePct: 73.6,
    passBlockWinRatePct: 66.9,
    pressureRateAllowedPct: 20.6,
    quickPressureAllowedPct: 15.9,
    sackRateAllowedPct: 4.4,
    avgTimeToPressureSec: 2.88,
    stuffedRunRatePct: 12.1,
    secondLevelYardsPerAtt: 1.48,
    openFieldYardsPerAtt: 1.09,
    zoneSchemeYbc: 2.48,
    gapSchemeYbc: 2.81,
    weakestLinkPosition: 'LG Pass Set vs Speed-to-Power',
    strengthCallout: 'Penei Sewell leads all tackles in reach-block displacement, opening 2.81 YBC on gap schemes.',
  },
  {
    team: 'BAL',
    unitLabel: 'Stanley - Voorhees - Linderbaum - Faalele - Rosengarten',
    avgYardsBeforeContact: 2.52,
    adjustedLineYards: 4.86,
    runBlockWinRatePct: 72.4,
    passBlockWinRatePct: 63.8,
    pressureRateAllowedPct: 22.1,
    quickPressureAllowedPct: 17.4,
    sackRateAllowedPct: 4.9,
    avgTimeToPressureSec: 2.81,
    stuffedRunRatePct: 13.4,
    secondLevelYardsPerAtt: 1.44,
    openFieldYardsPerAtt: 1.06,
    zoneSchemeYbc: 2.38,
    gapSchemeYbc: 2.69,
    weakestLinkPosition: 'Right Interior Anchor',
    strengthCallout: 'Tyler Linderbaum creates elite center pull speed; zone-read constraint boosts edge YBC cleanly past 2.5 yds/att.',
  },
  {
    team: 'BUF',
    unitLabel: 'Dawkins - Edwards - McGovern - Torrence - Brown',
    avgYardsBeforeContact: 2.41,
    adjustedLineYards: 4.74,
    runBlockWinRatePct: 70.9,
    passBlockWinRatePct: 69.2,
    pressureRateAllowedPct: 17.8,
    quickPressureAllowedPct: 13.6,
    sackRateAllowedPct: 3.4,
    avgTimeToPressureSec: 3.01,
    stuffedRunRatePct: 13.9,
    secondLevelYardsPerAtt: 1.38,
    openFieldYardsPerAtt: 0.94,
    zoneSchemeYbc: 2.44,
    gapSchemeYbc: 2.37,
    weakestLinkPosition: 'Zero-Blitz Free Runner Pickup',
    strengthCallout: 'Lowest pressure rate (17.8%) and sack rate (3.4%) in AFC, giving Josh Allen over 3.0s clean pocket time.',
  },
  {
    team: 'KC',
    unitLabel: 'Morris - Thuney - Humphrey - Smith - Taylor',
    avgYardsBeforeContact: 2.24,
    adjustedLineYards: 4.52,
    runBlockWinRatePct: 71.2,
    passBlockWinRatePct: 67.5,
    pressureRateAllowedPct: 20.1,
    quickPressureAllowedPct: 15.2,
    sackRateAllowedPct: 4.2,
    avgTimeToPressureSec: 2.86,
    stuffedRunRatePct: 14.2,
    secondLevelYardsPerAtt: 1.29,
    openFieldYardsPerAtt: 0.88,
    zoneSchemeYbc: 2.18,
    gapSchemeYbc: 2.34,
    weakestLinkPosition: 'LT Speed Edge Protection',
    strengthCallout: 'Creed Humphrey & Trey Smith form the premier interior duo in pass pro (67.5% PBWR) and duo run displacement.',
  },
  {
    team: 'GB',
    unitLabel: 'Walker - Jenkins - Myers - Rhyan - Tom',
    avgYardsBeforeContact: 2.18,
    adjustedLineYards: 4.46,
    runBlockWinRatePct: 68.5,
    passBlockWinRatePct: 66.2,
    pressureRateAllowedPct: 21.4,
    quickPressureAllowedPct: 16.5,
    sackRateAllowedPct: 4.5,
    avgTimeToPressureSec: 2.82,
    stuffedRunRatePct: 14.9,
    secondLevelYardsPerAtt: 1.31,
    openFieldYardsPerAtt: 0.92,
    zoneSchemeYbc: 2.26,
    gapSchemeYbc: 2.04,
    weakestLinkPosition: 'Center Blitz Sorting',
    strengthCallout: 'Zach Tom anchors outside-zone lanes, generating 2.26 YBC on wide zone concepts for Josh Jacobs.',
  },
  {
    team: 'ATL',
    unitLabel: 'Matthews - Bergeron - Dalman - Lindstrom - McGary',
    avgYardsBeforeContact: 2.11,
    adjustedLineYards: 4.41,
    runBlockWinRatePct: 69.8,
    passBlockWinRatePct: 62.1,
    pressureRateAllowedPct: 24.3,
    quickPressureAllowedPct: 19.1,
    sackRateAllowedPct: 5.4,
    avgTimeToPressureSec: 2.69,
    stuffedRunRatePct: 14.6,
    secondLevelYardsPerAtt: 1.27,
    openFieldYardsPerAtt: 0.98,
    zoneSchemeYbc: 2.24,
    gapSchemeYbc: 1.91,
    weakestLinkPosition: 'RT True Pass Sets',
    strengthCallout: 'Chris Lindstrom drives league-top wide-zone vertical push on outside stretch concepts.',
  },
  {
    team: 'MIN',
    unitLabel: 'Darrisaw - Brandel - Bradbury - Ingram - O\'Neill',
    avgYardsBeforeContact: 2.04,
    adjustedLineYards: 4.28,
    runBlockWinRatePct: 65.4,
    passBlockWinRatePct: 64.9,
    pressureRateAllowedPct: 23.8,
    quickPressureAllowedPct: 18.4,
    sackRateAllowedPct: 5.8,
    avgTimeToPressureSec: 2.74,
    stuffedRunRatePct: 16.1,
    secondLevelYardsPerAtt: 1.22,
    openFieldYardsPerAtt: 0.85,
    zoneSchemeYbc: 2.12,
    gapSchemeYbc: 1.92,
    weakestLinkPosition: 'RG Bull-Rush Anchor',
    strengthCallout: 'Bookend tackles maintain deep edge pocket integrity on vertical play-action dropbacks.',
  },
  {
    team: 'SEA',
    unitLabel: 'Cross - Tomlinson - Williams - Haynes - Lucas',
    avgYardsBeforeContact: 1.85,
    adjustedLineYards: 4.14,
    runBlockWinRatePct: 63.2,
    passBlockWinRatePct: 60.4,
    pressureRateAllowedPct: 26.8,
    quickPressureAllowedPct: 21.2,
    sackRateAllowedPct: 6.2,
    avgTimeToPressureSec: 2.58,
    stuffedRunRatePct: 16.8,
    secondLevelYardsPerAtt: 1.19,
    openFieldYardsPerAtt: 0.89,
    zoneSchemeYbc: 1.94,
    gapSchemeYbc: 1.72,
    weakestLinkPosition: 'Interior Guard Stunt Exchange',
    strengthCallout: 'Tackle pair thrives in quick-game protection, though interior pressure forces Kenneth Walker to create behind LOS.',
  },
  {
    team: 'DAL',
    unitLabel: 'Guyton - Smith - Beebe - Martin - Steele',
    avgYardsBeforeContact: 1.78,
    adjustedLineYards: 3.98,
    runBlockWinRatePct: 62.6,
    passBlockWinRatePct: 61.8,
    pressureRateAllowedPct: 26.4,
    quickPressureAllowedPct: 20.8,
    sackRateAllowedPct: 6.1,
    avgTimeToPressureSec: 2.61,
    stuffedRunRatePct: 17.5,
    secondLevelYardsPerAtt: 1.12,
    openFieldYardsPerAtt: 0.78,
    zoneSchemeYbc: 1.84,
    gapSchemeYbc: 1.69,
    weakestLinkPosition: 'RT Edge Speed',
    strengthCallout: 'Tyler Smith carries interior power, while perimeter tackle edges concede above-average quick pressure (<2.5s).',
  },
  {
    team: 'CIN',
    unitLabel: 'Brown Jr. - Volson - Karras - Cappa - Mims',
    avgYardsBeforeContact: 1.69,
    adjustedLineYards: 3.92,
    runBlockWinRatePct: 60.8,
    passBlockWinRatePct: 58.6,
    pressureRateAllowedPct: 28.9,
    quickPressureAllowedPct: 23.4,
    sackRateAllowedPct: 6.6,
    avgTimeToPressureSec: 2.49,
    stuffedRunRatePct: 18.2,
    secondLevelYardsPerAtt: 1.08,
    openFieldYardsPerAtt: 0.74,
    zoneSchemeYbc: 1.74,
    gapSchemeYbc: 1.62,
    weakestLinkPosition: 'Interior Pass Pro vs 3-Tech',
    strengthCallout: 'Shotgun spacing compensates for 28.9% pressure rate, funneling rapid timing routes to Chase & Higgins.',
  },
  {
    team: 'NYJ',
    unitLabel: 'Fashanu - Simpson - Tippmann - Vera-Tucker - Moses',
    avgYardsBeforeContact: 1.58,
    adjustedLineYards: 3.74,
    runBlockWinRatePct: 58.9,
    passBlockWinRatePct: 57.4,
    pressureRateAllowedPct: 30.2,
    quickPressureAllowedPct: 24.9,
    sackRateAllowedPct: 7.1,
    avgTimeToPressureSec: 2.44,
    stuffedRunRatePct: 19.4,
    secondLevelYardsPerAtt: 1.04,
    openFieldYardsPerAtt: 0.71,
    zoneSchemeYbc: 1.62,
    gapSchemeYbc: 1.52,
    weakestLinkPosition: 'Right-Side Combo Timing',
    strengthCallout: 'Ranked bottom-third in run push (1.58 YBC), forcing Breece Hall into heavy backfield evasion.',
  },
];

function buildOffensiveLineMetrics(): OffensiveLineMetric[] {
  return RAW_OLINE_SEEDS.map((seed) => {
    const passProGrade = round1(
      clamp(
        60 + (seed.passBlockWinRatePct - 56) * 1.6 + (26 - seed.pressureRateAllowedPct) * 1.1,
        55,
        97.5
      )
    );
    const runBlockGrade = round1(
      clamp(
        60 +
          (seed.runBlockWinRatePct - 58) * 1.25 +
          (seed.avgYardsBeforeContact - 1.5) * 14 +
          (19 - seed.stuffedRunRatePct) * 1.1,
        54,
        98.2
      )
    );
    const overallOlGrade = computeCompositeOlGrade(seed);

    return {
      ...seed,
      passProGrade,
      runBlockGrade,
      overallOlGrade,
    };
  });
}

interface RawQbGroupSeed {
  targets: number;
  completions: number;
  expectedCompletionPct: number;
  onTargetPct: number;
  catchableRatePct: number;
  adot: number;
  yardsPerAttempt: number;
  epaPerTarget: number;
}

interface RawQbSeed {
  playerId: string;
  name: string;
  team: string;
  badThrowPct: number;
  tightWindowThrowPct: number;
  tightWindowCompPct: number;
  timeToThrowSec: number;
  epaPerDropback: number;
  cleanPocketCompPct: number;
  underPressureCompPct: number;
  playActionCompPct: number;
  shortCompPct: number;
  intermediateCompPct: number;
  deepBallCompPct: number;
  groups: Record<TargetGroupKey, RawQbGroupSeed>;
}

const RAW_QB_SEEDS: RawQbSeed[] = [
  {
    playerId: 'qb-burrow',
    name: 'Joe Burrow',
    team: 'CIN',
    badThrowPct: 11.4,
    tightWindowThrowPct: 17.8,
    tightWindowCompPct: 54.2,
    timeToThrowSec: 2.61,
    epaPerDropback: 0.28,
    cleanPocketCompPct: 74.6,
    underPressureCompPct: 56.8,
    playActionCompPct: 73.9,
    shortCompPct: 81.4,
    intermediateCompPct: 68.5,
    deepBallCompPct: 46.8,
    groups: {
      WR: { targets: 368, completions: 254, expectedCompletionPct: 63.4, onTargetPct: 79.4, catchableRatePct: 86.2, adot: 9.8, yardsPerAttempt: 8.1, epaPerTarget: 0.34 },
      TE: { targets: 98, completions: 72, expectedCompletionPct: 69.2, onTargetPct: 82.8, catchableRatePct: 88.6, adot: 6.4, yardsPerAttempt: 7.4, epaPerTarget: 0.29 },
      RB: { targets: 84, completions: 69, expectedCompletionPct: 78.6, onTargetPct: 86.5, catchableRatePct: 91.4, adot: 1.8, yardsPerAttempt: 6.2, epaPerTarget: 0.16 },
    },
  },
  {
    playerId: 'qb-allen',
    name: 'Josh Allen',
    team: 'BUF',
    badThrowPct: 13.8,
    tightWindowThrowPct: 18.6,
    tightWindowCompPct: 52.4,
    timeToThrowSec: 2.89,
    epaPerDropback: 0.31,
    cleanPocketCompPct: 72.1,
    underPressureCompPct: 53.9,
    playActionCompPct: 71.2,
    shortCompPct: 79.8,
    intermediateCompPct: 65.2,
    deepBallCompPct: 44.5,
    groups: {
      WR: { targets: 282, completions: 179, expectedCompletionPct: 60.8, onTargetPct: 76.2, catchableRatePct: 82.8, adot: 10.9, yardsPerAttempt: 8.4, epaPerTarget: 0.31 },
      TE: { targets: 112, completions: 82, expectedCompletionPct: 68.9, onTargetPct: 80.5, catchableRatePct: 87.2, adot: 6.9, yardsPerAttempt: 7.9, epaPerTarget: 0.33 },
      RB: { targets: 86, completions: 69, expectedCompletionPct: 77.2, onTargetPct: 84.1, catchableRatePct: 89.6, adot: 2.1, yardsPerAttempt: 6.8, epaPerTarget: 0.21 },
    },
  },
  {
    playerId: 'qb-goff',
    name: 'Jared Goff',
    team: 'DET',
    badThrowPct: 10.6,
    tightWindowThrowPct: 14.2,
    tightWindowCompPct: 55.8,
    timeToThrowSec: 2.58,
    epaPerDropback: 0.27,
    cleanPocketCompPct: 76.8,
    underPressureCompPct: 51.4,
    playActionCompPct: 76.4,
    shortCompPct: 83.2,
    intermediateCompPct: 70.1,
    deepBallCompPct: 43.2,
    groups: {
      WR: { targets: 274, completions: 194, expectedCompletionPct: 65.4, onTargetPct: 81.2, catchableRatePct: 88.1, adot: 8.7, yardsPerAttempt: 8.5, epaPerTarget: 0.36 },
      TE: { targets: 104, completions: 80, expectedCompletionPct: 71.8, onTargetPct: 83.9, catchableRatePct: 90.2, adot: 6.2, yardsPerAttempt: 7.8, epaPerTarget: 0.31 },
      RB: { targets: 92, completions: 78, expectedCompletionPct: 80.4, onTargetPct: 87.2, catchableRatePct: 92.5, adot: 1.4, yardsPerAttempt: 6.9, epaPerTarget: 0.22 },
    },
  },
  {
    playerId: 'qb-jackson',
    name: 'Lamar Jackson',
    team: 'BAL',
    badThrowPct: 12.9,
    tightWindowThrowPct: 16.4,
    tightWindowCompPct: 53.6,
    timeToThrowSec: 2.94,
    epaPerDropback: 0.33,
    cleanPocketCompPct: 73.2,
    underPressureCompPct: 54.6,
    playActionCompPct: 72.8,
    shortCompPct: 79.4,
    intermediateCompPct: 67.8,
    deepBallCompPct: 47.2,
    groups: {
      WR: { targets: 248, completions: 162, expectedCompletionPct: 61.5, onTargetPct: 77.4, catchableRatePct: 84.1, adot: 11.2, yardsPerAttempt: 8.9, epaPerTarget: 0.37 },
      TE: { targets: 126, completions: 94, expectedCompletionPct: 69.8, onTargetPct: 83.1, catchableRatePct: 89.4, adot: 7.6, yardsPerAttempt: 8.6, epaPerTarget: 0.41 },
      RB: { targets: 72, completions: 56, expectedCompletionPct: 76.1, onTargetPct: 82.5, catchableRatePct: 88.2, adot: 1.9, yardsPerAttempt: 6.4, epaPerTarget: 0.18 },
    },
  },
  {
    playerId: 'qb-mahomes',
    name: 'Patrick Mahomes',
    team: 'KC',
    badThrowPct: 12.1,
    tightWindowThrowPct: 15.9,
    tightWindowCompPct: 51.8,
    timeToThrowSec: 2.74,
    epaPerDropback: 0.24,
    cleanPocketCompPct: 73.9,
    underPressureCompPct: 57.2,
    playActionCompPct: 73.1,
    shortCompPct: 81.8,
    intermediateCompPct: 64.9,
    deepBallCompPct: 40.4,
    groups: {
      WR: { targets: 286, completions: 190, expectedCompletionPct: 64.2, onTargetPct: 78.6, catchableRatePct: 85.4, adot: 8.4, yardsPerAttempt: 7.4, epaPerTarget: 0.26 },
      TE: { targets: 138, completions: 102, expectedCompletionPct: 70.6, onTargetPct: 82.4, catchableRatePct: 88.9, adot: 6.5, yardsPerAttempt: 7.7, epaPerTarget: 0.30 },
      RB: { targets: 94, completions: 77, expectedCompletionPct: 79.2, onTargetPct: 85.9, catchableRatePct: 91.2, adot: 1.2, yardsPerAttempt: 5.9, epaPerTarget: 0.14 },
    },
  },
  {
    playerId: 'qb-darnold',
    name: 'Sam Darnold',
    team: 'SEA',
    badThrowPct: 14.2,
    tightWindowThrowPct: 17.5,
    tightWindowCompPct: 49.4,
    timeToThrowSec: 2.68,
    epaPerDropback: 0.21,
    cleanPocketCompPct: 72.4,
    underPressureCompPct: 50.8,
    playActionCompPct: 70.5,
    shortCompPct: 78.6,
    intermediateCompPct: 64.2,
    deepBallCompPct: 43.8,
    groups: {
      WR: { targets: 292, completions: 194, expectedCompletionPct: 62.6, onTargetPct: 76.9, catchableRatePct: 83.8, adot: 10.1, yardsPerAttempt: 8.2, epaPerTarget: 0.28 },
      TE: { targets: 94, completions: 69, expectedCompletionPct: 68.5, onTargetPct: 80.1, catchableRatePct: 86.7, adot: 6.6, yardsPerAttempt: 7.3, epaPerTarget: 0.24 },
      RB: { targets: 78, completions: 60, expectedCompletionPct: 75.8, onTargetPct: 81.2, catchableRatePct: 87.4, adot: 1.6, yardsPerAttempt: 5.8, epaPerTarget: 0.11 },
    },
  },
  {
    playerId: 'qb-hurts',
    name: 'Jalen Hurts',
    team: 'PHI',
    badThrowPct: 13.4,
    tightWindowThrowPct: 18.2,
    tightWindowCompPct: 53.1,
    timeToThrowSec: 2.98,
    epaPerDropback: 0.25,
    cleanPocketCompPct: 72.8,
    underPressureCompPct: 52.4,
    playActionCompPct: 71.9,
    shortCompPct: 78.2,
    intermediateCompPct: 65.4,
    deepBallCompPct: 46.1,
    groups: {
      WR: { targets: 264, completions: 178, expectedCompletionPct: 62.1, onTargetPct: 77.8, catchableRatePct: 84.5, adot: 10.7, yardsPerAttempt: 8.6, epaPerTarget: 0.35 },
      TE: { targets: 92, completions: 68, expectedCompletionPct: 69.1, onTargetPct: 81.6, catchableRatePct: 87.9, adot: 7.1, yardsPerAttempt: 7.9, epaPerTarget: 0.31 },
      RB: { targets: 58, completions: 42, expectedCompletionPct: 74.2, onTargetPct: 79.4, catchableRatePct: 85.1, adot: 1.5, yardsPerAttempt: 5.5, epaPerTarget: 0.09 },
    },
  },
  {
    playerId: 'qb-daniels',
    name: 'Jayden Daniels',
    team: 'WAS',
    badThrowPct: 11.9,
    tightWindowThrowPct: 14.8,
    tightWindowCompPct: 52.9,
    timeToThrowSec: 2.71,
    epaPerDropback: 0.26,
    cleanPocketCompPct: 74.1,
    underPressureCompPct: 54.2,
    playActionCompPct: 72.4,
    shortCompPct: 80.5,
    intermediateCompPct: 66.9,
    deepBallCompPct: 44.2,
    groups: {
      WR: { targets: 256, completions: 174, expectedCompletionPct: 63.1, onTargetPct: 78.9, catchableRatePct: 85.8, adot: 9.4, yardsPerAttempt: 8.0, epaPerTarget: 0.30 },
      TE: { targets: 96, completions: 72, expectedCompletionPct: 70.2, onTargetPct: 82.2, catchableRatePct: 88.4, adot: 5.9, yardsPerAttempt: 7.2, epaPerTarget: 0.25 },
      RB: { targets: 88, completions: 71, expectedCompletionPct: 77.4, onTargetPct: 84.8, catchableRatePct: 90.1, adot: 1.7, yardsPerAttempt: 6.1, epaPerTarget: 0.15 },
    },
  },
  {
    playerId: 'qb-prescott',
    name: 'Dak Prescott',
    team: 'DAL',
    badThrowPct: 13.6,
    tightWindowThrowPct: 17.9,
    tightWindowCompPct: 50.6,
    timeToThrowSec: 2.66,
    epaPerDropback: 0.19,
    cleanPocketCompPct: 72.9,
    underPressureCompPct: 49.6,
    playActionCompPct: 69.8,
    shortCompPct: 79.1,
    intermediateCompPct: 63.8,
    deepBallCompPct: 41.6,
    groups: {
      WR: { targets: 326, completions: 212, expectedCompletionPct: 61.9, onTargetPct: 77.1, catchableRatePct: 84.2, adot: 10.4, yardsPerAttempt: 7.9, epaPerTarget: 0.27 },
      TE: { targets: 108, completions: 76, expectedCompletionPct: 68.4, onTargetPct: 79.5, catchableRatePct: 86.1, adot: 6.1, yardsPerAttempt: 6.9, epaPerTarget: 0.19 },
      RB: { targets: 76, completions: 59, expectedCompletionPct: 76.2, onTargetPct: 82.8, catchableRatePct: 88.5, adot: 1.4, yardsPerAttempt: 5.4, epaPerTarget: 0.08 },
    },
  },
  {
    playerId: 'qb-mayfield',
    name: 'Baker Mayfield',
    team: 'TB',
    badThrowPct: 12.8,
    tightWindowThrowPct: 15.6,
    tightWindowCompPct: 51.4,
    timeToThrowSec: 2.63,
    epaPerDropback: 0.22,
    cleanPocketCompPct: 73.6,
    underPressureCompPct: 52.1,
    playActionCompPct: 71.6,
    shortCompPct: 80.2,
    intermediateCompPct: 65.8,
    deepBallCompPct: 42.1,
    groups: {
      WR: { targets: 288, completions: 194, expectedCompletionPct: 63.2, onTargetPct: 78.2, catchableRatePct: 85.1, adot: 9.2, yardsPerAttempt: 7.9, epaPerTarget: 0.28 },
      TE: { targets: 102, completions: 73, expectedCompletionPct: 68.7, onTargetPct: 80.4, catchableRatePct: 87.0, adot: 6.3, yardsPerAttempt: 7.1, epaPerTarget: 0.22 },
      RB: { targets: 98, completions: 82, expectedCompletionPct: 79.1, onTargetPct: 86.4, catchableRatePct: 91.5, adot: 1.3, yardsPerAttempt: 6.5, epaPerTarget: 0.19 },
    },
  },
];

function buildQbAccuracyMetrics(): QbAccuracyMetric[] {
  return RAW_QB_SEEDS.map((seed) => {
    const wr = seed.groups.WR;
    const te = seed.groups.TE;
    const rb = seed.groups.RB;

    const attempts = wr.targets + te.targets + rb.targets;
    const completions = wr.completions + te.completions + rb.completions;
    const completionPct = round1((completions / attempts) * 100);
    const expectedCompletionPct = round1(
      (wr.targets * wr.expectedCompletionPct +
        te.targets * te.expectedCompletionPct +
        rb.targets * rb.expectedCompletionPct) /
        attempts
    );
    const cpoe = computeCpoe(completionPct, expectedCompletionPct);
    const onTargetPct = round1(
      (wr.targets * wr.onTargetPct + te.targets * te.onTargetPct + rb.targets * rb.onTargetPct) / attempts
    );
    const catchableTargetRatePct = round1(
      (wr.targets * wr.catchableRatePct + te.targets * te.catchableRatePct + rb.targets * rb.catchableRatePct) /
        attempts
    );
    const adot = round1(
      (wr.targets * wr.adot + te.targets * te.adot + rb.targets * rb.adot) / attempts
    );

    const buildSplit = (g: RawQbGroupSeed): QbTargetGroupSplit => {
      const groupCompPct = round1((g.completions / g.targets) * 100);
      const groupCpoe = computeCpoe(groupCompPct, g.expectedCompletionPct);
      const deltas = computeRelativeTargetAccuracy(groupCompPct, completionPct, groupCpoe, cpoe);
      return {
        targets: g.targets,
        completions: g.completions,
        completionPct: groupCompPct,
        expectedCompletionPct: g.expectedCompletionPct,
        cpoe: groupCpoe,
        onTargetPct: g.onTargetPct,
        catchableRatePct: g.catchableRatePct,
        adot: g.adot,
        yardsPerAttempt: g.yardsPerAttempt,
        epaPerTarget: g.epaPerTarget,
        targetSharePct: round1((g.targets / attempts) * 100),
        accuracyDeltaVsOverall: deltas.accuracyDeltaVsOverall,
        cpoeDeltaVsOverall: deltas.cpoeDeltaVsOverall,
      };
    };

    return {
      playerId: seed.playerId,
      name: seed.name,
      team: seed.team,
      attempts,
      completions,
      completionPct,
      expectedCompletionPct,
      cpoe,
      onTargetPct,
      catchableTargetRatePct,
      badThrowPct: seed.badThrowPct,
      tightWindowThrowPct: seed.tightWindowThrowPct,
      tightWindowCompPct: seed.tightWindowCompPct,
      adot,
      timeToThrowSec: seed.timeToThrowSec,
      epaPerDropback: seed.epaPerDropback,
      cleanPocketCompPct: seed.cleanPocketCompPct,
      underPressureCompPct: seed.underPressureCompPct,
      pressureAccuracyDropPct: round1(seed.cleanPocketCompPct - seed.underPressureCompPct),
      playActionCompPct: seed.playActionCompPct,
      shortCompPct: seed.shortCompPct,
      intermediateCompPct: seed.intermediateCompPct,
      deepBallCompPct: seed.deepBallCompPct,
      byTargetGroup: {
        WR: buildSplit(wr),
        TE: buildSplit(te),
        RB: buildSplit(rb),
      },
    };
  });
}

function meanOf<T>(items: T[], selector: (item: T) => number, decimals = 1): number {
  if (items.length === 0) return 0;
  const avg = items.reduce((sum, item) => sum + selector(item), 0) / items.length;
  const factor = Math.pow(10, decimals);
  return Math.round(avg * factor) / factor;
}

export function getFootballAnalyticsPayload(filters?: {
  tab?: string;
  team?: string;
  search?: string;
}): FootballAnalyticsPayload {
  const allReceiving = buildReceivingMetrics();
  const allRushing = buildRushingMetrics();
  const allOline = buildOffensiveLineMetrics();
  const allQb = buildQbAccuracyMetrics();

  const teamFilter = filters?.team?.trim().toUpperCase();
  const searchFilter = filters?.search?.trim().toLowerCase();

  const matchesTeam = (team: string) => !teamFilter || teamFilter === 'ALL' || team.toUpperCase() === teamFilter;
  const matchesSearch = (label: string, team: string) =>
    !searchFilter || label.toLowerCase().includes(searchFilter) || team.toLowerCase().includes(searchFilter);

  const receiving = allReceiving.filter((r) => matchesTeam(r.team) && matchesSearch(r.name, r.team));
  const rushing = allRushing.filter((r) => matchesTeam(r.team) && matchesSearch(r.name, r.team));
  const oline = allOline.filter((o) => matchesTeam(o.team) && matchesSearch(o.unitLabel, o.team));
  const qb = allQb.filter((q) => matchesTeam(q.team) && matchesSearch(q.name, q.team));

  const topYacOverExpected =
    [...allReceiving].sort((a, b) => b.yacOverExpected - a.yacOverExpected)[0] ?? null;
  const topYacoPerAtt = [...allRushing].sort((a, b) => b.yacoPerAtt - a.yacoPerAtt)[0] ?? null;
  const topOlYardsBeforeContact =
    [...allOline].sort((a, b) => b.avgYardsBeforeContact - a.avgYardsBeforeContact)[0] ?? null;
  const topQbCpoe = [...allQb].sort((a, b) => b.cpoe - a.cpoe)[0] ?? null;

  return {
    receiving,
    rushing,
    oline,
    qb,
    leagueBenchmarks: {
      avgYacPerRec: meanOf(allReceiving, (r) => r.yacPerReception, 1),
      avgYprr: meanOf(allReceiving, (r) => r.yprr, 2),
      avgYbcPerAtt: meanOf(allRushing, (r) => r.ybcPerAtt, 2),
      avgYacoPerAtt: meanOf(allRushing, (r) => r.yacoPerAtt, 2),
      avgPassBlockWinRatePct: meanOf(allOline, (o) => o.passBlockWinRatePct, 1),
      avgRunBlockWinRatePct: meanOf(allOline, (o) => o.runBlockWinRatePct, 1),
      avgQbCompPct: meanOf(allQb, (q) => q.completionPct, 1),
      avgQbCpoe: meanOf(allQb, (q) => q.cpoe, 1),
      avgWrCompPct: meanOf(allQb, (q) => q.byTargetGroup.WR.completionPct, 1),
      avgTeCompPct: meanOf(allQb, (q) => q.byTargetGroup.TE.completionPct, 1),
      avgRbCompPct: meanOf(allQb, (q) => q.byTargetGroup.RB.completionPct, 1),
    },
    leaders: {
      topYacOverExpected,
      topYacoPerAtt,
      topOlYardsBeforeContact,
      topQbCpoe,
    },
    generatedAt: new Date().toISOString(),
  };
}
