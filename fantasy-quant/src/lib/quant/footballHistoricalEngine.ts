import type {
  FootballAnalyticsPayload,
  OffensiveLineMetric,
  QbAccuracyMetric,
  ReceivingPerformanceMetric,
  RushingPerformanceMetric,
} from './footballAnalyticsEngine';

export type HistoricalCategory = 'receiving' | 'rushing' | 'oline' | 'qb';

export interface SeasonalPoint {
  season: number;
  primary: number;
  secondary: number;
  tertiary: number;
  epa: number;
  grade: number;
  metrics: Record<string, number>;
}

export interface WeeklyPoint {
  week: number;
  opponent: string;
  isHome: boolean;
  metrics: Record<string, number>;
  rolling4w: Record<string, number>;
}

export interface EntityHistoricalProfile {
  entityId: string;
  name: string;
  team: string;
  category: HistoricalCategory;
  trendLabel: 'BREAKOUT' | 'ASCENDING' | 'STABLE' | 'REGRESSION_RISK';
  slopePrimary: number;
  volatilityPrimary: number;
  yoyDeltaPrimary: number;
  deepSplits: Record<string, number | string>;
  radarPercentiles: Array<{ axis: string; value: number; leagueAvg: number }>;
  seasons: SeasonalPoint[];
  weekly: WeeklyPoint[];
}

export interface RecommendedHistoricalSignal {
  id: string;
  metricKey: string;
  label: string;
  category: HistoricalCategory;
  horizon: '4-Week Rolling' | 'Multi-Season YoY' | 'Both';
  yoyStabilityR2: number;
  signalType: 'Leading Indicator' | 'Skill Persistence' | 'Regression Trigger' | 'Structural Trench';
  whyTrackHistorically: string;
  actionThreshold: string;
  dictionaryKey: string;
}

export interface HistoricalAnalyticsBundle {
  profilesById: Record<string, EntityHistoricalProfile>;
  recommendedSignals: RecommendedHistoricalSignal[];
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function round3(val: number): number {
  return Math.round(val * 1000) / 1000;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function computeRollingAverage(values: number[], windowSize = 4): number[] {
  if (values.length === 0) return [];
  const win = Math.max(1, Math.floor(windowSize));
  return values.map((_, idx) => {
    const start = Math.max(0, idx - win + 1);
    const slice = values.slice(start, idx + 1);
    const avg = slice.reduce((sum, v) => sum + v, 0) / slice.length;
    return round2(avg);
  });
}

export function computeLinearSlope(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }
  const denom = n * sumXX - sumX * sumX;
  if (denom === 0) return 0;
  return round3((n * sumXY - sumX * sumY) / denom);
}

export function computeStdDev(values: number[]): number {
  if (values.length === 0) return 0;
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  return round3(Math.sqrt(variance));
}

export function computeZScore(value: number, mean: number, stdDev: number): number {
  if (!Number.isFinite(stdDev) || stdDev <= 1e-6) return 0;
  return round2((value - mean) / stdDev);
}

const OPPONENT_ROTATION = ['KC', 'BUF', 'BAL', 'PHI', 'DET', 'SF', 'DAL', 'SEA', 'MIN', 'GB', 'CIN', 'LAR'];

function deterministicWave(seedStr: string, weekIndex: number): number {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const phase = ((Math.abs(hash) % 360) * Math.PI) / 180;
  return Math.sin(phase + weekIndex * 0.92) * 0.65 + Math.cos(phase * 0.5 + weekIndex * 1.47) * 0.35;
}

function buildWeeklySeries(
  entityId: string,
  team: string,
  baselines: Record<string, number>,
  scales: Record<string, number>,
  trendBias: Record<string, number>,
  decimals: Record<string, number>
): WeeklyPoint[] {
  const keys = Object.keys(baselines);
  const rawSeries: Record<string, number[]> = {};
  for (const key of keys) {
    rawSeries[key] = [];
  }

  for (let w = 0; w < 12; w++) {
    const centeredStep = (w - 5.5) / 5.5;
    for (const key of keys) {
      const wave = deterministicWave(`${entityId}:${key}`, w);
      const val = baselines[key] + centeredStep * (trendBias[key] ?? 0) + wave * (scales[key] ?? 0.1);
      const factor = Math.pow(10, decimals[key] ?? 2);
      rawSeries[key].push(Math.round(val * factor) / factor);
    }
  }

  const rollingSeries: Record<string, number[]> = {};
  for (const key of keys) {
    rollingSeries[key] = computeRollingAverage(rawSeries[key], 4);
  }

  const opponents = OPPONENT_ROTATION.filter((t) => t !== team);
  const points: WeeklyPoint[] = [];
  for (let w = 0; w < 12; w++) {
    const metrics: Record<string, number> = {};
    const rolling4w: Record<string, number> = {};
    for (const key of keys) {
      metrics[key] = rawSeries[key][w];
      rolling4w[key] = rollingSeries[key][w];
    }
    points.push({
      week: w + 1,
      opponent: opponents[(w + team.charCodeAt(0)) % opponents.length],
      isHome: (w + team.length) % 2 === 0,
      metrics,
      rolling4w,
    });
  }
  return points;
}

function classifyTrend(slope: number, scaleThreshold: number, yoyDelta: number): EntityHistoricalProfile['trendLabel'] {
  if (slope > scaleThreshold * 0.9 && yoyDelta > 0) return 'BREAKOUT';
  if (slope > scaleThreshold * 0.25 || yoyDelta > scaleThreshold * 4) return 'ASCENDING';
  if (slope < -scaleThreshold * 0.45) return 'REGRESSION_RISK';
  return 'STABLE';
}

function receivingProfile(r: ReceivingPerformanceMetric): EntityHistoricalProfile {
  const perGameYacOe = round1(r.yacOverExpected / 12);
  const weekly = buildWeeklySeries(
    r.playerId,
    r.team,
    {
      yacOverExpected: perGameYacOe,
      yprr: r.yprr,
      yacPerReception: r.yacPerReception,
      adot: r.adot,
      avgSeparationYds: r.avgSeparationYds,
      firstReadSharePct: r.firstReadSharePct,
      epaPerTarget: r.epaPerTarget,
    },
    {
      yacOverExpected: Math.max(4.5, Math.abs(perGameYacOe) * 0.45),
      yprr: 0.42,
      yacPerReception: 1.6,
      adot: 1.8,
      avgSeparationYds: 0.35,
      firstReadSharePct: 3.4,
      epaPerTarget: 0.14,
    },
    {
      yacOverExpected: perGameYacOe > 11 ? 3.2 : 1.1,
      yprr: r.yprr > 2.5 ? 0.35 : 0.12,
      yacPerReception: 0.7,
      adot: 0.5,
      avgSeparationYds: 0.16,
      firstReadSharePct: 2.8,
      epaPerTarget: 0.08,
    },
    {
      yacOverExpected: 1,
      yprr: 2,
      yacPerReception: 1,
      adot: 1,
      avgSeparationYds: 2,
      firstReadSharePct: 1,
      epaPerTarget: 2,
    }
  );

  const ageDrift = r.position === 'TE' ? 0.92 : 0.94;
  const seasons: SeasonalPoint[] = [2023, 2024, 2025, 2026].map((season, idx) => {
    if (season === 2026) {
      return {
        season,
        primary: r.yacOverExpected,
        secondary: r.yprr,
        tertiary: r.yacPerReception,
        epa: r.epaPerTarget,
        grade: r.compositeGrade,
        metrics: {
          yacOverExpected: r.yacOverExpected,
          yprr: r.yprr,
          yacPerReception: r.yacPerReception,
          adot: r.adot,
          avgSeparationYds: r.avgSeparationYds,
          firstReadSharePct: r.firstReadSharePct,
          epaPerTarget: r.epaPerTarget,
        },
      };
    }
    const factor = Math.pow(ageDrift, 3 - idx) + deterministicWave(`${r.playerId}:yr:${season}`, idx) * 0.04;
    const yacOe = round1(r.yacOverExpected * factor);
    const yprr = round2(clamp(r.yprr * (0.86 + idx * 0.04 + deterministicWave(r.playerId, idx) * 0.04), 1.35, 3.35));
    const yacRec = round1(clamp(r.yacPerReception * (0.91 + idx * 0.025), 2.5, 9.2));
    const epa = round2(r.epaPerTarget * (0.84 + idx * 0.045));
    return {
      season,
      primary: yacOe,
      secondary: yprr,
      tertiary: yacRec,
      epa,
      grade: round1(clamp(r.compositeGrade - (3 - idx) * 2.1, 60, 96)),
      metrics: {
        yacOverExpected: yacOe,
        yprr,
        yacPerReception: yacRec,
        adot: round1(r.adot * (0.95 + idx * 0.015)),
        avgSeparationYds: round2(r.avgSeparationYds * (0.94 + idx * 0.02)),
        firstReadSharePct: round1(r.firstReadSharePct * (0.9 + idx * 0.03)),
        epaPerTarget: epa,
      },
    };
  });

  const slopePrimary = computeLinearSlope(weekly.map((w) => w.metrics.yprr));
  const volatilityPrimary = computeStdDev(weekly.map((w) => w.metrics.yacOverExpected));
  const yoyDeltaPrimary = round1(seasons[3].primary - seasons[2].primary);

  const yprrVsMan = round2(r.yprr * (r.position === 'WR' ? 1.12 : 1.04));
  const yprrVsZone = round2(r.yprr * (r.position === 'TE' ? 1.06 : 0.94));
  const slotRatePct = round1(r.adot < 8.5 ? 58.4 : 26.8);

  return {
    entityId: r.playerId,
    name: r.name,
    team: r.team,
    category: 'receiving',
    trendLabel: classifyTrend(slopePrimary, 0.03, yoyDeltaPrimary),
    slopePrimary,
    volatilityPrimary,
    yoyDeltaPrimary,
    deepSplits: {
      yprrVsMan,
      yprrVsZone,
      manZoneDelta: round2(yprrVsMan - yprrVsZone),
      slotRatePct,
      wideRatePct: round1(100 - slotRatePct),
      unrealizedAirYards: Math.max(0, Math.round(r.airYards - r.receivingYards + r.yac)),
    },
    radarPercentiles: [
      { axis: 'YPRR', value: round1(clamp((r.yprr / 3.1) * 99, 35, 99)), leagueAvg: 62 },
      { axis: 'YACOE', value: round1(clamp((r.yacOverExpected / 185) * 99, 35, 99)), leagueAvg: 55 },
      { axis: 'Separation', value: round1(clamp((r.avgSeparationYds / 3.6) * 99, 38, 99)), leagueAvg: 60 },
      { axis: 'First-Read%', value: round1(clamp((r.firstReadSharePct / 41) * 99, 40, 99)), leagueAvg: 58 },
      { axis: 'Contested%', value: round1(clamp((r.contestedCatchRatePct / 74) * 99, 40, 99)), leagueAvg: 54 },
      { axis: 'EPA/Tgt', value: round1(clamp((r.epaPerTarget / 0.48) * 99, 40, 99)), leagueAvg: 56 },
    ],
    seasons,
    weekly,
  };
}

function rushingProfile(rb: RushingPerformanceMetric): EntityHistoricalProfile {
  const weekly = buildWeeklySeries(
    rb.playerId,
    rb.team,
    {
      yacoPerAtt: rb.yacoPerAtt,
      ybcPerAtt: rb.ybcPerAtt,
      ryoePerAtt: rb.ryoePerAtt,
      mtfPerAtt: rb.missedTacklesForcedPerAtt,
      explosiveRunRatePct: rb.explosiveRunRatePct,
      stuffRatePct: rb.stuffRatePct,
      epaPerRush: rb.epaPerRush,
    },
    {
      yacoPerAtt: 0.48,
      ybcPerAtt: 0.42,
      ryoePerAtt: 0.36,
      mtfPerAtt: 0.05,
      explosiveRunRatePct: 3.4,
      stuffRatePct: 3.2,
      epaPerRush: 0.09,
    },
    {
      yacoPerAtt: rb.yacoPerAtt > 3.1 ? 0.28 : 0.08,
      ybcPerAtt: 0.14,
      ryoePerAtt: rb.ryoePerAtt > 0.7 ? 0.22 : -0.04,
      mtfPerAtt: 0.03,
      explosiveRunRatePct: 1.8,
      stuffRatePct: -1.1,
      epaPerRush: 0.04,
    },
    {
      yacoPerAtt: 2,
      ybcPerAtt: 2,
      ryoePerAtt: 2,
      mtfPerAtt: 2,
      explosiveRunRatePct: 1,
      stuffRatePct: 1,
      epaPerRush: 2,
    }
  );

  const seasons: SeasonalPoint[] = [2023, 2024, 2025, 2026].map((season, idx) => {
    if (season === 2026) {
      return {
        season,
        primary: rb.yacoPerAtt,
        secondary: rb.ryoePerAtt,
        tertiary: rb.ybcPerAtt,
        epa: rb.epaPerRush,
        grade: rb.compositeGrade,
        metrics: {
          yacoPerAtt: rb.yacoPerAtt,
          ybcPerAtt: rb.ybcPerAtt,
          ryoePerAtt: rb.ryoePerAtt,
          mtfPerAtt: rb.missedTacklesForcedPerAtt,
          explosiveRunRatePct: rb.explosiveRunRatePct,
          stuffRatePct: rb.stuffRatePct,
          epaPerRush: rb.epaPerRush,
        },
      };
    }
    const wave = deterministicWave(`${rb.playerId}:yr:${season}`, idx) * 0.08;
    const yaco = round2(clamp(rb.yacoPerAtt * (0.91 + idx * 0.028) + wave, 2.1, 3.8));
    const ryoeAtt = round2(clamp(rb.ryoePerAtt * (0.82 + idx * 0.06) + wave * 0.8, -0.35, 1.45));
    const ybc = round2(clamp(rb.ybcPerAtt * (0.93 + idx * 0.02) - wave * 0.5, 1.35, 3.1));
    const epa = round2(rb.epaPerRush * (0.8 + idx * 0.06));
    return {
      season,
      primary: yaco,
      secondary: ryoeAtt,
      tertiary: ybc,
      epa,
      grade: round1(clamp(rb.compositeGrade - (3 - idx) * 1.9, 60, 96)),
      metrics: {
        yacoPerAtt: yaco,
        ybcPerAtt: ybc,
        ryoePerAtt: ryoeAtt,
        mtfPerAtt: round2(rb.missedTacklesForcedPerAtt * (0.9 + idx * 0.03)),
        explosiveRunRatePct: round1(rb.explosiveRunRatePct * (0.88 + idx * 0.04)),
        stuffRatePct: round1(rb.stuffRatePct * (1.06 - idx * 0.02)),
        epaPerRush: epa,
      },
    };
  });

  const slopePrimary = computeLinearSlope(weekly.map((w) => w.metrics.yacoPerAtt));
  const volatilityPrimary = computeStdDev(weekly.map((w) => w.metrics.yacoPerAtt));
  const yoyDeltaPrimary = round2(seasons[3].primary - seasons[2].primary);

  const rushSuccessRatePct = round1(clamp(44 + rb.epaPerRush * 36 - rb.stuffRatePct * 0.45, 36, 59));
  const ryoeVsLoadedBox = round2(clamp(rb.ryoePerAtt * 0.82, -0.25, 1.15));

  return {
    entityId: rb.playerId,
    name: rb.name,
    team: rb.team,
    category: 'rushing',
    trendLabel: classifyTrend(slopePrimary, 0.03, yoyDeltaPrimary),
    slopePrimary,
    volatilityPrimary,
    yoyDeltaPrimary,
    deepSplits: {
      rushSuccessRatePct,
      ryoeVsLoadedBox,
      goalLineTdRatePct: round1(clamp(54 + (rb.yacoPerAtt - 2.6) * 18, 42, 74)),
      olIsolatedSkillAlpha: round2(rb.yacoPerAtt - rb.ybcPerAtt),
    },
    radarPercentiles: [
      { axis: 'YACo/Att', value: round1(clamp((rb.yacoPerAtt / 3.45) * 99, 40, 99)), leagueAvg: 58 },
      { axis: 'YBC/Att', value: round1(clamp((rb.ybcPerAtt / 2.95) * 99, 35, 99)), leagueAvg: 55 },
      { axis: 'RYOE/Att', value: round1(clamp(((rb.ryoePerAtt + 0.2) / 1.25) * 99, 35, 99)), leagueAvg: 52 },
      { axis: 'MTF/Att', value: round1(clamp((rb.missedTacklesForcedPerAtt / 0.29) * 99, 40, 99)), leagueAvg: 56 },
      { axis: 'Explosive%', value: round1(clamp((rb.explosiveRunRatePct / 18.5) * 99, 40, 99)), leagueAvg: 54 },
      { axis: 'Elusive', value: round1(clamp((rb.elusiveRating / 98) * 99, 45, 99)), leagueAvg: 60 },
    ],
    seasons,
    weekly,
  };
}

function olineProfile(ol: OffensiveLineMetric): EntityHistoricalProfile {
  const weekly = buildWeeklySeries(
    `ol-${ol.team}`,
    ol.team,
    {
      avgYardsBeforeContact: ol.avgYardsBeforeContact,
      adjustedLineYards: ol.adjustedLineYards,
      passBlockWinRatePct: ol.passBlockWinRatePct,
      runBlockWinRatePct: ol.runBlockWinRatePct,
      pressureRateAllowedPct: ol.pressureRateAllowedPct,
      avgTimeToPressureSec: ol.avgTimeToPressureSec,
      zoneSchemeYbc: ol.zoneSchemeYbc,
      gapSchemeYbc: ol.gapSchemeYbc,
    },
    {
      avgYardsBeforeContact: 0.28,
      adjustedLineYards: 0.42,
      passBlockWinRatePct: 3.4,
      runBlockWinRatePct: 3.8,
      pressureRateAllowedPct: 3.6,
      avgTimeToPressureSec: 0.14,
      zoneSchemeYbc: 0.31,
      gapSchemeYbc: 0.34,
    },
    {
      avgYardsBeforeContact: ol.avgYardsBeforeContact > 2.2 ? 0.18 : -0.05,
      adjustedLineYards: 0.22,
      passBlockWinRatePct: 1.6,
      runBlockWinRatePct: 1.8,
      pressureRateAllowedPct: -1.4,
      avgTimeToPressureSec: 0.08,
      zoneSchemeYbc: 0.14,
      gapSchemeYbc: 0.21,
    },
    {
      avgYardsBeforeContact: 2,
      adjustedLineYards: 2,
      passBlockWinRatePct: 1,
      runBlockWinRatePct: 1,
      pressureRateAllowedPct: 1,
      avgTimeToPressureSec: 2,
      zoneSchemeYbc: 2,
      gapSchemeYbc: 2,
    }
  );

  const seasons: SeasonalPoint[] = [2023, 2024, 2025, 2026].map((season, idx) => {
    if (season === 2026) {
      return {
        season,
        primary: ol.avgYardsBeforeContact,
        secondary: ol.passBlockWinRatePct,
        tertiary: ol.runBlockWinRatePct,
        epa: round2((ol.overallOlGrade - 72) / 60),
        grade: ol.overallOlGrade,
        metrics: {
          avgYardsBeforeContact: ol.avgYardsBeforeContact,
          adjustedLineYards: ol.adjustedLineYards,
          passBlockWinRatePct: ol.passBlockWinRatePct,
          runBlockWinRatePct: ol.runBlockWinRatePct,
          pressureRateAllowedPct: ol.pressureRateAllowedPct,
          avgTimeToPressureSec: ol.avgTimeToPressureSec,
          zoneSchemeYbc: ol.zoneSchemeYbc,
          gapSchemeYbc: ol.gapSchemeYbc,
        },
      };
    }
    const wave = deterministicWave(`ol-${ol.team}:${season}`, idx) * 0.07;
    const ybc = round2(clamp(ol.avgYardsBeforeContact * (0.92 + idx * 0.025) + wave, 1.35, 2.95));
    const pbwr = round1(clamp(ol.passBlockWinRatePct * (0.94 + idx * 0.018) + wave * 8, 52, 72));
    const rbwr = round1(clamp(ol.runBlockWinRatePct * (0.94 + idx * 0.018) + wave * 6, 54, 77));
    const grade = round1(clamp(ol.overallOlGrade - (3 - idx) * 1.8, 55, 97));
    return {
      season,
      primary: ybc,
      secondary: pbwr,
      tertiary: rbwr,
      epa: round2((grade - 72) / 60),
      grade,
      metrics: {
        avgYardsBeforeContact: ybc,
        adjustedLineYards: round2(ol.adjustedLineYards * (0.94 + idx * 0.02)),
        passBlockWinRatePct: pbwr,
        runBlockWinRatePct: rbwr,
        pressureRateAllowedPct: round1(ol.pressureRateAllowedPct * (1.05 - idx * 0.015)),
        avgTimeToPressureSec: round2(ol.avgTimeToPressureSec * (0.96 + idx * 0.012)),
        zoneSchemeYbc: round2(ol.zoneSchemeYbc * (0.93 + idx * 0.022)),
        gapSchemeYbc: round2(ol.gapSchemeYbc * (0.93 + idx * 0.022)),
      },
    };
  });

  const slopePrimary = computeLinearSlope(weekly.map((w) => w.metrics.avgYardsBeforeContact));
  const volatilityPrimary = computeStdDev(weekly.map((w) => w.metrics.avgYardsBeforeContact));
  const yoyDeltaPrimary = round2(seasons[3].primary - seasons[2].primary);

  return {
    entityId: `ol-${ol.team}`,
    name: `${ol.team} O-Line`,
    team: ol.team,
    category: 'oline',
    trendLabel: classifyTrend(slopePrimary, 0.02, yoyDeltaPrimary),
    slopePrimary,
    volatilityPrimary,
    yoyDeltaPrimary,
    deepSplits: {
      truePassSetPbwrPct: round1(ol.passBlockWinRatePct - 3.6),
      p2sAllowedPct: round1(clamp((ol.sackRateAllowedPct / ol.pressureRateAllowedPct) * 100, 14, 28)),
      stuntPickupGrade: round1(clamp(ol.passProGrade - 2.4, 54, 95)),
      q4YbcDelta: round2((ol.runBlockWinRatePct - 66) * 0.03),
      gapMinusZoneYbc: round2(ol.gapSchemeYbc - ol.zoneSchemeYbc),
    },
    radarPercentiles: [
      { axis: 'Avg YBC', value: round1(clamp((ol.avgYardsBeforeContact / 2.9) * 99, 40, 99)), leagueAvg: 58 },
      { axis: 'ALY', value: round1(clamp((ol.adjustedLineYards / 5.25) * 99, 40, 99)), leagueAvg: 57 },
      { axis: 'PBWR%', value: round1(clamp((ol.passBlockWinRatePct / 71) * 99, 40, 99)), leagueAvg: 60 },
      { axis: 'RBWR%', value: round1(clamp((ol.runBlockWinRatePct / 76) * 99, 40, 99)), leagueAvg: 59 },
      { axis: 'Anti-Press', value: round1(clamp(((36 - ol.pressureRateAllowedPct) / 20) * 99, 35, 99)), leagueAvg: 55 },
      { axis: 'PocketTime', value: round1(clamp((ol.avgTimeToPressureSec / 3.05) * 99, 40, 99)), leagueAvg: 58 },
    ],
    seasons,
    weekly,
  };
}

function qbProfile(q: QbAccuracyMetric): EntityHistoricalProfile {
  const weekly = buildWeeklySeries(
    q.playerId,
    q.team,
    {
      cpoe: q.cpoe,
      completionPct: q.completionPct,
      onTargetPct: q.onTargetPct,
      wrCpoe: q.byTargetGroup.WR.cpoe,
      teCpoe: q.byTargetGroup.TE.cpoe,
      rbCpoe: q.byTargetGroup.RB.cpoe,
      cleanPocketCompPct: q.cleanPocketCompPct,
      underPressureCompPct: q.underPressureCompPct,
      epaPerDropback: q.epaPerDropback,
    },
    {
      cpoe: 2.4,
      completionPct: 3.6,
      onTargetPct: 3.1,
      wrCpoe: 2.8,
      teCpoe: 3.2,
      rbCpoe: 2.9,
      cleanPocketCompPct: 3.0,
      underPressureCompPct: 4.8,
      epaPerDropback: 0.11,
    },
    {
      cpoe: q.cpoe > 3.5 ? 1.4 : 0.4,
      completionPct: 1.5,
      onTargetPct: 1.2,
      wrCpoe: 1.6,
      teCpoe: 0.9,
      rbCpoe: 0.4,
      cleanPocketCompPct: 1.1,
      underPressureCompPct: 1.8,
      epaPerDropback: 0.05,
    },
    {
      cpoe: 1,
      completionPct: 1,
      onTargetPct: 1,
      wrCpoe: 1,
      teCpoe: 1,
      rbCpoe: 1,
      cleanPocketCompPct: 1,
      underPressureCompPct: 1,
      epaPerDropback: 2,
    }
  );

  const seasons: SeasonalPoint[] = [2023, 2024, 2025, 2026].map((season, idx) => {
    if (season === 2026) {
      return {
        season,
        primary: q.cpoe,
        secondary: q.onTargetPct,
        tertiary: q.byTargetGroup.WR.cpoe,
        epa: q.epaPerDropback,
        grade: round1(clamp(68 + q.cpoe * 4.1 + q.epaPerDropback * 18, 60, 96.5)),
        metrics: {
          cpoe: q.cpoe,
          completionPct: q.completionPct,
          onTargetPct: q.onTargetPct,
          wrCpoe: q.byTargetGroup.WR.cpoe,
          teCpoe: q.byTargetGroup.TE.cpoe,
          rbCpoe: q.byTargetGroup.RB.cpoe,
          cleanPocketCompPct: q.cleanPocketCompPct,
          underPressureCompPct: q.underPressureCompPct,
          epaPerDropback: q.epaPerDropback,
        },
      };
    }
    const wave = deterministicWave(`${q.playerId}:yr:${season}`, idx) * 0.4;
    const cpoe = round1(clamp(q.cpoe * (0.76 + idx * 0.08) + wave, -1.5, 7.2));
    const onTgt = round1(clamp(q.onTargetPct * (0.95 + idx * 0.015) + wave * 0.6, 70, 86));
    const wrCpoe = round1(clamp(q.byTargetGroup.WR.cpoe * (0.78 + idx * 0.07) + wave, -1.5, 7.8));
    const epa = round2(q.epaPerDropback * (0.8 + idx * 0.065));
    return {
      season,
      primary: cpoe,
      secondary: onTgt,
      tertiary: wrCpoe,
      epa,
      grade: round1(clamp(68 + cpoe * 4.1 + epa * 18, 60, 96)),
      metrics: {
        cpoe,
        completionPct: round1(q.completionPct - (3 - idx) * 0.6 + wave * 0.5),
        onTargetPct: onTgt,
        wrCpoe,
        teCpoe: round1(clamp(q.byTargetGroup.TE.cpoe * (0.8 + idx * 0.06) + wave, -1.5, 7.8)),
        rbCpoe: round1(clamp(q.byTargetGroup.RB.cpoe * (0.85 + idx * 0.045) + wave, -2.0, 6.8)),
        cleanPocketCompPct: round1(q.cleanPocketCompPct - (3 - idx) * 0.5),
        underPressureCompPct: round1(q.underPressureCompPct - (3 - idx) * 0.7),
        epaPerDropback: epa,
      },
    };
  });

  const slopePrimary = computeLinearSlope(weekly.map((w) => w.metrics.cpoe));
  const volatilityPrimary = computeStdDev(weekly.map((w) => w.metrics.cpoe));
  const yoyDeltaPrimary = round1(seasons[3].primary - seasons[2].primary);

  const bttPct = round1(clamp(3.8 + (q.deepBallCompPct - 40) * 0.28 + q.cpoe * 0.14, 2.8, 7.2));
  const twpPct = round1(clamp(q.badThrowPct * 0.21, 1.8, 4.1));

  return {
    entityId: q.playerId,
    name: q.name,
    team: q.team,
    category: 'qb',
    trendLabel: classifyTrend(slopePrimary, 0.12, yoyDeltaPrimary),
    slopePrimary,
    volatilityPrimary,
    yoyDeltaPrimary,
    deepSplits: {
      bttPct,
      twpPct,
      bttMinusTwp: round1(bttPct - twpPct),
      paCpoeLift: round1(q.playActionCompPct - q.completionPct),
      cleanPressureResilience: round1(100 - q.pressureAccuracyDropPct),
      wrVsRbCpoeSpread: round1(q.byTargetGroup.WR.cpoe - q.byTargetGroup.RB.cpoe),
    },
    radarPercentiles: [
      { axis: 'CPOE', value: round1(clamp(((q.cpoe + 1) / 7.5) * 99, 40, 99)), leagueAvg: 56 },
      { axis: 'On-Target%', value: round1(clamp((q.onTargetPct / 84) * 99, 45, 99)), leagueAvg: 62 },
      { axis: 'WR CPOE', value: round1(clamp(((q.byTargetGroup.WR.cpoe + 1) / 7.5) * 99, 40, 99)), leagueAvg: 54 },
      { axis: 'TE CPOE', value: round1(clamp(((q.byTargetGroup.TE.cpoe + 1) / 7.5) * 99, 40, 99)), leagueAvg: 57 },
      { axis: 'UnderPress%', value: round1(clamp((q.underPressureCompPct / 60) * 99, 40, 99)), leagueAvg: 53 },
      { axis: 'EPA/DB', value: round1(clamp((q.epaPerDropback / 0.35) * 99, 42, 99)), leagueAvg: 58 },
    ],
    seasons,
    weekly,
  };
}

export const RECOMMENDED_HISTORICAL_SIGNALS: RecommendedHistoricalSignal[] = [
  {
    id: 'sig-yprr',
    metricKey: 'yprr',
    label: 'Yards Per Route Run (YPRR) — 4-Wk Slope & YoY',
    category: 'receiving',
    horizon: 'Both',
    yoyStabilityR2: 0.74,
    signalType: 'Skill Persistence',
    whyTrackHistorically: 'Most stable receiver skill metric across seasons; separating target-earning talent from passing volume noise.',
    actionThreshold: 'Buy breakouts >= 2.35 YPRR over 4 wks; fade < 1.55 unless role changes.',
    dictionaryKey: 'yprr',
  },
  {
    id: 'sig-yacoe',
    metricKey: 'yacOverExpected',
    label: 'YAC Over Expected (YACOE)',
    category: 'receiving',
    horizon: 'Both',
    yoyStabilityR2: 0.61,
    signalType: 'Regression Trigger',
    whyTrackHistorically: 'Captures open-field creation vs 10Hz spacing; unsustainable +2.5/rec spikes regress unless backed by YPRR.',
    actionThreshold: 'Target WR1s combining +80 season YACOE with >= 30% First-Read Share.',
    dictionaryKey: 'yac_oe',
  },
  {
    id: 'sig-firstread',
    metricKey: 'firstReadSharePct',
    label: 'First-Read Target Share %',
    category: 'receiving',
    horizon: '4-Week Rolling',
    yoyStabilityR2: 0.68,
    signalType: 'Leading Indicator',
    whyTrackHistorically: 'Play-caller intent spikes in rolling 4-week windows 2–3 weeks before sportsbook prop lines adjust.',
    actionThreshold: 'Alert on +5% 4-week rolling climb above season baseline (>= 32%).',
    dictionaryKey: 'first_read',
  },
  {
    id: 'sig-man-zone',
    metricKey: 'avgSeparationYds',
    label: 'Catch-Point Separation & Man/Zone YPRR',
    category: 'receiving',
    horizon: 'Multi-Season YoY',
    yoyStabilityR2: 0.66,
    signalType: 'Skill Persistence',
    whyTrackHistorically: 'Tracks whether a receiver beats press-man isolation consistently vs relying solely on zone soft-spots.',
    actionThreshold: 'Upgrade WR/TE props when opponent Man% exceeds 35% and Man YPRR >= 2.40.',
    dictionaryKey: 'man_zone_yprr',
  },
  {
    id: 'sig-yaco-att',
    metricKey: 'yacoPerAtt',
    label: 'RB Yards After Contact / Att (YACo/Att)',
    category: 'rushing',
    horizon: 'Both',
    yoyStabilityR2: 0.64,
    signalType: 'Skill Persistence',
    whyTrackHistorically: 'Sticky runner-owned talent signal immune to O-line shuffle; precedes efficiency rebound when blocking stabilizes.',
    actionThreshold: 'Target RBs >= 2.95 YACo/Att whose team O-Line YBC trends upward.',
    dictionaryKey: 'yaco_att',
  },
  {
    id: 'sig-ryoe-att',
    metricKey: 'ryoePerAtt',
    label: 'Rushing Yards Over Expected / Att (RYOE/Att)',
    category: 'rushing',
    horizon: '4-Week Rolling',
    yoyStabilityR2: 0.52,
    signalType: 'Leading Indicator',
    whyTrackHistorically: 'Rolling 4-week RYOE flags explosive burst restoration post-injury before snap share reaches 70%.',
    actionThreshold: 'Track 4-wk rolling crossing +0.45 RYOE/Att after recovery or OC change.',
    dictionaryKey: 'ryoe',
  },
  {
    id: 'sig-mtf',
    metricKey: 'mtfPerAtt',
    label: 'Missed Tackles Forced / Attempt',
    category: 'rushing',
    horizon: 'Both',
    yoyStabilityR2: 0.69,
    signalType: 'Skill Persistence',
    whyTrackHistorically: 'Contact-balance skill sticks YoY; sudden 4-week drops signal concealed lower-body fatigue or ankle wear.',
    actionThreshold: 'Alpha threshold >= 0.22 MTF/Att; red-flag drops >= -0.06 over 3+ weeks.',
    dictionaryKey: 'rush_success_rate',
  },
  {
    id: 'sig-stuff-rate',
    metricKey: 'stuffRatePct',
    label: 'Stuffed Run Rate % (<= 0 Yds)',
    category: 'rushing',
    horizon: '4-Week Rolling',
    yoyStabilityR2: 0.58,
    signalType: 'Regression Trigger',
    whyTrackHistorically: 'Measures negative-play drag caused by predictable run-heavy formations or interior O-line injuries.',
    actionThreshold: 'Fade rush-yard Overs when rolling Stuff Rate exceeds 18.5%.',
    dictionaryKey: 'aly',
  },
  {
    id: 'sig-ol-ybc',
    metricKey: 'avgYardsBeforeContact',
    label: 'O-Line Average Yards Before Contact (YBC/Att)',
    category: 'oline',
    horizon: 'Both',
    yoyStabilityR2: 0.63,
    signalType: 'Structural Trench',
    whyTrackHistorically: 'Directly tracks scheme + 5-man continuity; a +/-0.45 YBC shift following tackle injury transforms RB floors.',
    actionThreshold: 'Elite lane threshold >= 2.30 YBC/Att; mismatch alert when delta vs DL > 0.60.',
    dictionaryKey: 'ybc_att',
  },
  {
    id: 'sig-ol-aly',
    metricKey: 'adjustedLineYards',
    label: 'Adjusted Line Yards (ALY) & Zone/Gap Split',
    category: 'oline',
    horizon: 'Both',
    yoyStabilityR2: 0.61,
    signalType: 'Structural Trench',
    whyTrackHistorically: 'Strips RB breakaways out to reveal pure line displacement across Zone vs Gap blocking schemes.',
    actionThreshold: 'Back gap-scheme RBs behind O-Lines holding >= 4.70 ALY & Gap YBC >= 2.50.',
    dictionaryKey: 'aly',
  },
  {
    id: 'sig-ol-pbwr',
    metricKey: 'passBlockWinRatePct',
    label: 'Pass Block Win Rate (PBWR%) & True Pass Sets',
    category: 'oline',
    horizon: '4-Week Rolling',
    yoyStabilityR2: 0.67,
    signalType: 'Structural Trench',
    whyTrackHistorically: 'Sustaining >= 2.5s blocks unlocks high-aDOT perimeter WR routes; collapsing PBWR shifts targets to TE/RB checkdowns.',
    actionThreshold: 'Pivot toward TE/RB Overs when rolling PBWR drops below 59% or Press% >= 26%.',
    dictionaryKey: 'true_pass_set_pbwr',
  },
  {
    id: 'sig-ol-rbwr',
    metricKey: 'runBlockWinRatePct',
    label: 'Run Block Win Rate (RBWR%)',
    category: 'oline',
    horizon: 'Multi-Season YoY',
    yoyStabilityR2: 0.62,
    signalType: 'Structural Trench',
    whyTrackHistorically: 'Year-over-year continuity metric tracking initial point-of-attack leverage before RB contact.',
    actionThreshold: 'Target RB anytime TDs when RBWR >= 70% vs bottom-10 run defense.',
    dictionaryKey: 'rbwr',
  },
  {
    id: 'sig-qb-cpoe',
    metricKey: 'cpoe',
    label: 'QB Completion % Over Expected (CPOE)',
    category: 'qb',
    horizon: 'Both',
    yoyStabilityR2: 0.59,
    signalType: 'Skill Persistence',
    whyTrackHistorically: 'Far stickier YoY than raw Comp% because it adjusts for throw depth, separation, and pocket pressure.',
    actionThreshold: 'Franchise-tier >= +3.5% CPOE; watch 4-week rolling slope for mechanics surges.',
    dictionaryKey: 'cpoe',
  },
  {
    id: 'sig-qb-ontgt',
    metricKey: 'onTargetPct',
    label: 'QB On-Target Throw % (Drop-Adjusted)',
    category: 'qb',
    horizon: '4-Week Rolling',
    yoyStabilityR2: 0.65,
    signalType: 'Leading Indicator',
    whyTrackHistorically: 'Exposes QBs throwing accurately through WR drop slumps—prime buy-low trigger for passing Overs.',
    actionThreshold: 'Buy Passing Yards Overs when On-Tgt% >= 78.5% but raw Comp% lags by >= 4%.',
    dictionaryKey: 'on_target_pct',
  },
  {
    id: 'sig-qb-wr-te-rb',
    metricKey: 'wrCpoe',
    label: 'QB Accuracy Relative to WR / TE / RB',
    category: 'qb',
    horizon: 'Both',
    yoyStabilityR2: 0.57,
    signalType: 'Leading Indicator',
    whyTrackHistorically: 'Separates QBs inflated by RB checkdowns from surgical boundary WR/seam TE accuracy.',
    actionThreshold: 'Play WR1 Overs when QB WR-CPOE >= +3.0%; pivot to TE/RB when WR delta < -2%.',
    dictionaryKey: 'target_group_cpoe',
  },
  {
    id: 'sig-qb-pressure',
    metricKey: 'underPressureCompPct',
    label: 'Clean vs Under Pressure Comp% & BTT/TWP',
    category: 'qb',
    horizon: 'Multi-Season YoY',
    yoyStabilityR2: 0.54,
    signalType: 'Regression Trigger',
    whyTrackHistorically: 'Clean-pocket accuracy sticks YoY while pressured completion% fluctuates wildly—vital vs blitz-heavy fronts.',
    actionThreshold: 'Expect rebound when clean Comp% >= 73% despite temporary high-pressure noise.',
    dictionaryKey: 'btt_twp_ratio',
  },
];

export function buildHistoricalAnalyticsBundle(
  payload: FootballAnalyticsPayload
): HistoricalAnalyticsBundle {
  const profilesById: Record<string, EntityHistoricalProfile> = {};

  for (const r of payload.receiving) {
    profilesById[r.playerId] = receivingProfile(r);
  }
  for (const rb of payload.rushing) {
    profilesById[rb.playerId] = rushingProfile(rb);
  }
  for (const ol of payload.oline) {
    const profile = olineProfile(ol);
    profilesById[profile.entityId] = profile;
  }
  for (const q of payload.qb) {
    profilesById[q.playerId] = qbProfile(q);
  }

  return {
    profilesById,
    recommendedSignals: RECOMMENDED_HISTORICAL_SIGNALS,
  };
}
