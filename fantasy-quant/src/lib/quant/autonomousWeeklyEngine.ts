import crypto from 'node:crypto';
import {
  americanToImpliedProb,
  computeQuarterKellyUnits,
  normalCdf,
} from './modelGovernanceEngine';
import { getDefensiveSystemProfile } from './adminComparisonLedgerEngine';
import type { WeekGameSchedule } from './nflSlateLedgerEngine';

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

  const avgDefRank =
    ((homeDef?.nflRank ?? 16) + (awayDef?.nflRank ?? 16)) / 2;
  const totalEnvShift = (avgDefRank - 16) * 0.07 + (g.isDome ? 0.5 : -0.4);
  const v3FairTotal = round1(g.vegasTotal + Math.max(-2.5, Math.min(2.5, totalEnvShift)));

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
    recurringCadence: [
      { day: 'Tuesday 7:00 AM ET', task: 'Post-game reconciliation, Week N rollover & Week N+1 slate formulation' },
      { day: 'Wednesday 7:00 AM ET', task: 'Initial Week N+1 quintuple-check verification & V3 line formulation' },
      { day: 'Thu / Fri / Sat / Sun / Mon', task: 'Dual-window pre-kickoff refreshes (T-90m inactives & T-30m warmups)' },
      { day: 'Fri / Mon / Tue 4:00 AM ET', task: 'Live ESPN final score grading & 6-gate anti-churn governance audit' },
    ],
  };
}
