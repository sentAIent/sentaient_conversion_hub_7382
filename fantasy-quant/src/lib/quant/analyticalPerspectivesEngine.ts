import type { StadiumWeatherImpact } from './stadiumWeatherEngine';

export type AnalyticalPerspectiveId =
  | 'vegas_game_scripts'
  | 'defense_injuries'
  | 'weather_wind'
  | 'own_ol_teammates'
  | 'trench_telemetry'
  | 'dc_scheme'
  | 'baseline_volume';

export type AnalyticalPerspectivesConfig = Record<AnalyticalPerspectiveId, boolean>;

export interface AnalyticalPerspectiveMeta {
  id: AnalyticalPerspectiveId;
  label: string;
  shortLabel: string;
  category: 'Market' | 'Injuries' | 'Environment' | 'Analytics' | 'Volume';
  description: string;
  accent: string;
}

export interface PerspectivePreset {
  id: string;
  label: string;
  description: string;
  config: AnalyticalPerspectivesConfig;
}

export const PERSPECTIVE_DEFINITIONS: readonly AnalyticalPerspectiveMeta[] = [
  {
    id: 'vegas_game_scripts',
    label: 'Vegas Game Scripts & Props',
    shortLabel: 'Game Scripts',
    category: 'Market',
    description: 'Spreads, O/Us, implied team totals, 1H→2H pace/run shifts, 4Q rest risk & prop lines',
    accent: '#10b981',
  },
  {
    id: 'defense_injuries',
    label: 'Opposing Defense IR & Rank Shifts',
    shortLabel: 'Def IR Shifts',
    category: 'Injuries',
    description: 'Full-season IR/PUP + Week 17 OUT/DNP star defensive losses & effective rank degradation',
    accent: '#ef4444',
  },
  {
    id: 'weather_wind',
    label: 'Stadium Weather & Wind Vectors',
    shortLabel: 'Weather / Wind',
    category: 'Environment',
    description: 'Temp, sustained wind, gusts, crosswind vs end-to-end field geometry & precipitation drag',
    accent: '#38bdf8',
  },
  {
    id: 'own_ol_teammates',
    label: 'Own OL, Teammates & Hot-Hand',
    shortLabel: 'OL & Cascades',
    category: 'Injuries',
    description: 'Own OL injuries, WR/RB target/touch cascades & backup hot-hand committee guardrails',
    accent: '#f59e0b',
  },
  {
    id: 'trench_telemetry',
    label: '10Hz Trench & Creation Telemetry',
    shortLabel: 'Telemetry',
    category: 'Analytics',
    description: 'OL YBC/PBWR, RB YACo, WR YACOE/YPRR, separation & QB CPOE accuracy splits',
    accent: '#a855f7',
  },
  {
    id: 'dc_scheme',
    label: 'DC Play-Calling & Coverage Shells',
    shortLabel: 'DC Scheme',
    category: 'Analytics',
    description: 'Defensive coordinator system rank, blitz/shell tendencies & scheme dampeners',
    accent: '#6366f1',
  },
  {
    id: 'baseline_volume',
    label: 'Baseline Talent & Touch Volume',
    shortLabel: 'Talent / Vol',
    category: 'Volume',
    description: 'Core depth-chart role, snap share, projected touches & P10–P90 talent baseline',
    accent: '#06b6d4',
  },
];

export const DEFAULT_ANALYTICAL_PERSPECTIVES: AnalyticalPerspectivesConfig = {
  vegas_game_scripts: true,
  defense_injuries: true,
  weather_wind: true,
  own_ol_teammates: true,
  trench_telemetry: true,
  dc_scheme: true,
  baseline_volume: true,
};

export const PERSPECTIVE_PRESETS: readonly PerspectivePreset[] = [
  {
    id: 'full_quant',
    label: 'All 7 Lenses',
    description: 'Full institutional synthesis (default)',
    config: { ...DEFAULT_ANALYTICAL_PERSPECTIVES },
  },
  {
    id: 'game_scripts_only',
    label: 'Game Scripts Only',
    description: 'Focus strictly on Vegas spreads, O/Us, implied totals & prop scripts',
    config: {
      vegas_game_scripts: true,
      defense_injuries: false,
      weather_wind: false,
      own_ol_teammates: false,
      trench_telemetry: false,
      dc_scheme: false,
      baseline_volume: false,
    },
  },
  {
    id: 'no_game_scripts',
    label: 'Exclude Game Scripts',
    description: 'Pure matchup, injury, weather & telemetry without Vegas script tilt',
    config: {
      ...DEFAULT_ANALYTICAL_PERSPECTIVES,
      vegas_game_scripts: false,
    },
  },
  {
    id: 'injuries_and_matchups',
    label: 'Injuries & Matchups',
    description: 'Opposing defense IRs, own OL/hot-hand cascades & DC schemes',
    config: {
      vegas_game_scripts: false,
      defense_injuries: true,
      weather_wind: false,
      own_ol_teammates: true,
      trench_telemetry: false,
      dc_scheme: true,
      baseline_volume: false,
    },
  },
  {
    id: 'weather_and_trenches',
    label: 'Weather & Trenches',
    description: 'Outdoor wind vectors + 10Hz OL/RB/WR physical creation metrics',
    config: {
      vegas_game_scripts: false,
      defense_injuries: false,
      weather_wind: true,
      own_ol_teammates: false,
      trench_telemetry: true,
      dc_scheme: false,
      baseline_volume: false,
    },
  },
  {
    id: 'pure_talent_volume',
    label: 'Pure Talent & Volume',
    description: 'Ignore Vegas, weather & schemes; rank on role volume & skill efficiency',
    config: {
      vegas_game_scripts: false,
      defense_injuries: false,
      weather_wind: false,
      own_ol_teammates: false,
      trench_telemetry: true,
      dc_scheme: false,
      baseline_volume: true,
    },
  },
];

export function normalizePerspectivesConfig(
  partial?: Partial<AnalyticalPerspectivesConfig> | null
): AnalyticalPerspectivesConfig {
  const next: AnalyticalPerspectivesConfig = {
    vegas_game_scripts:
      typeof partial?.vegas_game_scripts === 'boolean'
        ? partial.vegas_game_scripts
        : DEFAULT_ANALYTICAL_PERSPECTIVES.vegas_game_scripts,
    defense_injuries:
      typeof partial?.defense_injuries === 'boolean'
        ? partial.defense_injuries
        : DEFAULT_ANALYTICAL_PERSPECTIVES.defense_injuries,
    weather_wind:
      typeof partial?.weather_wind === 'boolean'
        ? partial.weather_wind
        : DEFAULT_ANALYTICAL_PERSPECTIVES.weather_wind,
    own_ol_teammates:
      typeof partial?.own_ol_teammates === 'boolean'
        ? partial.own_ol_teammates
        : DEFAULT_ANALYTICAL_PERSPECTIVES.own_ol_teammates,
    trench_telemetry:
      typeof partial?.trench_telemetry === 'boolean'
        ? partial.trench_telemetry
        : DEFAULT_ANALYTICAL_PERSPECTIVES.trench_telemetry,
    dc_scheme:
      typeof partial?.dc_scheme === 'boolean'
        ? partial.dc_scheme
        : DEFAULT_ANALYTICAL_PERSPECTIVES.dc_scheme,
    baseline_volume:
      typeof partial?.baseline_volume === 'boolean'
        ? partial.baseline_volume
        : DEFAULT_ANALYTICAL_PERSPECTIVES.baseline_volume,
  };
  if (Object.values(next).every((v) => !v)) {
    return { ...DEFAULT_ANALYTICAL_PERSPECTIVES };
  }
  return next;
}

export function getActivePerspectiveIds(
  config: AnalyticalPerspectivesConfig
): AnalyticalPerspectiveId[] {
  return PERSPECTIVE_DEFINITIONS.filter((d) => config[d.id]).map((d) => d.id);
}

export function getDisabledPerspectiveIds(
  config: AnalyticalPerspectivesConfig
): AnalyticalPerspectiveId[] {
  return PERSPECTIVE_DEFINITIONS.filter((d) => !config[d.id]).map((d) => d.id);
}

export function isSoloPerspective(
  config: AnalyticalPerspectivesConfig
): AnalyticalPerspectiveId | null {
  const active = getActivePerspectiveIds(config);
  return active.length === 1 ? active[0] : null;
}

export function togglePerspective(
  config: AnalyticalPerspectivesConfig,
  id: AnalyticalPerspectiveId
): AnalyticalPerspectivesConfig {
  const current = normalizePerspectivesConfig(config);
  if (current[id]) {
    const active = getActivePerspectiveIds(current);
    // Guardrail: never allow 0 active perspectives
    if (active.length <= 1) return { ...current };
  }
  return {
    ...current,
    [id]: !current[id],
  };
}

export function soloPerspective(id: AnalyticalPerspectiveId): AnalyticalPerspectivesConfig {
  return {
    vegas_game_scripts: id === 'vegas_game_scripts',
    defense_injuries: id === 'defense_injuries',
    weather_wind: id === 'weather_wind',
    own_ol_teammates: id === 'own_ol_teammates',
    trench_telemetry: id === 'trench_telemetry',
    dc_scheme: id === 'dc_scheme',
    baseline_volume: id === 'baseline_volume',
  };
}

export function getPerspectiveMeta(id: AnalyticalPerspectiveId): AnalyticalPerspectiveMeta {
  return PERSPECTIVE_DEFINITIONS.find((d) => d.id === id) || PERSPECTIVE_DEFINITIONS[0];
}

export function summarizePerspectivesLabel(config: AnalyticalPerspectivesConfig): string {
  const normalized = normalizePerspectivesConfig(config);
  const active = getActivePerspectiveIds(normalized);
  const disabled = getDisabledPerspectiveIds(normalized);
  if (disabled.length === 0) return 'All 7 Lenses';
  if (active.length === 1) return `Solo: ${getPerspectiveMeta(active[0]).shortLabel}`;
  if (disabled.length === 1) return `6/7 (-${getPerspectiveMeta(disabled[0]).shortLabel})`;
  return `${active.length}/7 Custom Lenses`;
}

export interface PerspectiveScoreInput {
  baseScore: number;
  position: 'QB' | 'RB' | 'WR' | 'TE';
  ownImpliedPts: number;
  vegasSpreadTeam: number;
  vegasTotal: number;
  qbScriptGrade?: string;
  rbScriptGrade?: string;
  wrTeScriptGrade?: string;
  seasonOppRank: number;
  effectiveOppRank: number;
  weather: StadiumWeatherImpact;
  ownFlags: string[];
  radarScores: {
    volume: number;
    efficiency: number;
    matchup: number;
    trenches: number;
    ceiling: number;
  };
}

export interface PerspectiveAdjustedScoreResult {
  adjustedScore: number;
  deltaPts: number;
  mode: 'FULL' | 'SOLO' | 'CUSTOM';
  soloLens: AnalyticalPerspectiveId | null;
  modeLabel: string;
  breakdown: Record<AnalyticalPerspectiveId, number>;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function gradeBonus(grade?: string): number {
  if (!grade) return 0;
  if (grade === 'A+') return 3.2;
  if (grade === 'A') return 2.5;
  if (grade === 'A-') return 1.8;
  if (grade === 'B+') return 1.1;
  if (grade === 'B') return 0.5;
  if (grade === 'B-') return -0.1;
  if (grade === 'C+') return -0.8;
  if (grade === 'C') return -1.6;
  return -2.5;
}

function estimateWeatherDelta(
  baseScore: number,
  position: 'QB' | 'RB' | 'WR' | 'TE',
  weather: StadiumWeatherImpact
): number {
  const factor =
    position === 'QB'
      ? weather.qbPassFactor
      : position === 'WR'
        ? weather.wrDeepFactor
        : position === 'TE'
          ? weather.teShortFactor
          : weather.rbRushVolumeFactor;
  if (!Number.isFinite(factor) || factor === 1) return 0;
  return round1(baseScore - baseScore / factor);
}

function estimateOwnFlagDelta(ownFlags: string[]): number {
  let delta = 0;
  for (const f of ownFlags) {
    const low = f.toLowerCase();
    if (low.includes('hot-hand') || low.includes('split risk')) delta -= 2.2;
    else if (low.includes('rb2 behind') || low.includes('wr2 behind') || low.includes('handcuff')) delta -= 1.4;
    else if (low.includes('dnp') && (low.includes('og') || low.includes('ot') || low.includes('rg') || low.includes('lt') || low.includes('c '))) delta -= 0.7;
    else if (low.includes('out') && (low.includes('rg') || low.includes('lt') || low.includes('ot'))) delta -= 0.9;
    else if (low.includes('monangai out') || low.includes('worthy') || low.includes('ferguson') || low.includes('schoonmaker')) delta += 1.8;
    else if (low.includes('90% te snap')) delta += 2.1;
  }
  return round1(delta);
}

/**
 * Computes a genuinely recalculated player score reflecting the user's chosen
 * subset of analytical perspectives (FULL 7/7, SOLO 1/7, or CUSTOM 2..6/7).
 */
export function computePerspectiveAdjustedScore(
  input: PerspectiveScoreInput,
  rawConfig?: Partial<AnalyticalPerspectivesConfig> | null
): PerspectiveAdjustedScoreResult {
  const config = normalizePerspectivesConfig(rawConfig);
  const active = getActivePerspectiveIds(config);
  const disabled = getDisabledPerspectiveIds(config);
  const soloId = active.length === 1 ? active[0] : null;

  const isPassPos = input.position === 'QB' || input.position === 'WR' || input.position === 'TE';
  const gradeStr =
    input.position === 'QB'
      ? input.qbScriptGrade
      : input.position === 'RB'
        ? input.rbScriptGrade
        : input.wrTeScriptGrade;

  // Individual perspective contribution estimates (in fantasy points)
  const vegasDelta = round1(
    (input.ownImpliedPts - 22.0) * 0.42 +
      (input.position === 'RB'
        ? input.vegasSpreadTeam < 0
          ? Math.min(2.8, Math.abs(input.vegasSpreadTeam) * 0.22)
          : -Math.min(2.2, input.vegasSpreadTeam * 0.16)
        : input.vegasTotal >= 48
          ? 1.4
          : input.vegasTotal <= 39.5
            ? -1.3
            : 0) +
      gradeBonus(gradeStr) * 0.35
  );
  const defInjuryDelta = round1((input.effectiveOppRank - input.seasonOppRank) * 0.22);
  const weatherDelta = estimateWeatherDelta(input.baseScore, input.position, input.weather);
  const ownOlDelta = estimateOwnFlagDelta(input.ownFlags);
  const telemetryDelta = round1(((input.radarScores.efficiency + input.radarScores.trenches) / 2 - 68) * 0.08);
  const dcSchemeDelta = round1((input.seasonOppRank - 16) * 0.12);
  const volumeScore = round1((input.radarScores.volume * 0.65 + input.radarScores.ceiling * 0.35) * 0.24);

  const breakdown: Record<AnalyticalPerspectiveId, number> = {
    vegas_game_scripts: vegasDelta,
    defense_injuries: defInjuryDelta,
    weather_wind: weatherDelta,
    own_ol_teammates: ownOlDelta,
    trench_telemetry: telemetryDelta,
    dc_scheme: dcSchemeDelta,
    baseline_volume: volumeScore,
  };

  // Default FULL mode leaves verified projections completely untouched (0 regressions)
  if (disabled.length === 0) {
    return {
      adjustedScore: input.baseScore,
      deltaPts: 0,
      mode: 'FULL',
      soloLens: null,
      modeLabel: 'All 7 Lenses',
      breakdown,
    };
  }

  // SOLO (1/7) mode — rank purely on the chosen lens's raw signal
  if (soloId) {
    let soloScore = 10;
    if (soloId === 'vegas_game_scripts') {
      const spreadBoost = isPassPos
        ? input.vegasTotal >= 49
          ? 3.2
          : input.vegasTotal <= 39.5
            ? -2.2
            : 0.4
        : input.vegasSpreadTeam < 0
          ? Math.min(4.8, Math.abs(input.vegasSpreadTeam) * 0.35)
          : -Math.min(3.0, input.vegasSpreadTeam * 0.22);
      soloScore = input.ownImpliedPts * 0.72 + spreadBoost + gradeBonus(gradeStr) * 0.9;
    } else if (soloId === 'defense_injuries') {
      soloScore = 8 + input.effectiveOppRank * 0.48 + Math.max(0, input.effectiveOppRank - input.seasonOppRank) * 0.35;
    } else if (soloId === 'weather_wind') {
      const aeroFactor =
        input.position === 'QB'
          ? input.weather.qbPassFactor
          : input.position === 'WR'
            ? input.weather.wrDeepFactor
            : input.position === 'TE'
              ? input.weather.teShortFactor
              : input.weather.rbRushVolumeFactor;
      soloScore = (input.weather.isDome ? 21.0 : 18.0) * aeroFactor - (input.weather.precipChancePct >= 40 && isPassPos ? 3.0 : 0);
    } else if (soloId === 'own_ol_teammates') {
      soloScore = 14 + ownOlDelta * 2.1 + (input.radarScores.trenches - 70) * 0.08;
    } else if (soloId === 'trench_telemetry') {
      soloScore = (input.radarScores.efficiency * 0.55 + input.radarScores.trenches * 0.45) * 0.28;
    } else if (soloId === 'dc_scheme') {
      soloScore = 9 + input.seasonOppRank * 0.42;
    } else {
      soloScore = volumeScore;
    }
    const rounded = Math.max(0, round1(soloScore));
    return {
      adjustedScore: rounded,
      deltaPts: round1(rounded - input.baseScore),
      mode: 'SOLO',
      soloLens: soloId,
      modeLabel: summarizePerspectivesLabel(config),
      breakdown,
    };
  }

  // CUSTOM (2..6/7) mode — subtract disabled lenses cleanly from full projection
  let subtract = 0;
  if (!config.vegas_game_scripts) subtract += vegasDelta;
  if (!config.defense_injuries) subtract += defInjuryDelta;
  if (!config.weather_wind) subtract += weatherDelta;
  if (!config.own_ol_teammates) subtract += ownOlDelta;
  if (!config.trench_telemetry) subtract += telemetryDelta;
  if (!config.dc_scheme) subtract += dcSchemeDelta;

  let adjusted = input.baseScore - subtract;
  if (!config.baseline_volume) {
    // Re-center away from raw volume toward pure active situational edges
    adjusted = 14 + (adjusted - input.baseScore * 0.55);
  }
  const rounded = Math.max(1.0, round1(adjusted));
  return {
    adjustedScore: rounded,
    deltaPts: round1(rounded - input.baseScore),
    mode: 'CUSTOM',
    soloLens: null,
    modeLabel: summarizePerspectivesLabel(config),
    breakdown,
  };
}
