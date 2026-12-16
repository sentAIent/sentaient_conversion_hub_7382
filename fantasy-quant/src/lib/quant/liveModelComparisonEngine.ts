import type {
  FormulatedBetPrediction,
  MultiFormatFantasyProjection,
  PlayerProjectedStatLine,
  WeekGameSchedule,
} from './nflSlateLedgerEngine';

export type ComparisonViewMode =
  | 'model_only'
  | 'split_model_vs_live'
  | 'live_delta_variance'
  | 'pace_vs_model';

export type ComparisonDomain =
  | 'game_bets'
  | 'player_props'
  | 'fantasy_projections'
  | 'football_stats';

export type ComparisonPresetId =
  | 'model_only'
  | 'model_vs_live'
  | 'live_sweat'
  | 'full_quant_delta';

export type LiveClockState = 'PRE_GAME' | 'IN_PROGRESS' | 'HALFTIME' | 'FINAL';

export type LivePaceStatus =
  | 'CASHED'
  | 'COVERING'
  | 'ON_PACE'
  | 'TRAILING'
  | 'MISSED'
  | 'PRE_GAME';

export interface ComparisonColumnDefinition {
  id: string;
  domain: ComparisonDomain;
  label: string;
  shortLabel: string;
  group: 'MODEL' | 'LIVE' | 'VARIANCE' | 'MARKET' | 'STATS';
  defaultVisible: boolean;
  description: string;
}

export const COMPARISON_COLUMN_CATALOG: Record<
  ComparisonDomain,
  ComparisonColumnDefinition[]
> = {
  game_bets: [
    {
      id: 'vegas_line',
      domain: 'game_bets',
      label: 'Vegas Book Line',
      shortLabel: 'Vegas Line',
      group: 'MARKET',
      defaultVisible: true,
      description: 'Sportsbook spread, total, and moneyline consensus.',
    },
    {
      id: 'model_projection',
      domain: 'game_bets',
      label: 'FQ Model Projection',
      shortLabel: 'Model Proj',
      group: 'MODEL',
      defaultVisible: true,
      description: 'FantasyQuant fair spread, fair total, and predicted team scores.',
    },
    {
      id: 'live_score_clock',
      domain: 'game_bets',
      label: 'Live Score & Clock',
      shortLabel: 'Live Score',
      group: 'LIVE',
      defaultVisible: true,
      description: 'Real-time scoreboard score, quarter, and game clock.',
    },
    {
      id: 'live_margin_total',
      domain: 'game_bets',
      label: 'Live Actual (Margin / Total)',
      shortLabel: 'Live Actual',
      group: 'LIVE',
      defaultVisible: true,
      description: 'Live game margin or combined points scored so far.',
    },
    {
      id: 'live_pace',
      domain: 'game_bets',
      label: 'Full-Game Live Pace',
      shortLabel: 'Live Pace',
      group: 'LIVE',
      defaultVisible: true,
      description: 'Shrinkage-stabilized full-game pace incorporating live progress.',
    },
    {
      id: 'delta_vs_model',
      domain: 'game_bets',
      label: 'Delta vs FQ Model',
      shortLabel: 'Δ vs Model',
      group: 'VARIANCE',
      defaultVisible: true,
      description: 'Variance between live pace/final outcome and FQ pre-game model.',
    },
    {
      id: 'delta_vs_line',
      domain: 'game_bets',
      label: 'Delta vs Vegas Line',
      shortLabel: 'Δ vs Line',
      group: 'VARIANCE',
      defaultVisible: false,
      description: 'Live margin relative to the closing or open Vegas line.',
    },
    {
      id: 'edge_kelly',
      domain: 'game_bets',
      label: '+EV Edge & Kelly Units',
      shortLabel: 'EV / Kelly',
      group: 'MARKET',
      defaultVisible: true,
      description: 'Expected value edge % and fractional Kelly wager sizing.',
    },
    {
      id: 'live_cover_status',
      domain: 'game_bets',
      label: 'Live Cover / Cash Status',
      shortLabel: 'Status',
      group: 'LIVE',
      defaultVisible: true,
      description: 'Real-time bet tracking status (Covering, On Pace, Cashed, Missed).',
    },
  ],
  player_props: [
    {
      id: 'book_line',
      domain: 'player_props',
      label: 'Book Prop Line',
      shortLabel: 'Book Line',
      group: 'MARKET',
      defaultVisible: true,
      description: 'Sportsbook prop line and juice.',
    },
    {
      id: 'model_mean_std',
      domain: 'player_props',
      label: 'Model μ ± σ',
      shortLabel: 'Model μ ± σ',
      group: 'MODEL',
      defaultVisible: true,
      description: 'FQ projected mean and empirical standard deviation.',
    },
    {
      id: 'live_actual',
      domain: 'player_props',
      label: 'Live Box Actual',
      shortLabel: 'Live Actual',
      group: 'LIVE',
      defaultVisible: true,
      description: 'Real-time accrued box-score stat for the prop market.',
    },
    {
      id: 'live_pace',
      domain: 'player_props',
      label: 'Full-Game Live Pace',
      shortLabel: 'Live Pace',
      group: 'LIVE',
      defaultVisible: true,
      description: 'Stabilized full-game pace for the player prop.',
    },
    {
      id: 'delta_vs_model',
      domain: 'player_props',
      label: 'Δ vs Model',
      shortLabel: 'Δ vs Model',
      group: 'VARIANCE',
      defaultVisible: true,
      description: 'Difference between live pace/actual and FQ model mean.',
    },
    {
      id: 'delta_vs_line',
      domain: 'player_props',
      label: 'Δ vs Book Line',
      shortLabel: 'Δ vs Line',
      group: 'VARIANCE',
      defaultVisible: false,
      description: 'Current live cushion or deficit vs the sportsbook line.',
    },
    {
      id: 'win_prob',
      domain: 'player_props',
      label: 'Model Win Prob vs Implied',
      shortLabel: 'Win Prob',
      group: 'MODEL',
      defaultVisible: true,
      description: 'Calibrated model probability compared to sportsbook implied probability.',
    },
    {
      id: 'ev_edge',
      domain: 'player_props',
      label: '+EV Edge %',
      shortLabel: '+EV Edge',
      group: 'MARKET',
      defaultVisible: true,
      description: 'Pre-kickoff expected value edge %.',
    },
    {
      id: 'kelly_units',
      domain: 'player_props',
      label: 'Kelly (u)',
      shortLabel: 'Kelly (u)',
      group: 'MARKET',
      defaultVisible: true,
      description: 'Recommended fractional Kelly units.',
    },
    {
      id: 'tier',
      domain: 'player_props',
      label: 'Confidence Tier',
      shortLabel: 'Tier',
      group: 'MODEL',
      defaultVisible: true,
      description: 'ELITE / STRONG / LEAN / PASS grading.',
    },
    {
      id: 'live_status',
      domain: 'player_props',
      label: 'Live Status / Result',
      shortLabel: 'Status / Result',
      group: 'LIVE',
      defaultVisible: true,
      description: 'Real-time Over/Under cover, pace, or final settlement.',
    },
  ],
  fantasy_projections: [
    {
      id: 'ppr',
      domain: 'fantasy_projections',
      label: 'Full PPR Model',
      shortLabel: 'Full PPR',
      group: 'MODEL',
      defaultVisible: true,
      description: 'FQ Full-PPR fantasy projection.',
    },
    {
      id: 'half_ppr',
      domain: 'fantasy_projections',
      label: 'Half-PPR Model',
      shortLabel: 'Half-PPR',
      group: 'MODEL',
      defaultVisible: true,
      description: 'FQ 0.5-PPR fantasy projection.',
    },
    {
      id: 'std',
      domain: 'fantasy_projections',
      label: 'Standard Model',
      shortLabel: 'Standard',
      group: 'MODEL',
      defaultVisible: false,
      description: 'FQ non-PPR Standard projection.',
    },
    {
      id: 'tep',
      domain: 'fantasy_projections',
      label: 'TE-Premium Model',
      shortLabel: 'TE-Prem',
      group: 'MODEL',
      defaultVisible: false,
      description: 'FQ TE-Premium (+0.5/rec for TEs) projection.',
    },
    {
      id: 'pass6',
      domain: 'fantasy_projections',
      label: '6pt PassTD Model',
      shortLabel: '6pt PassTD',
      group: 'MODEL',
      defaultVisible: false,
      description: 'FQ 6-point passing touchdown projection.',
    },
    {
      id: 'p10_p90',
      domain: 'fantasy_projections',
      label: 'P10 Floor – P90 Ceiling',
      shortLabel: 'P10 – P90',
      group: 'MODEL',
      defaultVisible: true,
      description: 'Monte Carlo 10th to 90th percentile distribution range.',
    },
    {
      id: 'dfs_value',
      domain: 'fantasy_projections',
      label: 'DK / FD Salary & Value',
      shortLabel: 'DK / FD Val',
      group: 'MARKET',
      defaultVisible: true,
      description: 'DraftKings and FanDuel salaries with pts/$1k value multipliers.',
    },
    {
      id: 'model_stat_line',
      domain: 'fantasy_projections',
      label: 'Model Projected Stat Line',
      shortLabel: 'Model Stats',
      group: 'STATS',
      defaultVisible: true,
      description: 'Projected yards, targets, receptions, and touchdowns.',
    },
    {
      id: 'live_fantasy_pts',
      domain: 'fantasy_projections',
      label: 'Live Fantasy Pts',
      shortLabel: 'Live PPR',
      group: 'LIVE',
      defaultVisible: true,
      description: 'Real-time accrued fantasy points computed from live box stats.',
    },
    {
      id: 'live_fantasy_pace',
      domain: 'fantasy_projections',
      label: 'Live Fantasy Pace',
      shortLabel: 'Live Pace',
      group: 'LIVE',
      defaultVisible: true,
      description: 'Stabilized full-game fantasy finish pace.',
    },
    {
      id: 'live_stat_line',
      domain: 'fantasy_projections',
      label: 'Live Box Stat Line',
      shortLabel: 'Live Stats',
      group: 'STATS',
      defaultVisible: false,
      description: 'Live pass/rush/rec box score accrued during the game.',
    },
    {
      id: 'delta_vs_model',
      domain: 'fantasy_projections',
      label: 'Δ Live vs Model PPR',
      shortLabel: 'Δ vs Model',
      group: 'VARIANCE',
      defaultVisible: true,
      description: 'Real-time residual (Live or Pace PPR minus Model PPR).',
    },
    {
      id: 'live_clock_status',
      domain: 'fantasy_projections',
      label: 'Clock / Hit Status',
      shortLabel: 'Status / MAE',
      group: 'LIVE',
      defaultVisible: true,
      description: 'Game clock state and pace-vs-projection badge.',
    },
  ],
  football_stats: [
    {
      id: 'model_expected',
      domain: 'football_stats',
      label: 'Model Expected Baseline (xYAC / xRush / Model YBC / xComp%)',
      shortLabel: 'Model Exp',
      group: 'MODEL',
      defaultVisible: true,
      description: 'Expected performance baseline modeled from 10Hz spacing & trench data.',
    },
    {
      id: 'actual_season',
      domain: 'football_stats',
      label: 'Season Actual (YAC / YACo / OL YBC / Comp%)',
      shortLabel: 'Season Actual',
      group: 'STATS',
      defaultVisible: true,
      description: 'Season-to-date observed advanced telemetry.',
    },
    {
      id: 'delta_over_expected',
      domain: 'football_stats',
      label: 'Over Expected Δ (YACOE / RYOE / CPOE)',
      shortLabel: 'Δ Over Exp',
      group: 'VARIANCE',
      defaultVisible: true,
      description: 'Actual minus expected efficiency differential.',
    },
    {
      id: 'efficiency_rate',
      domain: 'football_stats',
      label: 'Efficiency & Usage Rates (YPRR / PBWR / Split)',
      shortLabel: 'Efficiency',
      group: 'STATS',
      defaultVisible: true,
      description: 'Rate metrics including YPRR, separation, OL PBWR/RBWR, and WR/TE/RB splits.',
    },
    {
      id: 'live_week14_actual',
      domain: 'football_stats',
      label: 'Live Wk 14 Box & PPR',
      shortLabel: 'Live Wk 14',
      group: 'LIVE',
      defaultVisible: true,
      description: 'Real-time Week 14 game stats matched from live box scores.',
    },
    {
      id: 'live_week14_pace',
      domain: 'football_stats',
      label: 'Live Wk 14 Pace vs Model Δ',
      shortLabel: 'Wk 14 Pace Δ',
      group: 'VARIANCE',
      defaultVisible: true,
      description: 'Full-game live fantasy/yardage pace compared to Week 14 FQ projection.',
    },
    {
      id: 'trend_sparkline',
      domain: 'football_stats',
      label: '12-Wk Historical Sparkline',
      shortLabel: '12-Wk Trend',
      group: 'STATS',
      defaultVisible: true,
      description: '12-week rolling trend & OLS slope indicator.',
    },
    {
      id: 'live_clock_status',
      domain: 'football_stats',
      label: 'Game Clock & Feed Status',
      shortLabel: 'Clock / Status',
      group: 'LIVE',
      defaultVisible: true,
      description: 'Live game status (PRE_GAME / IN_PROGRESS / FINAL) for player/team.',
    },
  ],
};

export const COMPARISON_PRESETS: Record<
  ComparisonPresetId,
  {
    label: string;
    description: string;
    viewMode: ComparisonViewMode;
    columnsByDomain: Record<ComparisonDomain, string[]>;
  }
> = {
  model_only: {
    label: 'Model Only',
    description: 'Clean pre-kickoff FQ model projections without live scoreboard columns.',
    viewMode: 'model_only',
    columnsByDomain: {
      game_bets: ['vegas_line', 'model_projection', 'edge_kelly'],
      player_props: [
        'book_line',
        'model_mean_std',
        'win_prob',
        'ev_edge',
        'kelly_units',
        'tier',
      ],
      fantasy_projections: [
        'ppr',
        'half_ppr',
        'std',
        'tep',
        'pass6',
        'p10_p90',
        'dfs_value',
        'model_stat_line',
      ],
      football_stats: [
        'model_expected',
        'actual_season',
        'delta_over_expected',
        'efficiency_rate',
        'trend_sparkline',
      ],
    },
  },
  model_vs_live: {
    label: 'Model vs Live',
    description: 'Side-by-side comparison of FQ projections against real-time actuals & Δ.',
    viewMode: 'split_model_vs_live',
    columnsByDomain: {
      game_bets: [
        'vegas_line',
        'model_projection',
        'live_score_clock',
        'live_margin_total',
        'live_pace',
        'delta_vs_model',
        'edge_kelly',
        'live_cover_status',
      ],
      player_props: [
        'book_line',
        'model_mean_std',
        'live_actual',
        'live_pace',
        'delta_vs_model',
        'ev_edge',
        'kelly_units',
        'tier',
        'live_status',
      ],
      fantasy_projections: [
        'ppr',
        'half_ppr',
        'p10_p90',
        'dfs_value',
        'model_stat_line',
        'live_fantasy_pts',
        'live_fantasy_pace',
        'delta_vs_model',
        'live_clock_status',
      ],
      football_stats: [
        'model_expected',
        'actual_season',
        'delta_over_expected',
        'efficiency_rate',
        'live_week14_actual',
        'live_week14_pace',
        'trend_sparkline',
        'live_clock_status',
      ],
    },
  },
  live_sweat: {
    label: 'Live Sweat',
    description: 'Live scoreboard focus with full-game pace, Δ vs line, and cover status.',
    viewMode: 'pace_vs_model',
    columnsByDomain: {
      game_bets: [
        'vegas_line',
        'live_score_clock',
        'live_margin_total',
        'live_pace',
        'delta_vs_line',
        'live_cover_status',
      ],
      player_props: [
        'book_line',
        'model_mean_std',
        'live_actual',
        'live_pace',
        'delta_vs_line',
        'kelly_units',
        'live_status',
      ],
      fantasy_projections: [
        'ppr',
        'live_fantasy_pts',
        'live_fantasy_pace',
        'live_stat_line',
        'delta_vs_model',
        'live_clock_status',
      ],
      football_stats: [
        'model_expected',
        'actual_season',
        'delta_over_expected',
        'live_week14_actual',
        'live_week14_pace',
        'live_clock_status',
      ],
    },
  },
  full_quant_delta: {
    label: 'Full Quant Δ',
    description: 'Enable all model, market, live box score, pace, and variance columns.',
    viewMode: 'live_delta_variance',
    columnsByDomain: {
      game_bets: COMPARISON_COLUMN_CATALOG.game_bets.map((c) => c.id),
      player_props: COMPARISON_COLUMN_CATALOG.player_props.map((c) => c.id),
      fantasy_projections: COMPARISON_COLUMN_CATALOG.fantasy_projections.map((c) => c.id),
      football_stats: COMPARISON_COLUMN_CATALOG.football_stats.map((c) => c.id),
    },
  },
};

export interface LiveGameSnapshot {
  gameId: string;
  awayTeam: string;
  homeTeam: string;
  clockState: LiveClockState;
  period: number;
  clockLabel: string;
  elapsedPct: number;
  liveAwayScore: number;
  liveHomeScore: number;
  liveCombinedTotal: number;
  liveHomeMargin: number;
  paceAwayScore: number;
  paceHomeScore: number;
  paceCombinedTotal: number;
  paceHomeMargin: number;
  source: 'ESPN_LIVE_API' | 'SLATE_GRADED_FINAL' | 'PRE_GAME_SCHEDULE';
}

export interface LivePlayerBoxSnapshot {
  playerName: string;
  team: string;
  gameId: string;
  clockState: LiveClockState;
  elapsedPct: number;
  clockLabel: string;
  passComp: number;
  passAtt: number;
  statLine: PlayerProjectedStatLine;
  fantasyActual: {
    ppr: number;
    halfPpr: number;
    std: number;
    tep: number;
    pass6: number;
  };
  fantasyPace: {
    ppr: number;
    halfPpr: number;
    std: number;
    tep: number;
    pass6: number;
  };
  source: 'ESPN_BOX_SCORE' | 'SLATE_GRADED_FINAL' | 'MODEL_PRE_KICK';
}

export interface GameBetLiveComparison {
  betId: string;
  gameId: string;
  market: string;
  pick: string;
  lineValue: number;
  modelValue: number;
  liveActual: number;
  livePace: number;
  deltaVsModel: number;
  deltaVsLine: number;
  liveStatus: LivePaceStatus;
  clockState: LiveClockState;
  clockLabel: string;
}

export interface PropBetLiveComparison {
  betId: string;
  gameId: string;
  playerName: string;
  market: string;
  pick: string;
  lineValue: number;
  modelProjection: number;
  liveActual: number;
  livePace: number;
  deltaVsModel: number;
  deltaVsLine: number;
  liveStatus: LivePaceStatus;
  clockState: LiveClockState;
  clockLabel: string;
}

export interface FantasyLiveComparison {
  projId: string;
  gameId: string;
  playerName: string;
  position: 'QB' | 'RB' | 'WR' | 'TE';
  team: string;
  modelPpr: number;
  modelHalfPpr: number;
  modelStd: number;
  modelTep: number;
  modelPass6: number;
  livePpr: number;
  liveHalfPpr: number;
  liveStd: number;
  liveTep: number;
  livePass6: number;
  pacePpr: number;
  paceHalfPpr: number;
  deltaPprVsModel: number;
  pacePprDeltaVsModel: number;
  absErrorPpr: number | null;
  liveStatLine: PlayerProjectedStatLine | null;
  liveStatus: LivePaceStatus;
  clockState: LiveClockState;
  clockLabel: string;
}

export interface LiveModelComparisonPayload {
  ok: boolean;
  syncedAtIso: string;
  liveSourceSummary: string;
  summaryStats: {
    totalGames: number;
    liveGamesCount: number;
    finalGamesCount: number;
    preGameCount: number;
    coveringOrCashedBetsCount: number;
    meanFantasyAbsDeltaPpr: number;
  };
  gamesById: Record<string, LiveGameSnapshot>;
  playersByKey: Record<string, LivePlayerBoxSnapshot>;
  gameBetComparisons: Record<string, GameBetLiveComparison>;
  propComparisons: Record<string, PropBetLiveComparison>;
  fantasyComparisons: Record<string, FantasyLiveComparison>;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function normalizeTeamCode(abbr?: string | null): string {
  const upper = (abbr || '').trim().toUpperCase();
  if (upper === 'WSH') return 'WAS';
  if (upper === 'JAC') return 'JAX';
  if (upper === 'LA') return 'LAR';
  return upper;
}

export function computeFantasyScoringFromStats(
  stats: PlayerProjectedStatLine,
  position: 'QB' | 'RB' | 'WR' | 'TE'
): {
  ppr: number;
  halfPpr: number;
  std: number;
  tep: number;
  pass6: number;
} {
  const basePass4 =
    stats.passYds * 0.04 + stats.passTds * 4 - stats.ints * 2;
  const basePass6 =
    stats.passYds * 0.04 + stats.passTds * 6 - stats.ints * 2;
  const rushRecBase =
    stats.rushYds * 0.1 +
    stats.rushTds * 6 +
    stats.recYds * 0.1 +
    stats.recTds * 6;

  const std = round1(basePass4 + rushRecBase);
  const halfPpr = round1(std + stats.rec * 0.5);
  const ppr = round1(std + stats.rec * 1.0);
  const tep = round1(ppr + (position === 'TE' ? stats.rec * 0.5 : 0));
  const pass6 = round1(basePass6 + rushRecBase + stats.rec * 1.0);

  return { ppr, halfPpr, std, tep, pass6 };
}

/**
 * Computes shrinkage-stabilized full-game pace so early Q1 noise does not over-extrapolate,
 * while guaranteeing monotonic scaling as actual stats accumulate across 4 quarters.
 */
export function computeLivePace(
  actualValue: number,
  elapsedPct: number,
  modelProjection: number
): number {
  const clampedElapsed = Math.max(0, Math.min(100, elapsedPct));
  if (clampedElapsed <= 0) return round1(modelProjection);
  if (clampedElapsed >= 100) return round1(actualValue);

  const remainingShare = (100 - clampedElapsed) / 100;
  const weightElapsed = Math.min(0.85, clampedElapsed / 100);
  const runRatePace =
    clampedElapsed >= 12 ? (actualValue / clampedElapsed) * 100 : modelProjection;
  const anchoredRemainingPace = actualValue + Math.max(0, modelProjection) * remainingShare;
  const blended = weightElapsed * runRatePace + (1 - weightElapsed) * anchoredRemainingPace;

  return round1(Math.max(actualValue, blended));
}

export function computeGameBetLiveComparison(
  game: WeekGameSchedule,
  bet: FormulatedBetPrediction,
  liveGame: LiveGameSnapshot
): GameBetLiveComparison {
  const clockState = liveGame.clockState;
  const clockLabel = liveGame.clockLabel;

  let modelValue = bet.modelProjection;
  let lineValue = bet.sportsbookLine;
  let liveActual = 0;
  let livePace = bet.modelProjection;
  let liveStatus: LivePaceStatus = 'PRE_GAME';

  if (bet.market === 'Point Spread') {
    // sportsbookLine & liveHomeMargin are from HOME perspective unless pick names away team
    const isHomePick = bet.pick.startsWith(game.homeTeam);
    const sign = isHomePick ? 1 : -1;
    lineValue = bet.sportsbookLine;
    modelValue = game.modelFairSpreadHome;
    liveActual =
      clockState === 'PRE_GAME'
        ? 0
        : sign * (liveGame.liveHomeScore - liveGame.liveAwayScore);
    livePace =
      clockState === 'PRE_GAME'
        ? sign * -game.modelFairSpreadHome
        : sign * liveGame.paceHomeMargin;
    const coverThreshold = lineValue; // margin + line > 0 covers when pick is team with line
    const actualMarginWithLine = liveActual + coverThreshold;
    const paceMarginWithLine = livePace + coverThreshold;

    if (clockState === 'FINAL') {
      liveStatus =
        bet.outcome === 'WIN'
          ? 'CASHED'
          : bet.outcome === 'LOSS'
            ? 'MISSED'
            : actualMarginWithLine > 0
              ? 'CASHED'
              : 'MISSED';
    } else if (clockState !== 'PRE_GAME') {
      liveStatus =
        actualMarginWithLine > 0
          ? 'COVERING'
          : paceMarginWithLine > 0
            ? 'ON_PACE'
            : 'TRAILING';
    }

    return {
      betId: bet.betId,
      gameId: bet.gameId,
      market: bet.market,
      pick: bet.pick,
      lineValue,
      modelValue: round1(sign * -modelValue),
      liveActual: round1(liveActual),
      livePace: round1(livePace),
      deltaVsModel:
        clockState === 'PRE_GAME'
          ? 0
          : round1(livePace - sign * -modelValue),
      deltaVsLine: clockState === 'PRE_GAME' ? 0 : round1(actualMarginWithLine),
      liveStatus,
      clockState,
      clockLabel,
    };
  }

  if (bet.market === 'Game Total') {
    const isUnder = bet.pick.toUpperCase().startsWith('UNDER');
    modelValue = game.modelFairTotal;
    lineValue = game.vegasTotal;
    liveActual = clockState === 'PRE_GAME' ? 0 : liveGame.liveCombinedTotal;
    livePace = clockState === 'PRE_GAME' ? modelValue : liveGame.paceCombinedTotal;

    if (clockState === 'FINAL') {
      const won = isUnder ? liveActual < lineValue : liveActual > lineValue;
      liveStatus = won ? 'CASHED' : 'MISSED';
    } else if (clockState !== 'PRE_GAME') {
      const paceCovers = isUnder ? livePace <= lineValue : livePace >= lineValue;
      const alreadyCashed = !isUnder && liveActual > lineValue;
      liveStatus = alreadyCashed ? 'CASHED' : paceCovers ? 'ON_PACE' : 'TRAILING';
    }

    return {
      betId: bet.betId,
      gameId: bet.gameId,
      market: bet.market,
      pick: bet.pick,
      lineValue,
      modelValue,
      liveActual: round1(liveActual),
      livePace: round1(livePace),
      deltaVsModel: clockState === 'PRE_GAME' ? 0 : round1(livePace - modelValue),
      deltaVsLine:
        clockState === 'PRE_GAME'
          ? 0
          : round1(isUnder ? lineValue - livePace : livePace - lineValue),
      liveStatus,
      clockState,
      clockLabel,
    };
  }

  // Moneyline
  const isHomeMl = bet.pick.startsWith(game.homeTeam);
  const pickedDiff =
    clockState === 'PRE_GAME'
      ? 0
      : isHomeMl
        ? liveGame.liveHomeScore - liveGame.liveAwayScore
        : liveGame.liveAwayScore - liveGame.liveHomeScore;
  const paceDiff =
    clockState === 'PRE_GAME'
      ? isHomeMl
        ? game.modelHomePts - game.modelAwayPts
        : game.modelAwayPts - game.modelHomePts
      : isHomeMl
        ? liveGame.paceHomeMargin
        : -liveGame.paceHomeMargin;

  if (clockState === 'FINAL') {
    liveStatus =
      bet.outcome === 'WIN' || pickedDiff > 0 ? 'CASHED' : 'MISSED';
  } else if (clockState !== 'PRE_GAME') {
    liveStatus = pickedDiff > 0 ? 'COVERING' : paceDiff > 0 ? 'ON_PACE' : 'TRAILING';
  }

  const modelMargin = isHomeMl
    ? round1(game.modelHomePts - game.modelAwayPts)
    : round1(game.modelAwayPts - game.modelHomePts);

  return {
    betId: bet.betId,
    gameId: bet.gameId,
    market: bet.market,
    pick: bet.pick,
    lineValue: bet.sportsbookLine,
    modelValue: modelMargin,
    liveActual: round1(pickedDiff),
    livePace: round1(paceDiff),
    deltaVsModel: clockState === 'PRE_GAME' ? 0 : round1(paceDiff - modelMargin),
    deltaVsLine: clockState === 'PRE_GAME' ? 0 : round1(pickedDiff),
    liveStatus,
    clockState,
    clockLabel,
  };
}

function extractPropActualFromBox(
  market: string,
  box: LivePlayerBoxSnapshot
): number {
  const s = box.statLine;
  switch (market) {
    case 'Passing Yards':
      return s.passYds;
    case 'Passing TDs':
      return s.passTds;
    case 'Pass Completions':
      return box.passComp;
    case 'Rushing Yards':
      return s.rushYds;
    case 'Rush + Rec Yards':
      return s.rushYds + s.recYds;
    case 'Receiving Yards':
      return s.recYds;
    case 'Receptions':
      return s.rec;
    case 'Anytime TD':
      return s.rushTds + s.recTds;
    default:
      return s.recYds || s.rushYds || s.passYds || 0;
  }
}

export function computePropBetLiveComparison(
  bet: FormulatedBetPrediction,
  liveGame: LiveGameSnapshot | undefined,
  livePlayer: LivePlayerBoxSnapshot | undefined
): PropBetLiveComparison {
  const clockState: LiveClockState =
    bet.status === 'GRADED' ? 'FINAL' : liveGame?.clockState || 'PRE_GAME';
  const clockLabel =
    bet.status === 'GRADED' ? 'FINAL' : liveGame?.clockLabel || 'Pre-Kickoff';
  const elapsedPct =
    clockState === 'FINAL' ? 100 : liveGame?.elapsedPct ?? 0;

  let liveActual = 0;
  if (bet.status === 'GRADED' && bet.actualValue !== null) {
    liveActual = bet.actualValue;
  } else if (clockState !== 'PRE_GAME' && livePlayer) {
    liveActual = extractPropActualFromBox(bet.market, livePlayer);
  }

  const livePace =
    clockState === 'PRE_GAME'
      ? bet.modelProjection
      : clockState === 'FINAL'
        ? liveActual
        : computeLivePace(liveActual, elapsedPct, bet.modelProjection);

  const isUnder = bet.pick.toUpperCase().includes('UNDER');
  const line = bet.sportsbookLine;
  const deltaVsLine =
    clockState === 'PRE_GAME'
      ? 0
      : round1(isUnder ? line - livePace : liveActual - line);
  const deltaVsModel =
    clockState === 'PRE_GAME'
      ? 0
      : round1(livePace - bet.modelProjection);

  let liveStatus: LivePaceStatus = 'PRE_GAME';
  if (clockState === 'FINAL') {
    if (bet.outcome === 'WIN') liveStatus = 'CASHED';
    else if (bet.outcome === 'LOSS') liveStatus = 'MISSED';
    else {
      const won = isUnder ? liveActual < line : liveActual > line;
      liveStatus = won ? 'CASHED' : 'MISSED';
    }
  } else if (clockState !== 'PRE_GAME') {
    if (!isUnder && liveActual > line) liveStatus = 'CASHED';
    else if (isUnder && liveActual > line) liveStatus = 'MISSED';
    else {
      const pacingGood = isUnder ? livePace < line : livePace >= line;
      liveStatus = pacingGood ? 'ON_PACE' : 'TRAILING';
    }
  }

  return {
    betId: bet.betId,
    gameId: bet.gameId,
    playerName: bet.playerName || 'Player',
    market: bet.market,
    pick: bet.pick,
    lineValue: line,
    modelProjection: bet.modelProjection,
    liveActual: round1(liveActual),
    livePace: round1(livePace),
    deltaVsModel,
    deltaVsLine,
    liveStatus,
    clockState,
    clockLabel,
  };
}

export function computeFantasyLiveComparison(
  proj: MultiFormatFantasyProjection,
  liveGame: LiveGameSnapshot | undefined,
  livePlayer: LivePlayerBoxSnapshot | undefined
): FantasyLiveComparison {
  const clockState: LiveClockState =
    proj.actualPpr !== null ? 'FINAL' : liveGame?.clockState || 'PRE_GAME';
  const clockLabel =
    proj.actualPpr !== null ? 'FINAL' : liveGame?.clockLabel || 'Pre-Kickoff';
  const elapsedPct =
    clockState === 'FINAL' ? 100 : liveGame?.elapsedPct ?? 0;

  let livePpr = 0;
  let liveHalfPpr = 0;
  let liveStd = 0;
  let liveTep = 0;
  let livePass6 = 0;
  let liveStatLine: PlayerProjectedStatLine | null = proj.actualStatLine;

  if (proj.actualPpr !== null) {
    livePpr = proj.actualPpr;
    liveHalfPpr = proj.actualHalfPpr ?? round1(proj.actualPpr * 0.88);
    liveStd = proj.actualStd ?? round1(proj.actualPpr * 0.78);
    liveTep = proj.actualTep ?? livePpr;
    livePass6 = proj.actualStatLine
      ? computeFantasyScoringFromStats(proj.actualStatLine, proj.position).pass6
      : livePpr;
  } else if (clockState !== 'PRE_GAME' && livePlayer) {
    livePpr = livePlayer.fantasyActual.ppr;
    liveHalfPpr = livePlayer.fantasyActual.halfPpr;
    liveStd = livePlayer.fantasyActual.std;
    liveTep = livePlayer.fantasyActual.tep;
    livePass6 = livePlayer.fantasyActual.pass6;
    liveStatLine = livePlayer.statLine;
  }

  const pacePpr =
    clockState === 'PRE_GAME'
      ? proj.pprProj
      : clockState === 'FINAL'
        ? livePpr
        : computeLivePace(livePpr, elapsedPct, proj.pprProj);
  const paceHalfPpr =
    clockState === 'PRE_GAME'
      ? proj.halfPprProj
      : clockState === 'FINAL'
        ? liveHalfPpr
        : computeLivePace(liveHalfPpr, elapsedPct, proj.halfPprProj);

  const deltaPprVsModel =
    clockState === 'PRE_GAME' ? 0 : round1(livePpr - proj.pprProj);
  const pacePprDeltaVsModel =
    clockState === 'PRE_GAME' ? 0 : round1(pacePpr - proj.pprProj);

  let liveStatus: LivePaceStatus = 'PRE_GAME';
  if (clockState === 'FINAL') {
    liveStatus = livePpr >= proj.pprProj ? 'CASHED' : 'MISSED';
  } else if (clockState !== 'PRE_GAME') {
    liveStatus = pacePpr >= proj.pprProj ? 'ON_PACE' : 'TRAILING';
  }

  return {
    projId: proj.projId,
    gameId: proj.gameId,
    playerName: proj.playerName,
    position: proj.position,
    team: proj.team,
    modelPpr: proj.pprProj,
    modelHalfPpr: proj.halfPprProj,
    modelStd: proj.stdProj,
    modelTep: proj.tepProj,
    modelPass6: proj.pass6Proj,
    livePpr,
    liveHalfPpr,
    liveStd,
    liveTep,
    livePass6,
    pacePpr,
    paceHalfPpr,
    deltaPprVsModel,
    pacePprDeltaVsModel,
    absErrorPpr: proj.absErrorPpr ?? (clockState === 'FINAL' ? round2(Math.abs(livePpr - proj.pprProj)) : null),
    liveStatLine,
    liveStatus,
    clockState,
    clockLabel,
  };
}

function emptyStatLine(): PlayerProjectedStatLine {
  return {
    passYds: 0,
    passTds: 0,
    ints: 0,
    rushYds: 0,
    rushTds: 0,
    targets: 0,
    rec: 0,
    recYds: 0,
    recTds: 0,
  };
}

function parseEspnClockPct(stateName: string, period: number, displayClock: string): number {
  if (stateName === 'post') return 100;
  if (stateName !== 'in') return 0;
  const qtr = Math.max(1, Math.min(4, period || 1));
  const parts = (displayClock || '15:00').split(':');
  const mins = parseInt(parts[0] || '15', 10);
  const secs = parseInt(parts[1] || '0', 10);
  const remainingInQtrMin = (Number.isFinite(mins) ? mins : 15) + (Number.isFinite(secs) ? secs : 0) / 60;
  const elapsedInQtrMin = Math.max(0, Math.min(15, 15 - remainingInQtrMin));
  const totalElapsedMin = (qtr - 1) * 15 + elapsedInQtrMin;
  return round1(Math.min(99, (totalElapsedMin / 60) * 100));
}

export async function fetchLiveEspnSnapshots(
  schedule: WeekGameSchedule[],
  fantasy: MultiFormatFantasyProjection[],
  options?: { skipNetwork?: boolean }
): Promise<{
  gamesById: Record<string, LiveGameSnapshot>;
  playersByKey: Record<string, LivePlayerBoxSnapshot>;
  liveSourceSummary: string;
}> {
  const gamesById: Record<string, LiveGameSnapshot> = {};
  const playersByKey: Record<string, LivePlayerBoxSnapshot> = {};

  // 1. Seed from current schedule & graded Week 14 actuals
  for (const g of schedule) {
    const isFinal = g.status === 'FINAL';
    const isLive = g.status === 'IN_PROGRESS';
    const liveAway = g.actualAwayScore ?? (isFinal || isLive ? g.modelAwayPts : 0);
    const liveHome = g.actualHomeScore ?? (isFinal || isLive ? g.modelHomePts : 0);
    const elapsedPct = isFinal ? 100 : isLive ? 50 : 0;

    gamesById[g.gameId] = {
      gameId: g.gameId,
      awayTeam: g.awayTeam,
      homeTeam: g.homeTeam,
      clockState: isFinal ? 'FINAL' : isLive ? 'IN_PROGRESS' : 'PRE_GAME',
      period: isFinal ? 4 : isLive ? 2 : 0,
      clockLabel: isFinal ? 'FINAL' : isLive ? 'Q2 LIVE' : g.kickoffLabel,
      elapsedPct,
      liveAwayScore: liveAway,
      liveHomeScore: liveHome,
      liveCombinedTotal: round1(liveAway + liveHome),
      liveHomeMargin: round1(liveHome - liveAway),
      paceAwayScore: isFinal ? liveAway : g.modelAwayPts,
      paceHomeScore: isFinal ? liveHome : g.modelHomePts,
      paceCombinedTotal: isFinal ? round1(liveAway + liveHome) : g.modelFairTotal,
      paceHomeMargin: isFinal ? round1(liveHome - liveAway) : round1(-g.modelFairSpreadHome),
      source: isFinal ? 'SLATE_GRADED_FINAL' : 'PRE_GAME_SCHEDULE',
    };
  }

  for (const fp of fantasy) {
    if (fp.actualPpr === null) continue;
    const key = fp.playerName.toLowerCase();
    const actualScores = {
      ppr: fp.actualPpr,
      halfPpr: fp.actualHalfPpr ?? round1(fp.actualPpr * 0.88),
      std: fp.actualStd ?? round1(fp.actualPpr * 0.78),
      tep: fp.actualTep ?? fp.actualPpr,
      pass6: fp.actualStatLine
        ? computeFantasyScoringFromStats(fp.actualStatLine, fp.position).pass6
        : fp.actualPpr,
    };
    playersByKey[key] = {
      playerName: fp.playerName,
      team: fp.team,
      gameId: fp.gameId,
      clockState: 'FINAL',
      elapsedPct: 100,
      clockLabel: 'FINAL',
      passComp: fp.statLine.passYds > 0 ? Math.round(fp.actualStatLine?.rec ?? 16) : 0,
      passAtt: 0,
      statLine: fp.actualStatLine || emptyStatLine(),
      fantasyActual: actualScores,
      fantasyPace: actualScores,
      source: 'SLATE_GRADED_FINAL',
    };
  }

  let liveSourceSummary = 'Verified Slate Baseline + Graded Finals';

  if (options?.skipNetwork) {
    return { gamesById, playersByKey, liveSourceSummary };
  }

  // 2. Live ESPN Scoreboard & active box score sync
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2600);
    const res = await fetch(
      'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard',
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as {
        events?: Array<{
          id?: string;
          status?: {
            period?: number;
            displayClock?: string;
            type?: { state?: string; shortDetail?: string };
          };
          competitions?: Array<{
            competitors?: Array<{
              homeAway?: string;
              score?: string;
              team?: { abbreviation?: string };
            }>;
          }>;
        }>;
      };

      const matchedLiveEventIds: Array<{ eventId: string; gameId: string; game: WeekGameSchedule }> = [];

      for (const ev of json.events || []) {
        const comp = ev.competitions?.[0];
        const awayComp = comp?.competitors?.find((c) => c.homeAway === 'away');
        const homeComp = comp?.competitors?.find((c) => c.homeAway === 'home');
        if (!awayComp || !homeComp) continue;

        const awayAbbr = normalizeTeamCode(awayComp.team?.abbreviation);
        const homeAbbr = normalizeTeamCode(homeComp.team?.abbreviation);
        const matchedGame = schedule.find(
          (g) => g.awayTeam === awayAbbr && g.homeTeam === homeAbbr
        );
        if (!matchedGame) continue;

        const espnState = (ev.status?.type?.state || 'pre').toLowerCase();
        const period = ev.status?.period || 0;
        const displayClock = ev.status?.displayClock || '0:00';
        const shortDetail = ev.status?.type?.shortDetail || matchedGame.kickoffLabel;
        const awayScore = Number(awayComp.score || 0);
        const homeScore = Number(homeComp.score || 0);

        if (espnState === 'in' || (espnState === 'post' && matchedGame.status !== 'FINAL')) {
          const clockState: LiveClockState =
            espnState === 'post'
              ? 'FINAL'
              : shortDetail.toLowerCase().includes('half')
                ? 'HALFTIME'
                : 'IN_PROGRESS';
          const elapsedPct = parseEspnClockPct(espnState, period, displayClock);
          const paceAway = computeLivePace(awayScore, elapsedPct, matchedGame.modelAwayPts);
          const paceHome = computeLivePace(homeScore, elapsedPct, matchedGame.modelHomePts);

          gamesById[matchedGame.gameId] = {
            gameId: matchedGame.gameId,
            awayTeam: matchedGame.awayTeam,
            homeTeam: matchedGame.homeTeam,
            clockState,
            period,
            clockLabel: shortDetail,
            elapsedPct,
            liveAwayScore: awayScore,
            liveHomeScore: homeScore,
            liveCombinedTotal: round1(awayScore + homeScore),
            liveHomeMargin: round1(homeScore - awayScore),
            paceAwayScore: paceAway,
            paceHomeScore: paceHome,
            paceCombinedTotal: round1(paceAway + paceHome),
            paceHomeMargin: round1(paceHome - paceAway),
            source: 'ESPN_LIVE_API',
          };

          if (ev.id && clockState !== 'FINAL') {
            matchedLiveEventIds.push({ eventId: ev.id, gameId: matchedGame.gameId, game: matchedGame });
          }
        }
      }

      // Fetch live box scores for up to 6 active IN_PROGRESS games concurrently
      await Promise.all(
        matchedLiveEventIds.slice(0, 6).map(async ({ eventId, gameId }) => {
          try {
            const c2 = new AbortController();
            const t2 = setTimeout(() => c2.abort(), 2200);
            const sumRes = await fetch(
              `https://site.api.espn.com/apis/site/v2/sports/football/nfl/summary?event=${encodeURIComponent(eventId)}`,
              { signal: c2.signal }
            );
            clearTimeout(t2);
            if (!sumRes.ok) return;
            const sumJson = (await sumRes.json()) as {
              boxscore?: {
                players?: Array<{
                  team?: { abbreviation?: string };
                  statistics?: Array<{
                    name?: string;
                    keys?: string[];
                    athletes?: Array<{
                      athlete?: { displayName?: string };
                      stats?: string[];
                    }>;
                  }>;
                }>;
              };
            };

            const gameSnap = gamesById[gameId];
            if (!gameSnap) return;

            for (const teamBlock of sumJson.boxscore?.players || []) {
              const teamCode = normalizeTeamCode(teamBlock.team?.abbreviation);
              const playerStatsMap = new Map<
                string,
                { passComp: number; passAtt: number; line: PlayerProjectedStatLine }
              >();

              const getOrInit = (name: string) => {
                let cur = playerStatsMap.get(name);
                if (!cur) {
                  cur = { passComp: 0, passAtt: 0, line: emptyStatLine() };
                  playerStatsMap.set(name, cur);
                }
                return cur;
              };

              for (const statGroup of teamBlock.statistics || []) {
                const cat = (statGroup.name || '').toLowerCase();
                for (const ath of statGroup.athletes || []) {
                  const pName = ath.athlete?.displayName?.trim();
                  const vals = ath.stats || [];
                  if (!pName || vals.length === 0) continue;
                  const entry = getOrInit(pName);

                  if (cat === 'passing') {
                    const [compStr, attStr] = (vals[0] || '0/0').split('/');
                    entry.passComp = parseInt(compStr || '0', 10) || 0;
                    entry.passAtt = parseInt(attStr || '0', 10) || 0;
                    entry.line.passYds = parseFloat(vals[1] || '0') || 0;
                    entry.line.passTds = parseFloat(vals[3] || '0') || 0;
                    entry.line.ints = parseFloat(vals[4] || '0') || 0;
                  } else if (cat === 'rushing') {
                    entry.line.rushYds = parseFloat(vals[1] || '0') || 0;
                    entry.line.rushTds = parseFloat(vals[3] || '0') || 0;
                  } else if (cat === 'receiving') {
                    entry.line.rec = parseFloat(vals[0] || '0') || 0;
                    entry.line.recYds = parseFloat(vals[1] || '0') || 0;
                    entry.line.recTds = parseFloat(vals[3] || '0') || 0;
                    entry.line.targets = parseFloat(vals[5] || vals[0] || '0') || 0;
                  }
                }
              }

              for (const [pName, rec] of playerStatsMap.entries()) {
                const key = pName.toLowerCase();
                const fpMatch = fantasy.find((f) => f.playerName.toLowerCase() === key);
                const pos = fpMatch?.position || (rec.line.passYds > 0 ? 'QB' : rec.line.rushYds > rec.line.recYds ? 'RB' : 'WR');
                const actualScores = computeFantasyScoringFromStats(rec.line, pos);
                const paceScores = fpMatch
                  ? {
                      ppr: computeLivePace(actualScores.ppr, gameSnap.elapsedPct, fpMatch.pprProj),
                      halfPpr: computeLivePace(actualScores.halfPpr, gameSnap.elapsedPct, fpMatch.halfPprProj),
                      std: computeLivePace(actualScores.std, gameSnap.elapsedPct, fpMatch.stdProj),
                      tep: computeLivePace(actualScores.tep, gameSnap.elapsedPct, fpMatch.tepProj),
                      pass6: computeLivePace(actualScores.pass6, gameSnap.elapsedPct, fpMatch.pass6Proj),
                    }
                  : actualScores;

                playersByKey[key] = {
                  playerName: pName,
                  team: teamCode,
                  gameId,
                  clockState: gameSnap.clockState,
                  elapsedPct: gameSnap.elapsedPct,
                  clockLabel: gameSnap.clockLabel,
                  passComp: rec.passComp,
                  passAtt: rec.passAtt,
                  statLine: rec.line,
                  fantasyActual: actualScores,
                  fantasyPace: paceScores,
                  source: 'ESPN_BOX_SCORE',
                };
              }
            }
          } catch {
            // Skip single-game box error cleanly
          }
        })
      );

      liveSourceSummary = `ESPN Live NFL Feed (${matchedLiveEventIds.length} active · Slate Synced)`;
    }
  } catch {
    // Graceful offline / timeout fallback
  }

  return { gamesById, playersByKey, liveSourceSummary };
}

export async function buildLiveModelComparisonPayload(
  schedule: WeekGameSchedule[],
  bets: FormulatedBetPrediction[],
  fantasy: MultiFormatFantasyProjection[],
  options?: { skipNetwork?: boolean; gameId?: string }
): Promise<LiveModelComparisonPayload> {
  const filteredSchedule = options?.gameId
    ? schedule.filter((g) => g.gameId === options.gameId)
    : schedule;
  const filteredBets = options?.gameId
    ? bets.filter((b) => b.gameId === options.gameId)
    : bets;
  const filteredFantasy = options?.gameId
    ? fantasy.filter((f) => f.gameId === options.gameId)
    : fantasy;

  const { gamesById, playersByKey, liveSourceSummary } =
    await fetchLiveEspnSnapshots(filteredSchedule, filteredFantasy, {
      skipNetwork: options?.skipNetwork,
    });

  const gameBetComparisons: Record<string, GameBetLiveComparison> = {};
  const propComparisons: Record<string, PropBetLiveComparison> = {};
  const fantasyComparisons: Record<string, FantasyLiveComparison> = {};

  for (const bet of filteredBets) {
    const liveGame = gamesById[bet.gameId];
    if (bet.category === 'GAME_LINE') {
      const game = filteredSchedule.find((g) => g.gameId === bet.gameId);
      if (game && liveGame) {
        gameBetComparisons[bet.betId] = computeGameBetLiveComparison(game, bet, liveGame);
      }
    } else {
      const playerSnap = bet.playerName
        ? playersByKey[bet.playerName.toLowerCase()]
        : undefined;
      propComparisons[bet.betId] = computePropBetLiveComparison(
        bet,
        liveGame,
        playerSnap
      );
    }
  }

  for (const proj of filteredFantasy) {
    const liveGame = gamesById[proj.gameId];
    const playerSnap = playersByKey[proj.playerName.toLowerCase()];
    fantasyComparisons[proj.projId] = computeFantasyLiveComparison(
      proj,
      liveGame,
      playerSnap
    );
  }

  const allGames = Object.values(gamesById);
  const liveGamesCount = allGames.filter(
    (g) => g.clockState === 'IN_PROGRESS' || g.clockState === 'HALFTIME'
  ).length;
  const finalGamesCount = allGames.filter((g) => g.clockState === 'FINAL').length;
  const preGameCount = allGames.filter((g) => g.clockState === 'PRE_GAME').length;

  const allBetComps = [
    ...Object.values(gameBetComparisons),
    ...Object.values(propComparisons),
  ];
  const coveringOrCashedBetsCount = allBetComps.filter(
    (c) =>
      c.liveStatus === 'CASHED' ||
      c.liveStatus === 'COVERING' ||
      c.liveStatus === 'ON_PACE'
  ).length;

  const activeFantasy = Object.values(fantasyComparisons).filter(
    (f) => f.clockState !== 'PRE_GAME'
  );
  const meanFantasyAbsDeltaPpr =
    activeFantasy.length > 0
      ? round2(
          activeFantasy.reduce(
            (acc, f) => acc + Math.abs(f.deltaPprVsModel),
            0
          ) / activeFantasy.length
        )
      : 0;

  return {
    ok: true,
    syncedAtIso: new Date().toISOString(),
    liveSourceSummary,
    summaryStats: {
      totalGames: allGames.length,
      liveGamesCount,
      finalGamesCount,
      preGameCount,
      coveringOrCashedBetsCount,
      meanFantasyAbsDeltaPpr,
    },
    gamesById,
    playersByKey,
    gameBetComparisons,
    propComparisons,
    fantasyComparisons,
  };
}
