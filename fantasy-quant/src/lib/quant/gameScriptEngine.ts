import { getGameWeatherForecast } from './stadiumWeatherEngine';

export type GameScriptArchetype =
  | 'SHOOTOUT_COMPETITIVE'
  | 'BLOWOUT_FAVORITE_RUN_CLOCK'
  | 'CONTROLLED_FAVORITE'
  | 'TRAILING_PASS_FUNNEL'
  | 'LOW_TOTAL_GRIND'
  | 'WEATHER_BLOWOUT_RUN';

export type ScriptGrade = 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'D';

export interface PropMarketBenchmark {
  playerName: string;
  market: string;
  bookLine: string;
  fqFair: string;
  scriptNote: string;
}

export interface TeamGameScriptProfile {
  team: string;
  opponent: string;
  gameId: string;
  isHome: boolean;
  vegasSpreadTeam: number;
  vegasTotal: number;
  ownImpliedPts: number;
  oppImpliedPts: number;
  impliedTeamTds: number;
  scriptArchetype: GameScriptArchetype;
  scriptArchetypeLabel: string;
  firstHalfFlow: string;
  secondHalfFlow: string;
  proeShiftPct: number;
  rushRateShiftPct: number;
  fourthQuarterRestRisk: 'LOW' | 'MODERATE' | 'HIGH';
  garbageTimePassBoost: 'NONE' | 'MODERATE' | 'HIGH';
  qbScriptGrade: ScriptGrade;
  rbScriptGrade: ScriptGrade;
  wrTeScriptGrade: ScriptGrade;
  propMarketBenchmarks: PropMarketBenchmark[];
  weatherNote: string;
  scriptSummary: string;
}

export interface Week17GameScriptCard {
  gameId: string;
  matchupLabel: string;
  slot: string;
  awayTeam: string;
  homeTeam: string;
  vegasSpreadHome: number;
  vegasTotal: number;
  awayImpliedPts: number;
  homeImpliedPts: number;
  weatherBadge: string;
  isDome: boolean;
  headlineScript: string;
  awayScript: TeamGameScriptProfile;
  homeScript: TeamGameScriptProfile;
}

export interface Week17GameScriptBoard {
  generatedAtIso: string;
  verifiedAsOf: string;
  week: number;
  summary: {
    totalGames: number;
    shootoutCount: number;
    blowoutClockKillCount: number;
    lowTotalGrindCount: number;
    highestImpliedTeam: string;
    highestImpliedPts: number;
    totalPropBenchmarks: number;
  };
  games: Week17GameScriptCard[];
}

export const SCRIPT_ARCHETYPE_LABELS: Record<GameScriptArchetype, string> = {
  SHOOTOUT_COMPETITIVE: '4Q Competitive Shootout',
  BLOWOUT_FAVORITE_RUN_CLOCK: 'Blowout Favorite · 2H Clock-Kill',
  CONTROLLED_FAVORITE: 'Controlled Favorite Script',
  TRAILING_PASS_FUNNEL: 'Trailing Pass Funnel',
  LOW_TOTAL_GRIND: 'Low-Total Grind',
  WEATHER_BLOWOUT_RUN: 'Storm Blowout · Heavy Run',
};

interface SeedWeek17VegasLine {
  gameId: string;
  slot: string;
  awayTeam: string;
  homeTeam: string;
  /** Home team spread (negative means home favored). */
  vegasSpreadHome: number;
  vegasTotal: number;
  priorSpreadNote?: string;
  propsByTeam: Record<string, PropMarketBenchmark[]>;
}

const VERIFIED_AS_OF = 'Dec 31, 2026 (Live Consensus Vegas Lines)';

const WEEK17_VEGAS_LINES: readonly SeedWeek17VegasLine[] = [
  {
    gameId: '2026_17_BAL_CIN',
    slot: 'TNF',
    awayTeam: 'BAL',
    homeTeam: 'CIN',
    vegasSpreadHome: -11.5,
    vegasTotal: 52.0,
    priorSpreadNote: 'Steamed from CIN -8.5 to -11.5 on BAL secondary collapse',
    propsByTeam: {
      CIN: [
        { playerName: 'Joe Burrow', market: 'Pass Yds', bookLine: 'O/U 268.5', fqFair: '293 yds', scriptNote: '1H aggressive attack vs BAL backup secondary' },
        { playerName: 'Chase Brown', market: 'Anytime TD', bookLine: '~50% implied', fqFair: '0.50 total TD', scriptNote: 'Red-zone + 2H lead-protecting clock-kill carries' },
      ],
      BAL: [
        { playerName: 'Roquan Smith', market: 'Tackles (IDP)', bookLine: 'Elevated line', fqFair: 'IDP1 funnel', scriptNote: 'High snap volume on defense with CIN up double digits' },
      ],
    },
  },
  {
    gameId: '2026_17_NYG_DAL',
    slot: 'SUN 1PM',
    awayTeam: 'NYG',
    homeTeam: 'DAL',
    vegasSpreadHome: -3.5,
    vegasTotal: 53.5,
    propsByTeam: {
      DAL: [
        { playerName: 'Dak Prescott', market: 'Pass Yds', bookLine: 'O/U 264.5', fqFair: '284 yds', scriptNote: 'Slate-high 53.5 dome total keeps pass volume high all 4Q' },
        { playerName: 'Brevyn Spann-Ford', market: 'Rec Yds', bookLine: 'O/U 42.5', fqFair: '56 yds', scriptNote: '90% TE snap share with Ferguson & Schoonmaker on IR' },
      ],
      NYG: [
        { playerName: 'Jameis Winston', market: 'Pass Yds', bookLine: 'Elevated dog', fqFair: '264 yds / 1.89 TD', scriptNote: 'Indoor shootout trailing by ~3 forces 38+ attempts' },
        { playerName: 'Malik Nabers', market: 'Receptions', bookLine: 'High-volume WR1', fqFair: '16.2 PPR', scriptNote: 'DAL CBs Bland & Revel Jr. on season-ending IR' },
      ],
    },
  },
  {
    gameId: '2026_17_DET_CHI',
    slot: 'SUN 4PM',
    awayTeam: 'DET',
    homeTeam: 'CHI',
    vegasSpreadHome: -5.5,
    vegasTotal: 49.5,
    priorSpreadNote: 'Steamed from CHI -3.5 to -5.5',
    propsByTeam: {
      CHI: [
        { playerName: "D'Andre Swift", market: 'Rush + Rec', bookLine: 'Feature RB1', fqFair: '19.0 PPR', scriptNote: '27.5 implied pts + 2H lead control in 29°F crosswind' },
      ],
      DET: [
        { playerName: 'Jared Goff', market: 'Pass Yds', bookLine: 'Outdoor fade', fqFair: '252 yds', scriptNote: 'Soldier Field 10.4 mph NW crosswind trims deep efficiency' },
      ],
    },
  },
  {
    gameId: '2026_17_KC_LAC',
    slot: 'SAT 8PM',
    awayTeam: 'KC',
    homeTeam: 'LAC',
    vegasSpreadHome: 7.5,
    vegasTotal: 43.5,
    propsByTeam: {
      KC: [
        { playerName: 'Rashee Rice', market: 'Target Share', bookLine: 'WR1 w/ Worthy OUT', fqFair: '15.4 → 17.2 PPR', scriptNote: 'SoFi dome favorite (25.5 implied) + Henley OUT' },
        { playerName: 'Kenneth Walker III', market: 'Rush Yds', bookLine: 'Control RB1', fqFair: '19.6 PPR', scriptNote: 'Q3–Q4 positive script vs #32 effective LAC run D' },
      ],
      LAC: [
        { playerName: 'Justin Herbert', market: 'Pass Attempts', bookLine: 'High trailing vol', fqFair: '196 yds / 1.02 TD', scriptNote: '+7.5 dog script adds attempts, 18.0 implied caps TDs' },
      ],
    },
  },
  {
    gameId: '2026_17_WAS_JAX',
    slot: 'SAT 4:30PM',
    awayTeam: 'WAS',
    homeTeam: 'JAX',
    vegasSpreadHome: -6.5,
    vegasTotal: 43.5,
    propsByTeam: {
      JAX: [
        { playerName: 'Parker Washington', market: 'Rec Yds', bookLine: 'Primary slot WR', fqFair: '17.6 PPR', scriptNote: 'JAX 25.0 implied vs #32 effective WAS pass D' },
      ],
      WAS: [
        { playerName: 'Jayden Daniels', market: 'Rush + Pass', bookLine: 'Dual-threat QB2', fqFair: '21.4 pts (46 rush)', scriptNote: 'Trailing +6.5 fuels scramble & 2H dropback volume' },
      ],
    },
  },
  {
    gameId: '2026_17_LAR_TB',
    slot: 'SUN 1PM',
    awayTeam: 'LAR',
    homeTeam: 'TB',
    vegasSpreadHome: 3.5,
    vegasTotal: 40.5,
    propsByTeam: {
      LAR: [
        { playerName: 'Blake Corum', market: 'Rush Yds', bookLine: 'O/U 74.5', fqFair: '91 yds', scriptNote: 'Road favorite control vs TB spine IRs (Vea/Trotter/Winfield)' },
      ],
      TB: [
        { playerName: 'Tykee Smith', market: 'Tackles (IDP)', bookLine: 'Box DB1', fqFair: 'High tackle floor', scriptNote: 'Heavy LAR rushing volume inflates TB safety tackles' },
      ],
    },
  },
  {
    gameId: '2026_17_IND_CLE',
    slot: 'SUN 1PM',
    awayTeam: 'IND',
    homeTeam: 'CLE',
    vegasSpreadHome: -5.5,
    vegasTotal: 41.0,
    propsByTeam: {
      CLE: [
        { playerName: 'Shedeur Sanders', market: 'Pass / INT', bookLine: 'Low-INT control', fqFair: '219 yds / 0.55 INT', scriptNote: 'Home favorite (-5.5, 23.25 implied) vs Sauce/Stewart IR' },
      ],
      IND: [],
    },
  },
  {
    gameId: '2026_17_NO_ATL',
    slot: 'SUN 1PM',
    awayTeam: 'NO',
    homeTeam: 'ATL',
    vegasSpreadHome: 2.5,
    vegasTotal: 44.5,
    propsByTeam: {
      ATL: [
        { playerName: 'Bijan Robinson', market: 'Rush Yds', bookLine: 'O/U 82.5', fqFair: '95 yds', scriptNote: 'Tight 2.5-pt dome script locks 3-down RB1 usage' },
      ],
      NO: [
        { playerName: 'Jordyn Tyson', market: 'Rec Yds', bookLine: 'WR2 depth', fqFair: '8.9 PPR', scriptNote: 'Competitive indoor game behind Chris Olave w/ Rattler' },
      ],
    },
  },
  {
    gameId: '2026_17_DEN_NE',
    slot: 'SNF',
    awayTeam: 'DEN',
    homeTeam: 'NE',
    vegasSpreadHome: 2.5,
    vegasTotal: 38.5,
    propsByTeam: {
      DEN: [
        { playerName: 'Pat Bryant', market: 'Rec Yds', bookLine: 'O/U 68.5', fqFair: '84 yds', scriptNote: '23% target share vs NE LB DNPs, capped by 20.5 implied' },
        { playerName: 'Jonah Coleman', market: 'Rush Yds', bookLine: 'Split-back fade', fqFair: '11.8 PPR', scriptNote: '38.5 low-total cold grind limits TD upside' },
      ],
      NE: [],
    },
  },
  {
    gameId: '2026_17_PHI_SF',
    slot: 'SUN 4PM',
    awayTeam: 'PHI',
    homeTeam: 'SF',
    vegasSpreadHome: -16.5,
    vegasTotal: 40.5,
    priorSpreadNote: 'Total crashed from 44.5 to 40.5 on 75% rain & 16 mph SSE wind',
    propsByTeam: {
      SF: [
        { playerName: 'Christian McCaffrey', market: 'Rush + Rec', bookLine: 'Storm RB1', fqFair: '19.8 PPR', scriptNote: 'High early volume in rainstorm; watch 4Q rest risk at -16.5' },
        { playerName: 'Brock Purdy', market: 'Pass Yds', bookLine: 'Storm fade', fqFair: '237 yds', scriptNote: '16 mph SSE rain + blowout lead depresses attempts' },
      ],
      PHI: [
        { playerName: 'Smael Mondon', market: 'Tackles (IDP)', bookLine: 'Expanded LB role', fqFair: 'High tackle floor', scriptNote: 'Baun & Trotter Jr. out vs heavy SF rain rush script' },
      ],
    },
  },
  {
    gameId: '2026_17_BUF_MIA',
    slot: 'SUN 1PM',
    awayTeam: 'BUF',
    homeTeam: 'MIA',
    vegasSpreadHome: 16.5,
    vegasTotal: 43.5,
    propsByTeam: {
      BUF: [
        { playerName: 'Josh Allen', market: 'Pass + Rush', bookLine: 'QB1 overall', fqFair: '24.1 pts (41 rush)', scriptNote: '30.0 implied pts; slight 4Q rest risk if up 21+' },
        { playerName: 'James Cook', market: 'Rush Yds', bookLine: 'Blowout RB1', fqFair: '19.6 PPR', scriptNote: '2H clock-kill carries vs Sieler/Phillips/Biggers IR' },
      ],
      MIA: [],
    },
  },
  {
    gameId: '2026_17_PIT_TEN',
    slot: 'SUN 1PM',
    awayTeam: 'PIT',
    homeTeam: 'TEN',
    vegasSpreadHome: 2.5,
    vegasTotal: 38.0,
    propsByTeam: {
      PIT: [
        { playerName: 'Drew Allar', market: 'Pass Yds', bookLine: 'Low-vol road fav', fqFair: '184 yds / 0.97 TD', scriptNote: '38.0 total forces run-heavy field-position script' },
      ],
      TEN: [
        { playerName: 'Cam Ward', market: 'Pass Yds', bookLine: 'Low-implied rookie', fqFair: '192 yds / 1.02 TD', scriptNote: '17.75 implied vs active T.J. Watt & Cam Heyward' },
      ],
    },
  },
  {
    gameId: '2026_17_LV_ARI',
    slot: 'SUN 4PM',
    awayTeam: 'LV',
    homeTeam: 'ARI',
    vegasSpreadHome: 5.5,
    vegasTotal: 46.5,
    propsByTeam: {
      LV: [
        { playerName: 'Ashton Jeanty', market: 'Rush Yds', bookLine: 'Top-6 RB', fqFair: '19.1 PPR', scriptNote: '26.0 implied road fav in dome vs #32 ARI D' },
        { playerName: 'Tre Tucker', market: 'Rec Yds', bookLine: 'WR1 upside', fqFair: '16.0 PPR', scriptNote: 'Burke DNP & Sweat DNP inside State Farm Dome' },
      ],
      ARI: [
        { playerName: 'Carson Beck', market: 'Pass / INT', bookLine: 'Turnover risk', fqFair: '218 yds / 1.55 INT', scriptNote: '+5.5 trailing pass volume increases INT risk' },
      ],
    },
  },
  {
    gameId: '2026_17_MIN_NYJ',
    slot: 'SUN 1PM',
    awayTeam: 'MIN',
    homeTeam: 'NYJ',
    vegasSpreadHome: 4.5,
    vegasTotal: 37.5,
    propsByTeam: {
      MIN: [],
      NYJ: [],
    },
  },
  {
    gameId: '2026_17_SEA_CAR',
    slot: 'SUN 1PM',
    awayTeam: 'SEA',
    homeTeam: 'CAR',
    vegasSpreadHome: 3.5,
    vegasTotal: 45.5,
    propsByTeam: {
      SEA: [],
      CAR: [],
    },
  },
  {
    gameId: '2026_17_HOU_GB',
    slot: 'MNF',
    awayTeam: 'HOU',
    homeTeam: 'GB',
    vegasSpreadHome: -3.5,
    vegasTotal: 41.5,
    propsByTeam: {
      GB: [],
      HOU: [],
    },
  },
];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function classifyArchetype(
  teamSpread: number,
  vegasTotal: number,
  isSevereStorm: boolean
): GameScriptArchetype {
  if (isSevereStorm && teamSpread <= -10) return 'WEATHER_BLOWOUT_RUN';
  if (vegasTotal >= 48 && Math.abs(teamSpread) <= 6) return 'SHOOTOUT_COMPETITIVE';
  if (teamSpread <= -10) return 'BLOWOUT_FAVORITE_RUN_CLOCK';
  if (teamSpread >= 6) return 'TRAILING_PASS_FUNNEL';
  if (vegasTotal <= 40.0) return 'LOW_TOTAL_GRIND';
  if (teamSpread <= -2.5) return 'CONTROLLED_FAVORITE';
  return 'LOW_TOTAL_GRIND';
}

function scoreToGrade(val: number): ScriptGrade {
  if (val >= 92) return 'A+';
  if (val >= 86) return 'A';
  if (val >= 80) return 'A-';
  if (val >= 74) return 'B+';
  if (val >= 68) return 'B';
  if (val >= 62) return 'B-';
  if (val >= 56) return 'C+';
  if (val >= 48) return 'C';
  return 'D';
}

function buildTeamProfile(
  line: SeedWeek17VegasLine,
  isHome: boolean
): TeamGameScriptProfile {
  const team = isHome ? line.homeTeam : line.awayTeam;
  const opponent = isHome ? line.awayTeam : line.homeTeam;
  const vegasSpreadTeam = isHome ? line.vegasSpreadHome : -line.vegasSpreadHome;
  const homeImplied = round2((line.vegasTotal - line.vegasSpreadHome) / 2);
  const awayImplied = round2((line.vegasTotal + line.vegasSpreadHome) / 2);
  const ownImpliedPts = isHome ? homeImplied : awayImplied;
  const oppImpliedPts = isHome ? awayImplied : homeImplied;
  const impliedTeamTds = round2(ownImpliedPts / 8.8);

  const weather = getGameWeatherForecast(line.homeTeam);
  const isSevereStorm = weather.severity === 'STORM_PRECIP';
  const windPenalty = weather.windSpeedMph >= 15 ? 4 : weather.windSpeedMph >= 12 ? 2 : 0;

  const archetype = classifyArchetype(vegasSpreadTeam, line.vegasTotal, isSevereStorm);

  // Deterministic PROE & Rush-Rate shifts derived from spread + weather
  const rawProe =
    (vegasSpreadTeam > 0 ? Math.min(8.5, vegasSpreadTeam * 0.55) : Math.max(-7.5, vegasSpreadTeam * 0.45)) +
    (line.vegasTotal >= 50 ? 2.5 : line.vegasTotal <= 40 ? -2.0 : 0) -
    windPenalty * 0.9 -
    (isSevereStorm ? 3.5 : 0);
  const proeShiftPct = round1(rawProe);
  const rushRateShiftPct = round1(-rawProe * 0.85);

  const fourthQuarterRestRisk: 'LOW' | 'MODERATE' | 'HIGH' =
    vegasSpreadTeam <= -14 ? 'HIGH' : vegasSpreadTeam <= -9.5 ? 'MODERATE' : 'LOW';
  const garbageTimePassBoost: 'NONE' | 'MODERATE' | 'HIGH' =
    vegasSpreadTeam >= 10 ? 'HIGH' : vegasSpreadTeam >= 5.5 ? 'MODERATE' : 'NONE';

  // Position script scores (0..100)
  const qbScore =
    50 +
    (ownImpliedPts - 21) * 3.1 +
    (line.vegasTotal >= 49 ? 8 : line.vegasTotal <= 39 ? -9 : 0) +
    (vegasSpreadTeam > 0 && vegasSpreadTeam <= 7 ? 4 : 0) -
    windPenalty * 2.2 -
    (isSevereStorm ? 11 : 0) -
    (fourthQuarterRestRisk === 'HIGH' ? 6 : 0);
  const rbScore =
    52 +
    (ownImpliedPts - 21) * 2.5 +
    (vegasSpreadTeam < 0 ? Math.min(18, Math.abs(vegasSpreadTeam) * 1.45) : -Math.min(12, vegasSpreadTeam * 0.9)) +
    (isSevereStorm ? 6 : 0) +
    (windPenalty > 0 ? 3 : 0) -
    (fourthQuarterRestRisk === 'HIGH' ? 5 : 0);
  const wrTeScore =
    50 +
    (ownImpliedPts - 21) * 3.0 +
    (line.vegasTotal >= 49 ? 9 : line.vegasTotal <= 39 ? -8 : 0) +
    (garbageTimePassBoost !== 'NONE' ? 5 : 0) -
    windPenalty * 2.3 -
    (isSevereStorm ? 12 : 0) -
    (fourthQuarterRestRisk === 'HIGH' ? 5 : 0);

  let firstHalfFlow = 'Balanced early-script tempo.';
  let secondHalfFlow = 'Standard situational play-calling.';
  if (archetype === 'SHOOTOUT_COMPETITIVE') {
    firstHalfFlow = 'Up-tempo aggressive passing; 30+ combined 1H plays.';
    secondHalfFlow = 'Tight margin forces 60%+ neutral/aggressive pass rate through 4Q.';
  } else if (archetype === 'WEATHER_BLOWOUT_RUN') {
    firstHalfFlow = 'Conservative early lead built via rushing & high-% throws in rain.';
    secondHalfFlow = 'Heavy 2H clock-kill ground attack; watch 4Q starter rest.';
  } else if (archetype === 'BLOWOUT_FAVORITE_RUN_CLOCK') {
    firstHalfFlow = 'Fast-strike passing builds a 2-score margin before halftime.';
    secondHalfFlow = '2H heavy rush rate & red-zone RB finishes protect lead.';
  } else if (archetype === 'TRAILING_PASS_FUNNEL') {
    firstHalfFlow = 'Balanced opening drives before opponent builds margin.';
    secondHalfFlow = 'Trailing script spikes pass attempts & scramble/checkdown volume.';
  } else if (archetype === 'CONTROLLED_FAVORITE') {
    firstHalfFlow = 'Efficient play-action & balanced red-zone scoring drives.';
    secondHalfFlow = 'Positive-script rushing closes out Q3–Q4 with lower INT exposure.';
  } else {
    firstHalfFlow = 'Field-position battle with cautious early-down run leaning.';
    secondHalfFlow = 'Clock bleeds quickly; limited TD equity unless turnovers create short fields.';
  }

  const weatherNote = weather.isDome
    ? '72°F Dome (0 mph wind · zero drag)'
    : `${weather.tempF}°F · ${weather.windSpeedMph} mph ${weather.windDirectionCompass} (G${weather.windGustMph})${
        weather.precipChancePct >= 40 ? ` · ${weather.precipType} ${weather.precipChancePct}%` : ''
      }`;

  const spreadStr = vegasSpreadTeam > 0 ? `+${vegasSpreadTeam}` : `${vegasSpreadTeam}`;
  const scriptSummary = `${team} (${spreadStr}, O/U ${line.vegasTotal}) carries a ${ownImpliedPts}-pt implied total (~${impliedTeamTds} TDs). ${SCRIPT_ARCHETYPE_LABELS[archetype]}: ${firstHalfFlow} ${secondHalfFlow}`;

  return {
    team,
    opponent,
    gameId: line.gameId,
    isHome,
    vegasSpreadTeam,
    vegasTotal: line.vegasTotal,
    ownImpliedPts,
    oppImpliedPts,
    impliedTeamTds,
    scriptArchetype: archetype,
    scriptArchetypeLabel: SCRIPT_ARCHETYPE_LABELS[archetype],
    firstHalfFlow,
    secondHalfFlow,
    proeShiftPct,
    rushRateShiftPct,
    fourthQuarterRestRisk,
    garbageTimePassBoost,
    qbScriptGrade: scoreToGrade(qbScore),
    rbScriptGrade: scoreToGrade(rbScore),
    wrTeScriptGrade: scoreToGrade(wrTeScore),
    propMarketBenchmarks: line.propsByTeam[team] || [],
    weatherNote,
    scriptSummary,
  };
}

function hydrateGameCard(line: SeedWeek17VegasLine): Week17GameScriptCard {
  const weather = getGameWeatherForecast(line.homeTeam);
  const awayScript = buildTeamProfile(line, false);
  const homeScript = buildTeamProfile(line, true);
  const fav = line.vegasSpreadHome < 0 ? homeScript : awayScript;
  const headlineScript = line.priorSpreadNote
    ? `${fav.team} ${fav.vegasSpreadTeam} · O/U ${line.vegasTotal} — ${line.priorSpreadNote}`
    : `${fav.scriptArchetypeLabel} (${fav.team} ${fav.vegasSpreadTeam}, O/U ${line.vegasTotal})`;

  return {
    gameId: line.gameId,
    matchupLabel: `${line.awayTeam} @ ${line.homeTeam}`,
    slot: line.slot,
    awayTeam: line.awayTeam,
    homeTeam: line.homeTeam,
    vegasSpreadHome: line.vegasSpreadHome,
    vegasTotal: line.vegasTotal,
    awayImpliedPts: awayScript.ownImpliedPts,
    homeImpliedPts: homeScript.ownImpliedPts,
    weatherBadge: weather.isDome
      ? 'Dome · 72°F'
      : `${weather.tempF}°F · ${weather.windSpeedMph} mph ${weather.windDirectionCompass}`,
    isDome: weather.isDome,
    headlineScript,
    awayScript,
    homeScript,
  };
}

const ALL_HYDRATED_CARDS: readonly Week17GameScriptCard[] = WEEK17_VEGAS_LINES.map(hydrateGameCard);

export function getTeamGameScript(teamCode: string): TeamGameScriptProfile {
  const code = teamCode.trim().toUpperCase();
  for (const card of ALL_HYDRATED_CARDS) {
    if (card.homeTeam === code) return card.homeScript;
    if (card.awayTeam === code) return card.awayScript;
  }
  return ALL_HYDRATED_CARDS[0].homeScript;
}

export function getGameScriptById(gameId: string): Week17GameScriptCard | null {
  return ALL_HYDRATED_CARDS.find((g) => g.gameId === gameId) || null;
}

export function buildWeek17GameScriptBoard(options?: {
  teams?: string[];
  archetype?: GameScriptArchetype | 'ALL';
  query?: string;
}): Week17GameScriptBoard {
  const teamSet = new Set((options?.teams || []).map((t) => t.trim().toUpperCase()).filter(Boolean));
  let games = [...ALL_HYDRATED_CARDS];

  if (teamSet.size > 0) {
    games = games.filter((g) => teamSet.has(g.awayTeam) || teamSet.has(g.homeTeam));
  }

  if (options?.archetype && options.archetype !== 'ALL') {
    const a = options.archetype;
    games = games.filter(
      (g) => g.awayScript.scriptArchetype === a || g.homeScript.scriptArchetype === a
    );
  }

  if (options?.query && options.query.trim()) {
    const q = options.query.trim().toLowerCase();
    games = games.filter((g) => {
      if (g.matchupLabel.toLowerCase().includes(q)) return true;
      if (g.headlineScript.toLowerCase().includes(q)) return true;
      if (
        g.awayScript.propMarketBenchmarks.some((p) => p.playerName.toLowerCase().includes(q)) ||
        g.homeScript.propMarketBenchmarks.some((p) => p.playerName.toLowerCase().includes(q))
      ) {
        return true;
      }
      return false;
    });
  }

  let highestTeam = 'CIN';
  let highestPts = 0;
  let totalProps = 0;
  for (const g of games) {
    totalProps += g.awayScript.propMarketBenchmarks.length + g.homeScript.propMarketBenchmarks.length;
    if (g.awayImpliedPts > highestPts) {
      highestPts = g.awayImpliedPts;
      highestTeam = g.awayTeam;
    }
    if (g.homeImpliedPts > highestPts) {
      highestPts = g.homeImpliedPts;
      highestTeam = g.homeTeam;
    }
  }

  return {
    generatedAtIso: new Date().toISOString(),
    verifiedAsOf: VERIFIED_AS_OF,
    week: 17,
    summary: {
      totalGames: games.length,
      shootoutCount: games.filter(
        (g) => g.awayScript.scriptArchetype === 'SHOOTOUT_COMPETITIVE' || g.homeScript.scriptArchetype === 'SHOOTOUT_COMPETITIVE'
      ).length,
      blowoutClockKillCount: games.filter(
        (g) =>
          g.awayScript.scriptArchetype === 'BLOWOUT_FAVORITE_RUN_CLOCK' ||
          g.homeScript.scriptArchetype === 'BLOWOUT_FAVORITE_RUN_CLOCK' ||
          g.awayScript.scriptArchetype === 'WEATHER_BLOWOUT_RUN' ||
          g.homeScript.scriptArchetype === 'WEATHER_BLOWOUT_RUN'
      ).length,
      lowTotalGrindCount: games.filter(
        (g) => g.awayScript.scriptArchetype === 'LOW_TOTAL_GRIND' && g.homeScript.scriptArchetype === 'LOW_TOTAL_GRIND'
      ).length,
      highestImpliedTeam: highestTeam,
      highestImpliedPts: highestPts,
      totalPropBenchmarks: totalProps,
    },
    games,
  };
}
