import crypto from 'node:crypto';
import {
  americanToImpliedProb,
  computeQuarterKellyUnits,
  normalCdf,
} from './modelGovernanceEngine';
import { getDefensiveSystemProfile } from './adminComparisonLedgerEngine';
import type { WeekGameSchedule } from './nflSlateLedgerEngine';
import {
  getGameWeatherForecast,
  type StadiumWeatherImpact,
} from './stadiumWeatherEngine';

export interface NflCalendarContext {
  season: number;
  seasonType: 2 | 3;
  week: number;
  displayWeekLabel: string;
  nextWeek: number | null;
  isPostseason: boolean;
  weekStartIso: string;
  weekEndIso: string;
  rolloverWindowActive: boolean;
}

export interface LiveEspnGameSnapshot {
  gameId: string;
  espnEventId: string;
  season: number;
  seasonType: 2 | 3;
  week: number;
  awayTeam: string;
  homeTeam: string;
  matchupLabel: string;
  kickoffIso: string;
  kickoffLabel: string;
  slot: WeekGameSchedule['slot'];
  venue: string;
  isDome: boolean;
  vegasSpreadHome: number;
  vegasTotal: number;
  homeMoneyline: number;
  awayMoneyline: number;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'FINAL';
  awayScore: number | null;
  homeScore: number | null;
  injurySummary?: string;
  playerStatLeaders: Record<string, { metric: string; displayValue: string; numericValue: number | null }>;
}

export interface AutonomousWeekGameProjection {
  gameId: string;
  season: number;
  week: number;
  matchupLabel: string;
  awayTeam: string;
  homeTeam: string;
  slot: WeekGameSchedule['slot'];
  kickoffIso: string;
  kickoffLabel: string;
  venue: string;
  isDome: boolean;
  vegasSpreadHome: number;
  vegasTotal: number;
  homeMoneyline: number;
  awayMoneyline: number;
  v3FairSpreadHome: number;
  v3FairTotal: number;
  spreadPick: string;
  spreadEdgePct: number;
  spreadKellyUnits: number;
  spreadProb: number;
  totalPick: string;
  totalEdgePct: number;
  totalKellyUnits: number;
  totalProb: number;
  mlPick: string;
  mlEdgePct: number;
  mlKellyUnits: number;
  mlProb: number;
  dcSchemeSummary: string;
  injurySummary?: string;
  weather: StadiumWeatherImpact;
  sealedPreGame: boolean;
  sealedAtIso: string;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'FINAL';
  actualAwayScore: number | null;
  actualHomeScore: number | null;
  spreadOutcome: 'WIN' | 'LOSS' | 'PUSH' | null;
  totalOutcome: 'WIN' | 'LOSS' | 'PUSH' | null;
  mlOutcome: 'WIN' | 'LOSS' | 'PUSH' | null;
  gamePnlUnits: number;
  brierSum: number;
  gradedMarketCount: number;
}

export interface AutonomousWeekScorecard {
  totalGames: number;
  finalGames: number;
  pendingGames: number;
  activePlaysCount: number;
  wins: number;
  losses: number;
  pushes: number;
  totalKellyRisked: number;
  totalPnlUnits: number;
  roiPct: number;
  avgBrierScore: number | null;
  allGamesFinal: boolean;
  readyForNextWeekRollover: boolean;
}

export interface AutonomousWeekSlate {
  slateKey: string;
  season: number;
  seasonType: 2 | 3;
  week: number;
  displayWeekLabel: string;
  modelVersion: string;
  generatedAtIso: string;
  lastSyncedAtIso: string;
  source: 'ESPN_LIVE' | 'SCHEDULE_SEED';
  sealedPreGameHash: string;
  games: AutonomousWeekGameProjection[];
  scorecard: AutonomousWeekScorecard;
}

export interface WeeklyAutopilotRunRecord {
  runId: string;
  mode: 'formulate' | 'pre_kickoff' | 'post_game' | 'full';
  executedAtIso: string;
  season: number;
  week: number;
  displayWeekLabel: string;
  espnSyncOk: boolean;
  espnGamesFound: number;
  week15NewlyGraded: number;
  autonomousNewlyGraded: number;
  formulatedWeeks: string[];
  rolledOverToWeek: number | null;
  summary: string;
}

const MS_PER_DAY = 86_400_000;
const MS_PER_WEEK = 7 * MS_PER_DAY;
const V3_SPREAD_STD = 13.6;
const V3_TOTAL_STD = 13.8;

const POSTSEASON_LABELS: Record<number, string> = {
  19: 'Wild Card Round',
  20: 'Divisional Round',
  21: 'Conference Championships',
  22: 'Super Bowl',
};

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

/**
 * Returns the first Thursday of September kickoff anchor (Tue 12:00 UTC of Week 1)
 * for any NFL season year. For 2026: Labor Day is Sep 7, Kickoff Thu is Sep 10,
 * Week 1 Tuesday boundary is Sep 8 12:00 UTC.
 */
function getSeasonWeek1TuesdayMs(season: number): number {
  const sep1 = new Date(Date.UTC(season, 8, 1, 12, 0, 0, 0));
  const sep1Day = sep1.getUTCDay(); // 0=Sun..6=Sat
  // Find first Monday of September (Labor Day), then TNF kickoff is +3 days? Wait:
  // NFL Kickoff Thursday is always the Thursday following Labor Day (first Monday of Sep).
  const daysToFirstMonday = (1 - sep1Day + 7) % 7;
  const laborDayMs = sep1.getTime() + daysToFirstMonday * MS_PER_DAY;
  const kickoffThuMs = laborDayMs + 3 * MS_PER_DAY;
  // Tuesday before kickoff Thursday is -2 days (12:00 UTC / 7:00 AM ET)
  return kickoffThuMs - 2 * MS_PER_DAY;
}

/**
 * Resolves the active NFL season and week for any timestamp.
 * NFL week boundaries roll forward every Tuesday at 12:00 UTC (7:00 AM ET).
 * - Weeks 1–18: Regular Season (seasonType 2)
 * - Weeks 19–22: Postseason (seasonType 3)
 */
export function resolveCurrentNflWeek(nowInput?: string | Date): NflCalendarContext {
  const nowDate = nowInput ? new Date(nowInput) : new Date();
  const nowMs = nowDate.getTime();
  const year = nowDate.getUTCFullYear();

  const currentYearStartMs = getSeasonWeek1TuesdayMs(year);
  // If we are before this calendar year's September kickoff, we belong to the prior NFL season
  const season = nowMs >= currentYearStartMs ? year : year - 1;
  const week1StartMs = getSeasonWeek1TuesdayMs(season);

  const rawWeekIndex = Math.floor((nowMs - week1StartMs) / MS_PER_WEEK);
  const clampedWeek = Math.max(1, Math.min(22, rawWeekIndex + 1));
  const isPostseason = clampedWeek >= 19;
  const seasonType: 2 | 3 = isPostseason ? 3 : 2;

  const weekStartMs = week1StartMs + (clampedWeek - 1) * MS_PER_WEEK;
  const weekEndMs = weekStartMs + MS_PER_WEEK - 1000;

  const displayWeekLabel = isPostseason
    ? POSTSEASON_LABELS[clampedWeek] || `Postseason Week ${clampedWeek - 18}`
    : `Week ${clampedWeek}`;

  const nextWeek = clampedWeek < 22 ? clampedWeek + 1 : null;
  // Rollover window: Tuesday 12:00 UTC through Wednesday 23:59 UTC
  const dayUtc = nowDate.getUTCDay();
  const hourUtc = nowDate.getUTCHours();
  const rolloverWindowActive = (dayUtc === 2 && hourUtc >= 12) || dayUtc === 3;

  return {
    season,
    seasonType,
    week: clampedWeek,
    displayWeekLabel,
    nextWeek,
    isPostseason,
    weekStartIso: new Date(weekStartMs).toISOString(),
    weekEndIso: new Date(weekEndMs).toISOString(),
    rolloverWindowActive,
  };
}

function classifyKickoffSlot(kickoffIso: string): WeekGameSchedule['slot'] {
  const d = new Date(kickoffIso);
  // Approximate Eastern Time offset (EST -5h in Dec/Jan, EDT -4h in Sep/Oct)
  const month = d.getUTCMonth();
  const etOffsetHrs = month >= 2 && month <= 9 ? 4 : 5;
  const etDate = new Date(d.getTime() - etOffsetHrs * 3_600_000);
  const day = etDate.getUTCDay();
  const hour = etDate.getUTCHours();

  if (day === 3) return 'WED';
  if (day === 4) return 'TNF';
  if (day === 5) return 'FRI';
  if (day === 6) return 'SAT';
  if (day === 1) return 'MNF';
  if (day === 0) {
    if (hour < 12) return 'SUN_INTL';
    if (hour >= 19) return 'SNF';
    if (hour >= 15) return 'SUN_LATE';
    return 'SUN_EARLY';
  }
  return 'SUN_EARLY';
}

function formatEtKickoffLabel(kickoffIso: string): string {
  try {
    const d = new Date(kickoffIso);
    return (
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York',
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(d) + ' ET'
    );
  } catch {
    return kickoffIso;
  }
}

function devigAmericanPair(homeMl: number, awayMl: number): { home: number; away: number } {
  const rawHome = americanToImpliedProb(homeMl);
  const rawAway = americanToImpliedProb(awayMl);
  const sum = rawHome + rawAway;
  if (sum <= 0) return { home: 0.5, away: 0.5 };
  return { home: rawHome / sum, away: rawAway / sum };
}

function estimateMoneylineFromSpread(spreadHome: number): { homeMl: number; awayMl: number } {
  const winProbHome = Math.max(0.08, Math.min(0.92, normalCdf(-spreadHome / V3_SPREAD_STD)));
  const probToAmerican = (p: number) =>
    p >= 0.5
      ? Math.round((-p / (1 - p)) * 100)
      : Math.round(((1 - p) / p) * 100);
  return {
    homeMl: probToAmerican(winProbHome),
    awayMl: probToAmerican(1 - winProbHome),
  };
}

function computeSlateSealHash(games: AutonomousWeekGameProjection[]): string {
  const payload = games
    .map((g) => `${g.gameId}|${g.v3FairSpreadHome}|${g.v3FairTotal}|${g.spreadPick}|${g.totalPick}|${g.mlPick}`)
    .sort()
    .join(';');
  return crypto.createHash('sha256').update(payload).digest('hex').slice(0, 16);
}

/**
 * Fetches official NFL week scoreboard, live odds, scores, and leaders from ESPN's public endpoint.
 * Gracefully degrades with ok:false when offline or sandboxed.
 */
export async function fetchLiveEspnWeekScoreboard(params: {
  season: number;
  week: number;
  seasonType?: 2 | 3;
}): Promise<{
  ok: boolean;
  games: LiveEspnGameSnapshot[];
  error?: string;
}> {
  const seasonType = params.seasonType ?? (params.week >= 19 ? 3 : 2);
  const espnWeek = seasonType === 3 ? params.week - 18 : params.week;
  const url = `https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?seasontype=${seasonType}&week=${espnWeek}&dates=${params.season}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, games: [], error: `ESPN returned HTTP ${res.status}` };
    }
    const json = (await res.json()) as {
      events?: Array<{
        id?: string;
        date?: string;
        competitions?: Array<{
          venue?: { fullName?: string; indoor?: boolean };
          status?: { type?: { state?: string; completed?: boolean } };
          odds?: Array<{
            details?: string;
            overUnder?: number;
            homeTeamOdds?: { moneyLine?: number };
            awayTeamOdds?: { moneyLine?: number };
            spread?: number;
          }>;
          competitors?: Array<{
            homeAway?: 'home' | 'away';
            score?: string;
            team?: { abbreviation?: string };
            leaders?: Array<{
              shortDisplayName?: string;
              leaders?: Array<{
                athlete?: { displayName?: string };
                displayValue?: string;
                value?: number;
              }>;
            }>;
          }>;
        }>;
      }>;
    };

    const parsed: LiveEspnGameSnapshot[] = [];
    for (const ev of json.events ?? []) {
      const comp = ev.competitions?.[0];
      if (!comp || !comp.competitors) continue;
      const home = comp.competitors.find((c) => c.homeAway === 'home');
      const away = comp.competitors.find((c) => c.homeAway === 'away');
      const homeAbbr = home?.team?.abbreviation?.toUpperCase();
      const awayAbbr = away?.team?.abbreviation?.toUpperCase();
      if (!homeAbbr || !awayAbbr) continue;

      const kickoffIso = ev.date || new Date().toISOString();
      const odds = comp.odds?.[0];
      const spreadVal = typeof odds?.spread === 'number' ? odds.spread : -2.5;
      const totalVal = typeof odds?.overUnder === 'number' ? odds.overUnder : 43.5;
      const estMl = estimateMoneylineFromSpread(spreadVal);
      const homeMl = odds?.homeTeamOdds?.moneyLine ?? estMl.homeMl;
      const awayMl = odds?.awayTeamOdds?.moneyLine ?? estMl.awayMl;

      const stateStr = comp.status?.type?.state?.toLowerCase();
      const completed = Boolean(comp.status?.type?.completed) || stateStr === 'post';
      const inProgress = !completed && stateStr === 'in';
      const status: LiveEspnGameSnapshot['status'] = completed
        ? 'FINAL'
        : inProgress
          ? 'IN_PROGRESS'
          : 'SCHEDULED';

      const homeScoreRaw = home?.score !== undefined ? Number(home.score) : null;
      const awayScoreRaw = away?.score !== undefined ? Number(away.score) : null;

      const playerStatLeaders: LiveEspnGameSnapshot['playerStatLeaders'] = {};
      for (const side of [home, away]) {
        for (const cat of side?.leaders ?? []) {
          const top = cat.leaders?.[0];
          if (!top?.athlete?.displayName) continue;
          playerStatLeaders[top.athlete.displayName] = {
            metric: cat.shortDisplayName || 'Stat',
            displayValue: top.displayValue || '',
            numericValue: typeof top.value === 'number' ? top.value : null,
          };
        }
      }

      parsed.push({
        gameId: `${params.season}_${params.week}_${awayAbbr}_${homeAbbr}`,
        espnEventId: ev.id || `${params.season}_${params.week}_${awayAbbr}_${homeAbbr}`,
        season: params.season,
        seasonType,
        week: params.week,
        awayTeam: awayAbbr,
        homeTeam: homeAbbr,
        matchupLabel: `${awayAbbr} @ ${homeAbbr}`,
        kickoffIso,
        kickoffLabel: formatEtKickoffLabel(kickoffIso),
        slot: classifyKickoffSlot(kickoffIso),
        venue: comp.venue?.fullName || `${homeAbbr} Stadium`,
        isDome: Boolean(comp.venue?.indoor),
        vegasSpreadHome: round1(spreadVal),
        vegasTotal: round1(totalVal),
        homeMoneyline: homeMl,
        awayMoneyline: awayMl,
        status,
        awayScore: homeScoreRaw !== null && Number.isFinite(awayScoreRaw) ? awayScoreRaw : null,
        homeScore: homeScoreRaw !== null && Number.isFinite(homeScoreRaw) ? homeScoreRaw : null,
        playerStatLeaders,
      });
    }

    return { ok: true, games: parsed };
  } catch (err) {
    return {
      ok: false,
      games: [],
      error: err instanceof Error ? err.message : 'Unable to reach ESPN scoreboard',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

function buildV3AutonomousGameProjection(
  g: LiveEspnGameSnapshot,
  nowIso: string
): AutonomousWeekGameProjection {
  const awayDef = getDefensiveSystemProfile(g.awayTeam);
  const homeDef = getDefensiveSystemProfile(g.homeTeam);

  // Calibrated V3 defensive system edge adjustment (bounded tightly to avoid overconfidence)
  const homeDefEdge = homeDef ? (16 - homeDef.nflRank) * 0.08 : 0;
  const awayDefEdge = awayDef ? (16 - awayDef.nflRank) * 0.08 : 0;
  const rawDefDiff = Math.max(-2.4, Math.min(2.4, homeDefEdge - awayDefEdge));
  const v3FairSpreadHome = round1(g.vegasSpreadHome - rawDefDiff * 0.65);

  const weather = getGameWeatherForecast(g.homeTeam);
  const avgDefRank =
    ((homeDef?.nflRank ?? 16) + (awayDef?.nflRank ?? 16)) / 2;
  const weatherTotalDelta = g.status === 'SCHEDULED' ? weather.gameTotalDeltaPts : 0;
  const totalEnvShift = (avgDefRank - 16) * 0.07 + (g.isDome ? 0.5 : -0.4) + weatherTotalDelta;
  const v3FairTotal = round1(g.vegasTotal + Math.max(-4.5, Math.min(2.5, totalEnvShift)));

  // Spread market (V3 empirical 13.6 std + 1.5% deadzone filter)
  const spreadEdgePts = g.vegasSpreadHome - v3FairSpreadHome; // >0 favors home ATS
  const homeCoverProb = Math.max(0.05, Math.min(0.95, normalCdf(spreadEdgePts / V3_SPREAD_STD)));
  const awayCoverProb = 1 - homeCoverProb;
  const pickHomeSpread = homeCoverProb >= awayCoverProb;
  const spreadProb = round4(pickHomeSpread ? homeCoverProb : awayCoverProb);
  const stdImplied = americanToImpliedProb(-110);
  const spreadEdgePct = round2((spreadProb - stdImplied) * 100);
  const spreadQualifies = spreadEdgePct >= 1.5;
  const spreadLabel = pickHomeSpread
    ? `${g.homeTeam} ${g.vegasSpreadHome > 0 ? '+' : ''}${g.vegasSpreadHome}`
    : `${g.awayTeam} ${-g.vegasSpreadHome > 0 ? '+' : ''}${-g.vegasSpreadHome}`;
  const spreadPick = spreadQualifies ? spreadLabel : `PASS (${spreadLabel} <1.5%)`;
  const spreadKellyUnits = spreadQualifies
    ? round2(Math.min(1.5, computeQuarterKellyUnits(spreadProb, -110)))
    : 0;

  // Total market (V3 empirical 13.8 std + 1.8% deadzone filter)
  const totalEdgePts = v3FairTotal - g.vegasTotal;
  const overProb = Math.max(0.05, Math.min(0.95, normalCdf(totalEdgePts / V3_TOTAL_STD)));
  const underProb = 1 - overProb;
  const pickOver = overProb >= underProb;
  const totalProb = round4(pickOver ? overProb : underProb);
  const totalEdgePct = round2((totalProb - stdImplied) * 100);
  const totalQualifies = totalEdgePct >= 1.8;
  const totalLabel = `${pickOver ? 'OVER' : 'UNDER'} ${g.vegasTotal}`;
  const totalPick = totalQualifies ? totalLabel : `PASS (${totalLabel} <1.8%)`;
  const totalKellyUnits = totalQualifies
    ? round2(Math.min(1.5, computeQuarterKellyUnits(totalProb, -110)))
    : 0;

  // Moneyline market (de-vigged market blend on >=7pt spreads + longshot gate)
  const devig = devigAmericanPair(g.homeMoneyline, g.awayMoneyline);
  const rawModelHomeWin = Math.max(0.04, Math.min(0.96, normalCdf(-v3FairSpreadHome / V3_SPREAD_STD)));
  const heavySpread = Math.abs(g.vegasSpreadHome) >= 7.0;
  const homeWinProb = heavySpread
    ? 0.55 * devig.home + 0.45 * rawModelHomeWin
    : 0.35 * devig.home + 0.65 * rawModelHomeWin;
  const awayWinProb = 1 - homeWinProb;
  const homeMlEdge = (homeWinProb - americanToImpliedProb(g.homeMoneyline)) * 100;
  const awayMlEdge = (awayWinProb - americanToImpliedProb(g.awayMoneyline)) * 100;
  const pickHomeMl = homeMlEdge >= awayMlEdge;
  const mlOdds = pickHomeMl ? g.homeMoneyline : g.awayMoneyline;
  const mlProb = round4(pickHomeMl ? homeWinProb : awayWinProb);
  const mlEdgePct = round2(pickHomeMl ? homeMlEdge : awayMlEdge);
  const mlMinEdge = mlOdds >= 220 ? 4.5 : 2.5;
  const mlQualifies = mlEdgePct >= mlMinEdge;
  const mlLabel = `${pickHomeMl ? g.homeTeam : g.awayTeam} ML (${mlOdds > 0 ? '+' : ''}${mlOdds})`;
  const mlPick = mlQualifies ? mlLabel : `PASS (${mlLabel} <${mlMinEdge}%)`;
  const mlKellyUnits = mlQualifies
    ? round2(Math.min(1.0, computeQuarterKellyUnits(mlProb, mlOdds)))
    : 0;

  const dcParts: string[] = [];
  if (homeDef) dcParts.push(`${g.homeTeam} DC ${homeDef.dcName} (#${homeDef.nflRank})`);
  if (awayDef) dcParts.push(`${g.awayTeam} DC ${awayDef.dcName} (#${awayDef.nflRank})`);

  return {
    gameId: g.gameId,
    season: g.season,
    week: g.week,
    matchupLabel: g.matchupLabel,
    awayTeam: g.awayTeam,
    homeTeam: g.homeTeam,
    slot: g.slot,
    kickoffIso: g.kickoffIso,
    kickoffLabel: g.kickoffLabel,
    venue: g.venue,
    isDome: g.isDome,
    vegasSpreadHome: g.vegasSpreadHome,
    vegasTotal: g.vegasTotal,
    homeMoneyline: g.homeMoneyline,
    awayMoneyline: g.awayMoneyline,
    v3FairSpreadHome,
    v3FairTotal,
    spreadPick,
    spreadEdgePct,
    spreadKellyUnits,
    spreadProb,
    totalPick,
    totalEdgePct,
    totalKellyUnits,
    totalProb,
    mlPick,
    mlEdgePct,
    mlKellyUnits,
    mlProb,
    dcSchemeSummary: dcParts.length > 0 ? dcParts.join(' vs ') : 'League-average DC scheme priors',
    injurySummary: g.injurySummary,
    weather,
    sealedPreGame: false,
    sealedAtIso: nowIso,
    status: g.status,
    actualAwayScore: g.awayScore,
    actualHomeScore: g.homeScore,
    spreadOutcome: null,
    totalOutcome: null,
    mlOutcome: null,
    gamePnlUnits: 0,
    brierSum: 0,
    gradedMarketCount: 0,
  };
}

export function computeAutonomousScorecard(
  games: AutonomousWeekGameProjection[]
): AutonomousWeekScorecard {
  let finalGames = 0;
  let activePlaysCount = 0;
  let wins = 0;
  let losses = 0;
  let pushes = 0;
  let totalKellyRisked = 0;
  let totalPnlUnits = 0;
  let brierSum = 0;
  let brierCount = 0;

  for (const g of games) {
    if (g.status === 'FINAL') finalGames += 1;
    if (g.spreadKellyUnits > 0) {
      activePlaysCount += 1;
      totalKellyRisked += g.spreadKellyUnits;
    }
    if (g.totalKellyUnits > 0) {
      activePlaysCount += 1;
      totalKellyRisked += g.totalKellyUnits;
    }
    if (g.mlKellyUnits > 0) {
      activePlaysCount += 1;
      totalKellyRisked += g.mlKellyUnits;
    }
    for (const outcome of [g.spreadOutcome, g.totalOutcome, g.mlOutcome]) {
      if (outcome === 'WIN') wins += 1;
      else if (outcome === 'LOSS') losses += 1;
      else if (outcome === 'PUSH') pushes += 1;
    }
    totalPnlUnits += g.gamePnlUnits;
    brierSum += g.brierSum;
    brierCount += g.gradedMarketCount;
  }

  const totalGames = games.length;
  const pendingGames = Math.max(0, totalGames - finalGames);
  const roiPct =
    totalKellyRisked > 0 ? round2((totalPnlUnits / totalKellyRisked) * 100) : 0;
  const avgBrierScore = brierCount > 0 ? round4(brierSum / brierCount) : null;
  const allGamesFinal = totalGames > 0 && finalGames === totalGames;

  return {
    totalGames,
    finalGames,
    pendingGames,
    activePlaysCount,
    wins,
    losses,
    pushes,
    totalKellyRisked: round2(totalKellyRisked),
    totalPnlUnits: round2(totalPnlUnits),
    roiPct,
    avgBrierScore,
    allGamesFinal,
    readyForNextWeekRollover: allGamesFinal,
  };
}

/**
 * Formulates or refreshes a full autonomous NFL week slate using V3 calibrated rules.
 * Strictly obeys the Zero-Manipulation Seal Rule: games that have kicked off or finished
 * NEVER have their pre-game fair lines or picks overwritten.
 */
export function formulateAutonomousWeekSlate(input: {
  season: number;
  week: number;
  seasonType?: 2 | 3;
  espnGames: LiveEspnGameSnapshot[];
  existingSlate?: AutonomousWeekSlate | null;
  modelVersion?: string;
  nowIso?: string;
}): AutonomousWeekSlate {
  const nowIso = input.nowIso || new Date().toISOString();
  const nowMs = Date.parse(nowIso);
  const seasonType = input.seasonType ?? (input.week >= 19 ? 3 : 2);
  const displayWeekLabel =
    seasonType === 3
      ? POSTSEASON_LABELS[input.week] || `Postseason Week ${input.week - 18}`
      : `Week ${input.week}`;

  const existingById = new Map<string, AutonomousWeekGameProjection>();
  for (const eg of input.existingSlate?.games ?? []) {
    existingById.set(eg.gameId, eg);
  }

  const nextGames: AutonomousWeekGameProjection[] = [];
  for (const eg of input.espnGames) {
    const prev = existingById.get(eg.gameId);
    const kickedOff = Date.parse(eg.kickoffIso) <= nowMs || eg.status !== 'SCHEDULED';
    if (prev && (prev.sealedPreGame || prev.status === 'FINAL' || kickedOff)) {
      // Preserve sealed pre-game projections strictly!
      nextGames.push({
        ...prev,
        sealedPreGame: true,
        status: eg.status === 'FINAL' ? 'FINAL' : prev.status,
      });
    } else {
      const built = buildV3AutonomousGameProjection(eg, nowIso);
      if (kickedOff) built.sealedPreGame = true;
      nextGames.push(built);
    }
    existingById.delete(eg.gameId);
  }

  // Keep any previously tracked games not present in the latest partial feed
  for (const leftover of existingById.values()) {
    nextGames.push(leftover);
  }

  const sorted = nextGames.sort(
    (a, b) => Date.parse(a.kickoffIso) - Date.parse(b.kickoffIso)
  );

  return {
    slateKey: `${input.season}_W${input.week}`,
    season: input.season,
    seasonType,
    week: input.week,
    displayWeekLabel,
    modelVersion: input.modelVersion || 'v5.1.0-w14-calibrated',
    generatedAtIso: input.existingSlate?.generatedAtIso || nowIso,
    lastSyncedAtIso: nowIso,
    source: input.espnGames.length > 0 ? 'ESPN_LIVE' : 'SCHEDULE_SEED',
    sealedPreGameHash: computeSlateSealHash(sorted),
    games: sorted,
    scorecard: computeAutonomousScorecard(sorted),
  };
}

function americanProfit(units: number, odds: number): number {
  if (units <= 0) return 0;
  const mult = odds > 0 ? odds / 100 : 100 / Math.abs(odds);
  return round2(units * mult);
}

/**
 * Grades newly FINAL games from ESPN into an autonomous week slate without mutating
 * any sealed pre-game fair line, probability, or pick.
 */
export function gradeAutonomousWeekFromEspn(
  slate: AutonomousWeekSlate,
  espnGames: LiveEspnGameSnapshot[]
): {
  slate: AutonomousWeekSlate;
  newlyGradedCount: number;
} {
  let newlyGradedCount = 0;

  for (const g of slate.games) {
    if (g.status === 'FINAL') continue;
    const match = espnGames.find(
      (eg) =>
        eg.gameId === g.gameId ||
        (eg.awayTeam === g.awayTeam && eg.homeTeam === g.homeTeam)
    );
    if (!match || match.status !== 'FINAL') continue;
    if (match.awayScore === null || match.homeScore === null) continue;

    g.sealedPreGame = true;
    g.status = 'FINAL';
    g.actualAwayScore = match.awayScore;
    g.actualHomeScore = match.homeScore;

    const homeMargin = match.homeScore - match.awayScore;
    const totalPts = match.awayScore + match.homeScore;
    let pnl = 0;
    let brierSum = 0;
    let gradedMarkets = 0;

    // 1. Spread grading
    const pickedHomeSpread = !g.spreadPick.includes(g.awayTeam) || g.spreadPick.includes(`(${g.homeTeam}`);
    const spreadDiff = pickedHomeSpread
      ? homeMargin + g.vegasSpreadHome
      : -homeMargin - g.vegasSpreadHome;
    const spreadPushed = Math.abs(spreadDiff) < 0.001;
    const spreadWon = spreadDiff > 0;
    brierSum += Math.pow(g.spreadProb - (spreadPushed ? 0.5 : spreadWon ? 1 : 0), 2);
    gradedMarkets += 1;
    if (g.spreadKellyUnits > 0) {
      g.spreadOutcome = spreadPushed ? 'PUSH' : spreadWon ? 'WIN' : 'LOSS';
      pnl += spreadPushed
        ? 0
        : spreadWon
          ? americanProfit(g.spreadKellyUnits, -110)
          : -g.spreadKellyUnits;
    }

    // 2. Total grading
    const pickedOver = g.totalPick.includes('OVER');
    const totalPushed = Math.abs(totalPts - g.vegasTotal) < 0.001;
    const totalWon = pickedOver ? totalPts > g.vegasTotal : totalPts < g.vegasTotal;
    brierSum += Math.pow(g.totalProb - (totalPushed ? 0.5 : totalWon ? 1 : 0), 2);
    gradedMarkets += 1;
    if (g.totalKellyUnits > 0) {
      g.totalOutcome = totalPushed ? 'PUSH' : totalWon ? 'WIN' : 'LOSS';
      pnl += totalPushed
        ? 0
        : totalWon
          ? americanProfit(g.totalKellyUnits, -110)
          : -g.totalKellyUnits;
    }

    // 3. Moneyline grading
    const pickedHomeMl = g.mlPick.includes(`${g.homeTeam} ML`);
    const mlOdds = pickedHomeMl ? g.homeMoneyline : g.awayMoneyline;
    const mlPushed = homeMargin === 0;
    const mlWon = pickedHomeMl ? homeMargin > 0 : homeMargin < 0;
    brierSum += Math.pow(g.mlProb - (mlPushed ? 0.5 : mlWon ? 1 : 0), 2);
    gradedMarkets += 1;
    if (g.mlKellyUnits > 0) {
      g.mlOutcome = mlPushed ? 'PUSH' : mlWon ? 'WIN' : 'LOSS';
      pnl += mlPushed
        ? 0
        : mlWon
          ? americanProfit(g.mlKellyUnits, mlOdds)
          : -g.mlKellyUnits;
    }

    g.gamePnlUnits = round2(pnl);
    g.brierSum = round4(brierSum);
    g.gradedMarketCount = gradedMarkets;
    newlyGradedCount += 1;
  }

  slate.scorecard = computeAutonomousScorecard(slate.games);
  slate.lastSyncedAtIso = new Date().toISOString();
  return { slate, newlyGradedCount };
}

export function buildWeeklyAutomationScheduleSummary(nowIso?: string) {
  const calendar = resolveCurrentNflWeek(nowIso);
  return {
    calendar,
    vercelCronsConfigured: 19,
    githubActionsBackupWorkflow: '.github/workflows/fantasy-quant-weekly-autopilot.yml',
    netlifyScheduledFunction: 'netlify/functions/fantasy-quant-weekly-cron.js',
    standaloneRunnerScript: 'fantasy-quant/scripts/run-weekly-nfl-autopilot.mjs',
    snapshotArtifactPath: 'fantasy-quant/data/weekly-autopilot-snapshot.json',
    recurringCadence: [
      { day: 'Monday 6:00 AM ET', task: 'Post-game grading for Thu/Fri/Sat/Sun games (post_game_sunday)' },
      { day: 'Mon Night / Tue 12:30 AM ET', task: 'Post-MNF final settlement (16/16), Vegas comparison & 6-detector diagnostics (post_game_mnf_final)' },
      { day: 'Tuesday 7:00 AM ET', task: 'Final post-game sweep & bounded ±12% shadow-weight check (post_game_mnf_final)' },
      { day: 'Tuesday 10:00 AM ET', task: 'Upcoming week slate formulation after Vegas/Sleeper open (upcoming_week_formulate)' },
      { day: 'Wed–Mon 10:00 AM & 4:30 PM ET', task: 'Injury, roster, Vegas, Sleeper & internal projection delta checks (daily_delta_refresh)' },
      { day: 'Thu / Sat / Sun / Mon Pre-Kickoff', task: 'Dual-window pre-kickoff refreshes T-90m inactives & T-30m warmups (pre_kickoff_refresh)' },
    ],
  };
}

function makeSnapshot(input: {
  season: number;
  week: number;
  slot: WeekGameSchedule['slot'];
  kickoffIso: string;
  kickoffLabel: string;
  awayTeam: string;
  homeTeam: string;
  venue: string;
  isDome: boolean;
  vegasSpreadHome: number;
  vegasTotal: number;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'FINAL';
  awayScore: number | null;
  homeScore: number | null;
  injurySummary?: string;
}): LiveEspnGameSnapshot {
  const estMl = estimateMoneylineFromSpread(input.vegasSpreadHome);
  const gameId = `${input.season}_${input.week}_${input.awayTeam}_${input.homeTeam}`;
  return {
    gameId,
    espnEventId: gameId,
    season: input.season,
    seasonType: input.week >= 19 ? 3 : 2,
    week: input.week,
    awayTeam: input.awayTeam,
    homeTeam: input.homeTeam,
    matchupLabel: `${input.awayTeam} @ ${input.homeTeam}`,
    kickoffIso: input.kickoffIso,
    kickoffLabel: input.kickoffLabel,
    slot: input.slot,
    venue: input.venue,
    isDome: input.isDome,
    vegasSpreadHome: input.vegasSpreadHome,
    vegasTotal: input.vegasTotal,
    homeMoneyline: estMl.homeMl,
    awayMoneyline: estMl.awayMl,
    status: input.status,
    awayScore: input.awayScore,
    homeScore: input.homeScore,
    injurySummary: input.injurySummary,
    playerStatLeaders: {},
  };
}

/**
 * All 16 verified NFL Week 16 games (Dec 24–28, 2026) with closing lines and final scores.
 */
export const VERIFIED_WEEK16_GAMES_WITH_FINALS: readonly LiveEspnGameSnapshot[] = [
  makeSnapshot({ season: 2026, week: 16, slot: 'TNF', kickoffIso: '2026-12-24T22:15:00Z', kickoffLabel: 'Thu Dec 24 · 5:15 PM ET', awayTeam: 'HOU', homeTeam: 'PHI', venue: 'Lincoln Financial Field', isDome: false, vegasSpreadHome: -6.5, vegasTotal: 35.5, status: 'FINAL', awayScore: 17, homeScore: 13 }),
  makeSnapshot({ season: 2026, week: 16, slot: 'FRI', kickoffIso: '2026-12-25T18:00:00Z', kickoffLabel: 'Fri Dec 25 · 1:00 PM ET', awayTeam: 'GB', homeTeam: 'CHI', venue: 'Soldier Field', isDome: false, vegasSpreadHome: -3.5, vegasTotal: 47.5, status: 'FINAL', awayScore: 19, homeScore: 21 }),
  makeSnapshot({ season: 2026, week: 16, slot: 'FRI', kickoffIso: '2026-12-25T21:30:00Z', kickoffLabel: 'Fri Dec 25 · 4:30 PM ET', awayTeam: 'BUF', homeTeam: 'DEN', venue: 'Empower Field at Mile High', isDome: false, vegasSpreadHome: 3.5, vegasTotal: 52.5, status: 'FINAL', awayScore: 24, homeScore: 20 }),
  makeSnapshot({ season: 2026, week: 16, slot: 'FRI', kickoffIso: '2026-12-26T01:15:00Z', kickoffLabel: 'Fri Dec 25 · 8:15 PM ET', awayTeam: 'LAR', homeTeam: 'SEA', venue: 'Lumen Field', isDome: false, vegasSpreadHome: -3.5, vegasTotal: 38.5, status: 'FINAL', awayScore: 13, homeScore: 20 }),
  makeSnapshot({ season: 2026, week: 16, slot: 'SAT', kickoffIso: '2026-12-26T21:30:00Z', kickoffLabel: 'Sat Dec 26 · 4:30 PM ET', awayTeam: 'CIN', homeTeam: 'IND', venue: 'Lucas Oil Stadium', isDome: true, vegasSpreadHome: 9.5, vegasTotal: 54.5, status: 'FINAL', awayScore: 41, homeScore: 23 }),
  makeSnapshot({ season: 2026, week: 16, slot: 'SAT', kickoffIso: '2026-12-27T01:00:00Z', kickoffLabel: 'Sat Dec 26 · 8:00 PM ET', awayTeam: 'WAS', homeTeam: 'MIN', venue: 'U.S. Bank Stadium', isDome: true, vegasSpreadHome: -7.5, vegasTotal: 42.5, status: 'FINAL', awayScore: 17, homeScore: 10 }),
  makeSnapshot({ season: 2026, week: 16, slot: 'SUN_EARLY', kickoffIso: '2026-12-27T18:00:00Z', kickoffLabel: 'Sun Dec 27 · 1:00 PM ET', awayTeam: 'TB', homeTeam: 'ATL', venue: 'Mercedes-Benz Stadium', isDome: true, vegasSpreadHome: 3.5, vegasTotal: 42.5, status: 'FINAL', awayScore: 26, homeScore: 9 }),
  makeSnapshot({ season: 2026, week: 16, slot: 'SUN_EARLY', kickoffIso: '2026-12-27T18:00:00Z', kickoffLabel: 'Sun Dec 27 · 1:00 PM ET', awayTeam: 'CAR', homeTeam: 'PIT', venue: 'Acrisure Stadium', isDome: false, vegasSpreadHome: 3.5, vegasTotal: 42.5, status: 'FINAL', awayScore: 16, homeScore: 6 }),
  makeSnapshot({ season: 2026, week: 16, slot: 'SUN_EARLY', kickoffIso: '2026-12-27T18:00:00Z', kickoffLabel: 'Sun Dec 27 · 1:00 PM ET', awayTeam: 'CLE', homeTeam: 'BAL', venue: 'M&T Bank Stadium', isDome: false, vegasSpreadHome: -3.5, vegasTotal: 42.5, status: 'FINAL', awayScore: 20, homeScore: 23 }),
  makeSnapshot({ season: 2026, week: 16, slot: 'SUN_EARLY', kickoffIso: '2026-12-27T18:00:00Z', kickoffLabel: 'Sun Dec 27 · 1:00 PM ET', awayTeam: 'LAC', homeTeam: 'MIA', venue: 'Hard Rock Stadium', isDome: false, vegasSpreadHome: 4.5, vegasTotal: 43.5, status: 'FINAL', awayScore: 22, homeScore: 20 }),
  makeSnapshot({ season: 2026, week: 16, slot: 'SUN_EARLY', kickoffIso: '2026-12-27T18:00:00Z', kickoffLabel: 'Sun Dec 27 · 1:00 PM ET', awayTeam: 'ARI', homeTeam: 'NO', venue: 'Caesars Superdome', isDome: true, vegasSpreadHome: -7.5, vegasTotal: 44.5, status: 'FINAL', awayScore: 16, homeScore: 41 }),
  makeSnapshot({ season: 2026, week: 16, slot: 'SUN_EARLY', kickoffIso: '2026-12-27T18:00:00Z', kickoffLabel: 'Sun Dec 27 · 1:00 PM ET', awayTeam: 'NE', homeTeam: 'NYJ', venue: 'MetLife Stadium', isDome: false, vegasSpreadHome: -2.5, vegasTotal: 40.5, status: 'FINAL', awayScore: 0, homeScore: 34 }),
  makeSnapshot({ season: 2026, week: 16, slot: 'SUN_LATE', kickoffIso: '2026-12-27T21:05:00Z', kickoffLabel: 'Sun Dec 27 · 4:05 PM ET', awayTeam: 'TEN', homeTeam: 'LV', venue: 'Allegiant Stadium', isDome: true, vegasSpreadHome: -2.5, vegasTotal: 52.5, status: 'FINAL', awayScore: 10, homeScore: 16 }),
  makeSnapshot({ season: 2026, week: 16, slot: 'SUN_LATE', kickoffIso: '2026-12-27T21:25:00Z', kickoffLabel: 'Sun Dec 27 · 4:25 PM ET', awayTeam: 'SF', homeTeam: 'KC', venue: 'GEHA Field at Arrowhead Stadium', isDome: false, vegasSpreadHome: 2.5, vegasTotal: 47.5, status: 'FINAL', awayScore: 9, homeScore: 20 }),
  makeSnapshot({ season: 2026, week: 16, slot: 'SNF', kickoffIso: '2026-12-28T01:20:00Z', kickoffLabel: 'Sun Dec 27 · 8:20 PM ET', awayTeam: 'JAX', homeTeam: 'DAL', venue: 'AT&T Stadium', isDome: true, vegasSpreadHome: 3.5, vegasTotal: 55.5, status: 'FINAL', awayScore: 30, homeScore: 24 }),
  makeSnapshot({ season: 2026, week: 16, slot: 'MNF', kickoffIso: '2026-12-29T01:15:00Z', kickoffLabel: 'Mon Dec 28 · 8:15 PM ET', awayTeam: 'NYG', homeTeam: 'DET', venue: 'Ford Field', isDome: true, vegasSpreadHome: -7.0, vegasTotal: 50.5, status: 'FINAL', awayScore: 10, homeScore: 17 }),
];

/**
 * Formulates Week 16 pre-game projections (sealed pre-kickoff) and grades all 16 completed games.
 */
export function buildVerifiedWeek16SettledSlate(
  modelVersion = 'v5.1.0-w14-calibrated'
): AutonomousWeekSlate {
  const preGameSnapshots: LiveEspnGameSnapshot[] = VERIFIED_WEEK16_GAMES_WITH_FINALS.map((g) => ({
    ...g,
    status: 'SCHEDULED',
    awayScore: null,
    homeScore: null,
  }));
  const sealedSlate = formulateAutonomousWeekSlate({
    season: 2026,
    week: 16,
    seasonType: 2,
    espnGames: preGameSnapshots,
    modelVersion,
    nowIso: '2026-12-23T15:00:00Z',
  });
  return gradeAutonomousWeekFromEspn(sealedSlate, [...VERIFIED_WEEK16_GAMES_WITH_FINALS]).slate;
}

/**
 * All 16 verified NFL Week 17 games (Dec 31, 2026 – Jan 4, 2027) with Tuesday Dec 29 odds & injuries.
 */
export const VERIFIED_WEEK17_LIVE_GAMES: readonly LiveEspnGameSnapshot[] = [
  makeSnapshot({ season: 2026, week: 17, slot: 'TNF', kickoffIso: '2027-01-01T01:15:00Z', kickoffLabel: 'Thu Dec 31 · 8:15 PM ET', awayTeam: 'BAL', homeTeam: 'CIN', venue: 'Paycor Stadium', isDome: false, vegasSpreadHome: -8.5, vegasTotal: 51.5, status: 'SCHEDULED', awayScore: null, homeScore: null, injurySummary: "Lamar Jackson OUT/IR (shut down final 2 games; Jacoby Brissett QB1); Kyle Hamilton OUT, Marlon Humphrey OUT, Chidobe Awuzie OUT, Ronnie Stanley OUT; CIN RG Dalton Risner OUT; Burrow & Ja'Marr Chase active; Chase Brown FP (ankle cleared)." }),
  makeSnapshot({ season: 2026, week: 17, slot: 'SAT', kickoffIso: '2027-01-02T21:30:00Z', kickoffLabel: 'Sat Jan 2 · 4:30 PM ET', awayTeam: 'WAS', homeTeam: 'JAX', venue: 'EverBank Stadium', isDome: false, vegasSpreadHome: -7.0, vegasTotal: 45.5, status: 'SCHEDULED', awayScore: null, homeScore: null, injurySummary: 'Trevor Lawrence cleared/off report; Jayden Daniels elbow FP; Stefon Diggs illness DNP.' }),
  makeSnapshot({ season: 2026, week: 17, slot: 'SAT', kickoffIso: '2027-01-03T01:00:00Z', kickoffLabel: 'Sat Jan 2 · 8:00 PM ET', awayTeam: 'KC', homeTeam: 'LAC', venue: 'SoFi Stadium', isDome: true, vegasSpreadHome: 7.0, vegasTotal: 43.5, status: 'SCHEDULED', awayScore: null, homeScore: null, injurySummary: 'KC off 20-9 win over SF visits LAC.' }),
  makeSnapshot({ season: 2026, week: 17, slot: 'SUN_EARLY', kickoffIso: '2027-01-03T18:00:00Z', kickoffLabel: 'Sun Jan 3 · 1:00 PM ET', awayTeam: 'NO', homeTeam: 'ATL', venue: 'Mercedes-Benz Stadium', isDome: true, vegasSpreadHome: 2.5, vegasTotal: 44.5, status: 'SCHEDULED', awayScore: null, homeScore: null, injurySummary: 'Bijan Robinson knee day-to-day; Drake London concussion protocol; NO off 41-16 win.' }),
  makeSnapshot({ season: 2026, week: 17, slot: 'SUN_EARLY', kickoffIso: '2027-01-03T18:00:00Z', kickoffLabel: 'Sun Jan 3 · 1:00 PM ET', awayTeam: 'SEA', homeTeam: 'CAR', venue: 'Bank of America Stadium', isDome: false, vegasSpreadHome: 3.5, vegasTotal: 45.5, status: 'SCHEDULED', awayScore: null, homeScore: null, injurySummary: 'SEA #1 defense visits CAR off 16-6 win at PIT.' }),
  makeSnapshot({ season: 2026, week: 17, slot: 'SUN_EARLY', kickoffIso: '2027-01-03T18:00:00Z', kickoffLabel: 'Sun Jan 3 · 1:00 PM ET', awayTeam: 'IND', homeTeam: 'CLE', venue: 'Huntington Bank Field', isDome: false, vegasSpreadHome: -4.5, vegasTotal: 40.5, status: 'SCHEDULED', awayScore: null, homeScore: null, injurySummary: 'CLE hosting IND in cold outdoor AFC tilt.' }),
  makeSnapshot({ season: 2026, week: 17, slot: 'SUN_EARLY', kickoffIso: '2027-01-03T18:00:00Z', kickoffLabel: 'Sun Jan 3 · 1:00 PM ET', awayTeam: 'NYG', homeTeam: 'DAL', venue: 'AT&T Stadium', isDome: true, vegasSpreadHome: -3.5, vegasTotal: 53.5, status: 'SCHEDULED', awayScore: null, homeScore: null, injurySummary: 'J.J. McCarthy OUT (broken thumb) — Jameis Winston QB1 w/ healthy Malik Nabers, Malachi Fields & Isaiah Likely (Darnell Mooney knee rotational); CeeDee Lamb Q (concussion protocol).' }),
  makeSnapshot({ season: 2026, week: 17, slot: 'SUN_EARLY', kickoffIso: '2027-01-03T18:00:00Z', kickoffLabel: 'Sun Jan 3 · 1:00 PM ET', awayTeam: 'BUF', homeTeam: 'MIA', venue: 'Hard Rock Stadium', isDome: false, vegasSpreadHome: 14.5, vegasTotal: 43.5, status: 'SCHEDULED', awayScore: null, homeScore: null, injurySummary: 'Malik Willis OUT (season-ending core surgery) — Kyle McCord QB1 hosting BUF.' }),
  makeSnapshot({ season: 2026, week: 17, slot: 'SUN_EARLY', kickoffIso: '2027-01-03T18:00:00Z', kickoffLabel: 'Sun Jan 3 · 1:00 PM ET', awayTeam: 'MIN', homeTeam: 'NYJ', venue: 'MetLife Stadium', isDome: false, vegasSpreadHome: 4.5, vegasTotal: 37.5, status: 'SCHEDULED', awayScore: null, homeScore: null, injurySummary: 'Brian Flores #1 MIN defense at NYJ off 34-0 shutout of NE.' }),
  makeSnapshot({ season: 2026, week: 17, slot: 'SUN_EARLY', kickoffIso: '2027-01-03T18:00:00Z', kickoffLabel: 'Sun Jan 3 · 1:00 PM ET', awayTeam: 'LAR', homeTeam: 'TB', venue: 'Raymond James Stadium', isDome: false, vegasSpreadHome: 3.5, vegasTotal: 40.5, status: 'SCHEDULED', awayScore: null, homeScore: null, injurySummary: 'TB NT Vita Vea IR (knee), LB Josiah Trotter IR (ACL), S Antoine Winfield Jr. IR, LT Tristan Wirfs IR, RB Bucky Irving DNP; LAR Davante Adams OUT.' }),
  makeSnapshot({ season: 2026, week: 17, slot: 'SUN_EARLY', kickoffIso: '2027-01-03T18:00:00Z', kickoffLabel: 'Sun Jan 3 · 1:00 PM ET', awayTeam: 'PIT', homeTeam: 'TEN', venue: 'Nissan Stadium', isDome: false, vegasSpreadHome: 1.5, vegasTotal: 38.0, status: 'SCHEDULED', awayScore: null, homeScore: null, injurySummary: 'Drew Allar 1st career start for PIT (Rudolph Q hamstring); TEN WR1 Carnell Tate (ankle DNP) missed W16.' }),
  makeSnapshot({ season: 2026, week: 17, slot: 'SUN_LATE', kickoffIso: '2027-01-03T21:05:00Z', kickoffLabel: 'Sun Jan 3 · 4:05 PM ET', awayTeam: 'LV', homeTeam: 'ARI', venue: 'State Farm Stadium', isDome: true, vegasSpreadHome: 5.5, vegasTotal: 46.5, status: 'SCHEDULED', awayScore: null, homeScore: null, injurySummary: 'LV off 16-10 win over TEN visits ARI indoors.' }),
  makeSnapshot({ season: 2026, week: 17, slot: 'SUN_LATE', kickoffIso: '2027-01-03T21:25:00Z', kickoffLabel: 'Sun Jan 3 · 4:25 PM ET', awayTeam: 'DET', homeTeam: 'CHI', venue: 'Soldier Field', isDome: false, vegasSpreadHome: -3.5, vegasTotal: 51.5, status: 'SCHEDULED', awayScore: null, homeScore: null, injurySummary: 'Jahmyr Gibbs Q (hip); Kyle Monangai OUT (MCL); Rome Odunze (foot); DJ Moore (illness).' }),
  makeSnapshot({ season: 2026, week: 17, slot: 'SUN_LATE', kickoffIso: '2027-01-03T21:25:00Z', kickoffLabel: 'Sun Jan 3 · 4:25 PM ET', awayTeam: 'PHI', homeTeam: 'SF', venue: "Levi's Stadium", isDome: false, vegasSpreadHome: -17.5, vegasTotal: 44.5, status: 'SCHEDULED', awayScore: null, homeScore: null, injurySummary: 'Jalen Hurts IR & Joe Milton III IR (Week 15 ankle) — Tanner McKee starts QB1 visiting SF.' }),
  makeSnapshot({ season: 2026, week: 17, slot: 'SNF', kickoffIso: '2027-01-04T01:20:00Z', kickoffLabel: 'Sun Jan 3 · 8:20 PM ET', awayTeam: 'DEN', homeTeam: 'NE', venue: 'Gillette Stadium', isDome: false, vegasSpreadHome: 2.5, vegasTotal: 38.0, status: 'SCHEDULED', awayScore: null, homeScore: null, injurySummary: 'TreVeyon Henderson IR/illness; NE off 34-0 loss at NYJ.' }),
  makeSnapshot({ season: 2026, week: 17, slot: 'MNF', kickoffIso: '2027-01-05T01:15:00Z', kickoffLabel: 'Mon Jan 4 · 8:15 PM ET', awayTeam: 'HOU', homeTeam: 'GB', venue: 'Lambeau Field', isDome: false, vegasSpreadHome: -3.5, vegasTotal: 46.5, status: 'SCHEDULED', awayScore: null, homeScore: null, injurySummary: 'HOU off 17-13 win at PHI visits GB at Lambeau.' }),
];

export function buildVerifiedWeek17LiveSlate(
  modelVersion = 'v5.1.0-w14-calibrated'
): AutonomousWeekSlate {
  return formulateAutonomousWeekSlate({
    season: 2026,
    week: 17,
    seasonType: 2,
    espnGames: [...VERIFIED_WEEK17_LIVE_GAMES],
    modelVersion,
    nowIso: '2026-12-29T21:00:00-08:00',
  });
}

export interface PublicAutonomousWeekGameRow {
  gameId: string;
  matchupLabel: string;
  slot: WeekGameSchedule['slot'];
  kickoffLabel: string;
  venue: string;
  isDome: boolean;
  vegasSpreadHome: number;
  vegasTotal: number;
  homeMoneyline: number;
  awayMoneyline: number;
  fairSpreadHome: number;
  fairTotal: number;
  spreadPick: string;
  totalPick: string;
  mlPick: string;
  injurySummary?: string;
  weather: StadiumWeatherImpact;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'FINAL';
  actualAwayScore: number | null;
  actualHomeScore: number | null;
}

export interface PublicAutonomousWeekSlate {
  season: number;
  week: number;
  displayWeekLabel: string;
  lastSyncedAtIso: string;
  totalGames: number;
  finalGames: number;
  activePlaysCount: number;
  games: PublicAutonomousWeekGameRow[];
}

function sanitizeAutonomousPublicPick(pick: string, kelly: number): string {
  if (kelly <= 0 || pick.startsWith('PASS')) return 'No Play';
  return pick;
}

/**
 * Strictly redacted client/public view of any autonomous NFL week slate.
 * Strips internal model versions, DC internal notes, PASS thresholds, Brier sums, and PnL.
 */
export function buildPublicAutonomousWeekSlate(
  slate: AutonomousWeekSlate
): PublicAutonomousWeekSlate {
  return {
    season: slate.season,
    week: slate.week,
    displayWeekLabel: slate.displayWeekLabel,
    lastSyncedAtIso: slate.lastSyncedAtIso,
    totalGames: slate.scorecard.totalGames,
    finalGames: slate.scorecard.finalGames,
    activePlaysCount: slate.scorecard.activePlaysCount,
    games: slate.games.map((g) => ({
      gameId: g.gameId,
      matchupLabel: g.matchupLabel,
      slot: g.slot,
      kickoffLabel: g.kickoffLabel,
      venue: g.venue,
      isDome: g.isDome,
      vegasSpreadHome: g.vegasSpreadHome,
      vegasTotal: g.vegasTotal,
      homeMoneyline: g.homeMoneyline,
      awayMoneyline: g.awayMoneyline,
      fairSpreadHome: g.v3FairSpreadHome,
      fairTotal: g.v3FairTotal,
      spreadPick: sanitizeAutonomousPublicPick(g.spreadPick, g.spreadKellyUnits),
      totalPick: sanitizeAutonomousPublicPick(g.totalPick, g.totalKellyUnits),
      mlPick: sanitizeAutonomousPublicPick(g.mlPick, g.mlKellyUnits),
      injurySummary: g.injurySummary,
      weather: g.weather,
      status: g.status,
      actualAwayScore: g.actualAwayScore,
      actualHomeScore: g.actualHomeScore,
    })),
  };
}

export interface AutonomousWeekQbProjection {
  playerName: string;
  team: string;
  opponent: string;
  gameId: string;
  isHome: boolean;
  isDome: boolean;
  kickoffLabel: string;
  vegasTotal: number;
  v3FairTotal: number;
  v3ImpliedTeamPts: number;
  oppDcName: string;
  oppDcRank: number;
  oppDcSchemeDampener: number;
  oppDcTier: string;
  passYds: number;
  passTds: number;
  ints: number;
  rushYds: number;
  rushTds: number;
  pts4ptPassTd: number;
  pts6ptPassTd: number;
  ptsMinus3Int: number;
  floorP10: number;
  ceilingP90: number;
  weaponHealthNote: string;
  weather: StadiumWeatherImpact;
}

export interface PublicAutonomousWeekQbProjection {
  playerName: string;
  team: string;
  opponent: string;
  gameId: string;
  kickoffLabel: string;
  isDome: boolean;
  vegasTotal: number;
  passYds: number;
  passTds: number;
  ints: number;
  rushYds: number;
  rushTds: number;
  pts4ptPassTd: number;
  pts6ptPassTd: number;
  ptsMinus3Int: number;
  floorP10: number;
  ceilingP90: number;
  weaponHealthNote: string;
  weather: StadiumWeatherImpact;
}

interface Week17QbSeed {
  playerName: string;
  team: string;
  opponent: string;
  gameId: string;
  isHome: boolean;
  basePassYds: number;
  basePassTds: number;
  baseInts: number;
  baseRushYds: number;
  baseRushTds: number;
  weaponHealthNote: string;
}

const WEEK17_QB_SEEDS: readonly Week17QbSeed[] = [
  { playerName: 'Josh Allen', team: 'BUF', opponent: 'MIA', gameId: '2026_17_BUF_MIA', isHome: false, basePassYds: 242, basePassTds: 2.05, baseInts: 0.55, baseRushYds: 41, baseRushTds: 0.52, weaponHealthNote: 'Khalil Shakir, Keon Coleman & Dalton Kincaid healthy vs MIA' },
  { playerName: 'Joe Burrow', team: 'CIN', opponent: 'BAL', gameId: '2026_17_BAL_CIN', isHome: true, basePassYds: 288, basePassTds: 2.35, baseInts: 0.62, baseRushYds: 9, baseRushTds: 0.08, weaponHealthNote: "Ja'Marr Chase & Tee Higgins active indoors/home vs BAL" },
  { playerName: 'Dak Prescott', team: 'DAL', opponent: 'NYG', gameId: '2026_17_NYG_DAL', isHome: true, basePassYds: 274, basePassTds: 2.05, baseInts: 0.72, baseRushYds: 11, baseRushTds: 0.09, weaponHealthNote: 'George Pickens healthy; Jake Ferguson IR; CeeDee Lamb Q (concussion)' },
  { playerName: 'Brock Purdy', team: 'SF', opponent: 'PHI', gameId: '2026_17_PHI_SF', isHome: true, basePassYds: 262, basePassTds: 2.05, baseInts: 0.58, baseRushYds: 15, baseRushTds: 0.14, weaponHealthNote: 'Christian McCaffrey, George Kittle, Deebo Samuel & Mike Evans active' },
  { playerName: 'Jared Goff', team: 'DET', opponent: 'CHI', gameId: '2026_17_DET_CHI', isHome: false, basePassYds: 268, basePassTds: 1.92, baseInts: 0.62, baseRushYds: 4, baseRushTds: 0.04, weaponHealthNote: 'Amon-Ra St. Brown, Jameson Williams & Sam LaPorta healthy; Gibbs Q' },
  { playerName: 'Trevor Lawrence', team: 'JAX', opponent: 'WAS', gameId: '2026_17_WAS_JAX', isHome: true, basePassYds: 256, basePassTds: 1.82, baseInts: 0.68, baseRushYds: 18, baseRushTds: 0.15, weaponHealthNote: 'Cleared off injury report; Brian Thomas Jr. & Travis Hunter active' },
  { playerName: 'Jayden Daniels', team: 'WAS', opponent: 'JAX', gameId: '2026_17_WAS_JAX', isHome: false, basePassYds: 232, basePassTds: 1.55, baseInts: 0.62, baseRushYds: 46, baseRushTds: 0.34, weaponHealthNote: 'Full practice; Stefon Diggs illness DNP monitor' },
  { playerName: 'Jameis Winston', team: 'NYG', opponent: 'DAL', gameId: '2026_17_NYG_DAL', isHome: false, basePassYds: 254, basePassTds: 1.85, baseInts: 1.32, baseRushYds: 9, baseRushTds: 0.28, weaponHealthNote: 'Malik Nabers, Malachi Fields (healthy, 17.3 YPR) & Isaiah Likely active; Mooney knee rotational' },
  { playerName: 'Patrick Mahomes', team: 'KC', opponent: 'LAC', gameId: '2026_17_KC_LAC', isHome: false, basePassYds: 248, basePassTds: 1.72, baseInts: 0.58, baseRushYds: 21, baseRushTds: 0.14, weaponHealthNote: 'Rashee Rice FP, Josh Downs & Travis Kelce healthy; Xavier Worthy (shoulder) monitor' },
  { playerName: 'Caleb Williams', team: 'CHI', opponent: 'DET', gameId: '2026_17_DET_CHI', isHome: true, basePassYds: 246, basePassTds: 1.68, baseInts: 0.66, baseRushYds: 26, baseRushTds: 0.18, weaponHealthNote: 'Kyle Monangai OUT; monitor DJ Moore & Rome Odunze' },
  { playerName: 'Jordan Love', team: 'GB', opponent: 'HOU', gameId: '2026_17_HOU_GB', isHome: true, basePassYds: 240, basePassTds: 1.62, baseInts: 0.72, baseRushYds: 12, baseRushTds: 0.08, weaponHealthNote: 'Christian Watson, Matthew Golden & Tucker Kraft active (Jayden Reed IR)' },
  { playerName: 'Shedeur Sanders', team: 'CLE', opponent: 'IND', gameId: '2026_17_IND_CLE', isHome: true, basePassYds: 222, basePassTds: 1.15, baseInts: 0.55, baseRushYds: 21, baseRushTds: 0.12, weaponHealthNote: 'Jerry Jeudy & Harold Fannin Jr. active; outdoor CLE cold & OL sack risk' },
  { playerName: 'Cam Ward', team: 'TEN', opponent: 'PIT', gameId: '2026_17_PIT_TEN', isHome: true, basePassYds: 204, basePassTds: 1.05, baseInts: 0.72, baseRushYds: 19, baseRushTds: 0.28, weaponHealthNote: "Wan'Dale Robinson active; WR1 Carnell Tate ankle DNP (missed W16)" },
  { playerName: 'Justin Herbert', team: 'LAC', opponent: 'KC', gameId: '2026_17_KC_LAC', isHome: true, basePassYds: 208, basePassTds: 1.05, baseInts: 0.95, baseRushYds: 24, baseRushTds: 0.22, weaponHealthNote: 'Ladd McConkey & Quentin Johnston active; tough KC Spagnuolo front (51 sacks taken)' },
  { playerName: 'Carson Beck', team: 'ARI', opponent: 'LV', gameId: '2026_17_LV_ARI', isHome: true, basePassYds: 214, basePassTds: 1.10, baseInts: 1.55, baseRushYds: 10, baseRushTds: 0.06, weaponHealthNote: 'Marvin Harrison Jr., Trey McBride & Tyler Allgeier healthy; high turnover rate' },
  { playerName: 'Drew Allar', team: 'PIT', opponent: 'TEN', gameId: '2026_17_PIT_TEN', isHome: false, basePassYds: 178, basePassTds: 0.95, baseInts: 0.95, baseRushYds: 11, baseRushTds: 0.14, weaponHealthNote: '1st career NFL start (Rudolph Q); DK Metcalf, Michael Pittman Jr. & Pat Freiermuth' },
];

/**
 * Computes calibrated Week 17 QB fantasy projections from the live Week 17 V3 fair game lines,
 * all 32 explicit DEFENSIVE_SYSTEM_PROFILES (including DAL #31 & ARI #32), and nflSlateLedgerEngine
 * QB scoring rules (0.04/pass yd, 4pt/6pt pass TD, -2/-3 INT, 0.1/rush yd, 6pt rush TD, sigma 5.8).
 */
export function buildVerifiedWeek17QbProjections(
  slate?: AutonomousWeekSlate
): AutonomousWeekQbProjection[] {
  const activeSlate = slate || buildVerifiedWeek17LiveSlate();
  const QB_SIGMA = 5.8;

  return WEEK17_QB_SEEDS.map((seed) => {
    const game = activeSlate.games.find((g) => g.gameId === seed.gameId);
    const vegasTotal = game?.vegasTotal ?? 43.5;
    const v3FairTotal = game?.v3FairTotal ?? vegasTotal;
    const v3SpreadHome = game?.v3FairSpreadHome ?? 0;
    const v3ImpliedTeamPts = round1(
      seed.isHome
        ? (v3FairTotal - v3SpreadHome) / 2
        : (v3FairTotal + v3SpreadHome) / 2
    );

    const homeTeam = seed.isHome ? seed.team : seed.opponent;
    const weather = getGameWeatherForecast(homeTeam);
    const oppDc = getDefensiveSystemProfile(seed.opponent);
    // Mild DC scheme calibration around neutral dampener 0.78 (bounded ±6% so base priors stay anchored)
    const dcPassFactor = Math.max(0.94, Math.min(1.06, 1 + (oppDc.schemeInjuryDampener - 0.78) * 0.25));
    const passWeatherFactor = weather.qbPassFactor;
    const passYds = Math.round(seed.basePassYds * dcPassFactor * passWeatherFactor);
    const passTds = round2(seed.basePassTds * (0.5 + 0.5 * dcPassFactor) * (0.6 + 0.4 * passWeatherFactor));
    const ints = round2(seed.baseInts);
    const rushYds = Math.round(seed.baseRushYds);
    const rushTds = round2(seed.baseRushTds);

    const pts4ptPassTd = round1(
      passYds * 0.04 + passTds * 4 - ints * 2 + rushYds * 0.1 + rushTds * 6
    );
    const pts6ptPassTd = round1(pts4ptPassTd + passTds * 2);
    const ptsMinus3Int = round1(pts4ptPassTd - ints);
    const floorP10 = round1(Math.max(2.0, pts4ptPassTd - QB_SIGMA * 1.28));
    const ceilingP90 = round1(pts4ptPassTd + QB_SIGMA * 1.28);

    return {
      playerName: seed.playerName,
      team: seed.team,
      opponent: seed.opponent,
      gameId: seed.gameId,
      isHome: seed.isHome,
      isDome: Boolean(game?.isDome),
      kickoffLabel: game?.kickoffLabel ?? 'Week 17',
      vegasTotal,
      v3FairTotal,
      v3ImpliedTeamPts,
      oppDcName: oppDc.dcName,
      oppDcRank: oppDc.nflRank,
      oppDcSchemeDampener: oppDc.schemeInjuryDampener,
      oppDcTier: oppDc.schemeTier,
      passYds,
      passTds,
      ints,
      rushYds,
      rushTds,
      pts4ptPassTd,
      pts6ptPassTd,
      ptsMinus3Int,
      floorP10,
      ceilingP90,
      weaponHealthNote: seed.weaponHealthNote,
      weather,
    };
  }).sort((a, b) => b.pts4ptPassTd - a.pts4ptPassTd);
}

export function buildPublicWeek17QbProjections(
  slate?: AutonomousWeekSlate
): PublicAutonomousWeekQbProjection[] {
  return buildVerifiedWeek17QbProjections(slate).map((q) => ({
    playerName: q.playerName,
    team: q.team,
    opponent: q.opponent,
    gameId: q.gameId,
    kickoffLabel: q.kickoffLabel,
    isDome: q.isDome,
    vegasTotal: q.vegasTotal,
    passYds: q.passYds,
    passTds: q.passTds,
    ints: q.ints,
    rushYds: q.rushYds,
    rushTds: q.rushTds,
    pts4ptPassTd: q.pts4ptPassTd,
    pts6ptPassTd: q.pts6ptPassTd,
    ptsMinus3Int: q.ptsMinus3Int,
    floorP10: q.floorP10,
    ceilingP90: q.ceilingP90,
    weaponHealthNote: q.weaponHealthNote,
    weather: q.weather,
  }));
}
